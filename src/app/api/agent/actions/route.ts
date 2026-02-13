import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createAgentActionService } from '@/lib/agent-action-service';
import type { AgentActionStatus } from '@/types';

function getService() {
  return createAgentActionService(getDb());
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') as AgentActionStatus | null;
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') ?? '20', 10);

  const service = getService();
  const { actions, total } = service.listActions({
    status: status ?? undefined,
    page,
    pageSize,
  });

  return NextResponse.json({
    success: true,
    data: actions,
    total,
    page,
    pageSize,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, description, payload } = body;

    if (!type || !description) {
      return NextResponse.json(
        { success: false, error: 'type and description are required' },
        { status: 400 }
      );
    }

    const service = getService();
    const action = service.createAction({
      type,
      description,
      payload: payload ?? {},
    });

    return NextResponse.json(
      { success: true, data: action },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
