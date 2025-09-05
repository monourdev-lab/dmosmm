import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createPlanSchema = z.object({
  name: z.string().min(1, 'Plan name is required'),
  type: z.enum(['TIME_BASED', 'CREDIT_BASED']),
  credits: z.number().int().min(1, 'Credits must be at least 1'),
  durationDays: z.number().int().min(1).optional(),
  price: z.number().min(0).optional(),
  description: z.string().optional(),
});

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || '';
    const active = searchParams.get('active') || '';

    // Build where clause
    const where: any = {};
    if (type) {
      where.type = type;
    }
    if (active === 'true') {
      where.isActive = true;
    } else if (active === 'false') {
      where.isActive = false;
    }

    const plans = await prisma.plan.findMany({
      where,
      select: {
        id: true,
        name: true,
        type: true,
        credits: true,
        durationDays: true,
        price: true,
        description: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            subscriptions: true,
            users: true
          }
        }
      },
      orderBy: [
        { isActive: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    return NextResponse.json({
      success: true,
      data: plans.map(plan => ({
        ...plan,
        subscriptionCount: plan._count.subscriptions,
        userCount: plan._count.users,
        _count: undefined
      }))
    });

  } catch (error) {
    console.error('Get plans error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch plans' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  const adminUser = authResponse.user;

  try {
    const body = await request.json();
    const validatedData = createPlanSchema.parse(body);

    // Check if plan with same name already exists
    const existingPlan = await prisma.plan.findFirst({
      where: { 
        name: validatedData.name,
        type: validatedData.type 
      }
    });

    if (existingPlan) {
      return NextResponse.json(
        { error: 'Plan with this name and type already exists' },
        { status: 409 }
      );
    }

    // Create new plan
    const plan = await prisma.plan.create({
      data: {
        name: validatedData.name,
        type: validatedData.type,
        credits: validatedData.credits,
        durationDays: validatedData.durationDays || null,
        price: validatedData.price || null,
        description: validatedData.description || null,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        type: true,
        credits: true,
        durationDays: true,
        price: true,
        description: true,
        isActive: true,
        createdAt: true
      }
    });

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'PLAN_CREATED',
        details: JSON.stringify({
          planId: plan.id,
          planName: plan.name,
          planType: plan.type,
          credits: plan.credits
        }),
        ipAddress: request.headers.get('x-forwarded-for') || 
                   request.headers.get('x-real-ip') || 
                   'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      data: plan,
      message: 'Plan created successfully'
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

    console.error('Create plan error:', error);
    return NextResponse.json(
      { error: 'Failed to create plan' },
      { status: 500 }
    );
  }
}
