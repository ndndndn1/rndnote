import { XMLParser } from 'fast-xml-parser';
import type { Paper } from '@/types';

function generateId(): string {
  return crypto.randomUUID();
}

interface SearchOptions {
  page?: number;
  pageSize?: number;
}

interface SearchResult {
  papers: Paper[];
  total: number;
}

const ARXIV_API = 'http://export.arxiv.org/api/query';
const S2_API = 'https://api.semanticscholar.org/graph/v1/paper/search';
const FETCH_TIMEOUT = 5000;

function fetchWithTimeout(url: string, timeout: number = FETCH_TIMEOUT): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(timeout) });
}

// ---------- arXiv ----------

function extractArxivId(idUrl: string): string {
  // e.g., "http://arxiv.org/abs/1706.03762v5" → "1706.03762v5"
  const parts = idUrl.split('/abs/');
  return parts.length > 1 ? parts[1] : idUrl;
}

function parseArxivEntry(entry: Record<string, unknown>): Paper {
  const links = Array.isArray(entry.link) ? entry.link : [entry.link];
  const htmlLink = links.find(
    (l: Record<string, unknown>) =>
      l['@_rel'] === 'alternate' && l['@_type'] === 'text/html'
  );
  const pdfLink = links.find(
    (l: Record<string, unknown>) =>
      l['@_rel'] === 'related' && l['@_type'] === 'application/pdf'
  );

  const authorField = entry.author;
  const authors: string[] = Array.isArray(authorField)
    ? authorField.map((a: Record<string, unknown>) => a.name as string)
    : authorField
    ? [(authorField as Record<string, unknown>).name as string]
    : [];

  const idUrl = entry.id as string;
  const published = entry.published as string;
  const year = published ? new Date(published).getFullYear() : 0;

  return {
    id: generateId(),
    externalId: extractArxivId(idUrl),
    source: 'arxiv',
    title: (entry.title as string).replace(/\s+/g, ' ').trim(),
    authors,
    abstract: ((entry.summary as string) || '').replace(/\s+/g, ' ').trim(),
    year,
    url: htmlLink ? (htmlLink as Record<string, unknown>)['@_href'] as string : idUrl,
    pdfUrl: pdfLink ? (pdfLink as Record<string, unknown>)['@_href'] as string : undefined,
  };
}

export async function searchArxiv(
  query: string,
  options: SearchOptions
): Promise<SearchResult> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 10;
  const start = (page - 1) * pageSize;

  const url = `${ARXIV_API}?search_query=all:${encodeURIComponent(query)}&start=${start}&max_results=${pageSize}`;

  try {
    const response = await fetchWithTimeout(url);
    if (!response.ok) {
      return { papers: [], total: 0 };
    }
    const xml = await response.text();
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
    });
    const parsed = parser.parse(xml);
    const feed = parsed.feed || parsed['feed'];

    const totalResults =
      feed?.['opensearch:totalResults'] ??
      feed?.totalResults ??
      0;
    const total = typeof totalResults === 'object' ? Number(totalResults['#text'] ?? 0) : Number(totalResults);

    const entries = feed?.entry;
    if (!entries) {
      return { papers: [], total };
    }

    const entryArray = Array.isArray(entries) ? entries : [entries];
    const papers = entryArray.map(parseArxivEntry);

    return { papers, total };
  } catch {
    return { papers: [], total: 0 };
  }
}

// ---------- Semantic Scholar ----------

interface S2Author {
  name: string;
}

interface S2Paper {
  paperId: string;
  title: string;
  abstract: string | null;
  year: number | null;
  authors: S2Author[];
  externalIds?: Record<string, string>;
  url: string;
}

function parseS2Paper(s2: S2Paper): Paper {
  return {
    id: generateId(),
    externalId: s2.paperId,
    source: 'semantic_scholar',
    title: s2.title,
    authors: s2.authors.map((a) => a.name),
    abstract: s2.abstract || '',
    year: s2.year || 0,
    doi: s2.externalIds?.DOI,
    url: s2.url,
  };
}

export async function searchSemanticScholar(
  query: string,
  options: SearchOptions
): Promise<SearchResult> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 10;
  const offset = (page - 1) * pageSize;

  const fields = 'title,authors,abstract,year,externalIds,url';
  const url = `${S2_API}?query=${encodeURIComponent(query)}&offset=${offset}&limit=${pageSize}&fields=${fields}`;

  try {
    const response = await fetchWithTimeout(url);
    if (!response.ok) {
      return { papers: [], total: 0 };
    }
    const json = await response.json();
    const total = json.total ?? 0;
    const data: S2Paper[] = json.data ?? [];
    const papers = data.map(parseS2Paper);
    return { papers, total };
  } catch {
    return { papers: [], total: 0 };
  }
}

// ---------- Unified Search ----------

export async function searchPapers(
  query: string,
  options?: {
    source?: 'arxiv' | 'semantic_scholar' | 'all';
    page?: number;
    pageSize?: number;
  }
): Promise<SearchResult> {
  const source = options?.source ?? 'all';
  const searchOpts: SearchOptions = {
    page: options?.page ?? 1,
    pageSize: options?.pageSize ?? 10,
  };

  if (source === 'arxiv') {
    return searchArxiv(query, searchOpts);
  }

  if (source === 'semantic_scholar') {
    return searchSemanticScholar(query, searchOpts);
  }

  // source === 'all': search both in parallel
  const [arxivResult, s2Result] = await Promise.all([
    searchArxiv(query, searchOpts),
    searchSemanticScholar(query, searchOpts),
  ]);

  return {
    papers: [...arxivResult.papers, ...s2Result.papers],
    total: arxivResult.total + s2Result.total,
  };
}
