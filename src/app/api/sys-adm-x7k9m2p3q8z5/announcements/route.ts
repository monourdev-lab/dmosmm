import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// GET - List announcements
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const type = searchParams.get('type');
    const priority = searchParams.get('priority');
    const status = searchParams.get('status'); // active, inactive, expired
    
    // Build where clause
    const where: any = {};
    
    if (type) {
      where.type = type;
    }
    
    if (priority) {
      where.priority = priority;
    }
    
    if (status === 'active') {
      where.isActive = true;
      where.OR = [
        { publishAt: null },
        { publishAt: { lte: new Date() } }
      ];
      where.AND = [
        { 
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } }
          ]
        }
      ];
    } else if (status === 'inactive') {
      where.isActive = false;
    } else if (status === 'expired') {
      where.expiresAt = { lt: new Date() };
    }

    // Get announcements with pagination
    const [announcements, totalCount] = await Promise.all([
      prisma.announcement.findMany({
        where,
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'desc' }
        ],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          creator: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      }),
      prisma.announcement.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        announcements,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to fetch announcements' 
    }, { status: 500 });
  }
}

// POST - Create new announcement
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
      publishAt,
      expiresAt,
      isActive = true 
    } = body;

    // Validate required fields
    if (!title || !content) {
      return NextResponse.json({
        success: false,
        error: 'Title and content are required'
      }, { status: 400 });
    }

    // Create announcement
    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        type,
        priority,
        targetRole,
        publishAt: publishAt ? new Date(publishAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive,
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

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'announcement_created',
        details: `Created announcement: ${title}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Announcement created successfully',
      data: announcement
    });
  } catch (error) {
    console.error('Error creating announcement:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to create announcement' 
    }, { status: 500 });
  }
}

// PUT - Update announcement
export async function PUT(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const {
      id,
      title,
      content,
      type,
      priority,
      targetRole,
      publishAt,
      expiresAt,
      isActive
    } = body;

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'Announcement ID is required'
      }, { status: 400 });
    }

    // Check if announcement exists
    const existingAnnouncement = await prisma.announcement.findUnique({
      where: { id }
    });

    if (!existingAnnouncement) {
      return NextResponse.json({
        success: false,
        error: 'Announcement not found'
      }, { status: 404 });
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (type !== undefined) updateData.type = type;
    if (priority !== undefined) updateData.priority = priority;
    if (targetRole !== undefined) updateData.targetRole = targetRole;
    if (publishAt !== undefined) updateData.publishAt = publishAt ? new Date(publishAt) : null;
    if (expiresAt !== undefined) updateData.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (isActive !== undefined) updateData.isActive = isActive;
    updateData.updatedAt = new Date();

    const updatedAnnouncement = await prisma.announcement.update({
      where: { id },
      data: updateData,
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
        details: `Updated announcement: ${updatedAnnouncement.title}`,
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
export async function DELETE(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'Announcement ID is required'
      }, { status: 400 });
    }

    // Check if announcement exists
    const existingAnnouncement = await prisma.announcement.findUnique({
      where: { id }
    });

    if (!existingAnnouncement) {
      return NextResponse.json({
        success: false,
        error: 'Announcement not found'
      }, { status: 404 });
    }

    // Delete the announcement
    await prisma.announcement.delete({
      where: { id }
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
