import type Database from 'better-sqlite3';
import type { Note } from '@/types';
import { noteToRow, rowToNote } from './db';

export interface NoteService {
  createNote(data: { title: string; content?: string; tags?: string[] }): Note;
  getNote(id: string): Note | null;
  listNotes(options?: {
    page?: number;
    pageSize?: number;
    tag?: string;
    search?: string;
  }): { notes: Note[]; total: number };
  updateNote(
    id: string,
    data: Partial<Pick<Note, 'title' | 'content' | 'tags'>>
  ): Note;
  deleteNote(id: string): boolean;
}

export function createNoteService(db: Database.Database): NoteService {
  const insertStmt = db.prepare(
    'INSERT INTO notes (id, title, content, tags, paper_ids, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const getStmt = db.prepare('SELECT * FROM notes WHERE id = ?');
  const deleteStmt = db.prepare('DELETE FROM notes WHERE id = ?');

  return {
    createNote(data) {
      if (!data.title || data.title.trim() === '') {
        throw new Error('Title is required');
      }

      const now = new Date().toISOString();
      const note: Note = {
        id: crypto.randomUUID(),
        title: data.title,
        content: data.content ?? '',
        tags: data.tags ?? [],
        paperIds: [],
        createdAt: now,
        updatedAt: now,
      };

      const row = noteToRow(note);
      insertStmt.run(
        row.id,
        row.title,
        row.content,
        row.tags,
        row.paper_ids,
        row.created_at,
        row.updated_at
      );

      return note;
    },

    getNote(id) {
      const row = getStmt.get(id) as Record<string, unknown> | undefined;
      if (!row) return null;
      return rowToNote(row);
    },

    listNotes(options) {
      const page = options?.page ?? 1;
      const pageSize = options?.pageSize ?? 50;
      const offset = (page - 1) * pageSize;

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (options?.tag) {
        conditions.push("tags LIKE ?");
        params.push(`%"${options.tag}"%`);
      }

      if (options?.search) {
        conditions.push("(title LIKE ? OR content LIKE ?)");
        const searchTerm = `%${options.search}%`;
        params.push(searchTerm, searchTerm);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const countRow = db
        .prepare(`SELECT COUNT(*) as count FROM notes ${where}`)
        .get(...params) as { count: number };
      const total = countRow.count;

      const rows = db
        .prepare(
          `SELECT * FROM notes ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
        .all(...params, pageSize, offset) as Record<string, unknown>[];

      return {
        notes: rows.map(rowToNote),
        total,
      };
    },

    updateNote(id, data) {
      const existing = getStmt.get(id) as Record<string, unknown> | undefined;
      if (!existing) {
        throw new Error(`Note not found: ${id}`);
      }

      const current = rowToNote(existing);
      const now = new Date().toISOString();

      const sets: string[] = ['updated_at = ?'];
      const params: unknown[] = [now];

      if (data.title !== undefined) {
        sets.push('title = ?');
        params.push(data.title);
      }
      if (data.content !== undefined) {
        sets.push('content = ?');
        params.push(data.content);
      }
      if (data.tags !== undefined) {
        sets.push('tags = ?');
        params.push(JSON.stringify(data.tags));
      }

      params.push(id);
      db.prepare(`UPDATE notes SET ${sets.join(', ')} WHERE id = ?`).run(
        ...params
      );

      return this.getNote(id)!;
    },

    deleteNote(id) {
      const result = deleteStmt.run(id);
      return result.changes > 0;
    },
  };
}
