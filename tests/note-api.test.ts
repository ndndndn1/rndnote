import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createDb, runMigrations } from '@/lib/db';
import {
  createNoteService,
  type NoteService,
} from '@/lib/note-service';
import type { Note } from '@/types';

describe('Note CRUD', () => {
  let db: Database.Database;
  let service: NoteService;

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);
    service = createNoteService(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('createNote', () => {
    it('should create a note with required fields', () => {
      const note = service.createNote({ title: 'Test Note' });
      expect(note.id).toBeTruthy();
      expect(note.title).toBe('Test Note');
      expect(note.content).toBe('');
      expect(note.tags).toEqual([]);
      expect(note.paperIds).toEqual([]);
      expect(note.createdAt).toBeTruthy();
      expect(note.updatedAt).toBeTruthy();
    });

    it('should create a note with all fields', () => {
      const note = service.createNote({
        title: 'Full Note',
        content: '# Hello',
        tags: ['test', 'sample'],
      });
      expect(note.title).toBe('Full Note');
      expect(note.content).toBe('# Hello');
      expect(note.tags).toEqual(['test', 'sample']);
    });

    it('should reject empty title', () => {
      expect(() => service.createNote({ title: '' })).toThrow();
    });
  });

  describe('getNote', () => {
    it('should return a note by id', () => {
      const created = service.createNote({ title: 'Test' });
      const found = service.getNote(created.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
      expect(found!.title).toBe('Test');
    });

    it('should return null for non-existent id', () => {
      const found = service.getNote('non-existent-id');
      expect(found).toBeNull();
    });
  });

  describe('listNotes', () => {
    beforeEach(() => {
      service.createNote({ title: 'Note A', tags: ['nlp'], content: 'about transformers' });
      service.createNote({ title: 'Note B', tags: ['cv'], content: 'about images' });
      service.createNote({ title: 'Note C', tags: ['nlp', 'cv'], content: 'multimodal' });
    });

    it('should return all notes with default pagination', () => {
      const { notes, total } = service.listNotes();
      expect(total).toBe(3);
      expect(notes).toHaveLength(3);
    });

    it('should paginate correctly', () => {
      const page1 = service.listNotes({ page: 1, pageSize: 2 });
      expect(page1.notes).toHaveLength(2);
      expect(page1.total).toBe(3);

      const page2 = service.listNotes({ page: 2, pageSize: 2 });
      expect(page2.notes).toHaveLength(1);
    });

    it('should filter by tag', () => {
      const { notes, total } = service.listNotes({ tag: 'nlp' });
      expect(total).toBe(2);
      expect(notes.every((n: Note) => n.tags.includes('nlp'))).toBe(true);
    });

    it('should search in title and content', () => {
      const { notes } = service.listNotes({ search: 'transformers' });
      expect(notes).toHaveLength(1);
      expect(notes[0].title).toBe('Note A');
    });

    it('should search case-insensitively', () => {
      const { notes } = service.listNotes({ search: 'MULTIMODAL' });
      expect(notes).toHaveLength(1);
      expect(notes[0].title).toBe('Note C');
    });

    it('should return empty for no matches', () => {
      const { notes, total } = service.listNotes({ search: 'quantum' });
      expect(notes).toHaveLength(0);
      expect(total).toBe(0);
    });
  });

  describe('updateNote', () => {
    it('should update title', () => {
      const note = service.createNote({ title: 'Original' });
      const updated = service.updateNote(note.id, { title: 'Updated' });
      expect(updated.title).toBe('Updated');
      expect(updated.id).toBe(note.id);
    });

    it('should update content', () => {
      const note = service.createNote({ title: 'Test' });
      const updated = service.updateNote(note.id, { content: '# New Content' });
      expect(updated.content).toBe('# New Content');
    });

    it('should update tags', () => {
      const note = service.createNote({ title: 'Test' });
      const updated = service.updateNote(note.id, { tags: ['new-tag'] });
      expect(updated.tags).toEqual(['new-tag']);
    });

    it('should update updatedAt timestamp', async () => {
      const note = service.createNote({ title: 'Test' });
      // Wait a small amount to ensure different timestamp
      await new Promise((r) => setTimeout(r, 10));
      const updated = service.updateNote(note.id, { title: 'Changed' });
      expect(updated.updatedAt).not.toBe(note.updatedAt);
    });

    it('should throw for non-existent id', () => {
      expect(() =>
        service.updateNote('non-existent', { title: 'X' })
      ).toThrow();
    });
  });

  describe('deleteNote', () => {
    it('should delete an existing note', () => {
      const note = service.createNote({ title: 'To Delete' });
      const result = service.deleteNote(note.id);
      expect(result).toBe(true);
      expect(service.getNote(note.id)).toBeNull();
    });

    it('should return false for non-existent id', () => {
      const result = service.deleteNote('non-existent');
      expect(result).toBe(false);
    });
  });
});
