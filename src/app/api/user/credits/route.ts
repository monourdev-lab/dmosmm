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
        plan: true, // Include the plan details if set by admin
        userSubscriptions: {
          where: {
            status: 'ACTIVE',
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } }
            ]
          },
          include: {
            plan: true // Include plan details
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

    // New, explicit computation model
    // 1) Manual credits: always take the user's base credits field (legacy manual wallet)
    const manualCredits = Math.max(0, user.credits || 0);

    // 2) Aggregate remaining credits from active subscriptions
    const activeSubscriptions = user.userSubscriptions || [];
    let creditSubscriptionsRemaining = 0;
    let monthlySubscriptionsRemaining = 0;
    let hasActiveMonthly = false;
    let hasActiveCreditBased = false;

    for (const sub of activeSubscriptions) {
      const remaining = Math.max(0, (sub.creditsTotal || 0) - (sub.creditsUsed || 0));
      if (sub.type === 'CREDIT_BASED') {
        creditSubscriptionsRemaining += remaining;
        if (remaining > 0) hasActiveCreditBased = true;
      } else if (sub.type === 'TIME_BASED') {
        monthlySubscriptionsRemaining += remaining;
        if (remaining > 0) hasActiveMonthly = true;
      }
    }

    // 3) Total wallet balance for display in header: manual + CREDIT_BASED subscriptions only
    const totalCreditBalance = manualCredits + creditSubscriptionsRemaining;

    return NextResponse.json({
      success: true,
      data: {
        // Header value
        totalCreditBalance,

        // Backward-compat fields (kept for existing frontend pieces)
        totalCredits: totalCreditBalance, // alias
        manualCredits,
        subscriptionCredits: creditSubscriptionsRemaining,
        monthlyCredits: monthlySubscriptionsRemaining,

        // Flags
        showMonthlyCredits: hasActiveMonthly,
        showCreditBasedSubscription: hasActiveCreditBased,
        hasActiveMonthly,
        hasActiveCreditBased,

        // Raw subscription data
        activeSubscriptions: activeSubscriptions.map(sub => ({
          id: sub.id,
          type: sub.type,
          creditsTotal: sub.creditsTotal,
          creditsUsed: sub.creditsUsed,
          creditsRemaining: Math.max(0, (sub.creditsTotal || 0) - (sub.creditsUsed || 0)),
          endDate: sub.endDate,
          status: sub.status,
          planName: sub.plan?.name || (sub.type === 'TIME_BASED' ? 'خطة شهرية' : 'خطة اعتمادات'),
          isAdminPlan: !!sub.createdBy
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
