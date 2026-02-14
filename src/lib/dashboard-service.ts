import type Database from 'better-sqlite3';
import type { Note, Paper } from '@/types';
import { rowToNote, rowToPaper } from './db';

export interface DashboardData {
  recentNotes: Note[];
  recentPapers: Paper[];
  stats: {
    totalNotes: number;
    totalPapers: number;
    totalTags: number;
    pendingActions: number;
  };
  tagCloud: { tag: string; count: number }[];
}

export interface DashboardService {
  getDashboardData(): DashboardData;
}

export function createDashboardService(db: Database.Database): DashboardService {
  return {
    getDashboardData() {
      // Recent notes (5, ordered by updated_at DESC)
      const recentNoteRows = db
        .prepare('SELECT * FROM notes ORDER BY updated_at DESC LIMIT 5')
        .all() as Record<string, unknown>[];
      const recentNotes = recentNoteRows.map(rowToNote);

      // Recent papers (5, ordered by rowid DESC = insertion order)
      const recentPaperRows = db
        .prepare('SELECT * FROM papers ORDER BY rowid DESC LIMIT 5')
        .all() as Record<string, unknown>[];
      const recentPapers = recentPaperRows.map(rowToPaper);

      // Stats
      const noteCount = (db.prepare('SELECT COUNT(*) as count FROM notes').get() as { count: number }).count;
      const paperCount = (db.prepare('SELECT COUNT(*) as count FROM papers').get() as { count: number }).count;
      const pendingCount = (
        db.prepare("SELECT COUNT(*) as count FROM agent_actions WHERE status = 'pending'").get() as { count: number }
      ).count;

      // Tag aggregation: fetch all tags arrays from notes and process in JS
      const tagRows = db
        .prepare('SELECT tags FROM notes')
        .all() as { tags: string }[];

      const tagCountMap = new Map<string, number>();
      for (const row of tagRows) {
        try {
          const tags: string[] = JSON.parse(row.tags);
          for (const tag of tags) {
            tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
          }
        } catch {
          // Skip unparseable tags
        }
      }

      const tagCloud = Array.from(tagCountMap.entries())
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count);

      const totalTags = tagCountMap.size;

      return {
        recentNotes,
        recentPapers,
        stats: {
          totalNotes: noteCount,
          totalPapers: paperCount,
          totalTags,
          pendingActions: pendingCount,
        },
        tagCloud,
      };
    },
  };
}
