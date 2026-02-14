import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';
import { createPaperService } from '@/lib/paper-service';
import { createNotePaperLinkService } from '@/lib/note-paper-link';
import { createSaveToNoteService, type SaveToNoteService } from '@/lib/save-to-note-service';
import type { Paper } from '@/types';

// Mock summarize-service
vi.mock('@/lib/summarize-service', () => ({
  summarizePaper: vi.fn(),
  summaryToMarkdown: vi.fn(),
}));

import { summarizePaper as mockSummarizePaper, summaryToMarkdown as mockSummaryToMarkdown } from '@/lib/summarize-service';

let db: Database.Database;
let service: SaveToNoteService;

const samplePaper: Omit<Paper, 'id'> = {
  externalId: '2301.00001',
  source: 'arxiv',
  title: 'Deep Learning for Climate Prediction',
  authors: ['Alice Smith', 'Bob Jones'],
  abstract: 'This paper presents a novel deep learning approach for climate prediction...',
  year: 2024,
  url: 'https://arxiv.org/abs/2301.00001',
};

beforeEach(() => {
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  runMigrations(db);

  const noteService = createNoteService(db);
  const paperService = createPaperService(db);
  const linkService = createNotePaperLinkService(db);

  service = createSaveToNoteService(db, noteService, paperService, linkService);

  vi.mocked(mockSummarizePaper).mockReset();
  vi.mocked(mockSummaryToMarkdown).mockReset();
});

afterEach(() => {
  db.close();
});

describe('SaveToNoteService', () => {
  describe('saveToNote - new note', () => {
    it('should create a new note with paper metadata when summarize=false', async () => {
      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: false,
      });

      expect(result.note).toBeDefined();
      expect(result.note.title).toContain('Deep Learning for Climate Prediction');
      expect(result.note.content).toContain('Deep Learning for Climate Prediction');
      expect(result.note.content).toContain('Alice Smith, Bob Jones');
      expect(result.note.content).toContain('2024');
      expect(result.note.content).toContain('https://arxiv.org/abs/2301.00001');
      expect(result.paper).toBeDefined();
      expect(result.paper.id).toBeDefined();
      expect(result.summary).toBeUndefined();
    });

    it('should create a new note with summary when summarize=true', async () => {
      vi.mocked(mockSummarizePaper).mockResolvedValueOnce({
        paperId: 'paper-1',
        summary: 'A novel DL approach for climate.',
        keyFindings: ['Finding 1', 'Finding 2'],
        relevance: 'Highly relevant.',
        generatedAt: '2024-01-01T00:00:00Z',
      });

      vi.mocked(mockSummaryToMarkdown).mockReturnValueOnce(
        '## 📄 Deep Learning for Climate Prediction\n**Summary**: A novel DL approach.\n'
      );

      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: true,
      });

      expect(result.note.content).toContain('Deep Learning for Climate Prediction');
      expect(result.summary).toBeDefined();
      expect(result.summary!.summary).toBe('A novel DL approach for climate.');
    });

    it('should save paper to DB and link to note', async () => {
      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: false,
      });

      expect(result.paper.id).toBeDefined();
      expect(result.note.paperIds).toContain(result.paper.id);
    });
  });

  describe('saveToNote - existing note', () => {
    it('should append to existing note content', async () => {
      const noteService = createNoteService(db);
      const existingNote = noteService.createNote({
        title: 'My Research',
        content: 'Initial content',
      });

      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        noteId: existingNote.id,
        summarize: false,
      });

      expect(result.note.id).toBe(existingNote.id);
      expect(result.note.content).toContain('Initial content');
      expect(result.note.content).toContain('Deep Learning for Climate Prediction');
    });

    it('should return 404 error for non-existent noteId', async () => {
      await expect(
        service.saveToNote({
          paper: { id: '', ...samplePaper } as Paper,
          noteId: 'non-existent-id',
          summarize: false,
        })
      ).rejects.toThrow('Note not found');
    });

    it('should link paper to existing note', async () => {
      const noteService = createNoteService(db);
      const existingNote = noteService.createNote({
        title: 'My Research',
        content: '',
      });

      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        noteId: existingNote.id,
        summarize: false,
      });

      expect(result.note.paperIds).toContain(result.paper.id);
    });
  });

  describe('summarize=true/false', () => {
    it('should use basic metadata format when summarize=false', async () => {
      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: false,
      });

      // Should contain basic format with blockquote abstract
      expect(result.note.content).toContain('>');
      expect(result.note.content).toContain('[Link]');
    });

    it('should use LLM summary when summarize=true', async () => {
      vi.mocked(mockSummarizePaper).mockResolvedValueOnce({
        paperId: 'paper-1',
        summary: 'LLM generated summary.',
        keyFindings: ['Key 1'],
        relevance: 'Very relevant.',
        generatedAt: '2024-01-01T00:00:00Z',
      });

      vi.mocked(mockSummaryToMarkdown).mockReturnValueOnce(
        '## 📄 Title\nLLM markdown content\n'
      );

      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: true,
      });

      expect(mockSummarizePaper).toHaveBeenCalledOnce();
      expect(result.summary).toBeDefined();
    });
  });

  describe('LLM failure fallback', () => {
    it('should fallback to basic metadata when LLM fails', async () => {
      vi.mocked(mockSummarizePaper).mockRejectedValueOnce(
        new Error('Ollama server is not reachable')
      );

      const result = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: true,
      });

      // Should still succeed with basic metadata
      expect(result.note.content).toContain('Deep Learning for Climate Prediction');
      expect(result.summary).toBeUndefined();
    });
  });

  describe('duplicate paper handling', () => {
    it('should not create duplicate paper in DB', async () => {
      // Save same paper twice
      await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        summarize: false,
      });

      const noteService = createNoteService(db);
      const note2 = noteService.createNote({ title: 'Second Note' });

      const result2 = await service.saveToNote({
        paper: { id: '', ...samplePaper } as Paper,
        noteId: note2.id,
        summarize: false,
      });

      // Paper should be the same (deduped by externalId+source)
      const paperService = createPaperService(db);
      const { papers } = paperService.listPapers();
      expect(papers).toHaveLength(1);
      expect(result2.paper.id).toBe(papers[0].id);
    });
  });

  describe('edge cases', () => {
    it('should handle paper with no abstract', async () => {
      const paperNoAbstract = {
        ...samplePaper,
        abstract: '',
      };

      const result = await service.saveToNote({
        paper: { id: '', ...paperNoAbstract } as Paper,
        summarize: false,
      });

      expect(result.note).toBeDefined();
      expect(result.note.content).toContain('Deep Learning for Climate Prediction');
    });

    it('should truncate long abstract in basic format to 500 chars', async () => {
      const longAbstract = 'a'.repeat(1000);
      const paperLongAbstract = { ...samplePaper, abstract: longAbstract };

      const result = await service.saveToNote({
        paper: { id: '', ...paperLongAbstract } as Paper,
        summarize: false,
      });

      // Abstract in content should be truncated
      const abstractMatch = result.note.content.match(/> (.+)/);
      expect(abstractMatch).toBeDefined();
      expect(abstractMatch![1].length).toBeLessThanOrEqual(503); // 500 + "..."
    });
  });
});
