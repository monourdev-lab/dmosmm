import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 });
    }

    // Get current user to check their current plan
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        plan: true,
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'User not found'
      }, { status: 404 });
    }

    // Get all active plans
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' }
    });

    // Get current plan name
    const currentPlanName = user.userSubscriptions[0]?.plan.name || user.plan?.name || null;

    // Transform plans to match frontend interface
    const transformedPlans = plans.map(plan => {
      // Create features based on plan type and details
      const features = [];
      
      if (plan.credits) {
        features.push(`${plan.credits.toLocaleString()} نقطة تحميل`);
      }
      
      if (plan.type === 'TIME_BASED' && plan.durationDays) {
        if (plan.durationDays <= 30) {
          features.push(`صالح لمدة ${plan.durationDays} يوم`);
        } else if (plan.durationDays <= 365) {
          const months = Math.round(plan.durationDays / 30);
          features.push(`صالح لمدة ${months} شهر`);
        } else {
          const years = Math.round(plan.durationDays / 365);
          features.push(`صالح لمدة ${years} سنة`);
        }
      } else if (plan.type === 'CREDIT_BASED') {
        features.push('باقة نقاط بلا انتهاء');
      }

      // Add basic features based on price tier
      if (plan.price && plan.price >= 100) {
        features.push('دعم فني مخصص');
        features.push('أولوية التحميل');
        features.push('إضافات مجانية');
      } else if (plan.price && plan.price >= 50) {
        features.push('دعم فني مميز');
        features.push('خصومات حصرية');
      } else {
        features.push('دعم فني أساسي');
      }

      return {
        id: plan.id,
        name: plan.name,
        credits: plan.credits,
        price: plan.price || 0,
        features,
        popular: plan.name.toLowerCase().includes('ذهبي') || plan.name.toLowerCase().includes('gold'), // Mark gold plans as popular
        type: plan.type,
        durationDays: plan.durationDays,
        description: plan.description
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        plans: transformedPlans,
        currentPlan: currentPlanName
      }
    });

  } catch (error) {
    console.error('Error fetching plans:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}
