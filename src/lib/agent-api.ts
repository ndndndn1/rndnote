import type Database from 'better-sqlite3';
import { createNoteService } from './note-service';
import { createAgentActionService } from './agent-action-service';
import { searchPapers } from './paper-search';
import type { AgentActionStatus, AgentActionType } from '@/types';

interface AgentRequest {
  command:
    | 'search_papers'
    | 'get_note'
    | 'list_notes'
    | 'propose_action'
    | 'get_actions';
  params: Record<string, unknown>;
}

interface AgentResponse {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

const AVAILABLE_COMMANDS = [
  'search_papers',
  'get_note',
  'list_notes',
  'propose_action',
  'get_actions',
];

export async function handleAgentCommand(
  db: Database.Database,
  request: AgentRequest
): Promise<AgentResponse> {
  const { command, params } = request;

  switch (command) {
    case 'search_papers':
      return handleSearchPapers(params);
    case 'get_note':
      return handleGetNote(db, params);
    case 'list_notes':
      return handleListNotes(db, params);
    case 'propose_action':
      return handleProposeAction(db, params);
    case 'get_actions':
      return handleGetActions(db, params);
    default:
      return {
        success: false,
        error: `Unknown command: "${command}". Available commands: ${AVAILABLE_COMMANDS.join(', ')}`,
      };
  }
}

async function handleSearchPapers(
  params: Record<string, unknown>
): Promise<AgentResponse> {
  const query = params.query as string | undefined;
  if (!query) {
    return {
      success: false,
      error: 'Missing required parameter: query',
    };
  }

  const result = await searchPapers(query, {
    source: (params.source as 'arxiv' | 'semantic_scholar' | 'all') ?? 'all',
    page: (params.page as number) ?? 1,
    pageSize: (params.pageSize as number) ?? 10,
  });

  return {
    success: true,
    data: result as unknown as Record<string, unknown>,
  };
}

function handleGetNote(
  db: Database.Database,
  params: Record<string, unknown>
): AgentResponse {
  const noteId = params.noteId as string | undefined;
  if (!noteId) {
    return {
      success: false,
      error: 'Missing required parameter: noteId',
    };
  }

  const noteService = createNoteService(db);
  const note = noteService.getNote(noteId);

  if (!note) {
    return {
      success: false,
      error: `Note not found: ${noteId}`,
    };
  }

  return {
    success: true,
    data: note as unknown as Record<string, unknown>,
  };
}

function handleListNotes(
  db: Database.Database,
  params: Record<string, unknown>
): AgentResponse {
  const noteService = createNoteService(db);
  const result = noteService.listNotes({
    tag: params.tag as string | undefined,
    search: params.search as string | undefined,
    page: (params.page as number) ?? 1,
    pageSize: (params.pageSize as number) ?? 20,
  });

  return {
    success: true,
    data: result as unknown as Record<string, unknown>,
  };
}

function handleProposeAction(
  db: Database.Database,
  params: Record<string, unknown>
): AgentResponse {
  const type = params.type as AgentActionType | undefined;
  const description = params.description as string | undefined;

  if (!type) {
    return {
      success: false,
      error: 'Missing required parameter: type',
    };
  }
  if (!description) {
    return {
      success: false,
      error: 'Missing required parameter: description',
    };
  }

  const actionService = createAgentActionService(db);
  const action = actionService.createAction({
    type,
    description,
    payload: (params.payload as Record<string, unknown>) ?? {},
  });

  return {
    success: true,
    data: action as unknown as Record<string, unknown>,
  };
}

function handleGetActions(
  db: Database.Database,
  params: Record<string, unknown>
): AgentResponse {
  const actionService = createAgentActionService(db);
  const result = actionService.listActions({
    status: params.status as AgentActionStatus | undefined,
    page: (params.page as number) ?? 1,
    pageSize: (params.pageSize as number) ?? 20,
  });

  return {
    success: true,
    data: result as unknown as Record<string, unknown>,
  };
}
