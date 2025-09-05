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
        { error: 'Cannot delete super admin users. SUPER_ADMIN accounts are protected for system security.' },
        { status: 403 }
      );
    }

    // Prevent admin from deleting themselves
    if (user.id === adminUser.id) {
      return NextResponse.json(
        { error: 'Cannot delete your own account. Please ask another admin to delete your account if needed.' },
        { status: 403 }
      );
    }

    // Handle related records before deletion to avoid foreign key constraint violations
    await prisma.$transaction(async (tx) => {
      // Delete or update related records that reference this user
      
      // 1. Delete credit transactions
      await tx.creditTransaction.deleteMany({
        where: { userId: userId }
      });
      
      // 2. Delete downloads
      await tx.download.deleteMany({
        where: { userId: userId }
      });
      
      // 3. Delete user subscriptions
      await tx.userSubscription.deleteMany({
        where: { userId: userId }
      });
      
      // 4. Delete marketplace orders
      await tx.marketplaceOrder.deleteMany({
        where: { userId: userId }
      });
      
      // 5. Handle AdminLog records where this user is the admin
      // We can't delete these as they're audit logs, so we'll set adminId to null or a system account
      // First, check if there are any admin logs by this user
      const adminLogsCount = await tx.adminLog.count({
        where: { adminId: userId }
      });
      
      if (adminLogsCount > 0) {
        // Instead of deleting admin logs (which would lose audit trail),
        // we'll set the adminId to null to preserve audit history
        // Get all admin logs to update their details
        const adminLogs = await tx.adminLog.findMany({
          where: { adminId: userId },
          select: { id: true, details: true }
        });
        
        // Update each log individually to append the deletion notice
        for (const log of adminLogs) {
          await tx.adminLog.update({
            where: { id: log.id },
            data: {
              adminId: null,
              details: log.details + ' [ADMIN USER DELETED]'
            }
          });
        }
      }
      
      // 6. Handle AdminLog records where this user is the target
      await tx.adminLog.deleteMany({
        where: { targetUserId: userId }
      });
      
      // 7. Delete user activities
      await tx.userActivity.deleteMany({
        where: { userId: userId }
      });
      
      // 8. Delete security events
      await tx.securityEvent.deleteMany({
        where: { userId: userId }
      });
      
      // 9. Delete error logs
      await tx.errorLog.deleteMany({
        where: { userId: userId }
      });
      
      // 10. Delete IP blacklist entries (if user is admin)
      await tx.ipBlacklist.deleteMany({
        where: { adminId: userId }
      });
      
      // 11. Delete password history
      await tx.passwordHistory.deleteMany({
        where: { userId: userId }
      });
      
      // 12. Delete security sessions
      await tx.securitySession.deleteMany({
        where: { userId: userId }
      });
      
      // 13. Delete announcements created by this user
      await tx.announcement.deleteMany({
        where: { createdBy: userId }
      });
      
      // 14. Delete NextAuth sessions
      await tx.session.deleteMany({
        where: { userId: userId }
      });
      
      // 15. Delete NextAuth accounts
      await tx.account.deleteMany({
        where: { userId: userId }
      });
      
      // 16. Finally, delete the user
      await tx.user.delete({
        where: { id: userId }
      });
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
