import { NextResponse } from 'next/server';
import { getMaintenanceStatus } from '@/lib/maintenance';

export async function GET() {
  try {
    const status = await getMaintenanceStatus();
    return NextResponse.json(status);
  } catch (error) {
    console.error('Error fetching maintenance status:', error);
    return NextResponse.json(
      { enabled: false, error: 'Failed to fetch maintenance status' },
      { status: 500 }
    );
  }
}
