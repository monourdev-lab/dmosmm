import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// GET - Get specific announcement
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id: params.id },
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

    if (!announcement) {
      return NextResponse.json({
        success: false,
        error: 'Announcement not found'
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: announcement
    });
  } catch (error) {
    console.error('Error fetching announcement:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to fetch announcement' 
    }, { status: 500 });
  }
}

// PUT - Update announcement
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    // Check if announcement exists
    const existingAnnouncement = await prisma.announcement.findUnique({
      where: { id: params.id }
    });

    if (!existingAnnouncement) {
      return NextResponse.json({
        success: false,
        error: 'Announcement not found'
      }, { status: 404 });
    }

    const body = await request.json();
    const { 
      title, 
      content, 
      type, 
      priority, 
      targetRole,
      publishAt,
      expiresAt,
      isActive 
    } = body;

    // Update announcement
    const updatedAnnouncement = await prisma.announcement.update({
      where: { id: params.id },
      data: {
        title,
        content,
        type,
        priority,
        targetRole,
        publishAt: publishAt ? new Date(publishAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive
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

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'announcement_updated',
        details: `Updated announcement: ${title || existingAnnouncement.title}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Announcement updated successfully',
      data: updatedAnnouncement
    });
  } catch (error) {
    console.error('Error updating announcement:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to update announcement' 
    }, { status: 500 });
  }
}

// DELETE - Delete announcement
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    // Check if announcement exists
    const existingAnnouncement = await prisma.announcement.findUnique({
      where: { id: params.id }
    });

    if (!existingAnnouncement) {
      return NextResponse.json({
        success: false,
        error: 'Announcement not found'
      }, { status: 404 });
    }

    // Delete announcement
    await prisma.announcement.delete({
      where: { id: params.id }
    });

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'announcement_deleted',
        details: `Deleted announcement: ${existingAnnouncement.title}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Announcement deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to delete announcement' 
    }, { status: 500 });
  }
}
