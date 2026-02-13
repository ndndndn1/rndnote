import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createDb, runMigrations } from '@/lib/db';
import {
  createAgentActionService,
  type AgentActionService,
} from '@/lib/agent-action-service';
import { createNoteService } from '@/lib/note-service';

describe('Agent Action Service (Human-Loop)', () => {
  let db: Database.Database;
  let service: AgentActionService;

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);
    service = createAgentActionService(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('createAction', () => {
    it('should create a new action with pending status', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Create a test note',
        payload: { title: 'Test', content: '# Hello' },
      });
      expect(action.id).toBeTruthy();
      expect(action.status).toBe('pending');
      expect(action.type).toBe('create_note');
      expect(action.description).toBe('Create a test note');
      expect(action.payload).toEqual({ title: 'Test', content: '# Hello' });
      expect(action.createdAt).toBeTruthy();
    });
  });

  describe('getAction', () => {
    it('should return action by id', () => {
      const created = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: {},
      });
      const found = service.getAction(created.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(created.id);
    });

    it('should return null for non-existent id', () => {
      expect(service.getAction('non-existent')).toBeNull();
    });
  });

  describe('listActions', () => {
    beforeEach(() => {
      service.createAction({
        type: 'create_note',
        description: 'Action 1',
        payload: {},
      });
      const action2 = service.createAction({
        type: 'update_note',
        description: 'Action 2',
        payload: {},
      });
      service.approveAction(action2.id);
    });

    it('should return all actions', () => {
      const { actions, total } = service.listActions();
      expect(total).toBe(2);
      expect(actions).toHaveLength(2);
    });

    it('should filter by status', () => {
      const pending = service.listActions({ status: 'pending' });
      expect(pending.total).toBe(1);
      expect(pending.actions[0].status).toBe('pending');

      const approved = service.listActions({ status: 'approved' });
      expect(approved.total).toBe(1);
      expect(approved.actions[0].status).toBe('approved');
    });

    it('should paginate', () => {
      const page1 = service.listActions({ page: 1, pageSize: 1 });
      expect(page1.actions).toHaveLength(1);
      expect(page1.total).toBe(2);
    });
  });

  describe('approveAction', () => {
    it('should transition pending action to approved', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: {},
      });
      const approved = service.approveAction(action.id);
      expect(approved.status).toBe('approved');
      expect(approved.resolvedAt).toBeTruthy();
    });

    it('should throw for non-pending action', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: {},
      });
      service.approveAction(action.id);
      expect(() => service.approveAction(action.id)).toThrow();
    });

    it('should throw for non-existent id', () => {
      expect(() => service.approveAction('non-existent')).toThrow();
    });
  });

  describe('rejectAction', () => {
    it('should transition pending action to rejected', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: {},
      });
      const rejected = service.rejectAction(action.id);
      expect(rejected.status).toBe('rejected');
      expect(rejected.resolvedAt).toBeTruthy();
    });

    it('should throw for non-pending action', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: {},
      });
      service.rejectAction(action.id);
      expect(() => service.rejectAction(action.id)).toThrow();
    });
  });

  describe('executeAction', () => {
    it('should execute an approved create_note action', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Create note',
        payload: { title: 'New Note', content: '# Created by agent' },
      });
      service.approveAction(action.id);
      const executed = service.executeAction(action.id);
      expect(executed.status).toBe('executed');
      expect(executed.result).toBeDefined();
      expect(executed.result!.noteId).toBeTruthy();

      // Verify note was actually created
      const noteService = createNoteService(db);
      const note = noteService.getNote(executed.result!.noteId as string);
      expect(note).not.toBeNull();
      expect(note!.title).toBe('New Note');
    });

    it('should execute an approved update_note action', () => {
      // First create a note
      const noteService = createNoteService(db);
      const note = noteService.createNote({ title: 'Original' });

      const action = service.createAction({
        type: 'update_note',
        description: 'Update note',
        payload: { noteId: note.id, title: 'Updated by agent' },
      });
      service.approveAction(action.id);
      const executed = service.executeAction(action.id);
      expect(executed.status).toBe('executed');

      const updated = noteService.getNote(note.id);
      expect(updated!.title).toBe('Updated by agent');
    });

    it('should throw for non-approved action', () => {
      const action = service.createAction({
        type: 'create_note',
        description: 'Test',
        payload: { title: 'Test' },
      });
      expect(() => service.executeAction(action.id)).toThrow();
    });

    it('should throw for non-existent id', () => {
      expect(() => service.executeAction('non-existent')).toThrow();
    });
  });
});
