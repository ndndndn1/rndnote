import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Database from 'better-sqlite3';
import { createDb, runMigrations } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';
import { createPaperService } from '@/lib/paper-service';
import { createNotePaperLinkService } from '@/lib/note-paper-link';
import { createAgentActionService } from '@/lib/agent-action-service';
import { handleAgentCommand } from '@/lib/agent-api';
import type { Note, Paper } from '@/types';

// Mock fetch for paper search
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('E2E Integration Tests', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);
    mockFetch.mockReset();
  });

  afterEach(() => {
    db.close();
  });

  describe('Research Workflow', () => {
    it('should complete full workflow: search → create note → link paper', () => {
      // 1. Save a paper (simulating search result selection)
      const paperService = createPaperService(db);
      const paper = paperService.savePaper({
        externalId: '1706.03762',
        source: 'arxiv',
        title: 'Attention Is All You Need',
        authors: ['Vaswani, A.', 'Shazeer, N.'],
        abstract: 'The dominant sequence transduction models...',
        year: 2017,
        url: 'http://arxiv.org/abs/1706.03762',
      });
      expect(paper.id).toBeTruthy();

      // 2. Create a note
      const noteService = createNoteService(db);
      const note = noteService.createNote({
        title: 'Transformer Research',
        content: '# Transformers\n\nKey paper: Attention Is All You Need',
        tags: ['nlp', 'transformer'],
      });
      expect(note.id).toBeTruthy();

      // 3. Link paper to note
      const linkService = createNotePaperLinkService(db);
      const linkedNote = linkService.linkPaperToNote(note.id, paper.id);
      expect(linkedNote.paperIds).toContain(paper.id);

      // 4. Verify bidirectional link
      const linkedPapers = linkService.getLinkedPapers(note.id);
      expect(linkedPapers).toHaveLength(1);
      expect(linkedPapers[0].title).toBe('Attention Is All You Need');

      const notesForPaper = linkService.getNotesForPaper(paper.id);
      expect(notesForPaper).toHaveLength(1);
      expect(notesForPaper[0].title).toBe('Transformer Research');
    });

    it('should handle multiple papers linked to a single note', () => {
      const paperService = createPaperService(db);
      const noteService = createNoteService(db);
      const linkService = createNotePaperLinkService(db);

      const note = noteService.createNote({ title: 'Multi-paper note' });

      const paper1 = paperService.savePaper({
        externalId: 'paper-1',
        source: 'arxiv',
        title: 'Paper 1',
        authors: ['A'],
        abstract: '',
        year: 2020,
        url: 'http://example.com/1',
      });

      const paper2 = paperService.savePaper({
        externalId: 'paper-2',
        source: 'semantic_scholar',
        title: 'Paper 2',
        authors: ['B'],
        abstract: '',
        year: 2021,
        url: 'http://example.com/2',
      });

      linkService.linkPaperToNote(note.id, paper1.id);
      linkService.linkPaperToNote(note.id, paper2.id);

      const papers = linkService.getLinkedPapers(note.id);
      expect(papers).toHaveLength(2);
    });
  });

  describe('Agent Workflow', () => {
    it('should complete full agent workflow: propose → approve → execute → verify', async () => {
      // 1. Agent proposes creating a note
      const result = await handleAgentCommand(db, {
        command: 'propose_action',
        params: {
          type: 'create_note',
          description: 'Create a note about BERT',
          payload: { title: 'BERT Overview', content: '# BERT\n\nBERT is a language model.' },
        },
      });
      expect(result.success).toBe(true);
      const actionId = result.data!.id as string;

      // 2. Check pending actions
      const actionsResult = await handleAgentCommand(db, {
        command: 'get_actions',
        params: { status: 'pending' },
      });
      expect(actionsResult.success).toBe(true);
      expect((actionsResult.data as Record<string, unknown>).actions).toHaveLength(1);

      // 3. Human approves the action
      const actionService = createAgentActionService(db);
      const approved = actionService.approveAction(actionId);
      expect(approved.status).toBe('approved');

      // 4. Execute the action
      const executed = actionService.executeAction(actionId);
      expect(executed.status).toBe('executed');
      expect(executed.result).toBeDefined();

      // 5. Verify the note was created
      const noteId = executed.result!.noteId as string;
      const noteResult = await handleAgentCommand(db, {
        command: 'get_note',
        params: { noteId },
      });
      expect(noteResult.success).toBe(true);
      expect((noteResult.data as Record<string, unknown>).title).toBe('BERT Overview');
    });

    it('should search papers via agent API', async () => {
      const arxivXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">
  <opensearch:totalResults>1</opensearch:totalResults>
  <entry>
    <id>http://arxiv.org/abs/2106.09685</id>
    <title>Test Paper</title>
    <summary>Test abstract</summary>
    <published>2021-06-17T00:00:00Z</published>
    <author><name>Author A</name></author>
    <link href="http://arxiv.org/abs/2106.09685" rel="alternate" type="text/html"/>
  </entry>
</feed>`;
      mockFetch.mockResolvedValue({
        ok: true,
        text: async () => arxivXml,
        json: async () => ({ total: 0, data: [] }),
      });

      const result = await handleAgentCommand(db, {
        command: 'search_papers',
        params: { query: 'test', source: 'arxiv' },
      });
      expect(result.success).toBe(true);
    });

    it('should list notes via agent API', async () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'Note 1', tags: ['test'] });
      noteService.createNote({ title: 'Note 2', tags: ['test'] });

      const result = await handleAgentCommand(db, {
        command: 'list_notes',
        params: { tag: 'test' },
      });
      expect(result.success).toBe(true);
      expect((result.data as Record<string, unknown>).notes).toHaveLength(2);
    });
  });

  describe('CRUD Integration', () => {
    it('should create, update, and delete a note', () => {
      const service = createNoteService(db);

      // Create
      const note = service.createNote({
        title: 'Test',
        content: '# Test',
        tags: ['test'],
      });
      expect(service.getNote(note.id)).not.toBeNull();

      // Update
      const updated = service.updateNote(note.id, {
        title: 'Updated',
        content: '# Updated',
        tags: ['updated'],
      });
      expect(updated.title).toBe('Updated');
      expect(updated.tags).toEqual(['updated']);

      // Delete
      expect(service.deleteNote(note.id)).toBe(true);
      expect(service.getNote(note.id)).toBeNull();
    });

    it('should save and retrieve papers', () => {
      const service = createPaperService(db);

      const paper = service.savePaper({
        externalId: 'ext-1',
        source: 'arxiv',
        title: 'Test Paper',
        authors: ['Author'],
        abstract: 'Abstract',
        year: 2024,
        url: 'http://example.com',
      });

      const found = service.getPaper(paper.id);
      expect(found).not.toBeNull();
      expect(found!.title).toBe('Test Paper');

      // Upsert
      const duplicate = service.savePaper({
        externalId: 'ext-1',
        source: 'arxiv',
        title: 'Test Paper',
        authors: ['Author'],
        abstract: 'Abstract',
        year: 2024,
        url: 'http://example.com',
      });
      expect(duplicate.id).toBe(paper.id);

      const { papers, total } = service.listPapers();
      expect(total).toBe(1);
      expect(papers).toHaveLength(1);
    });
  });

  describe('Error Scenarios', () => {
    it('should handle non-existent note access', () => {
      const service = createNoteService(db);
      expect(service.getNote('non-existent')).toBeNull();
      expect(service.deleteNote('non-existent')).toBe(false);
      expect(() => service.updateNote('non-existent', { title: 'X' })).toThrow();
    });

    it('should handle invalid agent commands', async () => {
      const result = await handleAgentCommand(db, {
        command: 'invalid' as never,
        params: {},
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain('Unknown command');
    });

    it('should handle invalid state transitions', () => {
      const service = createAgentActionService(db);
      const action = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: { title: 'Test' },
      });

      // Cannot execute pending action
      expect(() => service.executeAction(action.id)).toThrow();

      // Approve then try approve again
      service.approveAction(action.id);
      expect(() => service.approveAction(action.id)).toThrow();
    });

    it('should handle paper linking errors', () => {
      const linkService = createNotePaperLinkService(db);
      expect(() => linkService.linkPaperToNote('bad-note', 'bad-paper')).toThrow();
      expect(() => linkService.getLinkedPapers('bad-note')).toThrow();
    });

    it('should handle empty database operations', () => {
      const noteService = createNoteService(db);
      const paperService = createPaperService(db);
      const actionService = createAgentActionService(db);

      const { notes, total: noteTotal } = noteService.listNotes();
      expect(notes).toHaveLength(0);
      expect(noteTotal).toBe(0);

      const { papers, total: paperTotal } = paperService.listPapers();
      expect(papers).toHaveLength(0);
      expect(paperTotal).toBe(0);

      const { actions, total: actionTotal } = actionService.listActions();
      expect(actions).toHaveLength(0);
      expect(actionTotal).toBe(0);
    });
  });

  describe('Pagination', () => {
    it('should paginate notes correctly with many records', () => {
      const service = createNoteService(db);
      for (let i = 0; i < 25; i++) {
        service.createNote({ title: `Note ${i}` });
      }

      const page1 = service.listNotes({ page: 1, pageSize: 10 });
      expect(page1.notes).toHaveLength(10);
      expect(page1.total).toBe(25);

      const page2 = service.listNotes({ page: 2, pageSize: 10 });
      expect(page2.notes).toHaveLength(10);

      const page3 = service.listNotes({ page: 3, pageSize: 10 });
      expect(page3.notes).toHaveLength(5);
    });
  });
});
