import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED']),
  reason: z.string().optional(),
});

export async function PUT(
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
    const validatedData = updateStatusSchema.parse(body);

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { 
        id: true, 
        name: true, 
        email: true, 
        status: true,
        role: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Prevent admin from changing their own status
    if (userId === adminId) {
      return NextResponse.json(
        { error: 'Cannot change your own account status' },
        { status: 403 }
      );
    }

    // Prevent changing status of other admins unless super admin
    if (user.role === 'ADMIN') {
      const currentAdmin = await prisma.user.findUnique({
        where: { id: adminId },
        select: { role: true }
      });

      if (currentAdmin?.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: 'Only super admins can change admin status' },
          { status: 403 }
        );
      }
    }

    // Use transaction for consistency
    const result = await prisma.$transaction(async (tx) => {
      // Update user status
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          status: validatedData.status
        },
        select: { 
          id: true, 
          name: true, 
          email: true, 
          status: true 
        }
      });

      // Create admin log
      await tx.adminLog.create({
        data: {
          action: 'STATUS_CHANGED',
          details: JSON.stringify({
            previousStatus: user.status,
            newStatus: validatedData.status,
            reason: validatedData.reason || 'No reason provided'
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

      return updatedUser;
    });

    const statusMessages = {
      ACTIVE: 'activated',
      SUSPENDED: 'suspended',
      BANNED: 'banned'
    };

    return NextResponse.json({
      success: true,
      message: `User ${user.name} has been ${statusMessages[validatedData.status]}`,
      data: {
        userId: result.id,
        userName: result.name,
        userEmail: result.email,
        previousStatus: user.status,
        newStatus: result.status,
        reason: validatedData.reason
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

    console.error('Update user status error:', error);
    return NextResponse.json(
      { error: 'Failed to update user status' },
      { status: 500 }
    );
  }
}
