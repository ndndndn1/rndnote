import type { ChatMessage, ChatRequest, ChatResponse, OllamaConfig } from '@/types';
import { DEFAULT_OLLAMA_CONFIG } from '@/types';

function getConfig(override?: Partial<OllamaConfig>): OllamaConfig {
  return {
    ...DEFAULT_OLLAMA_CONFIG,
    ...override,
  };
}

function handleFetchError(error: unknown): never {
  if (error instanceof DOMException && error.name === 'AbortError') {
    throw new Error('Request timed out');
  }
  if (error instanceof TypeError) {
    throw new Error('Ollama server is not reachable. Is Ollama running?');
  }
  throw error;
}

async function handleResponseError(response: Response): Promise<never> {
  const body = await response.text().catch(() => '');
  throw new Error(`Ollama API error (${response.status}): ${body}`);
}

export async function chat(
  messages: ChatMessage[],
  config?: Partial<OllamaConfig>
): Promise<ChatResponse> {
  if (messages.length === 0) {
    throw new Error('Messages array cannot be empty');
  }

  const cfg = getConfig(config);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), cfg.timeout);

  const request: ChatRequest = {
    model: cfg.model,
    messages,
    stream: false,
  };

  try {
    const response = await fetch(`${cfg.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    });

    if (!response.ok) {
      await handleResponseError(response);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Ollama API error')) {
      throw error;
    }
    handleFetchError(error);
  } finally {
    clearTimeout(timeoutId);
  }
}

export function chatStream(
  messages: ChatMessage[],
  config?: Partial<OllamaConfig>
): ReadableStream<string> {
  if (messages.length === 0) {
    throw new Error('Messages array cannot be empty');
  }

  const cfg = getConfig(config);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), cfg.timeout);

  const request: ChatRequest = {
    model: cfg.model,
    messages,
    stream: true,
  };

  return new ReadableStream<string>({
    async start(streamController) {
      try {
        const response = await fetch(`${cfg.baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = await response.text().catch(() => '');
          streamController.error(new Error(`Ollama API error (${response.status}): ${body}`));
          return;
        }

        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.trim() === '') continue;
            try {
              const parsed: ChatResponse = JSON.parse(line);
              if (parsed.message?.content) {
                streamController.enqueue(parsed.message.content);
              }
            } catch {
              // Skip unparseable lines
            }
          }
        }

        // Process remaining buffer
        if (buffer.trim()) {
          try {
            const parsed: ChatResponse = JSON.parse(buffer);
            if (parsed.message?.content) {
              streamController.enqueue(parsed.message.content);
            }
          } catch {
            // Skip unparseable remaining data
          }
        }

        streamController.close();
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          streamController.error(new Error('Request timed out'));
        } else if (error instanceof TypeError) {
          streamController.error(new Error('Ollama server is not reachable. Is Ollama running?'));
        } else {
          streamController.error(error);
        }
      } finally {
        clearTimeout(timeoutId);
      }
    },
    cancel() {
      controller.abort();
      clearTimeout(timeoutId);
    },
  });
}

export async function checkHealth(config?: Partial<OllamaConfig>): Promise<boolean> {
  const cfg = getConfig(config);
  try {
    const response = await fetch(`${cfg.baseUrl}/`, {
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function listModels(config?: Partial<OllamaConfig>): Promise<string[]> {
  const cfg = getConfig(config);
  try {
    const response = await fetch(`${cfg.baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      await handleResponseError(response);
    }

    const data = await response.json();
    return (data.models || []).map((m: { name: string }) => m.name);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Ollama API error')) {
      throw error;
    }
    handleFetchError(error);
  }
}
