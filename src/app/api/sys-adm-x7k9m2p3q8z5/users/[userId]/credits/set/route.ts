import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  const { userId } = params;
  const adminUser = authResponse.user;

  try {
    const body = await request.json();
    const { credits, description } = body;

    // Validate credits
    if (typeof credits !== 'number' || credits < 0) {
      return NextResponse.json(
        { error: 'Credits must be a non-negative number' },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        credits: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const previousCredits = user.credits;
    const creditDifference = credits - previousCredits;

    // Update user credits
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { credits },
      select: {
        id: true,
        name: true,
        email: true,
        credits: true
      }
    });

    // Create credit transaction record
    await prisma.creditTransaction.create({
      data: {
        userId: userId,
        adminId: adminUser.id,
        type: 'ADMIN_ADJUSTMENT',
        amount: creditDifference, // Can be negative for deductions
        description: description || 'تعديل مباشر من لوحة الإدارة',
        reference: `admin-set-${Date.now()}`
      }
    });

    // Log the action
    await prisma.adminLog.create({
      data: {
        action: 'CREDITS_SET',
        details: `Credits set for ${user.name} (${user.email}): ${previousCredits} -> ${credits} (${creditDifference >= 0 ? '+' : ''}${creditDifference}). ${description || 'تعديل مباشر من لوحة الإدارة'}`,
        ipAddress: request.headers.get('x-forwarded-for') || 
                   request.headers.get('x-real-ip') || 
                   'unknown',
        admin: {
          connect: { id: adminUser.id }
        },
        targetUser: {
          connect: { id: userId }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedUser,
      message: creditDifference > 0 
        ? `تم إضافة ${creditDifference} اعتماد` 
        : creditDifference < 0 
          ? `تم خصم ${Math.abs(creditDifference)} اعتماد`
          : 'لم يتم تغيير الرصيد'
    });

  } catch (error) {
    console.error('Set user credits error:', error);
    return NextResponse.json(
      { error: 'Failed to set user credits' },
      { status: 500 }
    );
  }
}
