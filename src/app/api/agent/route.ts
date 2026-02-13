import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { handleAgentCommand } from '@/lib/agent-api';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { command, params } = body;

    if (!command) {
      return NextResponse.json(
        { success: false, error: 'Missing required field: command' },
        { status: 400 }
      );
    }

    const result = await handleAgentCommand(getDb(), {
      command,
      params: params ?? {},
    });

    const status = result.success ? 200 : 400;
    return NextResponse.json(result, { status });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
