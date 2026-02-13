import { NextRequest, NextResponse } from 'next/server';
import { searchPapers } from '@/lib/paper-search';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const source = (searchParams.get('source') ?? 'all') as
    | 'arxiv'
    | 'semantic_scholar'
    | 'all';
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const pageSize = parseInt(searchParams.get('pageSize') ?? '10', 10);

  if (!q || q.trim() === '') {
    return NextResponse.json(
      { success: false, error: 'Query parameter "q" is required' },
      { status: 400 }
    );
  }

  try {
    const result = await searchPapers(q, { source, page, pageSize });
    return NextResponse.json({
      success: true,
      data: result.papers,
      total: result.total,
      page,
      pageSize,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Search failed';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
