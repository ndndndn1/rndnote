import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { createDb, runMigrations } from '@/lib/db';
import {
  createPaperService,
  type PaperService,
} from '@/lib/paper-service';
import type { Paper } from '@/types';

describe('Paper API Service', () => {
  let db: Database.Database;
  let service: PaperService;

  const samplePaper: Omit<Paper, 'id'> = {
    externalId: '1706.03762v5',
    source: 'arxiv',
    title: 'Attention Is All You Need',
    authors: ['Vaswani, A.', 'Shazeer, N.'],
    abstract: 'The dominant sequence transduction models...',
    year: 2017,
    url: 'http://arxiv.org/abs/1706.03762v5',
    pdfUrl: 'http://arxiv.org/pdf/1706.03762v5',
  };

  beforeEach(() => {
    db = createDb(':memory:');
    runMigrations(db);
    service = createPaperService(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('savePaper', () => {
    it('should save a new paper and return it with an id', () => {
      const paper = service.savePaper(samplePaper);
      expect(paper.id).toBeTruthy();
      expect(paper.title).toBe('Attention Is All You Need');
      expect(paper.source).toBe('arxiv');
      expect(paper.externalId).toBe('1706.03762v5');
    });

    it('should upsert: return existing paper if same externalId+source', () => {
      const first = service.savePaper(samplePaper);
      const second = service.savePaper(samplePaper);
      expect(second.id).toBe(first.id);
    });

    it('should save papers with different sources as separate records', () => {
      const arxivPaper = service.savePaper(samplePaper);
      const s2Paper = service.savePaper({
        ...samplePaper,
        externalId: 's2-id',
        source: 'semantic_scholar',
      });
      expect(arxivPaper.id).not.toBe(s2Paper.id);
    });
  });

  describe('getPaper', () => {
    it('should get a paper by id', () => {
      const saved = service.savePaper(samplePaper);
      const found = service.getPaper(saved.id);
      expect(found).not.toBeNull();
      expect(found!.title).toBe('Attention Is All You Need');
    });

    it('should return null for non-existent id', () => {
      expect(service.getPaper('non-existent')).toBeNull();
    });
  });

  describe('listPapers', () => {
    beforeEach(() => {
      service.savePaper(samplePaper);
      service.savePaper({
        externalId: 's2-bert',
        source: 'semantic_scholar',
        title: 'BERT',
        authors: ['Devlin, J.'],
        abstract: 'Language model',
        year: 2018,
        url: 'https://semanticscholar.org/paper/bert',
      });
    });

    it('should return all saved papers', () => {
      const { papers, total } = service.listPapers();
      expect(total).toBe(2);
      expect(papers).toHaveLength(2);
    });

    it('should paginate correctly', () => {
      const page1 = service.listPapers({ page: 1, pageSize: 1 });
      expect(page1.papers).toHaveLength(1);
      expect(page1.total).toBe(2);

      const page2 = service.listPapers({ page: 2, pageSize: 1 });
      expect(page2.papers).toHaveLength(1);
    });

    it('should return empty for no papers', () => {
      const freshDb = createDb(':memory:');
      runMigrations(freshDb);
      const freshService = createPaperService(freshDb);
      const { papers, total } = freshService.listPapers();
      expect(papers).toHaveLength(0);
      expect(total).toBe(0);
      freshDb.close();
    });
  });
});
