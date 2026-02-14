import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '@/lib/db';
import { createChatService, type ChatService } from '@/lib/chat-service';

// Mock ollama-client
vi.mock('@/lib/ollama-client', () => ({
  chat: vi.fn(),
}));

import { chat as mockChat } from '@/lib/ollama-client';

let db: Database.Database;
let service: ChatService;

beforeEach(() => {
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
  service = createChatService(db);
  vi.mocked(mockChat).mockReset();
});

afterEach(() => {
  db.close();
});

describe('ChatService', () => {
  describe('createConversation', () => {
    it('should create a conversation with title', () => {
      const conv = service.createConversation({ title: 'Test Chat' });
      expect(conv.id).toBeDefined();
      expect(conv.title).toBe('Test Chat');
      expect(conv.noteId).toBeUndefined();
      expect(conv.createdAt).toBeDefined();
      expect(conv.updatedAt).toBeDefined();
    });

    it('should create a conversation linked to a note', () => {
      const conv = service.createConversation({
        title: 'Note Chat',
        noteId: 'note-123',
      });
      expect(conv.noteId).toBe('note-123');
    });

    it('should default title to "New Conversation" if not provided', () => {
      const conv = service.createConversation({});
      expect(conv.title).toBe('New Conversation');
    });
  });

  describe('getConversation', () => {
    it('should return a conversation by id', () => {
      const created = service.createConversation({ title: 'Test' });
      const found = service.getConversation(created.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.title).toBe('Test');
    });

    it('should return null for non-existent id', () => {
      const found = service.getConversation('non-existent');
      expect(found).toBeNull();
    });
  });

  describe('listConversations', () => {
    it('should list all conversations', () => {
      service.createConversation({ title: 'Chat 1' });
      service.createConversation({ title: 'Chat 2' });
      const list = service.listConversations();
      expect(list).toHaveLength(2);
    });

    it('should filter by noteId', () => {
      service.createConversation({ title: 'Chat 1', noteId: 'note-a' });
      service.createConversation({ title: 'Chat 2', noteId: 'note-b' });
      service.createConversation({ title: 'Chat 3' });

      const list = service.listConversations('note-a');
      expect(list).toHaveLength(1);
      expect(list[0].noteId).toBe('note-a');
    });

    it('should return empty array when no conversations', () => {
      const list = service.listConversations();
      expect(list).toEqual([]);
    });

    it('should order by updated_at descending', async () => {
      service.createConversation({ title: 'Older' });
      await new Promise((r) => setTimeout(r, 10));
      service.createConversation({ title: 'Newer' });
      const list = service.listConversations();
      // Newer should come first
      expect(list[0].title).toBe('Newer');
    });
  });

  describe('deleteConversation', () => {
    it('should delete a conversation and its messages', () => {
      const conv = service.createConversation({ title: 'To Delete' });
      service.addMessage(conv.id, 'user', 'Hello');
      service.addMessage(conv.id, 'assistant', 'Hi');

      const deleted = service.deleteConversation(conv.id);
      expect(deleted).toBe(true);
      expect(service.getConversation(conv.id)).toBeNull();
      expect(service.getMessages(conv.id)).toEqual([]);
    });

    it('should return false for non-existent id', () => {
      const deleted = service.deleteConversation('non-existent');
      expect(deleted).toBe(false);
    });
  });

  describe('addMessage', () => {
    it('should add a message to a conversation', () => {
      const conv = service.createConversation({ title: 'Test' });
      const msg = service.addMessage(conv.id, 'user', 'Hello world');
      expect(msg.id).toBeDefined();
      expect(msg.conversationId).toBe(conv.id);
      expect(msg.role).toBe('user');
      expect(msg.content).toBe('Hello world');
      expect(msg.createdAt).toBeDefined();
    });

    it('should throw error for non-existent conversation', () => {
      expect(() =>
        service.addMessage('non-existent', 'user', 'Hello')
      ).toThrow('Conversation not found');
    });

    it('should support all role types', () => {
      const conv = service.createConversation({ title: 'Test' });
      const system = service.addMessage(conv.id, 'system', 'Be helpful');
      const user = service.addMessage(conv.id, 'user', 'Hi');
      const assistant = service.addMessage(conv.id, 'assistant', 'Hello');

      expect(system.role).toBe('system');
      expect(user.role).toBe('user');
      expect(assistant.role).toBe('assistant');
    });
  });

  describe('getMessages', () => {
    it('should return messages in chronological order', () => {
      const conv = service.createConversation({ title: 'Test' });
      service.addMessage(conv.id, 'user', 'First');
      service.addMessage(conv.id, 'assistant', 'Second');
      service.addMessage(conv.id, 'user', 'Third');

      const messages = service.getMessages(conv.id);
      expect(messages).toHaveLength(3);
      expect(messages[0].content).toBe('First');
      expect(messages[1].content).toBe('Second');
      expect(messages[2].content).toBe('Third');
    });

    it('should return empty array for conversation with no messages', () => {
      const conv = service.createConversation({ title: 'Empty' });
      const messages = service.getMessages(conv.id);
      expect(messages).toEqual([]);
    });
  });

  describe('sendMessage', () => {
    it('should send message to LLM and return response', async () => {
      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'I can help with that!' },
        done: true,
      });

      const conv = service.createConversation({ title: 'Test' });
      const response = await service.sendMessage(conv.id, 'Help me');

      expect(response).toBe('I can help with that!');
      // Should have saved both user and assistant messages
      const messages = service.getMessages(conv.id);
      expect(messages).toHaveLength(2);
      expect(messages[0].role).toBe('user');
      expect(messages[0].content).toBe('Help me');
      expect(messages[1].role).toBe('assistant');
      expect(messages[1].content).toBe('I can help with that!');
    });

    it('should include conversation history in LLM request', async () => {
      vi.mocked(mockChat).mockResolvedValue({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'response' },
        done: true,
      });

      const conv = service.createConversation({ title: 'Test' });
      await service.sendMessage(conv.id, 'First question');
      await service.sendMessage(conv.id, 'Follow up');

      // Second call should include history
      const secondCallMessages = vi.mocked(mockChat).mock.calls[1][0];
      expect(secondCallMessages.length).toBeGreaterThanOrEqual(3);
      // Should have user "First question", assistant "response", user "Follow up"
      const userMessages = secondCallMessages.filter(
        (m) => m.role === 'user'
      );
      expect(userMessages).toHaveLength(2);
    });

    it('should include note context in system prompt when provided', async () => {
      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'About your research...' },
        done: true,
      });

      const conv = service.createConversation({ title: 'Test' });
      const noteContext = 'Title: My Research\nContent: Some content about AI';
      await service.sendMessage(conv.id, 'Expand on this', noteContext);

      const callMessages = vi.mocked(mockChat).mock.calls[0][0];
      const systemMsg = callMessages.find((m) => m.role === 'system');
      expect(systemMsg).toBeDefined();
      expect(systemMsg!.content).toContain('My Research');
      expect(systemMsg!.content).toContain('Some content about AI');
    });

    it('should throw error for non-existent conversation', async () => {
      await expect(
        service.sendMessage('non-existent', 'Hello')
      ).rejects.toThrow('Conversation not found');
    });

    it('should handle LLM errors gracefully', async () => {
      vi.mocked(mockChat).mockRejectedValueOnce(
        new Error('Ollama server is not reachable')
      );

      const conv = service.createConversation({ title: 'Test' });
      await expect(
        service.sendMessage(conv.id, 'Hello')
      ).rejects.toThrow('Ollama server is not reachable');

      // User message should still be saved
      const messages = service.getMessages(conv.id);
      expect(messages).toHaveLength(1);
      expect(messages[0].role).toBe('user');
    });

    it('should limit conversation history to recent messages', async () => {
      vi.mocked(mockChat).mockResolvedValue({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'ok' },
        done: true,
      });

      const conv = service.createConversation({ title: 'Test' });
      // Add many messages
      for (let i = 0; i < 30; i++) {
        service.addMessage(conv.id, 'user', `Message ${i}`);
        service.addMessage(conv.id, 'assistant', `Reply ${i}`);
      }

      await service.sendMessage(conv.id, 'Latest question');

      // Should limit messages sent to LLM (not all 61)
      const callMessages = vi.mocked(mockChat).mock.calls[0][0];
      expect(callMessages.length).toBeLessThanOrEqual(42); // 20 pairs + system + new user
    });

    it('should update conversation updatedAt', async () => {
      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'hello' },
        done: true,
      });

      const conv = service.createConversation({ title: 'Test' });
      const originalUpdatedAt = conv.updatedAt;

      await new Promise((r) => setTimeout(r, 10));
      await service.sendMessage(conv.id, 'Hello');

      const updated = service.getConversation(conv.id);
      expect(updated!.updatedAt).not.toBe(originalUpdatedAt);
    });
  });
});
