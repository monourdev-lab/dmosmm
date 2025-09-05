import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    
    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 });
    }

    // Find the user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Reset user credits to 0 and set planType to NONE if they had credits but no active plan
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
    if (user.credits > 0) {
      await prisma.creditTransaction.create({
        data: {
          userId: user.id,
          amount: -user.credits,
          type: 'ADMIN_ADJUSTMENT',
          description: 'Plan removal credit reset - Manual fix'
        }
      });
    }

    return NextResponse.json({
      success: true,
      message: `User ${email} credits reset from ${user.credits} to 0`,
      data: {
        previousCredits: user.credits,
        newCredits: 0,
        planType: 'NONE'
      }
    });

  } catch (error) {
    console.error('Fix user credits error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
