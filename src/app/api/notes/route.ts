import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createNoteService } from '@/lib/note-service';

function getService() {
  return createNoteService(getDb());
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') ?? '20', 10);
  const tag = searchParams.get('tag') ?? undefined;
  const search = searchParams.get('search') ?? undefined;

  const service = getService();
  const { notes, total } = service.listNotes({ page, pageSize, tag, search });

  return NextResponse.json({
    success: true,
    data: notes,
    total,
    page,
    pageSize,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, tags } = body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Title is required' },
        { status: 400 }
      );
    }

    const service = getService();
    const note = service.createNote({ title, content, tags });

    return NextResponse.json({ success: true, data: note }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
