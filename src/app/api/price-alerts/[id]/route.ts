import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validation schema for updating price alerts
const updateAlertSchema = z.object({
  targetPrice: z.number().min(1, 'Target price must be at least 1 credit').optional(),
  alertType: z.enum(['PRICE_DROP', 'PRICE_INCREASE', 'PRICE_EXACT']).optional(),
  isActive: z.boolean().optional()
});

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * GET /api/price-alerts/[id] - Get a specific price alert
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const alertId = params.id;

    // Find the alert and verify ownership
    const alert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId: session.user.id
      },
      include: {
        notifications: {
          orderBy: {
            createdAt: 'desc'
          },
          take: 10 // Latest 10 notifications
        }
      }
    });

    if (!alert) {
      return NextResponse.json(
        { error: 'Price alert not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { alert }
    });

  } catch (error) {
    console.error('Error fetching price alert:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/price-alerts/[id] - Update a price alert
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const alertId = params.id;
    const body = await request.json();
    
    // Validate input
    const validatedData = updateAlertSchema.parse(body);

    // Find the alert and verify ownership
    const existingAlert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId: session.user.id
      }
    });

    if (!existingAlert) {
      return NextResponse.json(
        { error: 'Price alert not found' },
        { status: 404 }
      );
    }

    // Prevent updating triggered alerts (unless just changing isActive status)
    if (existingAlert.isTriggered && Object.keys(validatedData).some(key => key !== 'isActive')) {
      return NextResponse.json(
        { error: 'Cannot modify triggered alerts. You can only activate/deactivate them.' },
        { status: 400 }
      );
    }

    // If reactivating a triggered alert, reset the trigger status
    const updateData: any = { ...validatedData };
    if (validatedData.isActive === true && existingAlert.isTriggered) {
      updateData.isTriggered = false;
      updateData.triggeredAt = null;
    }

    // Update the alert
    const updatedAlert = await prisma.priceAlert.update({
      where: { id: alertId },
      data: {
        ...updateData,
        updatedAt: new Date()
      },
      include: {
        notifications: {
          orderBy: {
            createdAt: 'desc'
          },
          take: 5
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Price alert updated successfully',
      data: { alert: updatedAlert }
    });

  } catch (error) {
    console.error('Error updating price alert:', error);
    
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
 * DELETE /api/price-alerts/[id] - Delete a price alert
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const alertId = params.id;

    // Find the alert and verify ownership
    const existingAlert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId: session.user.id
      }
    });

    if (!existingAlert) {
      return NextResponse.json(
        { error: 'Price alert not found' },
        { status: 404 }
      );
    }

    // Delete the alert (this will cascade delete notifications due to foreign key constraints)
    await prisma.priceAlert.delete({
      where: { id: alertId }
    });

    return NextResponse.json({
      success: true,
      message: 'Price alert deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting price alert:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
