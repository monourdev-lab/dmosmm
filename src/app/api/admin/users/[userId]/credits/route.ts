import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const assignCreditsSchema = z.object({
  amount: z.number().int().min(1, 'Amount must be at least 1'),
  description: z.string().min(1, 'Description is required'),
  planType: z.enum(['credit', 'monthly']).optional(), // Which plan to add credits to
  subscriptionId: z.string().optional(), // Specific subscription to add credits to
});

export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  const adminId = adminUser.id;
  const { userId } = params;

  try {
    
    const body = await request.json();
    const validatedData = assignCreditsSchema.parse(body);

    // Check if user exists and get their subscriptions
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Determine which plan to assign credits to
    let targetSubscription = null;
    let planDescription = '';
    
    if (validatedData.subscriptionId) {
      // Specific subscription selected
      targetSubscription = user.userSubscriptions.find(sub => sub.id === validatedData.subscriptionId);
      if (!targetSubscription) {
        return NextResponse.json(
          { error: 'Subscription not found or not active' },
          { status: 404 }
        );
      }
    } else if (validatedData.planType) {
      // Plan type specified - find the appropriate subscription
      if (validatedData.planType === 'monthly') {
        targetSubscription = user.userSubscriptions.find(sub => sub.type === 'TIME_BASED');
        if (!targetSubscription) {
          return NextResponse.json(
            { error: 'No active monthly subscription found' },
            { status: 404 }
          );
        }
      }
      // For 'credit' plan type, we'll add to user.credits (no targetSubscription)
    }
    
    // Use a transaction to ensure data consistency
    const result = await prisma.$transaction(async (tx) => {
      let updatedUser = null;
      let updatedSubscription = null;
      
      if (targetSubscription) {
        // Adding credits to a specific subscription
        updatedSubscription = await tx.userSubscription.update({
          where: { id: targetSubscription.id },
          data: {
            creditsTotal: targetSubscription.creditsTotal + validatedData.amount
          }
        });
        planDescription = `Credits added to ${targetSubscription.type === 'TIME_BASED' ? 'monthly' : 'credit'} subscription`;
      } else {
        // Adding credits to user's manual credit balance (credit plan)
        updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            credits: {
              increment: validatedData.amount
            }
          },
          select: { credits: true }
        });
        planDescription = 'Credits added to manual credit balance';
      }

      // Create credit transaction record with plan information
      const creditTransaction = await tx.creditTransaction.create({
        data: {
          userId,
          amount: validatedData.amount,
          type: 'EARNED',
          description: `${validatedData.description} (${planDescription})`,
          adminId,
          reference: targetSubscription 
            ? `SUBSCRIPTION_${targetSubscription.id}_${Date.now()}`
            : `MANUAL_CREDITS_${Date.now()}`
        }
      });

      // Log admin action
      try {
        await tx.adminLog.create({
          data: {
            adminId,
            targetUserId: userId,
            action: 'CREDIT_ADDED',
            details: JSON.stringify({
              amount: validatedData.amount,
              description: validatedData.description,
              planType: validatedData.planType,
              subscriptionId: validatedData.subscriptionId,
              targetType: targetSubscription ? 'subscription' : 'manual_credits',
              previousCredits: targetSubscription ? targetSubscription.creditsTotal : user.credits,
              newCredits: targetSubscription 
                ? targetSubscription.creditsTotal + validatedData.amount
                : (updatedUser?.credits || user.credits + validatedData.amount)
            }),
            ipAddress: request.headers.get('x-forwarded-for') || 
                       request.headers.get('x-real-ip') || 
                       'unknown'
          }
        });
      } catch (logError) {
        console.warn('Failed to create admin log:', logError);
        // Continue without failing the whole operation
      }

      return { updatedUser, updatedSubscription, creditTransaction };
    });

    // Prepare response data based on what was updated
    const responseData = {
      userId,
      userName: user.name,
      userEmail: user.email,
      creditsAdded: validatedData.amount,
      transactionId: result.creditTransaction.id,
      planType: validatedData.planType || (targetSubscription ? 'subscription' : 'manual'),
      ...(result.updatedUser ? {
        newManualCreditBalance: result.updatedUser.credits
      } : {}),
      ...(result.updatedSubscription ? {
        subscriptionId: result.updatedSubscription.id,
        newSubscriptionCredits: result.updatedSubscription.creditsTotal
      } : {})
    };
    
    const planTypeName = targetSubscription 
      ? (targetSubscription.type === 'TIME_BASED' ? 'monthly subscription' : 'subscription plan')
      : 'manual credit balance';

    return NextResponse.json({
      success: true,
      message: `Successfully assigned ${validatedData.amount} credits to ${user.name}'s ${planTypeName}`,
      data: responseData
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: error.issues[0].message
        },
        { status: 400 }
      );
    }

    console.error('Assign credits error:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    console.error('Error details:', {
      userId,
      adminId: adminUser?.id,
      errorMessage,
      errorStack
    });
    return NextResponse.json(
      { 
        error: 'Failed to assign credits',
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      },
      { status: 500 }
    );
  }
}
