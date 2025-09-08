import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { getSchedulerInstance } from '@/services/scheduler/PriceTrackingScheduler';
import { z } from 'zod';

// Validation schema for scheduler actions
const schedulerActionSchema = z.object({
  action: z.enum(['start', 'stop', 'restart', 'trigger']),
  jobType: z.enum(['main', 'cleanup', 'healthCheck']).optional()
});

/**
 * GET /api/admin/price-tracking/scheduler - Get scheduler status
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    // Check if user is admin
    if (!session?.user?.id || !session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const scheduler = getSchedulerInstance();
    const status = scheduler.getStatus();

    return NextResponse.json({
      success: true,
      data: {
        status,
        environment: {
          nodeEnv: process.env.NODE_ENV,
          priceTrackingEnabled: process.env.ENABLE_PRICE_TRACKING === 'true',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      }
    });

  } catch (error) {
    console.error('Error getting scheduler status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/price-tracking/scheduler - Control scheduler
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    // Check if user is admin
    if (!session?.user?.id || !session?.user?.role || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = schedulerActionSchema.parse(body);

    const scheduler = getSchedulerInstance();
    let result: any = {};

    switch (validatedData.action) {
      case 'start':
        scheduler.start();
        result = { message: 'Scheduler started successfully' };
        break;

      case 'stop':
        scheduler.stop();
        result = { message: 'Scheduler stopped successfully' };
        break;

      case 'restart':
        scheduler.restart();
        result = { message: 'Scheduler restarted successfully' };
        break;

      case 'trigger':
        if (!validatedData.jobType) {
          return NextResponse.json(
            { error: 'jobType is required for trigger action' },
            { status: 400 }
          );
        }
        
        await scheduler.triggerJob(validatedData.jobType);
        result = { message: `${validatedData.jobType} job triggered successfully` };
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }

    // Get updated status
    const status = scheduler.getStatus();

    return NextResponse.json({
      success: true,
      ...result,
      data: { status }
    });

  } catch (error) {
    console.error('Error controlling scheduler:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
