import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    return NextResponse.json({
      success: true,
      message: 'Billing API working!',
      data: {
        subscription: null,
        transactions: [],
        stats: {
          totalDownloads: 0,
          totalPayments: 0,
          memberSince: new Date().toISOString(),
          currentCredits: 100,
          totalCreditsUsed: 0
        }
      }
    });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}
