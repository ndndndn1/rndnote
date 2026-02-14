import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';
import { createPaperService } from '@/lib/paper-service';
import { createDashboardService, type DashboardService } from '@/lib/dashboard-service';

let db: Database.Database;
let service: DashboardService;

beforeEach(() => {
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
  service = createDashboardService(db);
});

afterEach(() => {
  db.close();
});

describe('DashboardService', () => {
  describe('getDashboardData - empty DB', () => {
    it('should return empty data for empty DB', () => {
      const data = service.getDashboardData();

      expect(data.recentNotes).toEqual([]);
      expect(data.recentPapers).toEqual([]);
      expect(data.stats.totalNotes).toBe(0);
      expect(data.stats.totalPapers).toBe(0);
      expect(data.stats.totalTags).toBe(0);
      expect(data.stats.pendingActions).toBe(0);
      expect(data.tagCloud).toEqual([]);
    });
  });

  describe('recentNotes', () => {
    it('should return last 5 updated notes', () => {
      const noteService = createNoteService(db);
      for (let i = 0; i < 7; i++) {
        noteService.createNote({ title: `Note ${i}`, tags: [] });
      }

      const data = service.getDashboardData();
      expect(data.recentNotes).toHaveLength(5);
    });

    it('should order by updated_at descending', async () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'Older' });
      await new Promise((r) => setTimeout(r, 10));
      noteService.createNote({ title: 'Newer' });

      const data = service.getDashboardData();
      expect(data.recentNotes[0].title).toBe('Newer');
    });
  });

  describe('recentPapers', () => {
    it('should return last 5 papers', () => {
      const paperService = createPaperService(db);
      for (let i = 0; i < 7; i++) {
        paperService.savePaper({
          externalId: `ext-${i}`,
          source: 'arxiv',
          title: `Paper ${i}`,
          authors: ['Author'],
          abstract: 'Abstract',
          year: 2024,
          url: `https://arxiv.org/abs/${i}`,
        });
      }

      const data = service.getDashboardData();
      expect(data.recentPapers).toHaveLength(5);
    });
  });

  describe('stats', () => {
    it('should count totalNotes correctly', () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'A' });
      noteService.createNote({ title: 'B' });
      noteService.createNote({ title: 'C' });

      const data = service.getDashboardData();
      expect(data.stats.totalNotes).toBe(3);
    });

    it('should count totalPapers correctly', () => {
      const paperService = createPaperService(db);
      paperService.savePaper({
        externalId: 'ext-1',
        source: 'arxiv',
        title: 'Paper',
        authors: ['A'],
        abstract: '',
        year: 2024,
        url: 'https://example.com',
      });

      const data = service.getDashboardData();
      expect(data.stats.totalPapers).toBe(1);
    });

    it('should count totalTags as unique tags', () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'A', tags: ['ML', 'NLP'] });
      noteService.createNote({ title: 'B', tags: ['ML', 'CV'] });

      const data = service.getDashboardData();
      expect(data.stats.totalTags).toBe(3); // ML, NLP, CV
    });

    it('should count pendingActions', () => {
      const now = new Date().toISOString();
      db.prepare(
        'INSERT INTO agent_actions (id, type, status, description, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run('a1', 'create_note', 'pending', 'Test', '{}', now);
      db.prepare(
        'INSERT INTO agent_actions (id, type, status, description, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run('a2', 'create_note', 'approved', 'Test 2', '{}', now);
      db.prepare(
        'INSERT INTO agent_actions (id, type, status, description, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run('a3', 'create_note', 'pending', 'Test 3', '{}', now);

      const data = service.getDashboardData();
      expect(data.stats.pendingActions).toBe(2);
    });
  });

  describe('tagCloud', () => {
    it('should return tag counts', () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'A', tags: ['ML', 'NLP'] });
      noteService.createNote({ title: 'B', tags: ['ML', 'CV'] });
      noteService.createNote({ title: 'C', tags: ['ML'] });

      const data = service.getDashboardData();

      const mlTag = data.tagCloud.find((t) => t.tag === 'ML');
      expect(mlTag).toBeDefined();
      expect(mlTag!.count).toBe(3);

      const nlpTag = data.tagCloud.find((t) => t.tag === 'NLP');
      expect(nlpTag!.count).toBe(1);

      const cvTag = data.tagCloud.find((t) => t.tag === 'CV');
      expect(cvTag!.count).toBe(1);
    });

    it('should return empty array when no tags', () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'No tags' });

      const data = service.getDashboardData();
      expect(data.tagCloud).toEqual([]);
    });

    it('should sort by count descending', () => {
      const noteService = createNoteService(db);
      noteService.createNote({ title: 'A', tags: ['rare'] });
      noteService.createNote({ title: 'B', tags: ['common', 'rare'] });
      noteService.createNote({ title: 'C', tags: ['common'] });
      noteService.createNote({ title: 'D', tags: ['common'] });

      const data = service.getDashboardData();
      expect(data.tagCloud[0].tag).toBe('common');
      expect(data.tagCloud[0].count).toBe(3);
    });
  });
});
