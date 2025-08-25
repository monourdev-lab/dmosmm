import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserNotifications, createNotification, NotificationType } from '@/lib/notifications';
import { securityHeaders, checkRateLimit, sanitizePlainText } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 60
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

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);

    // Get user notifications
    const notifications = await getUserNotifications(session.user.id, limit);

    const response = NextResponse.json({
      notifications,
      count: notifications.length,
      hasMore: notifications.length === limit,
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error fetching notifications:', error);

    const response = NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 10 // Lower limit for creating notifications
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

    // Sanitize inputs
    const type = sanitizePlainText(body.type || '');
    const title = sanitizePlainText(body.title || '').slice(0, 100);
    const titleAr = sanitizePlainText(body.titleAr || '').slice(0, 100);
    const message = sanitizePlainText(body.message || '').slice(0, 500);
    const messageAr = sanitizePlainText(body.messageAr || '').slice(0, 500);
    const actionUrl = body.actionUrl ? sanitizePlainText(body.actionUrl).slice(0, 200) : undefined;
    const imageUrl = body.imageUrl ? sanitizePlainText(body.imageUrl).slice(0, 200) : undefined;
    const priority = ['low', 'normal', 'high', 'urgent'].includes(body.priority) ? body.priority : 'normal';

    // Validate notification type
    if (!Object.values(NotificationType).includes(type as NotificationType)) {
      const response = NextResponse.json(
        { error: 'Invalid notification type' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Validate required fields
    if (!title || !titleAr || !message || !messageAr) {
      const response = NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Create notification
    const notification = await createNotification({
      userId: session.user.id,
      type: type as NotificationType,
      title,
      titleAr,
      message,
      messageAr,
      data: body.data,
      actionUrl,
      imageUrl,
      priority,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
    });

    const response = NextResponse.json({
      success: true,
      notification,
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error creating notification:', error);

    const response = NextResponse.json(
      { error: 'Failed to create notification' },
      { status: 500 }
    );

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}
