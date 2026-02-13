import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createAgentActionService } from '@/lib/agent-action-service';

function getService() {
  return createAgentActionService(getDb());
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const service = getService();
  const action = service.getAction(params.id);

  if (!action) {
    return NextResponse.json(
      { success: false, error: 'Action not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: action });
}
