import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  searchArxiv,
  searchSemanticScholar,
  searchPapers,
} from '@/lib/paper-search';
import type { Paper } from '@/types';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

const ARXIV_XML_RESPONSE = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"
      xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">
  <opensearch:totalResults>42</opensearch:totalResults>
  <entry>
    <id>http://arxiv.org/abs/1706.03762v5</id>
    <title>Attention Is All You Need</title>
    <summary>The dominant sequence transduction models are based on complex recurrent or convolutional neural networks.</summary>
    <published>2017-06-12T17:57:34Z</published>
    <author><name>Ashish Vaswani</name></author>
    <author><name>Noam Shazeer</name></author>
    <link href="http://arxiv.org/abs/1706.03762v5" rel="alternate" type="text/html"/>
    <link href="http://arxiv.org/pdf/1706.03762v5" title="pdf" rel="related" type="application/pdf"/>
  </entry>
</feed>`;

const S2_JSON_RESPONSE = {
  total: 100,
  data: [
    {
      paperId: 's2-paper-id-1',
      title: 'BERT: Pre-training of Deep Bidirectional Transformers',
      abstract: 'We introduce a new language representation model called BERT.',
      year: 2018,
      authors: [
        { name: 'Jacob Devlin' },
        { name: 'Ming-Wei Chang' },
      ],
      externalIds: { DOI: '10.18653/v1/N19-1423' },
      url: 'https://www.semanticscholar.org/paper/s2-paper-id-1',
    },
  ],
};

beforeEach(() => {
  mockFetch.mockReset();
});

describe('Paper Search Client', () => {
  describe('searchArxiv', () => {
    it('should parse arXiv XML response and return papers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => ARXIV_XML_RESPONSE,
      });

      const result = await searchArxiv('attention', { page: 1, pageSize: 10 });

      expect(result.papers).toHaveLength(1);
      expect(result.total).toBe(42);

      const paper = result.papers[0];
      expect(paper.source).toBe('arxiv');
      expect(paper.externalId).toBe('1706.03762v5');
      expect(paper.title).toBe('Attention Is All You Need');
      expect(paper.authors).toContain('Ashish Vaswani');
      expect(paper.authors).toContain('Noam Shazeer');
      expect(paper.abstract).toContain('dominant sequence transduction');
      expect(paper.url).toBe('http://arxiv.org/abs/1706.03762v5');
      expect(paper.pdfUrl).toBe('http://arxiv.org/pdf/1706.03762v5');
      expect(paper.year).toBe(2017);
    });

    it('should construct correct arXiv API URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => ARXIV_XML_RESPONSE,
      });

      await searchArxiv('transformer', { page: 2, pageSize: 5 });

      const url = mockFetch.mock.calls[0][0] as string;
      expect(url).toContain('search_query=all:transformer');
      expect(url).toContain('start=5');
      expect(url).toContain('max_results=5');
    });

    it('should handle empty results', async () => {
      const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"
      xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">
  <opensearch:totalResults>0</opensearch:totalResults>
</feed>`;
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => emptyXml,
      });

      const result = await searchArxiv('nonexistent_query_xyz', {});
      expect(result.papers).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should handle fetch timeout/error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('timeout'));

      const result = await searchArxiv('test', {});
      expect(result.papers).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should handle non-OK response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'Server Error',
      });

      const result = await searchArxiv('test', {});
      expect(result.papers).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('searchSemanticScholar', () => {
    it('should parse Semantic Scholar JSON response and return papers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => S2_JSON_RESPONSE,
      });

      const result = await searchSemanticScholar('bert', {
        page: 1,
        pageSize: 10,
      });

      expect(result.papers).toHaveLength(1);
      expect(result.total).toBe(100);

      const paper = result.papers[0];
      expect(paper.source).toBe('semantic_scholar');
      expect(paper.externalId).toBe('s2-paper-id-1');
      expect(paper.title).toBe(
        'BERT: Pre-training of Deep Bidirectional Transformers'
      );
      expect(paper.authors).toEqual(['Jacob Devlin', 'Ming-Wei Chang']);
      expect(paper.doi).toBe('10.18653/v1/N19-1423');
      expect(paper.year).toBe(2018);
    });

    it('should construct correct Semantic Scholar API URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => S2_JSON_RESPONSE,
      });

      await searchSemanticScholar('nlp', { page: 3, pageSize: 20 });

      const url = mockFetch.mock.calls[0][0] as string;
      expect(url).toContain('query=nlp');
      expect(url).toContain('offset=40');
      expect(url).toContain('limit=20');
      expect(url).toContain('fields=');
    });

    it('should handle empty results', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ total: 0, data: [] }),
      });

      const result = await searchSemanticScholar('xyz', {});
      expect(result.papers).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should handle fetch error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('network error'));

      const result = await searchSemanticScholar('test', {});
      expect(result.papers).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('searchPapers (unified)', () => {
    it('should search only arxiv when source is arxiv', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => ARXIV_XML_RESPONSE,
      });

      const result = await searchPapers('attention', { source: 'arxiv' });
      expect(result.papers).toHaveLength(1);
      expect(result.papers[0].source).toBe('arxiv');
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should search only semantic_scholar when source is semantic_scholar', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => S2_JSON_RESPONSE,
      });

      const result = await searchPapers('bert', {
        source: 'semantic_scholar',
      });
      expect(result.papers).toHaveLength(1);
      expect(result.papers[0].source).toBe('semantic_scholar');
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should search both sources when source is all', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          text: async () => ARXIV_XML_RESPONSE,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => S2_JSON_RESPONSE,
        });

      const result = await searchPapers('transformer', { source: 'all' });
      expect(result.papers).toHaveLength(2);
      const sources = result.papers.map((p: Paper) => p.source);
      expect(sources).toContain('arxiv');
      expect(sources).toContain('semantic_scholar');
    });

    it('should default source to all', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          text: async () => ARXIV_XML_RESPONSE,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => S2_JSON_RESPONSE,
        });

      const result = await searchPapers('test');
      expect(result.papers).toHaveLength(2);
    });

    it('should return partial results if one source fails', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          text: async () => ARXIV_XML_RESPONSE,
        })
        .mockRejectedValueOnce(new Error('S2 down'));

      const result = await searchPapers('test', { source: 'all' });
      expect(result.papers).toHaveLength(1);
      expect(result.papers[0].source).toBe('arxiv');
    });

    it('should use default pagination', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => ARXIV_XML_RESPONSE,
      });

      await searchPapers('test', { source: 'arxiv' });
      const url = mockFetch.mock.calls[0][0] as string;
      expect(url).toContain('start=0');
      expect(url).toContain('max_results=10');
    });
  });
});
