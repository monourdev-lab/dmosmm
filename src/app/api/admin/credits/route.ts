import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { getUserBalance } from '@/services/stockApi';

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  try {
    // Get API credits from external API
    const apiResponse = await getUserBalance();
    let apiCredits = 0;
    
    if (apiResponse.success && apiResponse.balance) {
      apiCredits = parseFloat(String(apiResponse.balance));
    }

    // Get or create API credit record in database
    let apiCreditRecord = await prisma.apiCredit.findFirst();
    
    if (!apiCreditRecord) {
      // Create initial record with current balance
      apiCreditRecord = await prisma.apiCredit.create({
        data: {
          currentBalance: apiCredits,
          totalUsed: 0
        }
      });
    } else {
      // Update the current balance from API
      await prisma.apiCredit.update({
        where: { id: apiCreditRecord.id },
        data: { 
          currentBalance: apiCredits,
          lastUpdated: new Date()
        }
      });
      apiCreditRecord.currentBalance = apiCredits;
    }

    // Get total user credits assigned
    const userCreditsStats = await prisma.user.aggregate({
      _sum: {
        credits: true,
        totalCreditsUsed: true
      }
    });

    // Get recent credit transactions
    const recentTransactions = await prisma.creditTransaction.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        apiCredits: {
          current: apiCredits,
          totalUsed: apiCreditRecord.totalUsed,
          lastUpdated: apiCreditRecord.lastUpdated
        },
        userCredits: {
          totalAssigned: userCreditsStats._sum.credits || 0,
          totalUsed: userCreditsStats._sum.totalCreditsUsed || 0,
          available: (userCreditsStats._sum.credits || 0) - (userCreditsStats._sum.totalCreditsUsed || 0)
        },
        recentTransactions: recentTransactions.map(tx => ({
          id: tx.id,
          amount: tx.amount,
          description: tx.description,
          userName: tx.user.name,
          userEmail: tx.user.email,
          createdAt: tx.createdAt
        }))
      }
    });

  } catch (error) {
    console.error('Get credits error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch credit information' },
      { status: 500 }
    );
  }
}
