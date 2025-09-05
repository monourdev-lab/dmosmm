import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const assignCreditsSchema = z.object({
  amount: z.number().int().min(1, 'Amount must be at least 1'),
  description: z.string().min(1, 'Description is required'),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  try {
    const adminId = adminUser.id;
    const { userId } = params;
    
    const body = await request.json();
    const validatedData = assignCreditsSchema.parse(body);

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, credits: true }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Use a transaction to ensure data consistency
    const result = await prisma.$transaction(async (tx) => {
      // Update user credits
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          credits: {
            increment: validatedData.amount
          }
        },
        select: { credits: true }
      });

      // Create credit transaction record
      const creditTransaction = await tx.creditTransaction.create({
        data: {
          userId,
          amount: validatedData.amount,
          type: 'EARNED',
          description: validatedData.description,
          adminId,
          reference: `ADMIN_ASSIGNMENT_${Date.now()}`
        }
      });

      // Log admin action
      await tx.adminLog.create({
        data: {
          action: 'CREDIT_ADDED',
          details: JSON.stringify({
            amount: validatedData.amount,
            description: validatedData.description,
            previousCredits: user.credits,
            newCredits: updatedUser.credits
          }),
          ipAddress: request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown',
          admin: {
            connect: { id: adminId }
          },
          targetUser: {
            connect: { id: userId }
          }
        }
      });

      return { updatedUser, creditTransaction };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully assigned ${validatedData.amount} credits to ${user.name}`,
      data: {
        userId,
        userName: user.name,
        userEmail: user.email,
        creditsAdded: validatedData.amount,
        newCreditBalance: result.updatedUser.credits,
        transactionId: result.creditTransaction.id
      }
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

    console.error('Assign credits error:', error);
    return NextResponse.json(
      { error: 'Failed to assign credits' },
      { status: 500 }
    );
  }
}
