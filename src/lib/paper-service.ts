import type Database from 'better-sqlite3';
import type { Paper } from '@/types';
import { paperToRow, rowToPaper } from './db';

export interface PaperService {
  savePaper(data: Omit<Paper, 'id'>): Paper;
  getPaper(id: string): Paper | null;
  listPapers(options?: { page?: number; pageSize?: number }): {
    papers: Paper[];
    total: number;
  };
}

export function createPaperService(db: Database.Database): PaperService {
  const findByExternalStmt = db.prepare(
    'SELECT * FROM papers WHERE external_id = ? AND source = ?'
  );
  const getStmt = db.prepare('SELECT * FROM papers WHERE id = ?');
  const insertStmt = db.prepare(
    'INSERT INTO papers (id, external_id, source, title, authors, abstract, year, doi, url, pdf_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );

  return {
    savePaper(data) {
      // Check for existing paper with same externalId+source
      const existing = findByExternalStmt.get(
        data.externalId,
        data.source
      ) as Record<string, unknown> | undefined;

      if (existing) {
        return rowToPaper(existing);
      }

      const paper: Paper = {
        id: crypto.randomUUID(),
        ...data,
      };

      const row = paperToRow(paper);
      insertStmt.run(
        row.id,
        row.external_id,
        row.source,
        row.title,
        row.authors,
        row.abstract,
        row.year,
        row.doi ?? null,
        row.url,
        row.pdf_url ?? null
      );

      return paper;
    },

    getPaper(id) {
      const row = getStmt.get(id) as Record<string, unknown> | undefined;
      if (!row) return null;
      return rowToPaper(row);
    },

    listPapers(options) {
      const page = options?.page ?? 1;
      const pageSize = options?.pageSize ?? 50;
      const offset = (page - 1) * pageSize;

      const countRow = db
        .prepare('SELECT COUNT(*) as count FROM papers')
        .get() as { count: number };
      const total = countRow.count;

      const rows = db
        .prepare('SELECT * FROM papers ORDER BY year DESC LIMIT ? OFFSET ?')
        .all(pageSize, offset) as Record<string, unknown>[];

      return {
        papers: rows.map(rowToPaper),
        total,
      };
    },
  };
}
