import { prisma } from '@/lib/prisma';
import { ActivityType, CreateActivityInput, Activity } from '@/types/activity';
import { ActivityType as PrismaActivityType } from '@prisma/client';

export class ActivityLogger {
  // Cache for recent activities to prevent duplicate logging
  private static recentActivities = new Map<string, number>();
  private static readonly DUPLICATE_THRESHOLD_MS = 5000; // 5 seconds
  private static readonly CLEANUP_INTERVAL_MS = 300000; // 5 minutes
  private static readonly MAX_DESCRIPTION_LENGTH = 500;
  private static readonly MAX_RETENTION_DAYS = 90;

  static {
    // Start cleanup interval when the class is first loaded
    this.startCleanupInterval();
  }

  /**
   * Log a user activity to the database
   */
  static async log<T extends ActivityType>(
    input: CreateActivityInput<T>
  ): Promise<Activity | null> {
    try {
      // Validate input
      if (!input.userId || !input.activityType) {
        console.error('ActivityLogger: userId and activityType are required');
        return null;
      }

      // Check for duplicates
      if (this.isDuplicateActivity(input)) {
        console.log(`ActivityLogger: Duplicate activity detected, skipping: ${input.activityType}`);
        return null;
      }

      // Truncate description if too long
      const description = input.description?.substring(0, this.MAX_DESCRIPTION_LENGTH);

      // Convert TypeScript enum to Prisma enum
      const prismaActivityType = input.activityType as PrismaActivityType;

      // Create the activity record
      const activity = await prisma.userActivity.create({
        data: {
          userId: input.userId,
          activityType: prismaActivityType,
          description,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
          metadata: input.metadata ? JSON.parse(JSON.stringify(input.metadata)) : {},
        },
      });

      // Add to recent activities cache
      this.addToRecentCache(input);

      console.log(`ActivityLogger: Logged activity ${input.activityType} for user ${input.userId}`);

      // Convert Prisma result back to our Activity type
      return {
        id: activity.id,
        userId: activity.userId,
        activityType: activity.activityType as ActivityType,
        description: activity.description || undefined,
        ipAddress: activity.ipAddress || undefined,
        userAgent: activity.userAgent || undefined,
        createdAt: activity.createdAt,
        metadata: activity.metadata as Record<string, any> || undefined,
      };
    } catch (error) {
      console.error('ActivityLogger: Failed to log activity', error);
      return null;
    }
  }

  /**
   * Log multiple activities in a batch
   */
  static async logBatch(activities: CreateActivityInput<ActivityType>[]): Promise<Activity[]> {
    const results: Activity[] = [];
    
    try {
      // Filter out duplicates and invalid activities
      const validActivities = activities.filter(activity => {
        if (!activity.userId || !activity.activityType) {
          return false;
        }
        return !this.isDuplicateActivity(activity);
      });

      if (validActivities.length === 0) {
        return results;
      }

      // Prepare data for batch insert
      const prismaData = validActivities.map(activity => ({
        userId: activity.userId,
        activityType: activity.activityType as PrismaActivityType,
        description: activity.description?.substring(0, this.MAX_DESCRIPTION_LENGTH),
        ipAddress: activity.ipAddress,
        userAgent: activity.userAgent,
        metadata: activity.metadata ? JSON.parse(JSON.stringify(activity.metadata)) : {},
      }));

      // Batch insert
      await prisma.userActivity.createMany({
        data: prismaData,
        skipDuplicates: true,
      });

      // Add all to recent cache
      validActivities.forEach(activity => this.addToRecentCache(activity));

      console.log(`ActivityLogger: Batch logged ${validActivities.length} activities`);

      // Note: createMany doesn't return the created records, so we can't return the full Activity objects
      // If you need the full objects, you'd need to query for them after creation
    } catch (error) {
      console.error('ActivityLogger: Failed to batch log activities', error);
    }

    return results;
  }

  /**
   * Retrieve user activities with pagination
   */
  static async getActivities(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      activityTypes?: ActivityType[];
      startDate?: Date;
      endDate?: Date;
    } = {}
  ): Promise<{ activities: Activity[]; total: number }> {
    try {
      const {
        limit = 50,
        offset = 0,
        activityTypes,
        startDate,
        endDate,
      } = options;

      const whereClause: any = {
        userId,
      };

      if (activityTypes && activityTypes.length > 0) {
        whereClause.activityType = {
          in: activityTypes as PrismaActivityType[],
        };
      }

      if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate) {
          whereClause.createdAt.gte = startDate;
        }
        if (endDate) {
          whereClause.createdAt.lte = endDate;
        }
      }

      const [activities, total] = await Promise.all([
        prisma.userActivity.findMany({
          where: whereClause,
          orderBy: {
            createdAt: 'desc',
          },
          take: limit,
          skip: offset,
        }),
        prisma.userActivity.count({
          where: whereClause,
        }),
      ]);

      // Convert Prisma results to our Activity types
      const convertedActivities: Activity[] = activities.map(activity => ({
        id: activity.id,
        userId: activity.userId,
        activityType: activity.activityType as ActivityType,
        description: activity.description || undefined,
        ipAddress: activity.ipAddress || undefined,
        userAgent: activity.userAgent || undefined,
        createdAt: activity.createdAt,
        metadata: activity.metadata as Record<string, any> || undefined,
      }));

      return {
        activities: convertedActivities,
        total,
      };
    } catch (error) {
      console.error('ActivityLogger: Failed to get activities', error);
      return {
        activities: [],
        total: 0,
      };
    }
  }

  /**
   * Get activity statistics for a user
   */
  static async getActivityStats(
    userId: string,
    days: number = 30
  ): Promise<{
    totalActivities: number;
    activitiesByType: Record<string, number>;
    activitiesByDay: { date: string; count: number }[];
    highPriorityActivities: number;
  }> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const activities = await prisma.userActivity.findMany({
        where: {
          userId,
          createdAt: {
            gte: startDate,
          },
        },
        select: {
          activityType: true,
          createdAt: true,
        },
      });

      // Calculate statistics
      const totalActivities = activities.length;
      const activitiesByType: Record<string, number> = {};
      const activitiesByDay: Record<string, number> = {};
      let highPriorityActivities = 0;

      activities.forEach(activity => {
        const activityType = activity.activityType as ActivityType;
        
        // Count by type
        activitiesByType[activityType] = (activitiesByType[activityType] || 0) + 1;
        
        // Count by day
        const dateKey = activity.createdAt.toISOString().split('T')[0];
        activitiesByDay[dateKey] = (activitiesByDay[dateKey] || 0) + 1;
        
        // Count high priority activities
        if (this.isHighPriorityActivity(activityType)) {
          highPriorityActivities++;
        }
      });

      // Convert activitiesByDay to array format
      const activitiesByDayArray = Object.entries(activitiesByDay)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        totalActivities,
        activitiesByType,
        activitiesByDay: activitiesByDayArray,
        highPriorityActivities,
      };
    } catch (error) {
      console.error('ActivityLogger: Failed to get activity stats', error);
      return {
        totalActivities: 0,
        activitiesByType: {},
        activitiesByDay: [],
        highPriorityActivities: 0,
      };
    }
  }

  /**
   * Clean up old activities beyond retention period
   */
  static async cleanupOldActivities(): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.MAX_RETENTION_DAYS);

      const result = await prisma.userActivity.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate,
          },
        },
      });

      if (result.count > 0) {
        console.log(`ActivityLogger: Cleaned up ${result.count} old activities`);
      }

      return result.count;
    } catch (error) {
      console.error('ActivityLogger: Failed to cleanup old activities', error);
      return 0;
    }
  }

  /**
   * Convenience methods for common activity types
   */
  static async logLogin(userId: string, metadata?: any, ipAddress?: string, userAgent?: string): Promise<Activity | null> {
    return this.log({
      userId,
      activityType: ActivityType.LOGIN,
      description: 'User logged in',
      metadata,
      ipAddress,
      userAgent,
    });
  }

  static async logDownload(userId: string, imageId: string, source: string, metadata?: any): Promise<Activity | null> {
    return this.log({
      userId,
      activityType: ActivityType.DOWNLOAD_COMPLETE,
      description: `Downloaded image from ${source}`,
      metadata: {
        imageId,
        source,
        ...metadata,
      },
    });
  }

  static async logCreditTransaction(userId: string, amount: number, type: 'purchase' | 'used' | 'refund', metadata?: any): Promise<Activity | null> {
    const activityTypeMap = {
      purchase: ActivityType.CREDIT_PURCHASE,
      used: ActivityType.CREDIT_USED,
      refund: ActivityType.CREDIT_REFUND,
    };

    return this.log({
      userId,
      activityType: activityTypeMap[type],
      description: `Credit ${type}: ${amount} credits`,
      metadata: {
        amount,
        ...metadata,
      },
    });
  }

  static async logSubscriptionChange(userId: string, action: 'start' | 'renewed' | 'cancelled', metadata?: any): Promise<Activity | null> {
    const activityTypeMap = {
      start: ActivityType.SUBSCRIPTION_START,
      renewed: ActivityType.SUBSCRIPTION_RENEWED,
      cancelled: ActivityType.SUBSCRIPTION_CANCELLED,
    };

    return this.log({
      userId,
      activityType: activityTypeMap[action],
      description: `Subscription ${action}`,
      metadata,
    });
  }

  // Private helper methods

  private static isDuplicateActivity(activity: CreateActivityInput<ActivityType>): boolean {
    const key = `${activity.userId}:${activity.activityType}:${JSON.stringify(activity.metadata)}`;
    const now = Date.now();
    
    if (this.recentActivities.has(key)) {
      const lastTime = this.recentActivities.get(key)!;
      return (now - lastTime) < this.DUPLICATE_THRESHOLD_MS;
    }
    
    return false;
  }

  private static addToRecentCache(activity: CreateActivityInput<ActivityType>): void {
    const key = `${activity.userId}:${activity.activityType}:${JSON.stringify(activity.metadata)}`;
    this.recentActivities.set(key, Date.now());
  }

  private static startCleanupInterval(): void {
    setInterval(() => {
      const now = Date.now();
      const keysToDelete: string[] = [];
      
      // Clean up expired entries from recent activities cache
      this.recentActivities.forEach((timestamp, key) => {
        if (now - timestamp > this.DUPLICATE_THRESHOLD_MS * 2) {
          keysToDelete.push(key);
        }
      });
      
      keysToDelete.forEach(key => this.recentActivities.delete(key));
      
      // Optionally run database cleanup (less frequently)
      if (Math.random() < 0.1) { // 10% chance every 5 minutes
        this.cleanupOldActivities().catch(console.error);
      }
    }, this.CLEANUP_INTERVAL_MS);
  }

  private static isHighPriorityActivity(activityType: ActivityType): boolean {
    return [
      ActivityType.LOGIN,
      ActivityType.DOWNLOAD_COMPLETE,
      ActivityType.DOWNLOAD_FAILED,
      ActivityType.CREDIT_PURCHASE,
      ActivityType.SUBSCRIPTION_START,
      ActivityType.SUBSCRIPTION_CANCELLED,
      ActivityType.PASSWORD_CHANGE,
      ActivityType.ADMIN_ACTION,
    ].includes(activityType);
  }
}

// Export a default instance for convenience
export const activityLogger = ActivityLogger;
