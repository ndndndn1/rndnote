import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createChatService } from '@/lib/chat-service';
import { chatStream } from '@/lib/ollama-client';
import type { ChatMessage } from '@/types';

function getService() {
  return createChatService(getDb());
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const noteId = searchParams.get('noteId') ?? undefined;

  const service = getService();
  const conversations = service.listConversations(noteId);

  return NextResponse.json({ success: true, data: conversations });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conversationId, message, noteId, stream } = body;

    if (!conversationId || !message) {
      return NextResponse.json(
        { success: false, error: 'conversationId and message are required' },
        { status: 400 }
      );
    }

    const service = getService();
    const conv = service.getConversation(conversationId);
    if (!conv) {
      return NextResponse.json(
        { success: false, error: 'Conversation not found' },
        { status: 404 }
      );
    }

    if (stream) {
      // Save user message first
      service.addMessage(conversationId, 'user', message);

      // Build messages for streaming
      const history = service.getMessages(conversationId);
      const chatMessages: ChatMessage[] = [
        {
          role: 'system',
          content: noteId
            ? `You are a research assistant helping expand ideas in a research note.\n\nHelp the user brainstorm, refine, and expand their research ideas.`
            : 'You are a research assistant helping expand ideas in a research note.',
        },
      ];

      const recentHistory = history.slice(-40);
      for (const msg of recentHistory) {
        chatMessages.push({ role: msg.role, content: msg.content });
      }

      const ollamaStream = chatStream(chatMessages);

      // Convert to SSE format
      const encoder = new TextEncoder();
      let fullResponse = '';

      const sseStream = new ReadableStream({
        async start(controller) {
          const reader = ollamaStream.getReader();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              fullResponse += value;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content: value })}\n\n`)
              );
            }
            // Save assistant message
            service.addMessage(conversationId, 'assistant', fullResponse);
            controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
            controller.close();
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: errorMsg })}\n\n`)
            );
            controller.close();
          }
        },
      });

      return new Response(sseStream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      });
    }

    // Non-streaming response
    let noteContext: string | undefined;
    if (noteId) {
      const { createNoteService } = await import('@/lib/note-service');
      const noteService = createNoteService(getDb());
      const note = noteService.getNote(noteId);
      if (note) {
        noteContext = `Title: ${note.title}\nContent: ${note.content}`;
      }
    }

    const response = await service.sendMessage(conversationId, message, noteContext);
    const messages = service.getMessages(conversationId);

    return NextResponse.json({
      success: true,
      data: { response, messages },
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}
