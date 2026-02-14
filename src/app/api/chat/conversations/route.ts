import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createChatService } from '@/lib/chat-service';

function getService() {
  return createChatService(getDb());
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, noteId } = body;

    const service = getService();
    const conversation = service.createConversation({ title, noteId });

    return NextResponse.json(
      { success: true, data: conversation },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
