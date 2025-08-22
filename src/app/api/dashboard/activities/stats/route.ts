import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { ActivityLogger } from '@/lib/ActivityLogger';
import { formatArabicDate } from '@/lib/dateUtils';

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    
    // Days parameter (default 30 days)
    const days = Math.min(365, Math.max(1, parseInt(searchParams.get('days') || '30')));

    // Get activity statistics
    const stats = await ActivityLogger.getActivityStats(userId, days);

    // Format activity by day data with Arabic dates
    const formattedActivitiesByDay = stats.activitiesByDay.map(item => ({
      date: item.date,
      formattedDate: formatArabicDate(new Date(item.date)),
      count: item.count,
    }));

    return NextResponse.json({
      success: true,
      data: {
        ...stats,
        activitiesByDay: formattedActivitiesByDay,
        period: {
          days,
          startDate: new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
          endDate: new Date().toISOString(),
        },
      },
    });

  } catch (error) {
    console.error('Dashboard activities stats API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch activity statistics',
        details: process.env.NODE_ENV === 'development' ? error : undefined 
      },
      { status: 500 }
    );
  }
}
