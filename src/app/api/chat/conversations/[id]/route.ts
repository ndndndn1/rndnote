import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createChatService } from '@/lib/chat-service';

function getService() {
  return createChatService(getDb());
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const service = getService();
  const conversation = service.getConversation(params.id);

  if (!conversation) {
    return NextResponse.json(
      { success: false, error: 'Conversation not found' },
      { status: 404 }
    );
  }

  const messages = service.getMessages(params.id);

  return NextResponse.json({
    success: true,
    data: { conversation, messages },
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const service = getService();
  const deleted = service.deleteConversation(params.id);

  if (!deleted) {
    return NextResponse.json(
      { success: false, error: 'Conversation not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true });
}
