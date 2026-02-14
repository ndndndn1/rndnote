import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Paper } from '@/types';

// Mock ollama-client
vi.mock('@/lib/ollama-client', () => ({
  chat: vi.fn(),
}));

import { chat as mockChat } from '@/lib/ollama-client';

let summarizePaper: typeof import('@/lib/summarize-service').summarizePaper;
let summarizePapers: typeof import('@/lib/summarize-service').summarizePapers;
let summaryToMarkdown: typeof import('@/lib/summarize-service').summaryToMarkdown;

const samplePaper: Paper = {
  id: 'paper-1',
  externalId: '2301.00001',
  source: 'arxiv',
  title: 'Deep Learning for Climate Prediction',
  authors: ['Alice Smith', 'Bob Jones'],
  abstract: 'This paper presents a novel deep learning approach for climate prediction...',
  year: 2024,
  url: 'https://arxiv.org/abs/2301.00001',
};

beforeEach(async () => {
  vi.mocked(mockChat).mockReset();
  const mod = await import('@/lib/summarize-service');
  summarizePaper = mod.summarizePaper;
  summarizePapers = mod.summarizePapers;
  summaryToMarkdown = mod.summaryToMarkdown;
});

describe('summarize-service', () => {
  describe('summarizePaper', () => {
    it('should return structured PaperSummary when LLM returns valid JSON', async () => {
      const llmResponse = JSON.stringify({
        summary: 'This paper introduces a novel DL approach for climate.',
        keyFindings: ['Finding 1', 'Finding 2'],
        relevance: 'Highly relevant to weather modeling research.',
      });

      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: llmResponse },
        done: true,
      });

      const result = await summarizePaper(samplePaper);

      expect(result.paperId).toBe('paper-1');
      expect(result.summary).toBe('This paper introduces a novel DL approach for climate.');
      expect(result.keyFindings).toEqual(['Finding 1', 'Finding 2']);
      expect(result.relevance).toBe('Highly relevant to weather modeling research.');
      expect(result.generatedAt).toBeDefined();
    });

    it('should send correct prompt to LLM', async () => {
      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: {
          role: 'assistant',
          content: JSON.stringify({
            summary: 'test',
            keyFindings: [],
            relevance: 'test',
          }),
        },
        done: true,
      });

      await summarizePaper(samplePaper);

      const callMessages = vi.mocked(mockChat).mock.calls[0][0];
      expect(callMessages).toHaveLength(1);
      expect(callMessages[0].role).toBe('user');
      expect(callMessages[0].content).toContain('Deep Learning for Climate Prediction');
      expect(callMessages[0].content).toContain('Alice Smith, Bob Jones');
      expect(callMessages[0].content).toContain('novel deep learning approach');
    });

    it('should gracefully handle non-JSON LLM response', async () => {
      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: 'This is a free-form text response that is not JSON.' },
        done: true,
      });

      const result = await summarizePaper(samplePaper);

      expect(result.paperId).toBe('paper-1');
      expect(result.summary).toBe('This is a free-form text response that is not JSON.');
      expect(result.keyFindings).toEqual([]);
      expect(result.relevance).toBe('');
    });

    it('should handle JSON with extra text around it', async () => {
      const response = `Here is the summary:\n${JSON.stringify({
        summary: 'Summary text',
        keyFindings: ['F1'],
        relevance: 'Relevant',
      })}\nDone.`;

      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: { role: 'assistant', content: response },
        done: true,
      });

      const result = await summarizePaper(samplePaper);
      expect(result.summary).toBe('Summary text');
      expect(result.keyFindings).toEqual(['F1']);
    });

    it('should handle empty abstract by using title only', async () => {
      const paperNoAbstract = { ...samplePaper, abstract: '' };

      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: {
          role: 'assistant',
          content: JSON.stringify({
            summary: 'Based on the title...',
            keyFindings: [],
            relevance: 'Unknown',
          }),
        },
        done: true,
      });

      const result = await summarizePaper(paperNoAbstract);
      expect(result.summary).toBe('Based on the title...');

      const prompt = vi.mocked(mockChat).mock.calls[0][0][0].content;
      expect(prompt).toContain('Deep Learning for Climate Prediction');
    });

    it('should truncate very long abstracts to 2000 chars', async () => {
      const longAbstract = 'a'.repeat(5000);
      const paperLongAbstract = { ...samplePaper, abstract: longAbstract };

      vi.mocked(mockChat).mockResolvedValueOnce({
        model: 'llama3.2',
        message: {
          role: 'assistant',
          content: JSON.stringify({
            summary: 'summary',
            keyFindings: [],
            relevance: 'rel',
          }),
        },
        done: true,
      });

      await summarizePaper(paperLongAbstract);

      const prompt = vi.mocked(mockChat).mock.calls[0][0][0].content;
      // Abstract in prompt should be truncated
      expect(prompt.length).toBeLessThan(5000);
    });

    it('should throw error when Ollama server is down', async () => {
      vi.mocked(mockChat).mockRejectedValueOnce(
        new Error('Ollama server is not reachable')
      );

      await expect(summarizePaper(samplePaper)).rejects.toThrow(
        'Ollama server is not reachable'
      );
    });

    it('should throw error on timeout', async () => {
      vi.mocked(mockChat).mockRejectedValueOnce(new Error('Request timed out'));

      await expect(summarizePaper(samplePaper)).rejects.toThrow('Request timed out');
    });
  });

  describe('summarizePapers', () => {
    it('should summarize multiple papers', async () => {
      const paper2: Paper = {
        ...samplePaper,
        id: 'paper-2',
        title: 'Second Paper',
      };

      vi.mocked(mockChat)
        .mockResolvedValueOnce({
          model: 'llama3.2',
          message: {
            role: 'assistant',
            content: JSON.stringify({
              summary: 'First summary',
              keyFindings: ['F1'],
              relevance: 'R1',
            }),
          },
          done: true,
        })
        .mockResolvedValueOnce({
          model: 'llama3.2',
          message: {
            role: 'assistant',
            content: JSON.stringify({
              summary: 'Second summary',
              keyFindings: ['F2'],
              relevance: 'R2',
            }),
          },
          done: true,
        });

      const results = await summarizePapers([samplePaper, paper2]);

      expect(results).toHaveLength(2);
      expect(results[0].paperId).toBe('paper-1');
      expect(results[0].summary).toBe('First summary');
      expect(results[1].paperId).toBe('paper-2');
      expect(results[1].summary).toBe('Second summary');
    });

    it('should return empty array for empty input', async () => {
      const results = await summarizePapers([]);
      expect(results).toEqual([]);
    });
  });

  describe('summaryToMarkdown', () => {
    it('should generate correct markdown format', () => {
      const summary = {
        paperId: 'paper-1',
        summary: 'This paper introduces a novel approach.',
        keyFindings: ['Finding A', 'Finding B'],
        relevance: 'Highly relevant.',
        generatedAt: '2024-01-01T00:00:00Z',
      };

      const md = summaryToMarkdown(summary, samplePaper);

      expect(md).toContain('## 📄 Deep Learning for Climate Prediction');
      expect(md).toContain('**Authors**: Alice Smith, Bob Jones');
      expect(md).toContain('**Year**: 2024');
      expect(md).toContain('### Summary');
      expect(md).toContain('This paper introduces a novel approach.');
      expect(md).toContain('### Key Findings');
      expect(md).toContain('- Finding A');
      expect(md).toContain('- Finding B');
      expect(md).toContain('### Relevance');
      expect(md).toContain('Highly relevant.');
      expect(md).toContain('[Link](https://arxiv.org/abs/2301.00001)');
    });

    it('should handle empty keyFindings', () => {
      const summary = {
        paperId: 'paper-1',
        summary: 'A summary.',
        keyFindings: [],
        relevance: 'Some relevance.',
        generatedAt: '2024-01-01T00:00:00Z',
      };

      const md = summaryToMarkdown(summary, samplePaper);
      expect(md).not.toContain('### Key Findings');
    });

    it('should include source in header', () => {
      const summary = {
        paperId: 'paper-1',
        summary: 'Summary.',
        keyFindings: [],
        relevance: 'Rel.',
        generatedAt: '2024-01-01T00:00:00Z',
      };

      const md = summaryToMarkdown(summary, samplePaper);
      expect(md).toContain('**Source**: arxiv');
    });
  });
});
