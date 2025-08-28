import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { checkRateLimit, securityLogger, rateLimitConfigs } from '@/lib/security';

const prisma = new PrismaClient();

// In-memory store for active SSE connections
const sseConnections = new Map<string, {
  controller: ReadableStreamDefaultController;
  userId: string;
  lastActivity: Date;
}>();

// Cleanup inactive connections every 5 minutes
setInterval(() => {
  const now = new Date();
  for (const [connectionId, connection] of sseConnections.entries()) {
    const inactiveTime = now.getTime() - connection.lastActivity.getTime();
    if (inactiveTime > 5 * 60 * 1000) { // 5 minutes
      try {
        connection.controller.close();
      } catch (error) {
        // Connection may already be closed
      }
      sseConnections.delete(connectionId);
    }
  }
}, 5 * 60 * 1000);

// GET - Establish Server-Sent Events connection for real-time updates
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Rate limiting for SSE connections
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000, // 1 minute
      max: 5, // 5 connection attempts per minute
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, message: 'Rate limit exceeded' },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const queueId = searchParams.get('queueId');
    const itemId = searchParams.get('itemId');
    const types = searchParams.get('types')?.split(',') || ['all'];

    // Verify access to queue/item
    if (queueId) {
      const queue = await prisma.downloadQueues.findFirst({
        where: {
          id: queueId,
          userId: session.user.id
        }
      });
      
      if (!queue) {
        return NextResponse.json(
          { success: false, message: 'Queue not found or access denied' },
          { status: 404 }
        );
      }
    }

    if (itemId) {
      const item = await prisma.queueItems.findFirst({
        where: {
          id: itemId,
          queue: {
            userId: session.user.id
          }
        }
      });
      
      if (!item) {
        return NextResponse.json(
          { success: false, message: 'Item not found or access denied' },
          { status: 404 }
        );
      }
    }

    const connectionId = `${session.user.id}_${Date.now()}_${Math.random()}`;
    
    // Create SSE stream
    const stream = new ReadableStream({
      start(controller) {
        // Store connection
        sseConnections.set(connectionId, {
          controller,
          userId: session.user.id,
          lastActivity: new Date()
        });

        // Send initial connection confirmation
        const initialMessage = {
          type: 'connection',
          data: {
            connectionId,
            timestamp: new Date().toISOString(),
            message: 'Real-time updates connected'
          }
        };

        controller.enqueue(`data: ${JSON.stringify(initialMessage)}\n\n`);

        // Send current status
        sendCurrentStatus(controller, session.user.id, queueId, itemId, types);
      },
      cancel() {
        // Clean up connection
        sseConnections.delete(connectionId);
      }
    });

    // Return SSE response with proper headers
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
      }
    });

  } catch (error) {
    console.error('Error establishing SSE connection:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to establish connection',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST - Send progress updates to connected clients
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      type,
      queueId,
      itemId,
      progress,
      status,
      message,
      data,
      targetUserId
    } = body;

    // Validate the update request
    if (!type || (!queueId && !itemId)) {
      return NextResponse.json(
        { success: false, message: 'Invalid update data' },
        { status: 400 }
      );
    }

    // Verify permission to send updates
    const userId = targetUserId || session.user.id;
    
    if (queueId) {
      const queue = await prisma.downloadQueues.findFirst({
        where: {
          id: queueId,
          userId: userId
        }
      });
      
      if (!queue) {
        return NextResponse.json(
          { success: false, message: 'Queue not found or access denied' },
          { status: 404 }
        );
      }
    }

    if (itemId) {
      const item = await prisma.queueItems.findFirst({
        where: {
          id: itemId,
          queue: {
            userId: userId
          }
        }
      });
      
      if (!item) {
        return NextResponse.json(
          { success: false, message: 'Item not found or access denied' },
          { status: 404 }
        );
      }
    }

    // Create update message
    const updateMessage = {
      type,
      timestamp: new Date().toISOString(),
      queueId,
      itemId,
      progress,
      status,
      message,
      data
    };

    // Send to all relevant connections
    let notificationsSent = 0;
    for (const [connectionId, connection] of sseConnections.entries()) {
      if (connection.userId === userId) {
        try {
          connection.controller.enqueue(`data: ${JSON.stringify(updateMessage)}\n\n`);
          connection.lastActivity = new Date();
          notificationsSent++;
        } catch (error) {
          // Connection might be closed, remove it
          sseConnections.delete(connectionId);
        }
      }
    }

    // Update database records if needed
    if (itemId && (status || progress !== undefined)) {
      await updateItemProgress(itemId, status, progress, data);
    }

    if (queueId && (status || progress !== undefined)) {
      await updateQueueProgress(queueId, status, progress);
    }

    // Store notification in database for offline users
    await storeProgressNotification(userId, updateMessage);

    return NextResponse.json({
      success: true,
      data: {
        notificationsSent,
        activeConnections: sseConnections.size,
        message: 'Progress update sent'
      }
    });

  } catch (error) {
    console.error('Error sending progress update:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to send progress update',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Send current status to new connection
async function sendCurrentStatus(
  controller: ReadableStreamDefaultController,
  userId: string,
  queueId?: string | null,
  itemId?: string | null,
  types: string[] = ['all']
) {
  try {
    let currentStatus: any = {
      type: 'status',
      timestamp: new Date().toISOString(),
      data: {}
    };

    if (queueId) {
      // Get queue status
      const queue = await prisma.downloadQueues.findFirst({
        where: {
          id: queueId,
          userId
        },
        include: {
          items: {
            orderBy: { priority: 'asc' },
            take: 50 // Limit for performance
          }
        }
      });

      if (queue) {
        const stats = calculateQueueStats(queue.items);
        currentStatus.data.queue = {
          id: queue.id,
          name: queue.name,
          status: queue.status,
          progress: stats.progress,
          ...stats
        };
      }
    }

    if (itemId) {
      // Get item status
      const item = await prisma.queueItems.findFirst({
        where: {
          id: itemId,
          queue: {
            userId
          }
        }
      });

      if (item) {
        currentStatus.data.item = {
          id: item.id,
          status: item.status,
          progress: item.progress || 0,
          retryCount: item.retryCount,
          error: item.error
        };
      }
    }

    if (!queueId && !itemId) {
      // Get all active queues for user
      const activeQueues = await prisma.downloadQueues.findMany({
        where: {
          userId,
          status: { in: ['processing', 'pending'] }
        },
        include: {
          items: {
            orderBy: { priority: 'asc' },
            take: 10
          }
        },
        orderBy: { updatedAt: 'desc' },
        take: 5
      });

      currentStatus.data.activeQueues = activeQueues.map(queue => {
        const stats = calculateQueueStats(queue.items);
        return {
          id: queue.id,
          name: queue.name,
          status: queue.status,
          progress: stats.progress,
          ...stats
        };
      });
    }

    controller.enqueue(`data: ${JSON.stringify(currentStatus)}\n\n`);
  } catch (error) {
    console.error('Error sending current status:', error);
  }
}

// Update item progress in database
async function updateItemProgress(
  itemId: string,
  status?: string,
  progress?: number,
  data?: any
) {
  try {
    const updates: any = {
      updatedAt: new Date()
    };

    if (status) {
      updates.status = status;
    }

    if (progress !== undefined) {
      updates.progress = Math.max(0, Math.min(100, progress));
    }

    if (data) {
      updates.metadata = data;
    }

    await prisma.queueItems.update({
      where: { id: itemId },
      data: updates
    });
  } catch (error) {
    console.error('Error updating item progress:', error);
  }
}

// Update queue progress in database
async function updateQueueProgress(
  queueId: string,
  status?: string,
  progress?: number
) {
  try {
    const updates: any = {
      updatedAt: new Date()
    };

    if (status) {
      updates.status = status;
    }

    // Calculate overall queue progress from items
    const items = await prisma.queueItems.findMany({
      where: { queueId },
      select: { status: true, progress: true }
    });

    const stats = calculateQueueStats(items);
    updates.progress = stats.progress;

    // Update queue status based on item statuses
    if (stats.completed === stats.total && stats.total > 0) {
      updates.status = 'completed';
      updates.completedAt = new Date();
    } else if (stats.processing > 0) {
      updates.status = 'processing';
    } else if (stats.failed === stats.total && stats.total > 0) {
      updates.status = 'failed';
    }

    await prisma.downloadQueues.update({
      where: { id: queueId },
      data: updates
    });
  } catch (error) {
    console.error('Error updating queue progress:', error);
  }
}

// Store progress notification for offline users
async function storeProgressNotification(
  userId: string,
  message: any
) {
  try {
    await prisma.userNotifications.create({
      data: {
        userId,
        type: 'progress_update',
        title: getNotificationTitle(message.type),
        message: message.message || getNotificationMessage(message),
        data: message,
        priority: message.type === 'error' ? 'high' : 'normal',
        channels: ['app'], // Can be extended to include email, sms, etc.
        status: 'unread'
      }
    });
  } catch (error) {
    console.error('Error storing progress notification:', error);
  }
}

// Calculate queue statistics
function calculateQueueStats(items: any[]) {
  const total = items.length;
  const pending = items.filter(item => item.status === 'pending').length;
  const processing = items.filter(item => item.status === 'processing').length;
  const completed = items.filter(item => item.status === 'completed').length;
  const failed = items.filter(item => item.status === 'failed').length;
  const retrying = items.filter(item => item.status === 'retrying').length;
  
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  return {
    total,
    pending,
    processing,
    completed,
    failed,
    retrying,
    progress
  };
}

// Generate notification titles
function getNotificationTitle(type: string): string {
  switch (type) {
    case 'queue_started':
      return 'Queue Started';
    case 'queue_completed':
      return 'Queue Completed';
    case 'queue_failed':
      return 'Queue Failed';
    case 'item_completed':
      return 'Download Completed';
    case 'item_failed':
      return 'Download Failed';
    case 'progress':
      return 'Download Progress';
    case 'error':
      return 'Download Error';
    default:
      return 'Download Update';
  }
}

// Generate notification messages
function getNotificationMessage(message: any): string {
  switch (message.type) {
    case 'queue_started':
      return `Queue "${message.data?.queueName || 'Unnamed'}" has started processing`;
    case 'queue_completed':
      return `Queue "${message.data?.queueName || 'Unnamed'}" completed successfully`;
    case 'queue_failed':
      return `Queue "${message.data?.queueName || 'Unnamed'}" failed to complete`;
    case 'item_completed':
      return `Download completed: ${message.data?.filename || 'File'}`;
    case 'item_failed':
      return `Download failed: ${message.data?.filename || 'File'}`;
    case 'progress':
      return `Progress update: ${message.progress || 0}% complete`;
    case 'error':
      return `Error occurred: ${message.message || 'Unknown error'}`;
    default:
      return 'Download update received';
  }
}

// Utility function to broadcast to all user connections
export async function broadcastToUser(userId: string, message: any) {
  let notificationsSent = 0;
  
  for (const [connectionId, connection] of sseConnections.entries()) {
    if (connection.userId === userId) {
      try {
        connection.controller.enqueue(`data: ${JSON.stringify(message)}\n\n`);
        connection.lastActivity = new Date();
        notificationsSent++;
      } catch (error) {
        // Connection might be closed, remove it
        sseConnections.delete(connectionId);
      }
    }
  }
  
  return notificationsSent;
}

// Health check endpoint
export async function HEAD(request: NextRequest) {
  return new Response('OK', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain'
    }
  });
}
