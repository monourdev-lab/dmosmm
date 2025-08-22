import { NextRequest, NextResponse } from 'next/server';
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

    // Fetch user from database with subscription data
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        credits: true,
        totalCreditsUsed: true,
        role: true,
        status: true,
        planType: true,
        downloadCount: true,
        createdAt: true,
        updatedAt: true,
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            status: true,
            creditsTotal: true,
            creditsUsed: true,
            startDate: true,
            endDate: true,
            plan: {
              select: {
                name: true,
                type: true,
                credits: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Format profile data
    const profile = {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      company: '', // Add company field to user model if needed
      country: 'SA', // Add country field to user model if needed
      credits: user.credits,
      totalCreditsUsed: user.totalCreditsUsed,
      role: user.role,
      status: user.status,
      planType: user.planType,
      downloadCount: user.downloadCount,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    };

    return NextResponse.json({
      success: true,
      data: profile,
      user: user // Also include user object for dashboard layout
    });
    
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
