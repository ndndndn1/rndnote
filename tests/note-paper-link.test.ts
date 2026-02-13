import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createDb, runMigrations } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';
import { createPaperService } from '@/lib/paper-service';
import { createNotePaperLinkService, type NotePaperLinkService } from '@/lib/note-paper-link';
import type { Note, Paper } from '@/types';

describe('Note-Paper Linking Service', () => {
  let db: Database.Database;
  let linkService: NotePaperLinkService;
  let note: Note;
  let paper: Paper;

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);

    const noteService = createNoteService(db);
    const paperService = createPaperService(db);
    linkService = createNotePaperLinkService(db);

    note = noteService.createNote({ title: 'Test Note', content: '# Hello' });
    paper = paperService.savePaper({
      externalId: '1706.03762',
      source: 'arxiv',
      title: 'Attention Is All You Need',
      authors: ['Vaswani, A.'],
      abstract: 'Abstract text',
      year: 2017,
      url: 'http://arxiv.org/abs/1706.03762',
    });
  });

  afterEach(() => {
    db.close();
  });

  describe('linkPaperToNote', () => {
    it('should link a paper to a note', () => {
      const updated = linkService.linkPaperToNote(note.id, paper.id);
      expect(updated.paperIds).toContain(paper.id);
    });

    it('should be idempotent (linking same paper twice)', () => {
      linkService.linkPaperToNote(note.id, paper.id);
      const updated = linkService.linkPaperToNote(note.id, paper.id);
      expect(updated.paperIds.filter((id: string) => id === paper.id)).toHaveLength(1);
    });

    it('should throw for non-existent noteId', () => {
      expect(() =>
        linkService.linkPaperToNote('non-existent', paper.id)
      ).toThrow();
    });

    it('should throw for non-existent paperId', () => {
      expect(() =>
        linkService.linkPaperToNote(note.id, 'non-existent')
      ).toThrow();
    });
  });

  describe('unlinkPaperFromNote', () => {
    it('should unlink a paper from a note', () => {
      linkService.linkPaperToNote(note.id, paper.id);
      const updated = linkService.unlinkPaperFromNote(note.id, paper.id);
      expect(updated.paperIds).not.toContain(paper.id);
    });

    it('should be idempotent (unlinking non-linked paper)', () => {
      const updated = linkService.unlinkPaperFromNote(note.id, paper.id);
      expect(updated.paperIds).toEqual([]);
    });

    it('should throw for non-existent noteId', () => {
      expect(() =>
        linkService.unlinkPaperFromNote('non-existent', paper.id)
      ).toThrow();
    });
  });

  describe('getLinkedPapers', () => {
    it('should return all linked papers for a note', () => {
      linkService.linkPaperToNote(note.id, paper.id);
      const papers = linkService.getLinkedPapers(note.id);
      expect(papers).toHaveLength(1);
      expect(papers[0].id).toBe(paper.id);
    });

    it('should return empty for note with no linked papers', () => {
      const papers = linkService.getLinkedPapers(note.id);
      expect(papers).toHaveLength(0);
    });

    it('should throw for non-existent noteId', () => {
      expect(() => linkService.getLinkedPapers('non-existent')).toThrow();
    });
  });

  describe('getNotesForPaper', () => {
    it('should return all notes linked to a paper', () => {
      linkService.linkPaperToNote(note.id, paper.id);
      const notes = linkService.getNotesForPaper(paper.id);
      expect(notes).toHaveLength(1);
      expect(notes[0].id).toBe(note.id);
    });

    it('should return empty for paper with no linked notes', () => {
      const notes = linkService.getNotesForPaper(paper.id);
      expect(notes).toHaveLength(0);
    });

    it('should return multiple linked notes', () => {
      const noteService = createNoteService(db);
      const note2 = noteService.createNote({ title: 'Note 2' });

      linkService.linkPaperToNote(note.id, paper.id);
      linkService.linkPaperToNote(note2.id, paper.id);

      const notes = linkService.getNotesForPaper(paper.id);
      expect(notes).toHaveLength(2);
    });
  });
});
