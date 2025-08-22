import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user with credit transactions
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        credits: true,
        creditTransactions: {
          select: {
            amount: true,
            type: true,
            description: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Calculate manual credits only (exclude subscription assignments)
    const manualEarned = user.creditTransactions
      .filter(tx => tx.type === 'EARNED' && !tx.description.includes('Subscription assigned'))
      .reduce((sum, tx) => sum + tx.amount, 0);
      
    const spentFromCredit = user.creditTransactions
      .filter(tx => tx.type === 'SPENT' && tx.description.includes('Credit Plan'))
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
      
    const manualCreditsRemaining = Math.max(0, manualEarned - spentFromCredit);

    return NextResponse.json({
      success: true,
      data: {
        totalUserCredits: user.credits,
        manualCreditsOnly: manualCreditsRemaining,
        manualEarned,
        spentFromCredit
      }
    });

  } catch (error) {
    console.error('Error fetching manual credits:', error);
    return NextResponse.json(
      { error: 'Failed to fetch manual credits' },
      { status: 500 }
    );
  }
}
