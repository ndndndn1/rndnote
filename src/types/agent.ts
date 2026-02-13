export type AgentActionType =
  | 'create_note'
  | 'update_note'
  | 'link_paper'
  | 'suggest_papers'
  | 'summarize';

export type AgentActionStatus = 'pending' | 'approved' | 'rejected' | 'executed';

export interface AgentAction {
  id: string;
  type: AgentActionType;
  status: AgentActionStatus;
  description: string;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  createdAt: string;
  resolvedAt?: string;
}

const VALID_TYPES: AgentActionType[] = [
  'create_note',
  'update_note',
  'link_paper',
  'suggest_papers',
  'summarize',
];

const VALID_STATUSES: AgentActionStatus[] = [
  'pending',
  'approved',
  'rejected',
  'executed',
];

export function validateAgentAction(value: unknown): value is AgentAction {
  if (value === null || value === undefined || typeof value !== 'object') {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.type === 'string' &&
    (VALID_TYPES as string[]).includes(obj.type) &&
    typeof obj.status === 'string' &&
    (VALID_STATUSES as string[]).includes(obj.status) &&
    typeof obj.description === 'string' &&
    typeof obj.payload === 'object' &&
    obj.payload !== null &&
    typeof obj.createdAt === 'string' &&
    (obj.result === undefined ||
      (typeof obj.result === 'object' && obj.result !== null)) &&
    (obj.resolvedAt === undefined || typeof obj.resolvedAt === 'string')
  );
}
