import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { markNotificationAsRead, deleteNotification } from '@/lib/notifications';
import { securityHeaders, checkRateLimit, sanitizePlainText } from '@/lib/security';

export const dynamic = 'force-dynamic';

// Mark notification as read
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 30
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

    const notificationId = sanitizePlainText(params.id);
    if (!notificationId || notificationId.length > 50) {
      const response = NextResponse.json(
        { error: 'Invalid notification ID' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const body = await request.json();
    const isRead = body.isRead === true;

    // Mark notification as read/unread
    const notification = await markNotificationAsRead(notificationId, session.user.id, isRead);

    if (!notification) {
      const response = NextResponse.json(
        { error: 'Notification not found or access denied' },
        { status: 404 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const response = NextResponse.json({
      success: true,
      notification,
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error updating notification:', error);

    const response = NextResponse.json(
      { error: 'Failed to update notification' },
      { status: 500 }
    );

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}

// Delete notification
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 20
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

    const notificationId = sanitizePlainText(params.id);
    if (!notificationId || notificationId.length > 50) {
      const response = NextResponse.json(
        { error: 'Invalid notification ID' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Delete notification
    const deleted = await deleteNotification(notificationId, session.user.id);

    if (!deleted) {
      const response = NextResponse.json(
        { error: 'Notification not found or access denied' },
        { status: 404 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const response = NextResponse.json({
      success: true,
      message: 'Notification deleted successfully',
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error deleting notification:', error);

    const response = NextResponse.json(
      { error: 'Failed to delete notification' },
      { status: 500 }
    );

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}
