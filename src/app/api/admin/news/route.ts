import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// GET - List news
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const type = searchParams.get('type');
    const priority = searchParams.get('priority');
    const status = searchParams.get('status'); // active, inactive, expired, scheduled

    const where: any = {};
    if (type) where.type = type;
    if (priority) where.priority = priority;

    const now = new Date();
    if (status === 'active') {
      where.isActive = true;
      where.OR = [
        { publishAt: null },
        { publishAt: { lte: now } }
      ];
      where.AND = [
        {
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: now } }
          ]
        }
      ];
    } else if (status === 'inactive') {
      where.isActive = false;
    } else if (status === 'expired') {
      where.expiresAt = { lt: now };
    } else if (status === 'scheduled') {
      where.publishAt = { gt: now };
    }

    const [items, totalCount] = await Promise.all([
      prisma.news.findMany({
        where,
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'desc' }
        ],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          creator: { select: { id: true, name: true, email: true } }
        }
      }),
      prisma.news.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        news: items,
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
    console.error('Error fetching news:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch news' }, { status: 500 });
  }
}

// POST - Create news item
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
      publishAt,
      expiresAt,
      isActive = true
    } = body;

    if (!title || !content) {
      return NextResponse.json({ success: false, error: 'Title and content are required' }, { status: 400 });
    }

    const item = await prisma.news.create({
      data: {
        title,
        content,
        type,
        priority,
        publishAt: publishAt ? new Date(publishAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive,
        createdBy: adminUser.id
      },
      include: { creator: { select: { id: true, name: true, email: true } } }
    });

    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'news_created',
        details: `Created news: ${title}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    // Notify users via in-app notifications when active and within publish window
    try {
      const now = new Date();
      const isPublishWindow = (
        (item.publishAt ? item.publishAt <= now : true) &&
        (item.expiresAt ? item.expiresAt > now : true)
      );
      if (item.isActive && isPublishWindow) {
        // Get users who have in-app alerts enabled (defaults are enabled)
        const users = await prisma.user.findMany({
          select: { id: true }
        });

        // Map admin priority to notification priority
        const priorityMap: Record<string, 'low'|'normal'|'high'|'urgent'> = {
          LOW: 'low',
          MEDIUM: 'normal',
          HIGH: 'high',
          CRITICAL: 'urgent'
        };

        const notifPriority = priorityMap[item.priority as keyof typeof priorityMap] || 'normal';

        const { createNotification, NotificationType } = await import('@/lib/notifications');
        for (const u of users) {
          await createNotification({
            userId: u.id,
            type: NotificationType.SYSTEM_ALERT,
            title: item.title,
            titleAr: item.title, // mirror title if not localized
            message: item.content,
            messageAr: item.content,
            data: { newsId: item.id, type: item.type },
            actionUrl: '/notifications',
            imageUrl: undefined,
            priority: notifPriority,
            expiresAt: item.expiresAt ?? undefined,
          });
        }
      }
    } catch (notifyErr) {
      console.error('Error creating user notifications for news:', notifyErr);
    }

    return NextResponse.json({ success: true, message: 'News created successfully', data: item });
  } catch (error) {
    console.error('Error creating news:', error);
    return NextResponse.json({ success: false, error: 'Failed to create news' }, { status: 500 });
  }
}

// PUT - Update news item
export async function PUT(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { id, title, content, type, priority, publishAt, expiresAt, isActive } = body;
    if (!id) {
      return NextResponse.json({ success: false, error: 'News ID is required' }, { status: 400 });
    }

    const existing = await prisma.news.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'News not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (type !== undefined) updateData.type = type;
    if (priority !== undefined) updateData.priority = priority;
    if (publishAt !== undefined) updateData.publishAt = publishAt ? new Date(publishAt) : null;
    if (expiresAt !== undefined) updateData.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (isActive !== undefined) updateData.isActive = isActive;
    updateData.updatedAt = new Date();

    const updated = await prisma.news.update({
      where: { id },
      data: updateData,
      include: { creator: { select: { id: true, name: true, email: true } } }
    });

    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'news_updated',
        details: `Updated news: ${updated.title}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({ success: true, message: 'News updated successfully', data: updated });
  } catch (error) {
    console.error('Error updating news:', error);
    return NextResponse.json({ success: false, error: 'Failed to update news' }, { status: 500 });
  }
}

// DELETE - Delete news item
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
      return NextResponse.json({ success: false, error: 'News ID is required' }, { status: 400 });
    }

    const existing = await prisma.news.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'News not found' }, { status: 404 });
    }

    await prisma.news.delete({ where: { id } });

    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'news_deleted',
        details: `Deleted news: ${existing.title}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({ success: true, message: 'News deleted successfully' });
  } catch (error) {
    console.error('Error deleting news:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete news' }, { status: 500 });
  }
}