import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { markAllNotificationsAsRead, deleteAllReadNotifications } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const action = body?.action as 'markAllAsRead' | 'deleteAllRead';

    if (!action) {
      return NextResponse.json({ error: 'Action required' }, { status: 400 });
    }

    if (action === 'markAllAsRead') {
      const result = await markAllNotificationsAsRead(session.user.id);
      return NextResponse.json({ success: true, updated: result.count });
    }

    if (action === 'deleteAllRead') {
      const result = await deleteAllReadNotifications(session.user.id);
      return NextResponse.json({ success: true, deleted: result.count });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Bulk notifications error:', error);
    return NextResponse.json({ error: 'Failed to process bulk action' }, { status: 500 });
  }
}
