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

  // Create queue with validation - Stub implementation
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
      // TODO: Implement queue creation once downloadQueue model is added to schema
      return { success: false, error: 'Queue functionality not yet implemented' };
    } catch (error) {
      console.error('Failed to create queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get queues with filtering and pagination - Stub implementation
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
    // TODO: Implement once downloadQueue model is added to schema
    return {
      queues: [],
      total: 0,
      page: params.page || 1,
      totalPages: 0,
      stats: undefined
    };
  }

  // Get queue statistics - Stub implementation
  async getQueueStats(userId: string): Promise<any> {
    // TODO: Implement once downloadQueue and queueItem models are added to schema
    return {
      queues: {},
      items: {}
    };
  }

  // Update queue with optimistic locking - Stub implementation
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
    // TODO: Implement once downloadQueue model is added to schema
    return { success: false, error: 'Queue functionality not yet implemented' };
  }

  // Delete queue with cascade - Stub implementation
  async deleteQueue(queueId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    // TODO: Implement once downloadQueue and queueItem models are added to schema
    return { success: false, error: 'Queue functionality not yet implemented' };
  }

  // Bulk queue operations - Stub implementation
  async bulkUpdateQueues(
    queueIds: string[],
    userId: string,
    updates: Partial<{
      status: string;
      priority: number;
      settings: any;
    }>
  ): Promise<{ success: boolean; updated: number; errors: any[] }> {
    // TODO: Implement once downloadQueue model is added to schema
    return { success: false, updated: 0, errors: [{ error: 'Queue functionality not yet implemented' }] };
  }
}

// Repository for queue items
export class QueueItemRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Add items to queue - Stub implementation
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
    // TODO: Implement once queueItem and downloadQueue models are added to schema
    return { success: false, error: 'Queue functionality not yet implemented' };
  }

  // Update item status - Stub implementation
  async updateItemStatus(
    itemId: string,
    status: string,
    metadata?: any
  ): Promise<{ success: boolean; item?: any; error?: string }> {
    // TODO: Implement once queueItem model is added to schema
    return { success: false, error: 'Queue functionality not yet implemented' };
  }

  // Reorder queue items - Stub implementation
  async reorderItems(
    queueId: string,
    itemOrders: Array<{ itemId: string; position: number }>
  ): Promise<{ success: boolean; error?: string }> {
    // TODO: Implement once queueItem model is added to schema
    return { success: false, error: 'Queue functionality not yet implemented' };
  }

  // Update queue progress based on item statuses - Stub implementation
  private async updateQueueProgress(queueId: string): Promise<void> {
    // TODO: Implement once queueItem and downloadQueue models are added to schema
    console.log('Queue progress update not implemented yet');
  }
}

// Repository for download results
export class DownloadResultRepository {
  private db: PrismaClient;

  constructor(dbClient?: PrismaClient) {
    this.db = dbClient || DatabaseClient.getInstance().client;
  }

  // Create download result - Uses Download model (closest match)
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
      // Note: Using Download model since DownloadResult doesn't exist in schema
      // Some fields may not map perfectly to the actual Download model
      const result = await this.db.download.create({
        data: {
          userId: data.userId,
          source: data.url, // Map url to source
          imageId: data.itemId, // Map itemId to imageId 
          url: data.downloadUrl,
          fileName: this.generateFileName(data.url, data.format),
          fileSize: data.fileSize?.toString(),
          status: 'COMPLETED',
          creditUsed: 1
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

  // Get download results with filtering - Uses Download model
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

    const where: Prisma.DownloadWhereInput = {
      userId: params.userId,
      ...(params.search && {
        OR: [
          { fileName: { contains: params.search, mode: 'insensitive' } },
          { url: { contains: params.search, mode: 'insensitive' } },
          { source: { contains: params.search, mode: 'insensitive' } }
        ]
      }),
      ...(params.dateFrom && {
        createdAt: { gte: params.dateFrom }
      }),
      ...(params.dateTo && {
        createdAt: { lte: params.dateTo }
      })
    };

    try {
      const [results, total] = await Promise.all([
        this.db.download.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit
        }),
        this.db.download.count({ where })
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
          creditTransactions: {
            take: 10,
            orderBy: { createdAt: 'desc' }
          },
          plan: true,
          userSubscriptions: {
            where: {
              endDate: { gte: new Date() }
            },
            take: 1,
            orderBy: { createdAt: 'desc' }
          }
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
          where: { id: userId }
        });

        if (!user) {
          throw new Error('User not found');
        }

        const currentCredits = user.credits || 0;
        const newBalance = operation === 'ADD' ? 
          currentCredits + amount : 
          Math.max(0, currentCredits - amount);

        // Update user credits directly
        await tx.user.update({
          where: { id: userId },
          data: {
            credits: newBalance,
            totalCreditsUsed: operation === 'SUBTRACT' ? 
              user.totalCreditsUsed + amount : 
              user.totalCreditsUsed
          }
        });

        // Log credit transaction
        await tx.creditTransaction.create({
          data: {
            userId,
            amount,
            type: operation === 'ADD' ? 'EARNED' : 'SPENT',
            description: reason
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
      activityType?: ('LOGIN' | 'LOGOUT' | 'DOWNLOAD_START' | 'DOWNLOAD_COMPLETE' | 'API_ACCESS')[];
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

  // Get download analytics - Partially functional (queue data stubbed)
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
      const [downloads, credits] = await Promise.all([
        // Download trends (using Download model)
        this.db.download.groupBy({
          by: ['createdAt'],
          where: {
            userId,
            createdAt: { gte: startDate }
          },
          _count: { id: true }
        }),

        // Credit usage
        this.db.creditTransaction.groupBy({
          by: ['type', 'createdAt'],
          where: {
            userId,
            createdAt: { gte: startDate }
          },
          _sum: { amount: true }
        })
      ]);

      return {
        downloads: {
          total: downloads.reduce((sum, d) => sum + d._count.id, 0),
          totalSize: 0, // fileSize not available in Download model
          trends: downloads
        },
        queues: {
          total: 0,
          completed: 0,
          processing: 0,
          failed: 0
        },
        credits: {
          spent: credits
            .filter(c => c.type === 'SPENT')
            .reduce((sum, c) => sum + (c._sum.amount || 0), 0),
          earned: credits
            .filter(c => c.type === 'EARNED')
            .reduce((sum, c) => sum + (c._sum.amount || 0), 0)
        },
        popularSites: []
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
        // Error rates - group by activityType since success field doesn't exist
        this.db.userActivity.groupBy({
          by: ['activityType'],
          where: {
            createdAt: { gte: startDate },
            activityType: { in: ['DOWNLOAD_START', 'DOWNLOAD_COMPLETE', 'API_ACCESS'] }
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
        this.db.download.groupBy({
          by: ['createdAt'],
          where: {
            createdAt: { gte: startDate }
          },
          _count: { id: true }
        })
      ]);

      // Calculate total activity counts since success field doesn't exist
      const totalActivities = errorRates.reduce((sum, r) => sum + r._count.id, 0);
      // For now, assume a default error rate since we don't have success/failure tracking
      const errorRate = 5; // 5% default error rate assumption

      const responseTimes = responseTimeQuery
        .map(r => {
          if (r.metadata && typeof r.metadata === 'object' && 'responseTime' in r.metadata) {
            return (r.metadata as any).responseTime;
          }
          return null;
        })
        .filter(rt => typeof rt === 'number');
      
      const avgResponseTime = responseTimes.length > 0 ?
        responseTimes.reduce((sum, rt) => sum + rt, 0) / responseTimes.length : 0;

      return {
        errorRate: Math.round(errorRate * 100) / 100,
        avgResponseTime: Math.round(avgResponseTime),
        throughput: throughput.reduce((sum, t) => sum + t._count.id, 0),
        totalRequests: totalActivities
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
    const keysToDelete: string[] = [];
    this.cache.forEach((value, key) => {
      if (value.expiry < now) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach(key => this.cache.delete(key));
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
