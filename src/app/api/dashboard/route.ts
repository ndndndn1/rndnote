import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createDashboardService } from '@/lib/dashboard-service';

export async function GET() {
  try {
    const service = createDashboardService(getDb());
    const data = service.getDashboardData();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}
