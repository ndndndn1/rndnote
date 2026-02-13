import type Database from 'better-sqlite3';
import type { Note, Paper } from '@/types';
import { rowToNote, rowToPaper } from './db';

export interface NotePaperLinkService {
  linkPaperToNote(noteId: string, paperId: string): Note;
  unlinkPaperFromNote(noteId: string, paperId: string): Note;
  getLinkedPapers(noteId: string): Paper[];
  getNotesForPaper(paperId: string): Note[];
}

export function createNotePaperLinkService(
  db: Database.Database
): NotePaperLinkService {
  const getNoteStmt = db.prepare('SELECT * FROM notes WHERE id = ?');
  const getPaperStmt = db.prepare('SELECT * FROM papers WHERE id = ?');

  function getNote(noteId: string): Note {
    const row = getNoteStmt.get(noteId) as Record<string, unknown> | undefined;
    if (!row) throw new Error(`Note not found: ${noteId}`);
    return rowToNote(row);
  }

  function assertPaperExists(paperId: string): void {
    const row = getPaperStmt.get(paperId);
    if (!row) throw new Error(`Paper not found: ${paperId}`);
  }

  return {
    linkPaperToNote(noteId, paperId) {
      const note = getNote(noteId);
      assertPaperExists(paperId);

      if (note.paperIds.includes(paperId)) {
        return note;
      }

      const updatedPaperIds = [...note.paperIds, paperId];
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE notes SET paper_ids = ?, updated_at = ? WHERE id = ?'
      ).run(JSON.stringify(updatedPaperIds), now, noteId);

      return { ...note, paperIds: updatedPaperIds, updatedAt: now };
    },

    unlinkPaperFromNote(noteId, paperId) {
      const note = getNote(noteId);

      if (!note.paperIds.includes(paperId)) {
        return note;
      }

      const updatedPaperIds = note.paperIds.filter((id) => id !== paperId);
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE notes SET paper_ids = ?, updated_at = ? WHERE id = ?'
      ).run(JSON.stringify(updatedPaperIds), now, noteId);

      return { ...note, paperIds: updatedPaperIds, updatedAt: now };
    },

    getLinkedPapers(noteId) {
      const note = getNote(noteId);
      if (note.paperIds.length === 0) return [];

      const placeholders = note.paperIds.map(() => '?').join(',');
      const rows = db
        .prepare(`SELECT * FROM papers WHERE id IN (${placeholders})`)
        .all(...note.paperIds) as Record<string, unknown>[];

      return rows.map(rowToPaper);
    },

    getNotesForPaper(paperId) {
      // Search all notes for this paperId in their paper_ids JSON array
      const rows = db
        .prepare('SELECT * FROM notes WHERE paper_ids LIKE ?')
        .all(`%"${paperId}"%`) as Record<string, unknown>[];

      return rows.map(rowToNote);
    },
  };
}
