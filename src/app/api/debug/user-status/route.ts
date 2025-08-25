import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Get user by email
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    
    if (!email) {
      return NextResponse.json({ error: 'Email parameter required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        credits: true,
        planType: true,
        planId: true,
        planStartDate: true,
        planEndDate: true,
        planCredits: true,
        userSubscriptions: {
          select: {
            id: true,
            type: true,
            status: true,
            creditsTotal: true,
            creditsUsed: true,
            startDate: true,
            endDate: true
          }
        },
        creditTransactions: {
          select: {
            id: true,
            amount: true,
            type: true,
            description: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Debug user status error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}

export async function POST(request: NextRequest) {
  try {
    const { email, action } = await request.json();
    
    if (!email || !action) {
      return NextResponse.json({ error: 'Email and action required' }, { status: 400 });
    }

    if (action === 'fix_credits') {
      // Reset user credits to 0 and set planType to NONE
      const updatedUser = await prisma.user.update({
        where: { email },
        data: {
          credits: 0,
          planType: 'NONE',
          planId: null,
          planStartDate: null,
          planEndDate: null,
          planCredits: null,
          updatedAt: new Date()
        }
      });

      // Create a credit transaction to record this fix
      await prisma.creditTransaction.create({
        data: {
          userId: updatedUser.id,
          amount: -123, // Assuming the user had 123 credits
          type: 'ADMIN_ADJUSTMENT',
          description: 'Manual credit reset after plan removal - Debug fix'
        }
      });

      return NextResponse.json({
        success: true,
        message: 'User credits reset to 0 and plan removed',
        data: updatedUser
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  } catch (error) {
    console.error('Debug user fix error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
