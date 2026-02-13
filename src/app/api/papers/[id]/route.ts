import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createPaperService } from '@/lib/paper-service';

function getService() {
  return createPaperService(getDb());
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const service = getService();
  const paper = service.getPaper(params.id);

  if (!paper) {
    return NextResponse.json(
      { success: false, error: 'Paper not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: paper });
}
