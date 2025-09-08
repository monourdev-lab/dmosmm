import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { NotificationService } from '@/services/notifications/NotificationService';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validation schema for marking notifications as read
const markReadSchema = z.object({
  notificationIds: z.array(z.string()).min(1, 'At least one notification ID is required').max(50, 'Maximum 50 notifications can be marked at once')
});

/**
 * GET /api/notifications/price-alerts - Get price alert notifications
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);

    const notificationService = new NotificationService();
    const notifications = await notificationService.getInAppNotifications(session.user.id, limit);

    // Get unread count
    const unreadCount = await prisma.alertNotification.count({
      where: {
        userId: session.user.id,
        type: 'IN_APP',
        status: { not: 'READ' }
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        unreadCount
      }
    });

  } catch (error) {
    console.error('Error fetching price alert notifications:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/notifications/price-alerts - Mark notifications as read
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = markReadSchema.parse(body);

    // Mark notifications as read
    const result = await prisma.alertNotification.updateMany({
      where: {
        id: { in: validatedData.notificationIds },
        userId: session.user.id,
        type: 'IN_APP'
      },
      data: {
        status: 'READ',
        readAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: `${result.count} notifications marked as read`,
      data: { updatedCount: result.count }
    });

  } catch (error) {
    console.error('Error marking notifications as read:', error);
    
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
