import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { markAllNotificationsAsRead, deleteAllReadNotifications } from '@/lib/notifications';
import { securityHeaders, checkRateLimit } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 10 // Lower limit for bulk operations
    });
    
    if (!rateLimitResult.allowed) {
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      const response = NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const body = await request.json();
    const action = body.action;

    if (!action || !['markAllAsRead', 'deleteAllRead'].includes(action)) {
      const response = NextResponse.json(
        { error: 'Invalid action. Use "markAllAsRead" or "deleteAllRead"' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    let result;
    let message;

    if (action === 'markAllAsRead') {
      result = await markAllNotificationsAsRead(session.user.id);
      message = `${result.count} notifications marked as read`;
    } else if (action === 'deleteAllRead') {
      result = await deleteAllReadNotifications(session.user.id);
      message = `${result.count} read notifications deleted`;
    }

    if (!result) {
      const response = NextResponse.json(
        { error: 'Invalid action processed' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const response = NextResponse.json({
      success: true,
      message,
      count: result.count,
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error performing bulk notification operation:', error);

    const response = NextResponse.json(
      { error: 'Failed to perform bulk operation' },
      { status: 500 }
    );

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}
