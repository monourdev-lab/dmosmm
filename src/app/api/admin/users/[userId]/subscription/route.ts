import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  const adminUser = authResponse.user;
  const { userId } = params;

  try {
    const { planType, planName, credits, startDate, endDate } = await request.json();

    if (!planType || !planName || !credits) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (planType === 'TIME_BASED' && (!startDate || !endDate)) {
      return NextResponse.json(
        { error: 'Start date and end date are required for time-based plans' },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Create or find plan
    let plan = await prisma.plan.findFirst({
      where: {
        name: planName,
        type: planType,
        credits: parseInt(credits)
      }
    });

    if (!plan) {
      // Create new plan if it doesn't exist
      plan = await prisma.plan.create({
        data: {
          name: planName,
          type: planType,
          credits: parseInt(credits),
          durationDays: planType === 'TIME_BASED' && startDate && endDate 
            ? Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))
            : null,
          description: `Plan created by admin for ${planType === 'TIME_BASED' ? 'time-based' : 'credit-based'} subscription`
        }
      });
    }

    // Check if user already has any active subscriptions
    const existingActiveSubscriptions = await prisma.userSubscription.findMany({
      where: {
        userId,
        status: 'ACTIVE'
      }
    });

    // Only update the user's primary plan fields if this is their very first subscription
    if (existingActiveSubscriptions.length === 0 && (!user.planType || user.planType === 'NONE')) {
      // This is the user's first subscription - set as primary plan
      await prisma.user.update({
        where: { id: userId },
        data: {
          planType,
          planId: plan.id,
          planStartDate: startDate ? new Date(startDate) : new Date(),
          planEndDate: planType === 'TIME_BASED' && endDate ? new Date(endDate) : null,
          planCredits: parseInt(credits),
          credits: parseInt(credits) // Set initial credits for first plan only
        }
      });
    }
    // If user already has subscriptions, don't update the user's main fields or credits
    // Each subscription will track its own credits independently

    // Create user subscription record
    await prisma.userSubscription.create({
      data: {
        userId,
        planId: plan.id,
        type: planType,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: planType === 'TIME_BASED' && endDate ? new Date(endDate) : null,
        creditsTotal: parseInt(credits),
        creditsUsed: 0,
        status: 'ACTIVE',
        createdBy: adminUser.id
      }
    });

    // Add credit transaction record for the new plan
    await prisma.creditTransaction.create({
      data: {
        userId,
        amount: parseInt(credits), // Record the credits added by this plan
        type: 'EARNED',
        description: user.credits > 0 
          ? `Additional plan assigned: ${planName} (+${parseInt(credits)} credits)` 
          : `New subscription assigned: ${planName}`,
        adminId: adminUser.id,
        reference: plan.id
      }
    });

    // Log admin action
    await prisma.adminLog.create({
      data: {
        action: 'SUBSCRIPTION_ASSIGNED',
        details: JSON.stringify({
          planName,
          planType,
          credits: parseInt(credits),
          startDate,
          endDate
        }),
        ipAddress: request.headers.get('x-forwarded-for') || 
                  request.headers.get('x-real-ip') || 
                  'unknown',
        admin: {
          connect: { id: adminUser.id }
        },
        targetUser: {
          connect: { id: userId }
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Subscription assigned successfully'
    });

  } catch (error) {
    console.error('Assign subscription error:', error);
    return NextResponse.json(
      { error: 'Failed to assign subscription' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  const adminUser = authResponse.user;
  const { userId } = params;

  try {
    const { action } = await request.json(); // 'cancel', 'suspend', 'activate'

    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const activeSubscription = user.userSubscriptions[0];
    if (!activeSubscription) {
      return NextResponse.json(
        { error: 'No active subscription found' },
        { status: 404 }
      );
    }

    let newStatus: 'ACTIVE' | 'CANCELLED' | 'SUSPENDED' = 'ACTIVE';
    let newUserStatus: 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'INACTIVE' = user.status;

    switch (action) {
      case 'cancel':
        newStatus = 'CANCELLED';
        newUserStatus = 'SUSPENDED';
        break;
      case 'suspend':
        newStatus = 'SUSPENDED';
        newUserStatus = 'SUSPENDED';
        break;
      case 'activate':
        newStatus = 'ACTIVE';
        newUserStatus = 'ACTIVE';
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }

    // Update subscription status
    await prisma.userSubscription.update({
      where: { id: activeSubscription.id },
      data: { status: newStatus }
    });

    // Update user status if needed
    if (user.status !== newUserStatus) {
      await prisma.user.update({
        where: { id: userId },
        data: { status: newUserStatus }
      });
    }

    // Log admin action
    await prisma.adminLog.create({
      data: {
        action: `SUBSCRIPTION_${action.toUpperCase()}`,
        details: JSON.stringify({
          subscriptionId: activeSubscription.id,
          previousStatus: activeSubscription.status,
          newStatus
        }),
        ipAddress: request.headers.get('x-forwarded-for') || 
                  request.headers.get('x-real-ip') || 
                  'unknown',
        admin: {
          connect: { id: adminUser.id }
        },
        targetUser: {
          connect: { id: userId }
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: `Subscription ${action}ed successfully`
    });

  } catch (error) {
    console.error('Update subscription error:', error);
    return NextResponse.json(
      { error: 'Failed to update subscription' },
      { status: 500 }
    );
  }
}
