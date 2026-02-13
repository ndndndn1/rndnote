import type Database from 'better-sqlite3';
import type { AgentAction, AgentActionType, AgentActionStatus } from '@/types';
import { agentActionToRow, rowToAgentAction } from './db';
import { createNoteService } from './note-service';

export interface AgentActionService {
  createAction(data: {
    type: AgentActionType;
    description: string;
    payload: Record<string, unknown>;
  }): AgentAction;
  getAction(id: string): AgentAction | null;
  listActions(options?: {
    status?: AgentActionStatus;
    page?: number;
    pageSize?: number;
  }): { actions: AgentAction[]; total: number };
  approveAction(id: string): AgentAction;
  rejectAction(id: string): AgentAction;
  executeAction(id: string): AgentAction;
}

export function createAgentActionService(
  db: Database.Database
): AgentActionService {
  const insertStmt = db.prepare(
    'INSERT INTO agent_actions (id, type, status, description, payload, result, created_at, resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const getStmt = db.prepare('SELECT * FROM agent_actions WHERE id = ?');

  function getActionOrThrow(id: string): AgentAction {
    const row = getStmt.get(id) as Record<string, unknown> | undefined;
    if (!row) throw new Error(`Action not found: ${id}`);
    return rowToAgentAction(row);
  }

  function updateStatus(
    id: string,
    newStatus: AgentActionStatus,
    result?: Record<string, unknown>
  ): AgentAction {
    const now = new Date().toISOString();
    if (result) {
      db.prepare(
        'UPDATE agent_actions SET status = ?, resolved_at = ?, result = ? WHERE id = ?'
      ).run(newStatus, now, JSON.stringify(result), id);
    } else {
      db.prepare(
        'UPDATE agent_actions SET status = ?, resolved_at = ? WHERE id = ?'
      ).run(newStatus, now, id);
    }
    return getActionOrThrow(id);
  }

  return {
    createAction(data) {
      const action: AgentAction = {
        id: crypto.randomUUID(),
        type: data.type,
        status: 'pending',
        description: data.description,
        payload: data.payload,
        createdAt: new Date().toISOString(),
      };

      const row = agentActionToRow(action);
      insertStmt.run(
        row.id,
        row.type,
        row.status,
        row.description,
        row.payload,
        row.result ?? null,
        row.created_at,
        row.resolved_at ?? null
      );

      return action;
    },

    getAction(id) {
      const row = getStmt.get(id) as Record<string, unknown> | undefined;
      if (!row) return null;
      return rowToAgentAction(row);
    },

    listActions(options) {
      const page = options?.page ?? 1;
      const pageSize = options?.pageSize ?? 50;
      const offset = (page - 1) * pageSize;

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (options?.status) {
        conditions.push('status = ?');
        params.push(options.status);
      }

      const where =
        conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const countRow = db
        .prepare(`SELECT COUNT(*) as count FROM agent_actions ${where}`)
        .get(...params) as { count: number };
      const total = countRow.count;

      const rows = db
        .prepare(
          `SELECT * FROM agent_actions ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
        .all(...params, pageSize, offset) as Record<string, unknown>[];

      return {
        actions: rows.map(rowToAgentAction),
        total,
      };
    },

    approveAction(id) {
      const action = getActionOrThrow(id);
      if (action.status !== 'pending') {
        throw new Error(
          `Cannot approve action with status "${action.status}". Only pending actions can be approved.`
        );
      }
      return updateStatus(id, 'approved');
    },

    rejectAction(id) {
      const action = getActionOrThrow(id);
      if (action.status !== 'pending') {
        throw new Error(
          `Cannot reject action with status "${action.status}". Only pending actions can be rejected.`
        );
      }
      return updateStatus(id, 'rejected');
    },

    executeAction(id) {
      const action = getActionOrThrow(id);
      if (action.status !== 'approved') {
        throw new Error(
          `Cannot execute action with status "${action.status}". Only approved actions can be executed.`
        );
      }

      const noteService = createNoteService(db);
      let result: Record<string, unknown> = {};

      switch (action.type) {
        case 'create_note': {
          const note = noteService.createNote({
            title: action.payload.title as string,
            content: (action.payload.content as string) ?? '',
            tags: (action.payload.tags as string[]) ?? [],
          });
          result = { noteId: note.id };
          break;
        }
        case 'update_note': {
          const { noteId, ...updateData } = action.payload;
          const note = noteService.updateNote(noteId as string, {
            title: updateData.title as string | undefined,
            content: updateData.content as string | undefined,
            tags: updateData.tags as string[] | undefined,
          });
          result = { noteId: note.id };
          break;
        }
        case 'suggest_papers': {
          result = { message: 'Paper suggestions stored in payload' };
          break;
        }
        case 'summarize': {
          result = {
            summary: action.payload.content ?? 'Summary placeholder',
          };
          break;
        }
        case 'link_paper': {
          result = { linked: true };
          break;
        }
      }

      return updateStatus(id, 'executed', result);
    },
  };
}
