import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 });
    }

    // Get user with current subscription and plan details - simplified for debugging
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        plan: true,
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 1
        },
        creditTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 20 // Last 20 transactions
        },
        marketplaceOrders: {
          orderBy: { createdAt: 'desc' },
          take: 20
        }
      }
    });

    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'User not found'
      }, { status: 404 });
    }

    // Get active subscription details
    const activeSubscription = user.userSubscriptions[0];
    
    let subscription = null;
    if (activeSubscription) {
      subscription = {
        id: activeSubscription.id,
        plan: activeSubscription.plan.name,
        status: activeSubscription.status.toLowerCase(),
        credits: activeSubscription.creditsTotal,
        creditsUsed: activeSubscription.creditsUsed,
        price: activeSubscription.plan.price || 0,
        currency: 'USD',
        renewalDate: activeSubscription.endDate?.toISOString() || null,
        autoRenewal: false, // You might want to add this field to schema
        startDate: activeSubscription.startDate.toISOString(),
        type: activeSubscription.type
      };
    } else if (user.planId && user.plan) {
      // Fallback to user's plan if no active subscription
      subscription = {
        id: user.planId,
        plan: user.plan.name,
        status: user.planEndDate && user.planEndDate > new Date() ? 'active' : 'expired',
        credits: user.planCredits || user.credits,
        creditsUsed: user.totalCreditsUsed,
        price: user.plan.price || 0,
        currency: 'USD',
        renewalDate: user.planEndDate?.toISOString() || null,
        autoRenewal: false,
        startDate: user.planStartDate?.toISOString() || user.createdAt.toISOString(),
        type: user.planType
      };
    }

    // Transform credit transactions to match frontend interface
    const transactions = user.creditTransactions.map(transaction => {
      const absAmount = Math.abs(transaction.amount);
      return {
        id: transaction.id,
        type: transaction.type === 'EARNED' ? 'bonus' : 
              transaction.type === 'SPENT' ? 'purchase' : 
              transaction.type === 'REFUND' ? 'refund' : 'bonus',
        description: transaction.description,
        amount: absAmount * 0.01, // Assuming 1 credit = $0.01, adjust as needed
        currency: 'USD',
        credits: absAmount,
        date: transaction.createdAt.toISOString(),
        status: 'completed',
        invoice: transaction.reference || undefined
      };
    });

    // Add marketplace orders as transactions
    const marketplaceTransactions = user.marketplaceOrders
      .filter(order => order.status === 'DELIVERED' || order.status === 'CONFIRMED')
      .map(order => ({
        id: `order_${order.id}`,
        type: 'purchase' as const,
        description: `شراء من المتجر - طلب #${order.id.substring(0, 8)}`,
        amount: order.totalAmount,
        currency: order.currency,
        credits: 0, // Marketplace orders don't give credits directly
        date: order.completedAt?.toISOString() || order.createdAt.toISOString(),
        status: 'completed' as const,
        invoice: `INV-${order.id}`
      }));

    // Combine and sort all transactions
    const allTransactions = [...transactions, ...marketplaceTransactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 20);

    // Calculate statistics
    const totalDownloads = user.downloadCount;
    const totalPayments = allTransactions
      .filter(t => t.type === 'purchase' && t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const memberSince = user.createdAt.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long'
    });

    return NextResponse.json({
      success: true,
      data: {
        subscription,
        transactions: allTransactions,
        stats: {
          totalDownloads,
          totalPayments,
          memberSince,
          currentCredits: user.credits,
          totalCreditsUsed: user.totalCreditsUsed
        }
      }
    });

  } catch (error) {
    console.error('Error fetching billing data:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}
