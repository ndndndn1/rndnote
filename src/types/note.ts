export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  paperIds: string[];
  createdAt: string;
  updatedAt: string;
}

export function validateNote(value: unknown): value is Note {
  if (value === null || value === undefined || typeof value !== 'object') {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.title === 'string' &&
    obj.title !== undefined &&
    typeof obj.content === 'string' &&
    Array.isArray(obj.tags) &&
    obj.tags.every((t: unknown) => typeof t === 'string') &&
    Array.isArray(obj.paperIds) &&
    obj.paperIds.every((p: unknown) => typeof p === 'string') &&
    typeof obj.createdAt === 'string' &&
    typeof obj.updatedAt === 'string'
  );
}
