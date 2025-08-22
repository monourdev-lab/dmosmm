import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  const { userId } = params;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        credits: true,
        totalCreditsUsed: true,
        createdAt: true,
        updatedAt: true,
        lastLogin: true,
        
        // Subscription fields
        planType: true,
        planId: true,
        planStartDate: true,
        planEndDate: true,
        planCredits: true,
        plan: {
          select: {
            id: true,
            name: true,
            type: true,
            credits: true,
            description: true
          }
        },
        
        // Activity data
        downloads: {
          select: {
            id: true,
            source: true,
            imageId: true,
            url: true,
            thumbnail: true,
            status: true,
            creditUsed: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' },
          take: 10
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
        },
        
        _count: {
          select: {
            downloads: true,
            creditTransactions: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        ...user,
        downloadCount: user._count.downloads,
        transactionCount: user._count.creditTransactions,
        _count: undefined
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Prevent deleting super admin users
    if (user.role === 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Cannot delete super admin users' },
        { status: 403 }
      );
    }

    // Prevent admin from deleting themselves
    if (user.id === adminUser.id) {
      return NextResponse.json(
        { error: 'Cannot delete your own account' },
        { status: 403 }
      );
    }

    // Delete user and all related records (cascade)
    await prisma.user.delete({
      where: { id: userId }
    });

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    );
  }
}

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
    const updateData: { name?: string; phone?: string | null } = {};

    // Validate and prepare update data
    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim().length < 2) {
        return NextResponse.json(
          { error: 'Name must be at least 2 characters long' },
          { status: 400 }
        );
      }
      updateData.name = body.name.trim();
    }

    if (body.phone !== undefined) {
      // Allow empty string to clear phone number
      if (body.phone === '' || body.phone === 'لا يوجد') {
        updateData.phone = null;
      } else if (typeof body.phone === 'string') {
        updateData.phone = body.phone.trim();
      }
    }

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields provided for update' },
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
        phone: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true
      }
    });

    // Log the action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'USER_INFO_UPDATED',
        targetUserId: userId,
        details: `Updated user info for ${user.name} (${user.email}). Previous: ${JSON.stringify({name: user.name, phone: user.phone})}. Updated: ${JSON.stringify(updateData)}`,
        ipAddress: request.headers.get('x-forwarded-for') || 
                   request.headers.get('x-real-ip') || 
                   'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedUser
    });

  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
