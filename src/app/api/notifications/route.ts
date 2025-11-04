import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserNotifications } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const limit = Math.min(Number(limitParam ?? 50) || 50, 100);

    const notifications = await getUserNotifications(session.user.id, limit);

    // Shape the response to match useNotifications expectations
    const serializable = notifications.map(n => ({
      id: n.id,
      type: String(n.type),
      title: n.title,
      titleAr: n.titleAr,
      message: n.message,
      messageAr: n.messageAr,
      data: n.data ?? undefined,
      actionUrl: n.actionUrl ?? undefined,
      imageUrl: n.imageUrl ?? undefined,
      priority: n.priority,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
      expiresAt: n.expiresAt ? n.expiresAt.toISOString() : undefined,
    }));

    return NextResponse.json({ notifications: serializable });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}
