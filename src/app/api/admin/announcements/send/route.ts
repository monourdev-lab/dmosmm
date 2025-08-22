import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// POST - Send/broadcast announcement
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { 
      title, 
      content, 
      type = 'INFO', 
      priority = 'MEDIUM', 
      targetRole,
      sendNow = true,
      publishAt,
      expiresAt
    } = body;

    // Validate required fields
    if (!title || !content) {
      return NextResponse.json({
        success: false,
        error: 'Title and content are required'
      }, { status: 400 });
    }

    // Create and immediately activate the announcement
    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        type,
        priority,
        targetRole,
        publishAt: sendNow ? new Date() : (publishAt ? new Date(publishAt) : null),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: true,
        createdBy: adminUser.id
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Get target users based on role
    let targetUsers;
    if (targetRole) {
      targetUsers = await prisma.user.findMany({
        where: { 
          role: targetRole,
          status: 'ACTIVE'
        },
        select: { id: true, name: true, email: true }
      });
    } else {
      // All users
      targetUsers = await prisma.user.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true, email: true }
      });
    }

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'announcement_sent',
        details: `Sent announcement "${title}" to ${targetUsers.length} users (${targetRole || 'all roles'})`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    // Here you could integrate with email service, push notifications, etc.
    // For now, we'll just create user activity records for in-app notifications
    if (sendNow) {
      const activityPromises = targetUsers.map(user => 
        prisma.userActivity.create({
          data: {
            userId: user.id,
            activityType: 'SYSTEM_NOTIFICATION',
            description: `New announcement: ${title}`,
            metadata: {
              announcementId: announcement.id,
              type: 'announcement',
              priority: priority,
              content: content.substring(0, 200) // Truncate for activity log
            }
          }
        }).catch(err => {
          console.error(`Failed to create activity for user ${user.id}:`, err);
          return null;
        })
      );

      // Execute all activity creations, ignoring failures
      await Promise.allSettled(activityPromises);
    }

    return NextResponse.json({
      success: true,
      message: sendNow ? 
        `Announcement sent successfully to ${targetUsers.length} users` :
        'Announcement scheduled successfully',
      data: {
        announcement,
        targetCount: targetUsers.length,
        sentAt: sendNow ? new Date().toISOString() : null
      }
    });
  } catch (error) {
    console.error('Error sending announcement:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to send announcement' 
    }, { status: 500 });
  }
}
