import { PrismaClient, Prisma } from '@prisma/client';
import { DefaultArgs } from '@prisma/client/runtime/library';

// Enhanced Prisma client with connection pooling and optimization
export class DatabaseClient {
  private static instance: DatabaseClient;
  private prisma: PrismaClient;
  private connectionPool: Map<string, PrismaClient> = new Map();

  private constructor() {
    this.prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      datasources: {
        db: {
          url: process.env.DATABASE_URL
        }
      },
      errorFormat: 'pretty'
    });

    // Connection event handlers
    // Note: beforeExit hook is deprecated in Prisma 5.0.0+
    // Use process event listeners instead if needed
    process.on('beforeExit', () => {
      console.log('Process exiting, disconnecting from database...');
    });
  }

  public static getInstance(): DatabaseClient {
    if (!DatabaseClient.instance) {
      DatabaseClient.instance = new DatabaseClient();
    }
    return DatabaseClient.instance;
  }

  public get client(): PrismaClient {
    return this.prisma;
  }

  // Connection management
  public async connect(): Promise<void> {
    try {
      await this.prisma.$connect();
      console.log('Database connected successfully');
    } catch (error) {
      console.error('Database connection failed:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.prisma.$disconnect();
      console.log('Database disconnected successfully');
    } catch (error) {
      console.error('Database disconnection failed:', error);
      throw error;
    }
  }

  // Health check
  public async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latency: number; error?: string }> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'healthy',
        latency: Date.now() - start
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        latency: Date.now() - start,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Transaction wrapper with retry logic
  public async withTransaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: {
      maxRetries?: number;
      timeout?: number;
      isolationLevel?: Prisma.TransactionIsolationLevel;
    }
  ): Promise<T> {
    const maxRetries = options?.maxRetries || 3;
    const timeout = options?.timeout || 10000;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.prisma.$transaction(fn, {
          timeout,
          isolationLevel: options?.isolationLevel || Prisma.TransactionIsolationLevel.ReadCommitted
        });
      } catch (error) {
        console.error(`Transaction attempt ${attempt} failed:`, error);
        
        if (attempt === maxRetries) {
          throw error;
        }
        
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
    
    throw new Error('Transaction failed after all retries');
  }

  // Bulk operations
  public async bulkInsert<T>(
    model: string,
    data: T[],
    batchSize: number = 1000
  ): Promise<{ count: number; errors: any[] }> {
    const errors: any[] = [];
    let totalCount = 0;

    // Process in batches to avoid memory issues
    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize);
      
      try {
        await this.withTransaction(async (tx) => {
          const result = await (tx as any)[model].createMany({
            data: batch,
            skipDuplicates: true
          });
          totalCount += result.count;
        });
      } catch (error) {
        errors.push({
          batchIndex: Math.floor(i / batchSize),
          error: error instanceof Error ? error.message : 'Unknown error',
          data: batch.slice(0, 5) // Log first 5 items for debugging
        });
      }
    }

    return { count: totalCount, errors };
  }
}

// Repository pattern implementation for queue management
export class QueueRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Create queue with validation
  async createQueue(data: {
    name: string;
    description?: string;
    userId: string;
    items: Array<{
      url: string;
      site: string;
      imageId?: string;
      priority?: number;
      estimatedCost?: number;
      metadata?: any;
    }>;
    settings?: any;
  }): Promise<{ success: boolean; queue?: any; error?: string }> {
    try {
      const result = await this.db.$transaction(async (tx) => {
        // Create queue
        const queue = await tx.downloadQueue.create({
          data: {
            name: data.name,
            description: data.description,
            userId: data.userId,
            status: 'DRAFT',
            settings: data.settings || {},
            totalItems: data.items.length,
            estimatedCost: data.items.reduce((sum, item) => sum + (item.estimatedCost || 1), 0)
          }
        });

        // Create queue items
        await tx.queueItem.createMany({
          data: data.items.map((item, index) => ({
            queueId: queue.id,
            url: item.url,
            site: item.site,
            imageId: item.imageId,
            position: index,
            priority: item.priority || 0,
            status: 'PENDING',
            estimatedCost: item.estimatedCost || 1,
            metadata: item.metadata || {}
          }))
        });

        return queue;
      });

      return { success: true, queue: result };
    } catch (error) {
      console.error('Failed to create queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get queues with filtering and pagination
  async getQueues(params: {
    userId: string;
    status?: string[];
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    includeItems?: boolean;
    includeStats?: boolean;
  }): Promise<{
    queues: any[];
    total: number;
    page: number;
    totalPages: number;
    stats?: any;
  }> {
    const page = params.page || 1;
    const limit = Math.min(params.limit || 20, 100);
    const offset = (page - 1) * limit;

    const where: Prisma.DownloadQueueWhereInput = {
      userId: params.userId,
      ...(params.status && { status: { in: params.status } }),
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: 'insensitive' } },
          { description: { contains: params.search, mode: 'insensitive' } }
        ]
      })
    };

    const orderBy: Prisma.DownloadQueueOrderByWithRelationInput = {};
    if (params.sortBy) {
      orderBy[params.sortBy as keyof Prisma.DownloadQueueOrderByWithRelationInput] = params.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    try {
      const [queues, total] = await Promise.all([
        this.db.downloadQueue.findMany({
          where,
          orderBy,
          skip: offset,
          take: limit,
          include: {
            items: params.includeItems ? {
              orderBy: { position: 'asc' },
              include: {
                downloadResult: true
              }
            } : false,
            _count: {
              select: {
                items: true
              }
            }
          }
        }),
        this.db.downloadQueue.count({ where })
      ]);

      let stats = undefined;
      if (params.includeStats) {
        stats = await this.getQueueStats(params.userId);
      }

      return {
        queues,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        stats
      };
    } catch (error) {
      console.error('Failed to get queues:', error);
      throw error;
    }
  }

  // Get queue statistics
  async getQueueStats(userId: string): Promise<any> {
    try {
      const stats = await this.db.downloadQueue.groupBy({
        by: ['status'],
        where: { userId },
        _count: { id: true },
        _sum: {
          totalItems: true,
          processedItems: true,
          estimatedCost: true,
          actualCost: true
        }
      });

      const itemStats = await this.db.queueItem.groupBy({
        by: ['status'],
        where: {
          queue: { userId }
        },
        _count: { id: true }
      });

      return {
        queues: stats.reduce((acc, stat) => {
          acc[stat.status.toLowerCase()] = {
            count: stat._count.id,
            totalItems: stat._sum.totalItems || 0,
            processedItems: stat._sum.processedItems || 0,
            estimatedCost: stat._sum.estimatedCost || 0,
            actualCost: stat._sum.actualCost || 0
          };
          return acc;
        }, {} as Record<string, any>),
        items: itemStats.reduce((acc, stat) => {
          acc[stat.status.toLowerCase()] = stat._count.id;
          return acc;
        }, {} as Record<string, number>)
      };
    } catch (error) {
      console.error('Failed to get queue stats:', error);
      throw error;
    }
  }

  // Update queue with optimistic locking
  async updateQueue(
    queueId: string,
    userId: string,
    updates: Partial<{
      name: string;
      description: string;
      status: string;
      settings: any;
      priority: number;
    }>,
    version?: number
  ): Promise<{ success: boolean; queue?: any; error?: string }> {
    try {
      const result = await this.db.$transaction(async (tx) => {
        // Check current version for optimistic locking
        if (version !== undefined) {
          const current = await tx.downloadQueue.findUnique({
            where: { id: queueId, userId },
            select: { version: true }
          });

          if (!current || current.version !== version) {
            throw new Error('Queue was modified by another process');
          }
        }

        // Update queue
        const queue = await tx.downloadQueue.update({
          where: { id: queueId, userId },
          data: {
            ...updates,
            version: { increment: 1 },
            updatedAt: new Date()
          },
          include: {
            items: {
              orderBy: { position: 'asc' }
            },
            _count: {
              select: { items: true }
            }
          }
        });

        return queue;
      });

      return { success: true, queue: result };
    } catch (error) {
      console.error('Failed to update queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Delete queue with cascade
  async deleteQueue(queueId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await this.db.$transaction(async (tx) => {
        // Delete related data first
        await tx.queueItem.deleteMany({
          where: { queueId }
        });

        await tx.downloadResult.deleteMany({
          where: { queueId }
        });

        // Delete queue
        await tx.downloadQueue.delete({
          where: { id: queueId, userId }
        });
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to delete queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Bulk queue operations
  async bulkUpdateQueues(
    queueIds: string[],
    userId: string,
    updates: Partial<{
      status: string;
      priority: number;
      settings: any;
    }>
  ): Promise<{ success: boolean; updated: number; errors: any[] }> {
    const errors: any[] = [];
    let updated = 0;

    try {
      await this.db.$transaction(async (tx) => {
        for (const queueId of queueIds) {
          try {
            await tx.downloadQueue.update({
              where: { id: queueId, userId },
              data: {
                ...updates,
                updatedAt: new Date()
              }
            });
            updated++;
          } catch (error) {
            errors.push({
              queueId,
              error: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        }
      });

      return { success: true, updated, errors };
    } catch (error) {
      console.error('Bulk queue update failed:', error);
      return {
        success: false,
        updated,
        errors: [{
          error: error instanceof Error ? error.message : 'Transaction failed'
        }]
      };
    }
  }
}

// Repository for queue items
export class QueueItemRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Add items to queue
  async addItems(
    queueId: string,
    items: Array<{
      url: string;
      site: string;
      imageId?: string;
      priority?: number;
      estimatedCost?: number;
      metadata?: any;
    }>
  ): Promise<{ success: boolean; items?: any[]; error?: string }> {
    try {
      const result = await this.db.$transaction(async (tx) => {
        // Get current max position
        const maxPosition = await tx.queueItem.aggregate({
          where: { queueId },
          _max: { position: true }
        });

        const startPosition = (maxPosition._max.position || -1) + 1;

        // Create items
        const createdItems = await Promise.all(
          items.map(async (item, index) => {
            return tx.queueItem.create({
              data: {
                queueId,
                url: item.url,
                site: item.site,
                imageId: item.imageId,
                position: startPosition + index,
                priority: item.priority || 0,
                status: 'PENDING',
                estimatedCost: item.estimatedCost || 1,
                metadata: item.metadata || {}
              }
            });
          })
        );

        // Update queue totals
        await tx.downloadQueue.update({
          where: { id: queueId },
          data: {
            totalItems: { increment: items.length },
            estimatedCost: {
              increment: items.reduce((sum, item) => sum + (item.estimatedCost || 1), 0)
            },
            updatedAt: new Date()
          }
        });

        return createdItems;
      });

      return { success: true, items: result };
    } catch (error) {
      console.error('Failed to add items to queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Update item status
  async updateItemStatus(
    itemId: string,
    status: string,
    metadata?: any
  ): Promise<{ success: boolean; item?: any; error?: string }> {
    try {
      const item = await this.db.queueItem.update({
        where: { id: itemId },
        data: {
          status,
          ...(metadata && { metadata }),
          updatedAt: new Date(),
          ...(status === 'PROCESSING' && { startedAt: new Date() }),
          ...(status === 'COMPLETED' && { completedAt: new Date() }),
          ...(status === 'FAILED' && { failedAt: new Date() })
        }
      });

      // Update queue progress
      await this.updateQueueProgress(item.queueId);

      return { success: true, item };
    } catch (error) {
      console.error('Failed to update item status:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Reorder queue items
  async reorderItems(
    queueId: string,
    itemOrders: Array<{ itemId: string; position: number }>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await this.db.$transaction(async (tx) => {
        for (const { itemId, position } of itemOrders) {
          await tx.queueItem.update({
            where: { id: itemId, queueId },
            data: { position }
          });
        }
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to reorder items:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Update queue progress based on item statuses
  private async updateQueueProgress(queueId: string): Promise<void> {
    try {
      const stats = await this.db.queueItem.groupBy({
        by: ['status'],
        where: { queueId },
        _count: { id: true }
      });

      const statusCounts = stats.reduce((acc, stat) => {
        acc[stat.status] = stat._count.id;
        return acc;
      }, {} as Record<string, number>);

      const processedItems = (statusCounts.COMPLETED || 0) + (statusCounts.FAILED || 0);
      const totalItems = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
      const progress = totalItems > 0 ? Math.round((processedItems / totalItems) * 100) : 0;

      await this.db.downloadQueue.update({
        where: { id: queueId },
        data: {
          processedItems,
          progress,
          status: progress === 100 ? 'COMPLETED' : 
                  processedItems > 0 ? 'PROCESSING' : 'PENDING'
        }
      });
    } catch (error) {
      console.error('Failed to update queue progress:', error);
    }
  }
}

// Repository for download results
export class DownloadResultRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Create download result
  async createResult(data: {
    queueId: string;
    itemId: string;
    userId: string;
    url: string;
    downloadUrl?: string;
    fileSize?: number;
    format?: string;
    metadata?: any;
    aiAnalysis?: any;
  }): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      const result = await this.db.downloadResult.create({
        data: {
          queueId: data.queueId,
          itemId: data.itemId,
          userId: data.userId,
          url: data.url,
          downloadUrl: data.downloadUrl,
          fileName: this.generateFileName(data.url, data.format),
          fileSize: data.fileSize,
          format: data.format,
          status: 'COMPLETED',
          metadata: data.metadata || {},
          aiAnalysis: data.aiAnalysis,
          downloadedAt: new Date()
        }
      });

      return { success: true, result };
    } catch (error) {
      console.error('Failed to create download result:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get download results with filtering
  async getResults(params: {
    userId: string;
    queueId?: string;
    search?: string;
    dateFrom?: Date;
    dateTo?: Date;
    format?: string[];
    page?: number;
    limit?: number;
  }): Promise<{
    results: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = params.page || 1;
    const limit = Math.min(params.limit || 20, 100);
    const offset = (page - 1) * limit;

    const where: Prisma.DownloadResultWhereInput = {
      userId: params.userId,
      ...(params.queueId && { queueId: params.queueId }),
      ...(params.search && {
        OR: [
          { fileName: { contains: params.search, mode: 'insensitive' } },
          { url: { contains: params.search, mode: 'insensitive' } }
        ]
      }),
      ...(params.dateFrom && {
        downloadedAt: { gte: params.dateFrom }
      }),
      ...(params.dateTo && {
        downloadedAt: { lte: params.dateTo }
      }),
      ...(params.format && { format: { in: params.format } })
    };

    try {
      const [results, total] = await Promise.all([
        this.db.downloadResult.findMany({
          where,
          orderBy: { downloadedAt: 'desc' },
          skip: offset,
          take: limit,
          include: {
            queue: {
              select: {
                name: true,
                status: true
              }
            },
            item: {
              select: {
                site: true,
                imageId: true,
                priority: true
              }
            }
          }
        }),
        this.db.downloadResult.count({ where })
      ]);

      return {
        results,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      console.error('Failed to get download results:', error);
      throw error;
    }
  }

  private generateFileName(url: string, format?: string): string {
    try {
      const urlObj = new URL(url);
      const pathSegments = urlObj.pathname.split('/');
      const lastSegment = pathSegments[pathSegments.length - 1];
      
      if (lastSegment && lastSegment.includes('.')) {
        return lastSegment;
      }
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const extension = format || 'jpg';
      return `download_${timestamp}.${extension}`;
    } catch (error) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      return `download_${timestamp}.jpg`;
    }
  }
}

// Repository for user management
export class UserRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Get user with credits and subscription
  async getUserWithCredits(userId: string): Promise<any> {
    try {
      const user = await this.db.user.findUnique({
        where: { id: userId },
        include: {
          credits: true,
          subscription: true,
          usageStats: true,
          securitySettings: true
        }
      });

      return user;
    } catch (error) {
      console.error('Failed to get user with credits:', error);
      throw error;
    }
  }

  // Update user credits
  async updateCredits(
    userId: string,
    amount: number,
    operation: 'ADD' | 'SUBTRACT',
    reason: string,
    metadata?: any
  ): Promise<{ success: boolean; newBalance?: number; error?: string }> {
    try {
      const result = await this.db.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: userId },
          include: { credits: true }
        });

        if (!user) {
          throw new Error('User not found');
        }

        const currentCredits = user.credits?.balance || 0;
        const newBalance = operation === 'ADD' ? 
          currentCredits + amount : 
          Math.max(0, currentCredits - amount);

        // Update or create credits record
        await tx.userCredits.upsert({
          where: { userId },
          update: { 
            balance: newBalance,
            updatedAt: new Date()
          },
          create: {
            userId,
            balance: newBalance,
            totalEarned: operation === 'ADD' ? amount : 0,
            totalSpent: operation === 'SUBTRACT' ? amount : 0
          }
        });

        // Log credit transaction
        await tx.creditTransaction.create({
          data: {
            userId,
            amount,
            type: operation,
            reason,
            balanceBefore: currentCredits,
            balanceAfter: newBalance,
            metadata: metadata || {}
          }
        });

        return newBalance;
      });

      return { success: true, newBalance: result };
    } catch (error) {
      console.error('Failed to update credits:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get user activity with pagination
  async getUserActivity(
    userId: string,
    params: {
      page?: number;
      limit?: number;
      activityType?: string[];
      dateFrom?: Date;
      dateTo?: Date;
    } = {}
  ): Promise<{
    activities: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = params.page || 1;
    const limit = Math.min(params.limit || 20, 100);
    const offset = (page - 1) * limit;

    const where: Prisma.UserActivityWhereInput = {
      userId,
      ...(params.activityType && { activityType: { in: params.activityType } }),
      ...(params.dateFrom && { createdAt: { gte: params.dateFrom } }),
      ...(params.dateTo && { createdAt: { lte: params.dateTo } })
    };

    try {
      const [activities, total] = await Promise.all([
        this.db.userActivity.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit
        }),
        this.db.userActivity.count({ where })
      ]);

      return {
        activities,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      console.error('Failed to get user activity:', error);
      throw error;
    }
  }
}

// Analytics repository for insights and reporting
export class AnalyticsRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Get download analytics
  async getDownloadAnalytics(
    userId: string,
    timeframe: '24h' | '7d' | '30d' | '90d' = '7d'
  ): Promise<any> {
    const timeframeMap = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
      '90d': 90 * 24 * 60 * 60 * 1000
    };

    const startDate = new Date(Date.now() - timeframeMap[timeframe]);

    try {
      const [downloads, queues, credits, siteStats] = await Promise.all([
        // Download trends
        this.db.downloadResult.groupBy({
          by: ['downloadedAt'],
          where: {
            userId,
            downloadedAt: { gte: startDate }
          },
          _count: { id: true },
          _sum: { fileSize: true }
        }),

        // Queue statistics
        this.db.downloadQueue.findMany({
          where: {
            userId,
            createdAt: { gte: startDate }
          },
          select: {
            status: true,
            totalItems: true,
            processedItems: true,
            estimatedCost: true,
            actualCost: true,
            createdAt: true
          }
        }),

        // Credit usage
        this.db.creditTransaction.groupBy({
          by: ['type', 'createdAt'],
          where: {
            userId,
            createdAt: { gte: startDate }
          },
          _sum: { amount: true }
        }),

        // Site popularity
        this.db.queueItem.groupBy({
          by: ['site'],
          where: {
            queue: { userId },
            createdAt: { gte: startDate }
          },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 10
        })
      ]);

      return {
        downloads: {
          total: downloads.reduce((sum, d) => sum + d._count.id, 0),
          totalSize: downloads.reduce((sum, d) => sum + (d._sum.fileSize || 0), 0),
          trends: downloads
        },
        queues: {
          total: queues.length,
          completed: queues.filter(q => q.status === 'COMPLETED').length,
          processing: queues.filter(q => q.status === 'PROCESSING').length,
          failed: queues.filter(q => q.status === 'FAILED').length
        },
        credits: {
          spent: credits
            .filter(c => c.type === 'SUBTRACT')
            .reduce((sum, c) => sum + (c._sum.amount || 0), 0),
          earned: credits
            .filter(c => c.type === 'ADD')
            .reduce((sum, c) => sum + (c._sum.amount || 0), 0)
        },
        popularSites: siteStats.map(s => ({
          site: s.site,
          count: s._count.id
        }))
      };
    } catch (error) {
      console.error('Failed to get download analytics:', error);
      throw error;
    }
  }

  // Get performance metrics
  async getPerformanceMetrics(timeframe: '1h' | '24h' | '7d' = '24h'): Promise<any> {
    const timeframeMap = {
      '1h': 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000
    };

    const startDate = new Date(Date.now() - timeframeMap[timeframe]);

    try {
      const [errorRates, responseTimeQuery, throughput] = await Promise.all([
        // Error rates
        this.db.userActivity.groupBy({
          by: ['success'],
          where: {
            createdAt: { gte: startDate },
            activityType: { in: ['download', 'queue_create', 'api_call'] }
          },
          _count: { id: true }
        }),

        // Average response times (from metadata if stored)
        this.db.userActivity.findMany({
          where: {
            createdAt: { gte: startDate },
            metadata: {
              path: ['responseTime'],
              not: Prisma.AnyNull
            }
          },
          select: {
            metadata: true,
            createdAt: true
          }
        }),

        // Throughput metrics
        this.db.downloadResult.groupBy({
          by: ['downloadedAt'],
          where: {
            downloadedAt: { gte: startDate }
          },
          _count: { id: true }
        })
      ]);

      const successCount = errorRates.find(r => r.success)?._count.id || 0;
      const failureCount = errorRates.find(r => !r.success)?._count.id || 0;
      const errorRate = (successCount + failureCount) > 0 ? 
        (failureCount / (successCount + failureCount)) * 100 : 0;

      const responseTimes = responseTimeQuery
        .map(r => r.metadata?.responseTime)
        .filter(rt => typeof rt === 'number');
      
      const avgResponseTime = responseTimes.length > 0 ?
        responseTimes.reduce((sum, rt) => sum + rt, 0) / responseTimes.length : 0;

      return {
        errorRate: Math.round(errorRate * 100) / 100,
        avgResponseTime: Math.round(avgResponseTime),
        throughput: throughput.reduce((sum, t) => sum + t._count.id, 0),
        totalRequests: successCount + failureCount
      };
    } catch (error) {
      console.error('Failed to get performance metrics:', error);
      throw error;
    }
  }
}

// Cache management for performance optimization
export class CacheManager {
  private static cache = new Map<string, { data: any; expiry: number }>();

  static set(key: string, data: any, ttlMs: number = 300000): void { // 5 minutes default
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttlMs
    });
  }

  static get<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (!cached || cached.expiry < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    return cached.data as T;
  }

  static delete(key: string): void {
    this.cache.delete(key);
  }

  static clear(): void {
    this.cache.clear();
  }

  static cleanup(): void {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (value.expiry < now) {
        this.cache.delete(key);
      }
    }
  }

  // Cache patterns for common queries
  static async withCache<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs: number = 300000
  ): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const data = await fetcher();
    this.set(key, data, ttlMs);
    return data;
  }
}

// Database utilities
export const dbUtils = {
  // Safe JSON parsing for database fields
  parseJsonField: <T>(field: any, defaultValue: T): T => {
    if (field === null || field === undefined) {
      return defaultValue;
    }
    
    if (typeof field === 'string') {
      try {
        return JSON.parse(field);
      } catch {
        return defaultValue;
      }
    }
    
    return field as T;
  },

  // Pagination helper
  calculatePagination: (page: number, limit: number, total: number) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
    offset: (page - 1) * limit
  }),

  // Build dynamic where clauses
  buildWhereClause: (filters: Record<string, any>): any => {
    const where: any = {};
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          where[key] = { in: value };
        } else if (typeof value === 'string' && key.includes('search')) {
          where[key] = { contains: value, mode: 'insensitive' };
        } else {
          where[key] = value;
        }
      }
    });

    return where;
  }
};

// Initialize database connection
export const initDatabase = async (): Promise<void> => {
  try {
    const dbClient = DatabaseClient.getInstance();
    await dbClient.connect();
    
    // Start cache cleanup interval
    setInterval(() => {
      CacheManager.cleanup();
    }, 5 * 60 * 1000); // Cleanup every 5 minutes

    console.log('Database integration initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

// Export repository instances
export const queueRepository = new QueueRepository();
export const queueItemRepository = new QueueItemRepository();
export const downloadResultRepository = new DownloadResultRepository();
export const userRepository = new UserRepository();
export const analyticsRepository = new AnalyticsRepository();

// Export database client
export const db = DatabaseClient.getInstance().client;

// Export default client
export default DatabaseClient.getInstance();
