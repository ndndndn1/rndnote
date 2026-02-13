import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { createDb, runMigrations } from '@/lib/db';
import { handleAgentCommand } from '@/lib/agent-api';
import { createNoteService } from '@/lib/note-service';

// Mock fetch for paper search
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('Agent API', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);
    mockFetch.mockReset();
  });

  afterEach(() => {
    db.close();
  });

  describe('search_papers command', () => {
    it('should search papers via agent API', async () => {
      const arxivXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">
  <opensearch:totalResults>1</opensearch:totalResults>
  <entry>
    <id>http://arxiv.org/abs/1706.03762v5</id>
    <title>Attention</title>
    <summary>Abstract</summary>
    <published>2017-06-12T00:00:00Z</published>
    <author><name>Vaswani</name></author>
    <link href="http://arxiv.org/abs/1706.03762v5" rel="alternate" type="text/html"/>
  </entry>
</feed>`;
      mockFetch.mockResolvedValue({
        ok: true,
        text: async () => arxivXml,
        json: async () => ({ total: 0, data: [] }),
      });

      const result = await handleAgentCommand(db, {
        command: 'search_papers',
        params: { query: 'attention', source: 'arxiv' },
      });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should return error for missing query', async () => {
      const result = await handleAgentCommand(db, {
        command: 'search_papers',
        params: {},
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain('query');
    });
  });

  describe('get_note command', () => {
    it('should get a note by id', async () => {
      const noteService = createNoteService(db);
      const note = noteService.createNote({ title: 'Agent Note' });

      const result = await handleAgentCommand(db, {
        command: 'get_note',
        params: { noteId: note.id },
      });
      expect(result.success).toBe(true);
      expect(result.data!.title).toBe('Agent Note');
    });

    it('should return error for non-existent note', async () => {
      const result = await handleAgentCommand(db, {
        command: 'get_note',
        params: { noteId: 'non-existent' },
      });
      expect(result.success).toBe(false);
    });

    it('should return error for missing noteId', async () => {
      const result = await handleAgentCommand(db, {
        command: 'get_note',
        params: {},
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain('noteId');
    });
  });

  describe('list_notes command', () => {
    it('should list notes', async () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'Note 1' });
      noteService.createNote({ title: 'Note 2' });

      const result = await handleAgentCommand(db, {
        command: 'list_notes',
        params: {},
      });
      expect(result.success).toBe(true);
      expect(result.data!.notes).toHaveLength(2);
    });

    it('should filter by tag', async () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'NLP Note', tags: ['nlp'] });
      noteService.createNote({ title: 'CV Note', tags: ['cv'] });

      const result = await handleAgentCommand(db, {
        command: 'list_notes',
        params: { tag: 'nlp' },
      });
      expect(result.success).toBe(true);
      expect(result.data!.notes).toHaveLength(1);
    });
  });

  describe('propose_action command', () => {
    it('should create a pending action', async () => {
      const result = await handleAgentCommand(db, {
        command: 'propose_action',
        params: {
          type: 'create_note',
          description: 'Create a note about transformers',
          payload: { title: 'Transformers' },
        },
      });
      expect(result.success).toBe(true);
      expect(result.data!.status).toBe('pending');
      expect(result.data!.type).toBe('create_note');
    });

    it('should return error for missing type', async () => {
      const result = await handleAgentCommand(db, {
        command: 'propose_action',
        params: { description: 'Test' },
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain('type');
    });
  });

  describe('get_actions command', () => {
    it('should list actions', async () => {
      await handleAgentCommand(db, {
        command: 'propose_action',
        params: {
          type: 'create_note',
          description: 'Test',
          payload: { title: 'X' },
        },
      });

      const result = await handleAgentCommand(db, {
        command: 'get_actions',
        params: {},
      });
      expect(result.success).toBe(true);
      expect(result.data!.actions).toHaveLength(1);
    });

    it('should filter by status', async () => {
      await handleAgentCommand(db, {
        command: 'propose_action',
        params: {
          type: 'create_note',
          description: 'Test',
          payload: { title: 'X' },
        },
      });

      const result = await handleAgentCommand(db, {
        command: 'get_actions',
        params: { status: 'approved' },
      });
      expect(result.success).toBe(true);
      expect(result.data!.actions).toHaveLength(0);
    });
  });

  describe('unknown command', () => {
    it('should return error with available commands', async () => {
      const result = await handleAgentCommand(db, {
        command: 'unknown_cmd' as never,
        params: {},
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain('Unknown command');
      expect(result.error).toContain('search_papers');
    });
  });
});
