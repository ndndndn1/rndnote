import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';

function getService() {
  return createNoteService(getDb());
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const service = getService();
  const note = service.getNote(params.id);

  if (!note) {
    return NextResponse.json(
      { success: false, error: 'Note not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: note });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { title, content, tags } = body;

    const service = getService();
    const note = service.updateNote(params.id, { title, content, tags });

    return NextResponse.json({ success: true, data: note });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      return NextResponse.json(
        { success: false, error: 'Note not found' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const service = getService();
  const deleted = service.deleteNote(params.id);

  if (!deleted) {
    return NextResponse.json(
      { success: false, error: 'Note not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: null });
}
