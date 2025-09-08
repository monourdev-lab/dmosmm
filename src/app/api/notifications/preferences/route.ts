import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validation schema for notification preferences
const preferencesSchema = z.object({
  emailAlerts: z.boolean().optional(),
  inAppAlerts: z.boolean().optional(),
  pushAlerts: z.boolean().optional(),
  alertFrequency: z.enum(['IMMEDIATE', 'DAILY', 'WEEKLY']).optional(),
  quietHoursStart: z.number().min(0).max(23).nullable().optional(),
  quietHoursEnd: z.number().min(0).max(23).nullable().optional(),
  timezone: z.string().optional()
}).refine(data => {
  // If either quiet hour is set, both should be set
  if ((data.quietHoursStart !== null && data.quietHoursStart !== undefined) || 
      (data.quietHoursEnd !== null && data.quietHoursEnd !== undefined)) {
    return (data.quietHoursStart !== null && data.quietHoursStart !== undefined) &&
           (data.quietHoursEnd !== null && data.quietHoursEnd !== undefined);
  }
  return true;
}, {
  message: "Both quietHoursStart and quietHoursEnd must be set together"
});

/**
 * GET /api/notifications/preferences - Get user notification preferences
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

    // Get or create preferences
    let preferences = await prisma.userNotificationPreference.findUnique({
      where: { userId: session.user.id }
    });

    // Create default preferences if none exist
    if (!preferences) {
      preferences = await prisma.userNotificationPreference.create({
        data: {
          userId: session.user.id,
          emailAlerts: true,
          inAppAlerts: true,
          pushAlerts: false,
          alertFrequency: 'IMMEDIATE',
          timezone: 'UTC'
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: { preferences }
    });

  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/notifications/preferences - Update notification preferences
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    // Validate input
    const validatedData = preferencesSchema.parse(body);

    // Update or create preferences
    const preferences = await prisma.userNotificationPreference.upsert({
      where: {
        userId: session.user.id
      },
      update: {
        ...validatedData,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        emailAlerts: validatedData.emailAlerts ?? true,
        inAppAlerts: validatedData.inAppAlerts ?? true,
        pushAlerts: validatedData.pushAlerts ?? false,
        alertFrequency: validatedData.alertFrequency ?? 'IMMEDIATE',
        quietHoursStart: validatedData.quietHoursStart,
        quietHoursEnd: validatedData.quietHoursEnd,
        timezone: validatedData.timezone ?? 'UTC'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Notification preferences updated successfully',
      data: { preferences }
    });

  } catch (error) {
    console.error('Error updating notification preferences:', error);
    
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

/**
 * DELETE /api/notifications/preferences - Reset to default preferences
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Reset to default preferences
    const preferences = await prisma.userNotificationPreference.upsert({
      where: {
        userId: session.user.id
      },
      update: {
        emailAlerts: true,
        inAppAlerts: true,
        pushAlerts: false,
        alertFrequency: 'IMMEDIATE',
        quietHoursStart: null,
        quietHoursEnd: null,
        timezone: 'UTC',
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        emailAlerts: true,
        inAppAlerts: true,
        pushAlerts: false,
        alertFrequency: 'IMMEDIATE',
        timezone: 'UTC'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Notification preferences reset to defaults',
      data: { preferences }
    });

  } catch (error) {
    console.error('Error resetting notification preferences:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
