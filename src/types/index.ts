export type { Note } from './note';
export { validateNote } from './note';

export type { Paper } from './paper';
export { validatePaper } from './paper';

export type {
  AgentAction,
  AgentActionType,
  AgentActionStatus,
} from './agent';
export { validateAgentAction } from './agent';

export type {
  ChatMessage,
  ChatRequest,
  ChatResponse,
  OllamaConfig,
} from './chat';
export { DEFAULT_OLLAMA_CONFIG } from './chat';

export type { Conversation, Message } from './conversation';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  pageSize: number;
}
