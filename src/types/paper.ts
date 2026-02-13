export interface Paper {
  id: string;
  externalId: string;
  source: 'arxiv' | 'semantic_scholar';
  title: string;
  authors: string[];
  abstract: string;
  year: number;
  doi?: string;
  url: string;
  pdfUrl?: string;
}

const VALID_SOURCES = ['arxiv', 'semantic_scholar'] as const;

export function validatePaper(value: unknown): value is Paper {
  if (value === null || value === undefined || typeof value !== 'object') {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.externalId === 'string' &&
    obj.externalId.length > 0 &&
    typeof obj.source === 'string' &&
    (VALID_SOURCES as readonly string[]).includes(obj.source) &&
    typeof obj.title === 'string' &&
    Array.isArray(obj.authors) &&
    obj.authors.length > 0 &&
    obj.authors.every((a: unknown) => typeof a === 'string') &&
    typeof obj.abstract === 'string' &&
    typeof obj.year === 'number' &&
    typeof obj.url === 'string' &&
    (obj.doi === undefined || typeof obj.doi === 'string') &&
    (obj.pdfUrl === undefined || typeof obj.pdfUrl === 'string')
  );
}
