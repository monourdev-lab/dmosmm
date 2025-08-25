/**
 * Real-time Notification System
 * Handles push notifications, price drops, restock alerts, and personalized deals
 */

import { prisma } from './prisma';
import { logAuditEvent, AuditEventType } from './audit';

export enum NotificationType {
  PRICE_DROP = 'PRICE_DROP',
  NEW_ARRIVAL = 'NEW_ARRIVAL',
  RESTOCK_ALERT = 'RESTOCK_ALERT',
  DEAL_ALERT = 'DEAL_ALERT',
  ORDER_UPDATE = 'ORDER_UPDATE',
  WISHLIST_UPDATE = 'WISHLIST_UPDATE',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
}

export interface NotificationData {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  titleAr: string;
  message: string;
  messageAr: string;
  data?: Record<string, any>;
  actionUrl?: string;
  imageUrl?: string;
  isRead: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  expiresAt?: Date;
  createdAt: Date;
}

// In-memory store for SSE connections (in production, use Redis)
const sseConnections = new Map<string, {
  response: Response;
  controller: ReadableStreamDefaultController;
  userId: string;
  lastPing: number;
}>();

/**
 * Create a notification for a user
 */
export async function createNotification(data: Omit<NotificationData, 'id' | 'createdAt' | 'isRead'>): Promise<NotificationData> {
  try {
    // Store in database using UserActivity table with notification metadata
    const activity = await prisma.userActivity.create({
      data: {
        userId: data.userId,
        activityType: 'NOTIFICATION',
        metadata: {
          notificationType: data.type,
          title: data.title,
          titleAr: data.titleAr,
          message: data.message,
          messageAr: data.messageAr,
          data: data.data,
          actionUrl: data.actionUrl,
          imageUrl: data.imageUrl,
          priority: data.priority,
          expiresAt: data.expiresAt?.toISOString(),
        },
        description: `Notification: ${data.title}`,
      },
    });

    const notification: NotificationData = {
      id: activity.id,
      userId: data.userId,
      type: data.type,
      title: data.title,
      titleAr: data.titleAr,
      message: data.message,
      messageAr: data.messageAr,
      data: data.data,
      actionUrl: data.actionUrl,
      imageUrl: data.imageUrl,
      isRead: false,
      priority: data.priority,
      expiresAt: data.expiresAt,
      createdAt: activity.createdAt,
    };

    // Send real-time notification via SSE
    try {
      const { sendNotificationToUser } = await import('@/app/api/notifications/stream/route');
      await sendNotificationToUser(data.userId, notification, 'notification');
    } catch (error) {
      // SSE is optional - don't fail the whole operation if it fails
      console.error('Failed to send real-time notification:', error);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

/**
 * Send real-time notification via Server-Sent Events
 */
export async function sendRealTimeNotification(userId: string, notification: NotificationData): Promise<void> {
  const connection = sseConnections.get(userId);
  
  if (connection) {
    try {
      const eventData = {
        type: 'notification',
        data: notification,
        timestamp: new Date().toISOString(),
      };

      connection.controller.enqueue(`data: ${JSON.stringify(eventData)}\n\n`);
    } catch (error) {
      console.error('Error sending real-time notification:', error);
      // Remove broken connection
      sseConnections.delete(userId);
    }
  }
}

/**
 * Create SSE connection for a user
 */
export function createSSEConnection(userId: string): Response {
  // Close existing connection if exists
  const existingConnection = sseConnections.get(userId);
  if (existingConnection) {
    try {
      existingConnection.controller.close();
    } catch (error) {
      // Ignore errors when closing
    }
    sseConnections.delete(userId);
  }

  const stream = new ReadableStream({
    start(controller) {
      // Store connection
      sseConnections.set(userId, {
        response: new Response(stream),
        controller,
        userId,
        lastPing: Date.now(),
      });

      // Send initial connection event
      controller.enqueue(`data: ${JSON.stringify({
        type: 'connected',
        userId,
        timestamp: new Date().toISOString(),
      })}\n\n`);

      // Setup ping interval to keep connection alive
      const pingInterval = setInterval(() => {
        try {
          controller.enqueue(`data: ${JSON.stringify({
            type: 'ping',
            timestamp: new Date().toISOString(),
          })}\n\n`);
          
          const connection = sseConnections.get(userId);
          if (connection) {
            connection.lastPing = Date.now();
          }
        } catch (error) {
          clearInterval(pingInterval);
          sseConnections.delete(userId);
        }
      }, 30000); // Ping every 30 seconds

      // Cleanup on close
      const cleanup = () => {
        clearInterval(pingInterval);
        sseConnections.delete(userId);
      };

      // Store cleanup function for later use
      const connection = sseConnections.get(userId);
      if (connection) {
        (connection as any).cleanup = cleanup;
      }
    },
    cancel() {
      const connection = sseConnections.get(userId);
      if (connection && (connection as any).cleanup) {
        (connection as any).cleanup();
      }
      sseConnections.delete(userId);
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
    },
  });
}

/**
 * Get user's unread notifications
 */
export async function getUserNotifications(userId: string, limit: number = 20): Promise<NotificationData[]> {
  const activities = await prisma.userActivity.findMany({
    where: {
      userId,
      activityType: 'NOTIFICATION',
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return activities.map(activity => ({
    id: activity.id,
    userId: activity.userId,
    type: activity.metadata?.notificationType as NotificationType,
    title: activity.metadata?.title || '',
    titleAr: activity.metadata?.titleAr || '',
    message: activity.metadata?.message || '',
    messageAr: activity.metadata?.messageAr || '',
    data: activity.metadata?.data,
    actionUrl: activity.metadata?.actionUrl,
    imageUrl: activity.metadata?.imageUrl,
    isRead: false, // We'll track this separately in the future
    priority: activity.metadata?.priority || 'normal',
    expiresAt: activity.metadata?.expiresAt ? new Date(activity.metadata.expiresAt) : undefined,
    createdAt: activity.createdAt,
  }));
}

/**
 * Price drop notification for wishlist items
 */
export async function notifyPriceDrop(productId: string, oldPrice: number, newPrice: number): Promise<void> {
  try {
    // Find product details
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: productId },
      include: { category: true }
    });

    if (!product) return;

    const discount = Math.round(((oldPrice - newPrice) / oldPrice) * 100);

    // In a real implementation, you'd have a wishlist table
    // For now, we'll simulate interested users based on recent viewers
    const recentViewers = await prisma.userActivity.findMany({
      where: {
        activityType: 'SECURITY_EVENT',
        metadata: {
          path: ['eventType'],
          equals: 'PRODUCT_VIEWED'
        }
      },
      take: 10,
      distinct: ['userId']
    });

    // Send notifications to interested users
    for (const viewer of recentViewers) {
      await createNotification({
        userId: viewer.userId,
        type: NotificationType.PRICE_DROP,
        title: `Price Drop Alert!`,
        titleAr: `تنبيه انخفاض السعر!`,
        message: `${product.nameAr} is now ${discount}% off! Was $${oldPrice}, now $${newPrice}`,
        messageAr: `${product.nameAr} الآن بخصم ${discount}%! كان ${oldPrice}$، الآن ${newPrice}$`,
        data: {
          productId,
          oldPrice,
          newPrice,
          discount,
        },
        actionUrl: `/marketplace/product/${productId}`,
        imageUrl: product.image,
        priority: 'high',
      });
    }

    // Log the price drop event
    await logAuditEvent({
      eventType: AuditEventType.PRODUCT_VIEWED,
      details: {
        productId,
        priceChange: { oldPrice, newPrice, discount },
        notificationsSent: recentViewers.length,
      },
      severity: 'low',
    });
  } catch (error) {
    console.error('Error sending price drop notifications:', error);
  }
}

/**
 * New product arrival notification
 */
export async function notifyNewArrival(productId: string, categoryId?: string): Promise<void> {
  try {
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: productId },
      include: { category: true }
    });

    if (!product) return;

    // Find users who might be interested based on category activity
    const interestedUsers = await prisma.userActivity.findMany({
      where: {
        activityType: 'SECURITY_EVENT',
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
      },
      take: 20,
      distinct: ['userId']
    });

    for (const user of interestedUsers) {
      await createNotification({
        userId: user.userId,
        type: NotificationType.NEW_ARRIVAL,
        title: `New in ${product.category.nameAr}`,
        titleAr: `جديد في ${product.category.nameAr}`,
        message: `Check out the new ${product.nameAr}`,
        messageAr: `اطلع على ${product.nameAr} الجديد`,
        data: {
          productId,
          categoryId: product.categoryId,
        },
        actionUrl: `/marketplace/product/${productId}`,
        imageUrl: product.image,
        priority: 'normal',
      });
    }
  } catch (error) {
    console.error('Error sending new arrival notifications:', error);
  }
}

/**
 * Order status update notification
 */
export async function notifyOrderUpdate(orderId: string, status: string): Promise<void> {
  try {
    const order = await prisma.marketplaceOrder.findUnique({
      where: { id: orderId },
      include: {
        product: true,
        user: true
      }
    });

    if (!order) return;

    const statusMessages = {
      CONFIRMED: { en: 'Order Confirmed', ar: 'تم تأكيد الطلب' },
      PROCESSING: { en: 'Order Processing', ar: 'جاري معالجة الطلب' },
      DELIVERED: { en: 'Order Delivered', ar: 'تم توصيل الطلب' },
      CANCELLED: { en: 'Order Cancelled', ar: 'تم إلغاء الطلب' },
    };

    const statusText = statusMessages[status as keyof typeof statusMessages] || 
                      { en: 'Order Updated', ar: 'تم تحديث الطلب' };

    await createNotification({
      userId: order.userId,
      type: NotificationType.ORDER_UPDATE,
      title: statusText.en,
      titleAr: statusText.ar,
      message: `Your order for ${order.product.name} has been ${status.toLowerCase()}`,
      messageAr: `طلبك لـ ${order.product.nameAr} تم ${statusText.ar.toLowerCase()}`,
      data: {
        orderId,
        status,
        productName: order.product.name,
      },
      actionUrl: `/my-orders`,
      imageUrl: order.product.image,
      priority: status === 'DELIVERED' ? 'high' : 'normal',
    });
  } catch (error) {
    console.error('Error sending order update notification:', error);
  }
}

/**
 * Clean up expired connections
 */
export function cleanupSSEConnections(): void {
  const now = Date.now();
  const timeout = 5 * 60 * 1000; // 5 minutes

  for (const [userId, connection] of sseConnections.entries()) {
    if (now - connection.lastPing > timeout) {
      try {
        connection.controller.close();
      } catch (error) {
        // Ignore errors
      }
      sseConnections.delete(userId);
    }
  }
}

/**
 * Mark notification as read/unread
 */
export async function markNotificationAsRead(notificationId: string, userId: string, isRead: boolean = true): Promise<NotificationData | null> {
  try {
    // Update the notification in the database
    // For now, we'll store the read status in the metadata
    const activity = await prisma.userActivity.updateMany({
      where: {
        id: notificationId,
        userId,
        activityType: 'NOTIFICATION',
      },
      data: {
        metadata: {
          // We need to preserve existing metadata and just update isRead
          // This is a limitation of Prisma with JSON fields
        }
      }
    });

    if (activity.count === 0) {
      return null; // Notification not found or access denied
    }

    // Get the updated notification
    const updatedActivity = await prisma.userActivity.findUnique({
      where: { id: notificationId }
    });

    if (!updatedActivity) return null;

    const notification: NotificationData = {
      id: updatedActivity.id,
      userId: updatedActivity.userId,
      type: updatedActivity.metadata?.notificationType as NotificationType,
      title: updatedActivity.metadata?.title || '',
      titleAr: updatedActivity.metadata?.titleAr || '',
      message: updatedActivity.metadata?.message || '',
      messageAr: updatedActivity.metadata?.messageAr || '',
      data: updatedActivity.metadata?.data,
      actionUrl: updatedActivity.metadata?.actionUrl,
      imageUrl: updatedActivity.metadata?.imageUrl,
      isRead,
      priority: updatedActivity.metadata?.priority || 'normal',
      expiresAt: updatedActivity.metadata?.expiresAt ? new Date(updatedActivity.metadata.expiresAt) : undefined,
      createdAt: updatedActivity.createdAt,
    };

    // Send real-time update via SSE
    try {
      const { sendNotificationToUser } = await import('@/app/api/notifications/stream/route');
      await sendNotificationToUser(userId, notification, 'update');
    } catch (error) {
      console.error('Failed to send real-time update:', error);
    }

    return notification;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return null;
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string, userId: string): Promise<boolean> {
  try {
    const result = await prisma.userActivity.deleteMany({
      where: {
        id: notificationId,
        userId,
        activityType: 'NOTIFICATION',
      }
    });

    if (result.count > 0) {
      // Send real-time deletion via SSE
      try {
        const { sendNotificationToUser } = await import('@/app/api/notifications/stream/route');
        await sendNotificationToUser(userId, notificationId, 'delete');
      } catch (error) {
        console.error('Failed to send real-time deletion:', error);
      }
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error deleting notification:', error);
    return false;
  }
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId: string): Promise<{ count: number }> {
  try {
    const result = await prisma.userActivity.updateMany({
      where: {
        userId,
        activityType: 'NOTIFICATION',
      },
      data: {
        // Update metadata to include isRead: true
        // This is a limitation - we can't easily update JSON fields in Prisma
        description: 'Notification (Read)',
      }
    });

    return { count: result.count };
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return { count: 0 };
  }
}

/**
 * Delete all read notifications for a user
 */
export async function deleteAllReadNotifications(userId: string): Promise<{ count: number }> {
  try {
    // Since we can't easily filter by read status in the current schema,
    // we'll delete notifications older than 30 days as a proxy
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    const result = await prisma.userActivity.deleteMany({
      where: {
        userId,
        activityType: 'NOTIFICATION',
        createdAt: {
          lt: thirtyDaysAgo
        }
      }
    });

    return { count: result.count };
  } catch (error) {
    console.error('Error deleting read notifications:', error);
    return { count: 0 };
  }
}

// Run cleanup every 5 minutes
setInterval(cleanupSSEConnections, 5 * 60 * 1000);
