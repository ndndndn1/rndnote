import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ChatMessage, OllamaConfig } from '@/types';

// We'll import the module under test after defining it
let chat: (messages: ChatMessage[], config?: Partial<OllamaConfig>) => Promise<import('@/types').ChatResponse>;
let chatStream: (messages: ChatMessage[], config?: Partial<OllamaConfig>) => ReadableStream<string>;
let checkHealth: () => Promise<boolean>;
let listModels: () => Promise<string[]>;

const mockFetch = vi.fn();

beforeEach(async () => {
  vi.stubGlobal('fetch', mockFetch);
  mockFetch.mockReset();

  // Dynamic import to pick up env vars set in tests
  const mod = await import('@/lib/ollama-client');
  chat = mod.chat;
  chatStream = mod.chatStream;
  checkHealth = mod.checkHealth;
  listModels = mod.listModels;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ollama-client', () => {
  describe('chat', () => {
    it('should send a chat request and return response', async () => {
      const mockResponse = {
        model: 'llama3.2',
        message: { role: 'assistant', content: 'Hello! How can I help?' },
        done: true,
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      const result = await chat(messages);

      expect(mockFetch).toHaveBeenCalledOnce();
      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toBe('http://localhost:11434/api/chat');
      expect(options.method).toBe('POST');
      const body = JSON.parse(options.body);
      expect(body.model).toBe('llama3.2');
      expect(body.messages).toEqual(messages);
      expect(body.stream).toBe(false);
      expect(result).toEqual(mockResponse);
    });

    it('should use custom config when provided', async () => {
      const mockResponse = {
        model: 'mistral',
        message: { role: 'assistant', content: 'Hi' },
        done: true,
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      const config: Partial<OllamaConfig> = {
        baseUrl: 'http://custom:8080',
        model: 'mistral',
        timeout: 5000,
      };
      const result = await chat(messages, config);

      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toBe('http://custom:8080/api/chat');
      const body = JSON.parse(options.body);
      expect(body.model).toBe('mistral');
      expect(result.model).toBe('mistral');
    });

    it('should throw error on empty messages array', async () => {
      await expect(chat([])).rejects.toThrow('Messages array cannot be empty');
    });

    it('should throw error when server is down', async () => {
      mockFetch.mockRejectedValueOnce(new TypeError('fetch failed'));

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      await expect(chat(messages)).rejects.toThrow('Ollama server is not reachable');
    });

    it('should throw error on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: async () => 'model not found',
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      await expect(chat(messages)).rejects.toThrow('Ollama API error (404)');
    });

    it('should use AbortController for timeout', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: 'llama3.2',
          message: { role: 'assistant', content: 'ok' },
          done: true,
        }),
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      await chat(messages, { timeout: 5000 });

      const [, options] = mockFetch.mock.calls[0];
      expect(options.signal).toBeDefined();
    });

    it('should handle timeout error', async () => {
      const abortError = new DOMException('The operation was aborted', 'AbortError');
      mockFetch.mockRejectedValueOnce(abortError);

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      await expect(chat(messages)).rejects.toThrow('Request timed out');
    });

    it('should include system message in request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: 'llama3.2',
          message: { role: 'assistant', content: 'response' },
          done: true,
        }),
      });

      const messages: ChatMessage[] = [
        { role: 'system', content: 'You are helpful' },
        { role: 'user', content: 'Hello' },
      ];
      await chat(messages);

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.messages).toHaveLength(2);
      expect(body.messages[0].role).toBe('system');
    });
  });

  describe('chatStream', () => {
    it('should return a ReadableStream', () => {
      // Mock a streaming fetch response
      const encoder = new TextEncoder();
      const chunks = [
        JSON.stringify({ model: 'llama3.2', message: { role: 'assistant', content: 'Hello' }, done: false }),
        JSON.stringify({ model: 'llama3.2', message: { role: 'assistant', content: ' world' }, done: true }),
      ];

      const readableStream = new ReadableStream({
        start(controller) {
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(chunk + '\n'));
          }
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: readableStream,
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      const stream = chatStream(messages);
      expect(stream).toBeInstanceOf(ReadableStream);
    });

    it('should stream content chunks from response', async () => {
      const encoder = new TextEncoder();
      const chunks = [
        JSON.stringify({ model: 'llama3.2', message: { role: 'assistant', content: 'Hello' }, done: false }),
        JSON.stringify({ model: 'llama3.2', message: { role: 'assistant', content: ' world' }, done: true }),
      ];

      const readableStream = new ReadableStream({
        start(controller) {
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(chunk + '\n'));
          }
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: readableStream,
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      const stream = chatStream(messages);

      const reader = stream.getReader();
      const results: string[] = [];
      let done = false;
      while (!done) {
        const result = await reader.read();
        if (result.done) {
          done = true;
        } else {
          results.push(result.value);
        }
      }

      expect(results).toContain('Hello');
      expect(results).toContain(' world');
    });

    it('should throw error on empty messages', () => {
      expect(() => chatStream([])).toThrow('Messages array cannot be empty');
    });

    it('should send stream=true in request', async () => {
      const encoder = new TextEncoder();
      const readableStream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              JSON.stringify({ model: 'llama3.2', message: { role: 'assistant', content: 'ok' }, done: true }) + '\n'
            )
          );
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: readableStream,
      });

      const messages: ChatMessage[] = [
        { role: 'user', content: 'Hello' },
      ];
      const stream = chatStream(messages);

      // Consume the stream to trigger fetch
      const reader = stream.getReader();
      while (!(await reader.read()).done) {}

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.stream).toBe(true);
    });
  });

  describe('checkHealth', () => {
    it('should return true when server is running', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => 'Ollama is running',
      });

      const result = await checkHealth();
      expect(result).toBe(true);
      expect(mockFetch.mock.calls[0][0]).toBe('http://localhost:11434/');
    });

    it('should return false when server is down', async () => {
      mockFetch.mockRejectedValueOnce(new TypeError('fetch failed'));

      const result = await checkHealth();
      expect(result).toBe(false);
    });

    it('should return false on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const result = await checkHealth();
      expect(result).toBe(false);
    });
  });

  describe('listModels', () => {
    it('should return list of model names', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          models: [
            { name: 'llama3.2:latest', size: 1000 },
            { name: 'mistral:latest', size: 2000 },
          ],
        }),
      });

      const models = await listModels();
      expect(models).toEqual(['llama3.2:latest', 'mistral:latest']);
      expect(mockFetch.mock.calls[0][0]).toBe('http://localhost:11434/api/tags');
    });

    it('should return empty array when no models installed', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      const models = await listModels();
      expect(models).toEqual([]);
    });

    it('should throw error when server is down', async () => {
      mockFetch.mockRejectedValueOnce(new TypeError('fetch failed'));

      await expect(listModels()).rejects.toThrow('Ollama server is not reachable');
    });

    it('should throw error on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: async () => 'server error',
      });

      await expect(listModels()).rejects.toThrow('Ollama API error (500)');
    });
  });
});
