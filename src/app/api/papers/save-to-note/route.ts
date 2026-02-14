import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';
import { createPaperService } from '@/lib/paper-service';
import { createNotePaperLinkService } from '@/lib/note-paper-link';
import { createSaveToNoteService } from '@/lib/save-to-note-service';
import { validatePaper } from '@/types';

function getService() {
  const db = getDb();
  return createSaveToNoteService(
    db,
    createNoteService(db),
    createPaperService(db),
    createNotePaperLinkService(db)
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { paper, noteId, summarize } = body;

    if (!paper || !paper.title) {
      return NextResponse.json(
        { success: false, error: 'Paper data is required' },
        { status: 400 }
      );
    }

    const service = getService();

    const result = await service.saveToNote({
      paper,
      noteId,
      summarize: summarize ?? false,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';

    if (errorMsg.includes('Note not found')) {
      return NextResponse.json(
        { success: false, error: errorMsg },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}
