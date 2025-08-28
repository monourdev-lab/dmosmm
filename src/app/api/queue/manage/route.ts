import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { checkRateLimit, validate, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';

const prisma = new PrismaClient();

// Enhanced queue management schemas
const queueUpdateSchema = z.object({
  queueId: z.string(),
  action: z.enum(['start', 'pause', 'stop', 'restart', 'delete', 'reorder', 'priority']),
  settings: z.object({
    priority: z.enum(['low', 'normal', 'high']).optional(),
    batchSize: z.number().min(1).max(10).optional(),
    maxRetries: z.number().min(0).max(5).optional(),
    retryDelay: z.number().min(1).max(60).optional(),
    autoRetry: z.boolean().optional(),
    pauseOnError: z.boolean().optional(),
    notifyOnComplete: z.boolean().optional(),
    costOptimization: z.boolean().optional(),
    autoOrganize: z.boolean().optional()
  }).optional(),
  itemIds: z.array(z.string()).optional(), // For reordering specific items
  newPriority: z.number().min(-10).max(10).optional() // For priority updates
});

const bulkOperationSchema = z.object({
  queueIds: z.array(z.string()).min(1).max(10),
  action: z.enum(['start', 'pause', 'delete', 'merge']),
  mergeTarget: z.string().optional() // For merge operations
});

// GET - Fetch user queues with enhanced filtering and pagination
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      ...rateLimitConfigs.api,
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'LOW',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/queue/manage' }
      });
      
      return NextResponse.json(
        { success: false, message: 'Rate limit exceeded' },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const priority = searchParams.get('priority') || 'all';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    // Build where clause
    const where: any = { userId: session.user.id };
    
    if (status !== 'all') {
      where.status = status;
    }
    
    if (priority !== 'all') {
      const priorityMap: { [key: string]: number } = {
        'high': 1,
        'normal': 0,
        'low': -1
      };
      where.priority = priorityMap[priority];
    }

    // Fetch queues with items and statistics
    const queues = await prisma.downloadQueues.findMany({
      where,
      include: {
        items: {
          orderBy: { priority: 'asc' },
          include: {
            analysisResults: true // Include AI analysis if available
          }
        },
        _count: {
          select: {
            items: true
          }
        }
      },
      orderBy: {
        [sortBy]: sortOrder as 'asc' | 'desc'
      },
      skip: (page - 1) * limit,
      take: limit
    });

    // Calculate enhanced statistics for each queue
    const enhancedQueues = queues.map(queue => {
      const items = queue.items;
      const stats = {
        total: items.length,
        pending: items.filter(item => item.status === 'pending').length,
        processing: items.filter(item => item.status === 'processing').length,
        completed: items.filter(item => item.status === 'completed').length,
        failed: items.filter(item => item.status === 'failed').length,
        retrying: items.filter(item => item.status === 'retrying').length,
        totalCost: items.reduce((sum, item) => sum + (item.estimatedCost || 1), 0),
        actualCost: items.filter(item => item.status === 'completed').reduce((sum, item) => sum + (item.estimatedCost || 1), 0),
        avgQuality: items.filter(item => item.analysisResults?.qualityScore).reduce((sum, item, _, arr) => sum + (item.analysisResults?.qualityScore || 0) / arr.length, 0),
        progress: items.length > 0 ? (items.filter(item => item.status === 'completed').length / items.length) * 100 : 0
      };

      return {
        ...queue,
        stats,
        estimatedTimeRemaining: calculateEstimatedTime(items),
        lastActivity: getLastActivity(items)
      };
    });

    // Get total count for pagination
    const totalCount = await prisma.downloadQueues.count({ where });

    return NextResponse.json({
      success: true,
      data: {
        queues: enhancedQueues,
        pagination: {
          page,
          limit,
          total: totalCount,
          pages: Math.ceil(totalCount / limit)
        }
      }
    });

  } catch (error) {
    console.error('Error fetching queues:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch queues',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// PUT - Update queue settings and perform queue operations
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      ...rateLimitConfigs.api,
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { success: false, message: 'Rate limit exceeded' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const validation = queueUpdateSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid request data',
          errors: validation.error.errors
        },
        { status: 400 }
      );
    }

    const { queueId, action, settings, itemIds, newPriority } = validation.data;

    // Verify queue ownership
    const queue = await prisma.downloadQueues.findFirst({
      where: {
        id: queueId,
        userId: session.user.id
      },
      include: {
        items: true
      }
    });

    if (!queue) {
      return NextResponse.json(
        { success: false, message: 'Queue not found or access denied' },
        { status: 404 }
      );
    }

    let result: any = {};

    switch (action) {
      case 'start':
        result = await startQueue(queue, settings);
        break;
      case 'pause':
        result = await pauseQueue(queue);
        break;
      case 'stop':
        result = await stopQueue(queue);
        break;
      case 'restart':
        result = await restartQueue(queue, settings);
        break;
      case 'delete':
        result = await deleteQueue(queue);
        break;
      case 'reorder':
        result = await reorderQueueItems(queue, itemIds || []);
        break;
      case 'priority':
        result = await updateQueuePriority(queue, newPriority || 0);
        break;
      default:
        return NextResponse.json(
          { success: false, message: 'Invalid action' },
          { status: 400 }
        );
    }

    // Log activity
    await prisma.userActivity.create({
      data: {
        userId: session.user.id,
        activityType: `queue_${action}`,
        resourceType: 'queue',
        resourceId: queueId,
        metadata: {
          queueName: queue.name,
          action,
          settings: settings || {},
          itemCount: queue.items.length
        },
        ipAddress: request.headers.get('x-forwarded-for') || '',
        userAgent: request.headers.get('user-agent') || ''
      }
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: `Queue ${action} completed successfully`
    });

  } catch (error) {
    console.error('Error managing queue:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to manage queue',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST - Bulk operations on multiple queues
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
    const validation = bulkOperationSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid request data',
          errors: validation.error.errors
        },
        { status: 400 }
      );
    }

    const { queueIds, action, mergeTarget } = validation.data;

    // Verify all queues belong to the user
    const queues = await prisma.downloadQueues.findMany({
      where: {
        id: { in: queueIds },
        userId: session.user.id
      },
      include: {
        items: true
      }
    });

    if (queues.length !== queueIds.length) {
      return NextResponse.json(
        { success: false, message: 'Some queues not found or access denied' },
        { status: 404 }
      );
    }

    let result: any = {};

    switch (action) {
      case 'start':
        result = await bulkStartQueues(queues);
        break;
      case 'pause':
        result = await bulkPauseQueues(queues);
        break;
      case 'delete':
        result = await bulkDeleteQueues(queues);
        break;
      case 'merge':
        if (!mergeTarget) {
          return NextResponse.json(
            { success: false, message: 'Merge target required' },
            { status: 400 }
          );
        }
        result = await mergeQueues(queues, mergeTarget);
        break;
      default:
        return NextResponse.json(
          { success: false, message: 'Invalid bulk action' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: result,
      message: `Bulk ${action} completed successfully`
    });

  } catch (error) {
    console.error('Error performing bulk operation:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to perform bulk operation',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Helper functions for queue operations
async function startQueue(queue: any, settings?: any) {
  const updates: any = {
    status: 'processing',
    startedAt: new Date()
  };

  if (settings) {
    updates.settings = { ...queue.settings, ...settings };
  }

  return await prisma.downloadQueues.update({
    where: { id: queue.id },
    data: updates
  });
}

async function pauseQueue(queue: any) {
  return await prisma.downloadQueues.update({
    where: { id: queue.id },
    data: {
      status: 'paused',
      pausedAt: new Date()
    }
  });
}

async function stopQueue(queue: any) {
  // Stop all pending/processing items
  await prisma.queueItems.updateMany({
    where: {
      queueId: queue.id,
      status: { in: ['pending', 'processing', 'retrying'] }
    },
    data: {
      status: 'cancelled'
    }
  });

  return await prisma.downloadQueues.update({
    where: { id: queue.id },
    data: {
      status: 'stopped',
      stoppedAt: new Date()
    }
  });
}

async function restartQueue(queue: any, settings?: any) {
  // Reset failed items to pending
  await prisma.queueItems.updateMany({
    where: {
      queueId: queue.id,
      status: { in: ['failed', 'cancelled'] }
    },
    data: {
      status: 'pending',
      retryCount: 0,
      error: null
    }
  });

  const updates: any = {
    status: 'processing',
    startedAt: new Date(),
    pausedAt: null,
    stoppedAt: null
  };

  if (settings) {
    updates.settings = { ...queue.settings, ...settings };
  }

  return await prisma.downloadQueues.update({
    where: { id: queue.id },
    data: updates
  });
}

async function deleteQueue(queue: any) {
  // Delete queue items first (cascade should handle this, but explicit is safer)
  await prisma.queueItems.deleteMany({
    where: { queueId: queue.id }
  });

  // Delete the queue
  return await prisma.downloadQueues.delete({
    where: { id: queue.id }
  });
}

async function reorderQueueItems(queue: any, itemIds: string[]) {
  // Update priority based on new order
  const updates = itemIds.map((itemId, index) => 
    prisma.queueItems.update({
      where: { id: itemId },
      data: { priority: index }
    })
  );

  await Promise.all(updates);
  
  return { reorderedItems: itemIds.length };
}

async function updateQueuePriority(queue: any, newPriority: number) {
  return await prisma.downloadQueues.update({
    where: { id: queue.id },
    data: { priority: newPriority }
  });
}

// Bulk operation helpers
async function bulkStartQueues(queues: any[]) {
  const updates = queues.map(queue => 
    prisma.downloadQueues.update({
      where: { id: queue.id },
      data: {
        status: 'processing',
        startedAt: new Date()
      }
    })
  );

  await Promise.all(updates);
  return { startedQueues: queues.length };
}

async function bulkPauseQueues(queues: any[]) {
  const updates = queues.map(queue => 
    prisma.downloadQueues.update({
      where: { id: queue.id },
      data: {
        status: 'paused',
        pausedAt: new Date()
      }
    })
  );

  await Promise.all(updates);
  return { pausedQueues: queues.length };
}

async function bulkDeleteQueues(queues: any[]) {
  const queueIds = queues.map(q => q.id);
  
  // Delete items first
  await prisma.queueItems.deleteMany({
    where: { queueId: { in: queueIds } }
  });

  // Delete queues
  await prisma.downloadQueues.deleteMany({
    where: { id: { in: queueIds } }
  });

  return { deletedQueues: queues.length };
}

async function mergeQueues(queues: any[], targetId: string) {
  const targetQueue = queues.find(q => q.id === targetId);
  const sourceQueues = queues.filter(q => q.id !== targetId);

  if (!targetQueue) {
    throw new Error('Target queue not found');
  }

  // Move all items from source queues to target queue
  const sourceQueueIds = sourceQueues.map(q => q.id);
  
  await prisma.queueItems.updateMany({
    where: { queueId: { in: sourceQueueIds } },
    data: { queueId: targetId }
  });

  // Update target queue metadata
  const totalItems = queues.reduce((sum, q) => sum + q.items.length, 0);
  const totalCost = queues.reduce((sum, q) => 
    sum + q.items.reduce((itemSum: number, item: any) => itemSum + (item.estimatedCost || 1), 0), 0
  );

  await prisma.downloadQueues.update({
    where: { id: targetId },
    data: {
      metadata: {
        ...targetQueue.metadata,
        itemCount: totalItems,
        estimatedTotalCost: totalCost,
        mergedQueues: sourceQueues.map(q => ({ id: q.id, name: q.name }))
      }
    }
  });

  // Delete source queues
  await prisma.downloadQueues.deleteMany({
    where: { id: { in: sourceQueueIds } }
  });

  return { 
    mergedInto: targetId,
    totalItems,
    deletedQueues: sourceQueues.length
  };
}

// Helper functions for calculations
function calculateEstimatedTime(items: any[]): number {
  const pendingItems = items.filter(item => item.status === 'pending').length;
  const avgDownloadTime = 30; // seconds per item
  return pendingItems * avgDownloadTime;
}

function getLastActivity(items: any[]): Date | null {
  const activities = items
    .map(item => item.updatedAt)
    .filter(date => date)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  
  return activities.length > 0 ? activities[0] : null;
}
