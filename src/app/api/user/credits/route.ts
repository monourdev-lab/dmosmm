import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'غير مصرح لك بالدخول' },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Get user with all subscription data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userSubscriptions: {
          where: {
            status: 'ACTIVE',
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } }
            ]
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'المستخدم غير موجود' },
        { status: 404 }
      );
    }

    // Calculate total available credits
    let totalCredits = user.credits || 0; // Manual/base credits

    // Add credits from active subscriptions
    const activeSubscriptions = user.userSubscriptions || [];
    
    let subscriptionCredits = 0;
    let monthlyCredits = 0;
    let hasActiveMonthly = false;
    let hasActiveCreditBased = false;

    for (const subscription of activeSubscriptions) {
      const remainingCredits = (subscription.creditsTotal || 0) - (subscription.creditsUsed || 0);
      
      if (subscription.type === 'TIME_BASED' && remainingCredits > 0) {
        monthlyCredits += remainingCredits;
        hasActiveMonthly = true;
      } else if (subscription.type === 'CREDIT_BASED' && remainingCredits > 0) {
        subscriptionCredits += remainingCredits;
        hasActiveCreditBased = true;
      }
    }

    // Calculate display strategy
    let displayCredits = totalCredits; // Default to manual credits
    let showMonthlyCredits = false;
    let showCreditBasedSubscription = false;

    // If user has active monthly subscription, show monthly credits in sidebar
    if (hasActiveMonthly) {
      showMonthlyCredits = true;
    }

    // If user has active credit-based subscription, show it separately
    if (hasActiveCreditBased) {
      showCreditBasedSubscription = true;
    }

    // For the main dashboard display, prioritize manual credits
    // unless they have no manual credits but have subscription credits
    if (totalCredits === 0 && subscriptionCredits > 0) {
      displayCredits = subscriptionCredits;
    }

    return NextResponse.json({
      success: true,
      data: {
        // Main credits to display in dashboard header
        totalCredits: displayCredits,
        
        // Breakdown for sidebar
        manualCredits: totalCredits,
        subscriptionCredits: subscriptionCredits,
        monthlyCredits: monthlyCredits,
        
        // Display flags
        showMonthlyCredits,
        showCreditBasedSubscription,
        hasActiveMonthly,
        hasActiveCreditBased,
        
        // Raw subscription data
        activeSubscriptions: activeSubscriptions.map(sub => ({
          id: sub.id,
          type: sub.type,
          creditsTotal: sub.creditsTotal,
          creditsUsed: sub.creditsUsed,
          creditsRemaining: (sub.creditsTotal || 0) - (sub.creditsUsed || 0),
          endDate: sub.endDate,
          status: sub.status
        }))
      }
    });

  } catch (error) {
    console.error('Error fetching user credits:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في الخادم' },
      { status: 500 }
    );
  }
}
