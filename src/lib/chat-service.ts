import type Database from 'better-sqlite3';
import type { Conversation, Message, ChatMessage } from '@/types';
import { rowToConversation, rowToMessage } from './db';
import { chat } from './ollama-client';

const MAX_HISTORY_MESSAGES = 40; // 20 exchanges (user + assistant)

export interface ChatService {
  createConversation(data: { noteId?: string; title?: string }): Conversation;
  getConversation(id: string): Conversation | null;
  listConversations(noteId?: string): Conversation[];
  deleteConversation(id: string): boolean;
  addMessage(conversationId: string, role: string, content: string): Message;
  getMessages(conversationId: string): Message[];
  sendMessage(conversationId: string, content: string, noteContext?: string): Promise<string>;
}

export function createChatService(db: Database.Database): ChatService {
  const insertConvStmt = db.prepare(
    'INSERT INTO conversations (id, note_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  );
  const getConvStmt = db.prepare('SELECT * FROM conversations WHERE id = ?');
  const deleteConvStmt = db.prepare('DELETE FROM conversations WHERE id = ?');
  const updateConvTimestampStmt = db.prepare(
    'UPDATE conversations SET updated_at = ? WHERE id = ?'
  );

  const insertMsgStmt = db.prepare(
    'INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const getMsgStmt = db.prepare(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC'
  );

  function buildSystemPrompt(noteContext?: string): string {
    let prompt = 'You are a research assistant helping expand ideas in a research note.';
    if (noteContext) {
      prompt += `\n\nCurrent note context:\n${noteContext}\n\nHelp the user brainstorm, refine, and expand their research ideas.`;
    }
    return prompt;
  }

  return {
    createConversation(data) {
      const now = new Date().toISOString();
      const conv: Conversation = {
        id: crypto.randomUUID(),
        title: data.title || 'New Conversation',
        createdAt: now,
        updatedAt: now,
      };
      if (data.noteId) conv.noteId = data.noteId;

      insertConvStmt.run(
        conv.id,
        conv.noteId ?? null,
        conv.title,
        conv.createdAt,
        conv.updatedAt
      );

      return conv;
    },

    getConversation(id) {
      const row = getConvStmt.get(id) as Record<string, unknown> | undefined;
      if (!row) return null;
      return rowToConversation(row);
    },

    listConversations(noteId?: string) {
      if (noteId) {
        const rows = db
          .prepare('SELECT * FROM conversations WHERE note_id = ? ORDER BY updated_at DESC')
          .all(noteId) as Record<string, unknown>[];
        return rows.map(rowToConversation);
      }
      const rows = db
        .prepare('SELECT * FROM conversations ORDER BY updated_at DESC')
        .all() as Record<string, unknown>[];
      return rows.map(rowToConversation);
    },

    deleteConversation(id) {
      const result = deleteConvStmt.run(id);
      return result.changes > 0;
    },

    addMessage(conversationId, role, content) {
      const conv = getConvStmt.get(conversationId) as Record<string, unknown> | undefined;
      if (!conv) {
        throw new Error(`Conversation not found: ${conversationId}`);
      }

      const now = new Date().toISOString();
      const msg: Message = {
        id: crypto.randomUUID(),
        conversationId,
        role: role as Message['role'],
        content,
        createdAt: now,
      };

      insertMsgStmt.run(
        msg.id,
        msg.conversationId,
        msg.role,
        msg.content,
        msg.createdAt
      );

      return msg;
    },

    getMessages(conversationId) {
      const rows = getMsgStmt.all(conversationId) as Record<string, unknown>[];
      return rows.map(rowToMessage);
    },

    async sendMessage(conversationId, content, noteContext?) {
      const conv = getConvStmt.get(conversationId) as Record<string, unknown> | undefined;
      if (!conv) {
        throw new Error(`Conversation not found: ${conversationId}`);
      }

      // Save user message
      this.addMessage(conversationId, 'user', content);

      // Build messages for LLM
      const history = this.getMessages(conversationId);
      const chatMessages: ChatMessage[] = [];

      // Add system prompt
      chatMessages.push({
        role: 'system',
        content: buildSystemPrompt(noteContext),
      });

      // Add recent history (limit to avoid context overflow)
      const recentHistory = history.slice(-MAX_HISTORY_MESSAGES);
      for (const msg of recentHistory) {
        chatMessages.push({
          role: msg.role,
          content: msg.content,
        });
      }

      try {
        // Call LLM
        const response = await chat(chatMessages);
        const assistantContent = response.message.content;

        // Save assistant response
        this.addMessage(conversationId, 'assistant', assistantContent);

        // Update conversation timestamp
        updateConvTimestampStmt.run(new Date().toISOString(), conversationId);

        return assistantContent;
      } catch (error) {
        throw error;
      }
    },
  };
}
