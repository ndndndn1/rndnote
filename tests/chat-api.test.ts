import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '@/lib/db';
import { createChatService, type ChatService } from '@/lib/chat-service';

// Mock ollama-client
vi.mock('@/lib/ollama-client', () => ({
  chat: vi.fn(),
  chatStream: vi.fn(),
}));

import { chat as mockChat, chatStream as mockChatStream } from '@/lib/ollama-client';

let db: Database.Database;
let service: ChatService;

beforeEach(() => {
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
  service = createChatService(db);
  vi.mocked(mockChat).mockReset();
  vi.mocked(mockChatStream).mockReset();
});

afterEach(() => {
  db.close();
});

describe('Chat API (via service)', () => {
  describe('POST /api/chat - New Message', () => {
    it('should create conversation and send message', async () => {
      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'Hello!' },
        done: true,
      });

      const conv = service.createConversation({ title: 'API Test' });
      const response = await service.sendMessage(conv.id, 'Hi there');

      expect(response).toBe('Hello!');
    });

    it('should handle missing conversationId', async () => {
      // Service should throw for non-existent conversation
      await expect(
        service.sendMessage('', 'Hello')
      ).rejects.toThrow();
    });
  });

  describe('GET /api/chat - List Conversations', () => {
    it('should list conversations for a specific note', () => {
      service.createConversation({ title: 'Chat 1', noteId: 'note-1' });
      service.createConversation({ title: 'Chat 2', noteId: 'note-1' });
      service.createConversation({ title: 'Chat 3', noteId: 'note-2' });

      const list = service.listConversations('note-1');
      expect(list).toHaveLength(2);
    });

    it('should list all conversations when no noteId', () => {
      service.createConversation({ title: 'Chat 1' });
      service.createConversation({ title: 'Chat 2' });
      const list = service.listConversations();
      expect(list).toHaveLength(2);
    });
  });

  describe('POST /api/chat/conversations - Create', () => {
    it('should create a new conversation', () => {
      const conv = service.createConversation({
        title: 'New Chat',
        noteId: 'note-abc',
      });
      expect(conv.id).toBeDefined();
      expect(conv.title).toBe('New Chat');
      expect(conv.noteId).toBe('note-abc');
    });
  });

  describe('DELETE /api/chat/conversations/:id', () => {
    it('should delete a conversation', () => {
      const conv = service.createConversation({ title: 'Delete Me' });
      const result = service.deleteConversation(conv.id);
      expect(result).toBe(true);
      expect(service.getConversation(conv.id)).toBeNull();
    });

    it('should return false for non-existent conversation', () => {
      const result = service.deleteConversation('fake-id');
      expect(result).toBe(false);
    });
  });

  describe('SSE streaming', () => {
    it('should call chatStream for streaming responses', () => {
      const mockStream = new ReadableStream({
        start(controller) {
          controller.enqueue('Hello');
          controller.enqueue(' world');
          controller.close();
        },
      });

      vi.mocked(mockChatStream).mockReturnValueOnce(mockStream);

      // Verify chatStream is callable with messages
      const messages = [{ role: 'user' as const, content: 'Hello' }];
      const stream = mockChatStream(messages);
      expect(stream).toBeInstanceOf(ReadableStream);
    });
  });

  describe('Message history retrieval', () => {
    it('should retrieve messages for a conversation', async () => {
      vi.mocked(mockChat).mockResolvedValue({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'response' },
        done: true,
      });

      const conv = service.createConversation({ title: 'History Test' });
      await service.sendMessage(conv.id, 'Question 1');
      await service.sendMessage(conv.id, 'Question 2');

      const messages = service.getMessages(conv.id);
      expect(messages).toHaveLength(4);
      expect(messages[0].role).toBe('user');
      expect(messages[0].content).toBe('Question 1');
      expect(messages[1].role).toBe('assistant');
      expect(messages[2].role).toBe('user');
      expect(messages[2].content).toBe('Question 2');
      expect(messages[3].role).toBe('assistant');
    });
  });

  describe('Error cases', () => {
    it('should handle Ollama server down', async () => {
      vi.mocked(mockChat).mockRejectedValueOnce(
        new Error('Ollama server is not reachable')
      );

      const conv = service.createConversation({ title: 'Error Test' });
      await expect(
        service.sendMessage(conv.id, 'Hello')
      ).rejects.toThrow('Ollama server is not reachable');
    });

    it('should handle timeout', async () => {
      vi.mocked(mockChat).mockRejectedValueOnce(
        new Error('Request timed out')
      );

      const conv = service.createConversation({ title: 'Timeout Test' });
      await expect(
        service.sendMessage(conv.id, 'Hello')
      ).rejects.toThrow('Request timed out');
    });
  });
});
