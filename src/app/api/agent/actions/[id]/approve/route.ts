import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createAgentActionService } from '@/lib/agent-action-service';

function getService() {
  return createAgentActionService(getDb());
}

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const service = getService();
    const action = service.approveAction(params.id);

    // Auto-execute after approval
    const executed = service.executeAction(action.id);

    return NextResponse.json({ success: true, data: executed });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (message.includes('not found')) {
      return NextResponse.json(
        { success: false, error: 'Action not found' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 }
    );
  }
}
