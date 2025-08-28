import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
    const { name, description, settings, items, priority = 'normal' } = body;

    // Validate input
    if (!name || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields: name, items' },
        { status: 400 }
      );
    }

    // Limit check
    if (items.length > 50) {
      return NextResponse.json(
        { success: false, message: 'Maximum 50 items allowed per queue' },
        { status: 400 }
      );
    }

    // Create queue with transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the queue
      const queue = await tx.downloadQueues.create({
        data: {
          userId: session.user.id,
          name,
          description: description || '',
          priority: priority === 'high' ? 1 : priority === 'low' ? -1 : 0,
          status: 'pending',
          settings: settings || {
            autoRetry: true,
            maxRetries: 3,
            retryDelay: 2,
            batchSize: 5,
            pauseOnError: false,
            notifyOnComplete: true,
            autoOrganize: false,
            costOptimization: true
          },
          metadata: {
            createdFrom: 'downloads_page',
            itemCount: items.length,
            estimatedTotalCost: items.reduce((sum: number, item: any) => sum + (item.estimatedCost || 1), 0)
          }
        }
      });

      // Create queue items
      const queueItems = await Promise.all(
        items.map((item: any, index: number) => 
          tx.queueItems.create({
            data: {
              queueId: queue.id,
              url: item.url,
              site: item.site,
              imageId: item.imageId,
              priority: item.priority || index,
              status: 'pending',
              retryCount: 0,
              maxRetries: settings?.maxRetries || 3,
              estimatedCost: item.estimatedCost || 1,
              metadata: item.metadata || {}
            }
          })
        )
      );

      return { queue, items: queueItems };
    });

    // Log activity
    await prisma.userActivity.create({
      data: {
        userId: session.user.id,
        activityType: 'queue_create',
        resourceType: 'queue',
        resourceId: result.queue.id,
        metadata: {
          queueName: name,
          itemCount: items.length,
          estimatedCost: result.queue.metadata.estimatedTotalCost
        },
        ipAddress: request.ip || '',
        userAgent: request.headers.get('user-agent') || ''
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        ...result.queue,
        items: result.items
      },
      message: 'Queue created successfully'
    });

  } catch (error) {
    console.error('Error creating queue:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to create queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      },
      { status: 500 }
    );
  }
}
