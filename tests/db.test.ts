import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import {
  createDb,
  runMigrations,
  toCamelCase,
  toSnakeCase,
  rowToNote,
  rowToPaper,
  rowToAgentAction,
  noteToRow,
  paperToRow,
  agentActionToRow,
} from '@/lib/db';
import type { Note, Paper, AgentAction } from '@/types';

describe('Database Setup & Migrations', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('createDb()', () => {
    it('should return a SQLite database instance', () => {
      const testDb = createDb(':memory:');
      expect(testDb).toBeDefined();
      expect(testDb.open).toBe(true);
      testDb.close();
    });
  });

  describe('runMigrations()', () => {
    it('should create notes table', () => {
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='notes'")
        .all();
      expect(tables).toHaveLength(1);
    });

    it('should create papers table', () => {
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='papers'")
        .all();
      expect(tables).toHaveLength(1);
    });

    it('should create agent_actions table', () => {
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='agent_actions'")
        .all();
      expect(tables).toHaveLength(1);
    });

    it('should be idempotent (re-run without error)', () => {
      expect(() => runMigrations(db)).not.toThrow();
      expect(() => runMigrations(db)).not.toThrow();
    });

    it('should enforce source CHECK constraint on papers', () => {
      expect(() =>
        db.prepare(
          "INSERT INTO papers (id, external_id, source, title, authors, abstract, year, url) VALUES ('1', 'ext1', 'google', 'Test', '[]', '', 2024, 'http://test.com')"
        ).run()
      ).toThrow();
    });
  });

  describe('snake_case ↔ camelCase conversion', () => {
    it('toCamelCase should convert snake_case keys', () => {
      expect(toCamelCase('created_at')).toBe('createdAt');
      expect(toCamelCase('paper_ids')).toBe('paperIds');
      expect(toCamelCase('pdf_url')).toBe('pdfUrl');
    });

    it('toCamelCase should leave camelCase unchanged', () => {
      expect(toCamelCase('title')).toBe('title');
      expect(toCamelCase('id')).toBe('id');
    });

    it('toSnakeCase should convert camelCase keys', () => {
      expect(toSnakeCase('createdAt')).toBe('created_at');
      expect(toSnakeCase('paperIds')).toBe('paper_ids');
      expect(toSnakeCase('pdfUrl')).toBe('pdf_url');
    });

    it('toSnakeCase should leave snake_case unchanged', () => {
      expect(toSnakeCase('title')).toBe('title');
      expect(toSnakeCase('id')).toBe('id');
    });
  });

  describe('Row ↔ Model conversion (Note)', () => {
    const sampleNote: Note = {
      id: 'note-1',
      title: 'Test Note',
      content: '# Hello',
      tags: ['test', 'sample'],
      paperIds: ['paper-1'],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };

    it('noteToRow should serialize arrays to JSON', () => {
      const row = noteToRow(sampleNote);
      expect(row.id).toBe('note-1');
      expect(row.tags).toBe('["test","sample"]');
      expect(row.paper_ids).toBe('["paper-1"]');
      expect(row.created_at).toBe('2026-01-01T00:00:00Z');
    });

    it('rowToNote should deserialize JSON arrays', () => {
      const row = noteToRow(sampleNote);
      const note = rowToNote(row);
      expect(note).toEqual(sampleNote);
    });

    it('should round-trip through DB insert and select', () => {
      const row = noteToRow(sampleNote);
      db.prepare(
        'INSERT INTO notes (id, title, content, tags, paper_ids, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(row.id, row.title, row.content, row.tags, row.paper_ids, row.created_at, row.updated_at);

      const dbRow = db.prepare('SELECT * FROM notes WHERE id = ?').get('note-1') as Record<string, unknown>;
      const note = rowToNote(dbRow);
      expect(note).toEqual(sampleNote);
    });
  });

  describe('Row ↔ Model conversion (Paper)', () => {
    const samplePaper: Paper = {
      id: 'paper-1',
      externalId: '2106.09685',
      source: 'arxiv',
      title: 'Test Paper',
      authors: ['Author A', 'Author B'],
      abstract: 'Abstract text',
      year: 2021,
      url: 'https://arxiv.org/abs/2106.09685',
    };

    it('paperToRow should serialize authors to JSON', () => {
      const row = paperToRow(samplePaper);
      expect(row.authors).toBe('["Author A","Author B"]');
      expect(row.external_id).toBe('2106.09685');
    });

    it('rowToPaper should deserialize JSON authors', () => {
      const row = paperToRow(samplePaper);
      const paper = rowToPaper(row);
      expect(paper).toEqual(samplePaper);
    });

    it('should handle optional fields (doi, pdfUrl)', () => {
      const paperWithOptional: Paper = {
        ...samplePaper,
        doi: '10.1234/test',
        pdfUrl: 'https://arxiv.org/pdf/2106.09685',
      };
      const row = paperToRow(paperWithOptional);
      const paper = rowToPaper(row);
      expect(paper).toEqual(paperWithOptional);
    });

    it('should round-trip through DB', () => {
      const row = paperToRow(samplePaper);
      db.prepare(
        'INSERT INTO papers (id, external_id, source, title, authors, abstract, year, doi, url, pdf_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(row.id, row.external_id, row.source, row.title, row.authors, row.abstract, row.year, row.doi ?? null, row.url, row.pdf_url ?? null);

      const dbRow = db.prepare('SELECT * FROM papers WHERE id = ?').get('paper-1') as Record<string, unknown>;
      const paper = rowToPaper(dbRow);
      expect(paper).toEqual(samplePaper);
    });
  });

  describe('Row ↔ Model conversion (AgentAction)', () => {
    const sampleAction: AgentAction = {
      id: 'action-1',
      type: 'create_note',
      status: 'pending',
      description: 'Create a test note',
      payload: { title: 'Test' },
      createdAt: '2026-01-01T00:00:00Z',
    };

    it('agentActionToRow should serialize payload to JSON', () => {
      const row = agentActionToRow(sampleAction);
      expect(row.payload).toBe('{"title":"Test"}');
      expect(row.created_at).toBe('2026-01-01T00:00:00Z');
    });

    it('rowToAgentAction should deserialize JSON payload', () => {
      const row = agentActionToRow(sampleAction);
      const action = rowToAgentAction(row);
      expect(action).toEqual(sampleAction);
    });

    it('should handle optional result and resolvedAt', () => {
      const actionWithResult: AgentAction = {
        ...sampleAction,
        status: 'executed',
        result: { noteId: 'abc' },
        resolvedAt: '2026-01-01T01:00:00Z',
      };
      const row = agentActionToRow(actionWithResult);
      const action = rowToAgentAction(row);
      expect(action).toEqual(actionWithResult);
    });

    it('should round-trip through DB', () => {
      const row = agentActionToRow(sampleAction);
      db.prepare(
        'INSERT INTO agent_actions (id, type, status, description, payload, result, created_at, resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(row.id, row.type, row.status, row.description, row.payload, row.result ?? null, row.created_at, row.resolved_at ?? null);

      const dbRow = db.prepare('SELECT * FROM agent_actions WHERE id = ?').get('action-1') as Record<string, unknown>;
      const action = rowToAgentAction(dbRow);
      expect(action).toEqual(sampleAction);
    });
  });
});
