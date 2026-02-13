import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createPaperService } from '@/lib/paper-service';

function getService() {
  return createPaperService(getDb());
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') ?? '20', 10);

  const service = getService();
  const { papers, total } = service.listPapers({ page, pageSize });

  return NextResponse.json({
    success: true,
    data: papers,
    total,
    page,
    pageSize,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { externalId, source, title, authors, abstract, year, doi, url, pdfUrl } = body;

    if (!externalId || !source || !title || !authors || !url) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const service = getService();
    const paper = service.savePaper({
      externalId,
      source,
      title,
      authors,
      abstract: abstract ?? '',
      year: year ?? 0,
      doi,
      url,
      pdfUrl,
    });

    return NextResponse.json({ success: true, data: paper }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Invalid request body' },
      { status: 400 }
    );
  }
}
