import type Database from 'better-sqlite3';
import type { Note, Paper } from '@/types';
import type { NoteService } from './note-service';
import type { PaperService } from './paper-service';
import type { NotePaperLinkService } from './note-paper-link';
import { summarizePaper, summaryToMarkdown, type PaperSummary } from './summarize-service';

interface SaveToNoteRequest {
  paper: Paper;
  noteId?: string;
  summarize: boolean;
}

interface SaveToNoteResponse {
  note: Note;
  paper: Paper;
  summary?: PaperSummary;
}

export interface SaveToNoteService {
  saveToNote(request: SaveToNoteRequest): Promise<SaveToNoteResponse>;
}

function buildBasicMarkdown(paper: Paper): string {
  const authors = paper.authors.join(', ');
  const abstractText = paper.abstract
    ? paper.abstract.length > 500
      ? paper.abstract.slice(0, 500) + '...'
      : paper.abstract
    : '';

  const lines: string[] = [
    '',
    '---',
    '',
    `## 📄 ${paper.title}`,
    `**Authors**: ${authors} | **Year**: ${paper.year}`,
    '',
  ];

  if (abstractText) {
    lines.push(`> ${abstractText}`);
    lines.push('');
  }

  lines.push(`[Link](${paper.url})`);

  return lines.join('\n');
}

export function createSaveToNoteService(
  db: Database.Database,
  noteService: NoteService,
  paperService: PaperService,
  linkService: NotePaperLinkService
): SaveToNoteService {
  return {
    async saveToNote(request) {
      const { paper: inputPaper, noteId, summarize: doSummarize } = request;

      // 1. Save paper to DB (deduplication handled by paperService)
      const { id: _ignoreId, ...paperData } = inputPaper;
      const savedPaper = paperService.savePaper(paperData);

      // 2. Optionally generate summary
      let summary: PaperSummary | undefined;
      let contentToAppend: string;

      if (doSummarize) {
        try {
          summary = await summarizePaper(savedPaper);
          contentToAppend = '\n' + summaryToMarkdown(summary, savedPaper);
        } catch {
          // Fallback to basic metadata on LLM failure
          contentToAppend = buildBasicMarkdown(savedPaper);
        }
      } else {
        contentToAppend = buildBasicMarkdown(savedPaper);
      }

      // 3. Handle note
      let note: Note;

      if (noteId) {
        // Append to existing note
        const existing = noteService.getNote(noteId);
        if (!existing) {
          throw new Error(`Note not found: ${noteId}`);
        }

        const newContent = existing.content + contentToAppend;
        note = noteService.updateNote(noteId, { content: newContent });
      } else {
        // Create new note
        note = noteService.createNote({
          title: savedPaper.title,
          content: contentToAppend.trim(),
        });
      }

      // 4. Link paper to note
      try {
        note = linkService.linkPaperToNote(note.id, savedPaper.id);
      } catch {
        // If link already exists, fetch updated note
        note = noteService.getNote(note.id)!;
      }

      return {
        note,
        paper: savedPaper,
        summary,
      };
    },
  };
}
