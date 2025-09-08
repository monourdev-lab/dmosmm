import * as cron from 'node-cron';
import { PriceTrackingService } from '../priceTracking/PriceTrackingService';

export class PriceTrackingScheduler {
  private priceTrackingService: PriceTrackingService;
  private jobs: Map<string, cron.ScheduledTask> = new Map();
  private isRunning: boolean = false;

  constructor() {
    this.priceTrackingService = new PriceTrackingService();
  }

  /**
   * Start the price tracking scheduler with multiple jobs
   */
  start(): void {
    if (this.isRunning) {
      console.log('🔄 Price tracking scheduler is already running');
      return;
    }

    console.log('🚀 Starting price tracking scheduler...');

    // Main price tracking job - runs every hour
    const mainJob = cron.schedule('0 * * * *', async () => {
      await this.runPriceTracking();
    }, {
      timezone: 'UTC'
    });

    // Cleanup job - runs daily at 2 AM UTC
    const cleanupJob = cron.schedule('0 2 * * *', async () => {
      await this.runCleanup();
    }, {
      timezone: 'UTC'
    });

    // Health check job - runs every 15 minutes to ensure system is responsive
    const healthCheckJob = cron.schedule('*/15 * * * *', async () => {
      await this.runHealthCheck();
    }, {
      timezone: 'UTC'
    });

    // Store jobs for later management
    this.jobs.set('main', mainJob);
    this.jobs.set('cleanup', cleanupJob);
    this.jobs.set('healthCheck', healthCheckJob);

    // Start all jobs
    mainJob.start();
    cleanupJob.start();
    healthCheckJob.start();

    this.isRunning = true;

    console.log('✅ Price tracking scheduler started successfully');
    console.log('📊 Main tracking job: Every hour');
    console.log('🗑️  Cleanup job: Daily at 2 AM UTC');
    console.log('❤️  Health check: Every 15 minutes');

    // Run initial price tracking
    this.runPriceTracking().catch(error => {
      console.error('❌ Error in initial price tracking run:', error);
    });
  }

  /**
   * Stop the scheduler and all jobs
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('⚠️  Price tracking scheduler is not running');
      return;
    }

    console.log('🛑 Stopping price tracking scheduler...');

    // Stop all jobs
    this.jobs.forEach((job, name) => {
      job.stop();
      console.log(`📴 Stopped ${name} job`);
    });

    // Clear jobs
    this.jobs.clear();
    this.isRunning = false;

    console.log('✅ Price tracking scheduler stopped');
  }

  /**
   * Restart the scheduler
   */
  restart(): void {
    console.log('🔄 Restarting price tracking scheduler...');
    this.stop();
    this.start();
  }

  /**
   * Run a manual price tracking check
   */
  async runManualCheck(): Promise<void> {
    console.log('🔧 Running manual price tracking check...');
    await this.runPriceTracking();
  }

  /**
   * Get scheduler status
   */
  getStatus(): any {
    return {
      isRunning: this.isRunning,
      jobs: Array.from(this.jobs.entries()).map(([name, job]) => ({
        name,
        running: this.isRunning // Use the overall running status since node-cron doesn't expose individual job status
      })),
      nextRuns: this.getNextRunTimes()
    };
  }

  /**
   * Main price tracking execution
   */
  private async runPriceTracking(): Promise<void> {
    const startTime = Date.now();
    
    try {
      console.log('🔍 [SCHEDULER] Starting scheduled price tracking...');
      
      await this.priceTrackingService.checkAllSitePrices();
      
      const duration = Date.now() - startTime;
      console.log(`✅ [SCHEDULER] Price tracking completed in ${duration}ms`);
      
      // Log success metrics
      this.logMetrics('price_tracking', 'success', duration);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ [SCHEDULER] Price tracking failed after ${duration}ms:`, error);
      
      // Log error metrics
      this.logMetrics('price_tracking', 'error', duration, error);
      
      // Continue running despite errors - don't crash the scheduler
    }
  }

  /**
   * Cleanup old data
   */
  private async runCleanup(): Promise<void> {
    const startTime = Date.now();
    
    try {
      console.log('🗑️  [SCHEDULER] Starting cleanup task...');
      
      // Clean up old price history (keep 90 days)
      await this.priceTrackingService.cleanupOldPriceHistory(90);
      
      // Clean up old notifications (keep 30 days)
      await this.cleanupOldNotifications(30);
      
      const duration = Date.now() - startTime;
      console.log(`✅ [SCHEDULER] Cleanup completed in ${duration}ms`);
      
      this.logMetrics('cleanup', 'success', duration);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ [SCHEDULER] Cleanup failed after ${duration}ms:`, error);
      
      this.logMetrics('cleanup', 'error', duration, error);
    }
  }

  /**
   * Health check to ensure system is responsive
   */
  private async runHealthCheck(): Promise<void> {
    try {
      const startTime = Date.now();
      
      // Simple database connectivity check
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      
      await prisma.$queryRaw`SELECT 1`;
      
      const duration = Date.now() - startTime;
      
      if (duration > 5000) { // Alert if DB queries take more than 5 seconds
        console.warn(`⚠️  [HEALTH] Database response time high: ${duration}ms`);
      }
      
      await prisma.$disconnect();
      
    } catch (error) {
      console.error('❌ [HEALTH] Health check failed:', error);
      
      // Could implement alerting here for production
      this.logMetrics('health_check', 'error', 0, error);
    }
  }

  /**
   * Clean up old notifications
   */
  private async cleanupOldNotifications(daysToKeep: number): Promise<void> {
    try {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await prisma.alertNotification.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate
          }
        }
      });

      console.log(`🗑️  Cleaned up ${result.count} old notifications`);
      
      await prisma.$disconnect();
      
    } catch (error) {
      console.error('❌ Error cleaning up old notifications:', error);
      throw error;
    }
  }

  /**
   * Get next run times for all jobs
   */
  private getNextRunTimes(): any {
    const nextRuns: any = {};
    
    // Calculate next run times based on cron patterns
    // This is simplified - in production you might want to use a proper cron parser
    const now = new Date();
    
    // Main job (every hour)
    const nextHour = new Date(now);
    nextHour.setMinutes(0, 0, 0);
    nextHour.setHours(nextHour.getHours() + 1);
    nextRuns.main = nextHour;
    
    // Cleanup job (daily at 2 AM UTC)
    const nextCleanup = new Date(now);
    nextCleanup.setHours(2, 0, 0, 0);
    if (nextCleanup <= now) {
      nextCleanup.setDate(nextCleanup.getDate() + 1);
    }
    nextRuns.cleanup = nextCleanup;
    
    // Health check (every 15 minutes)
    const nextHealthCheck = new Date(now);
    const currentMinutes = nextHealthCheck.getMinutes();
    const nextQuarter = Math.ceil(currentMinutes / 15) * 15;
    nextHealthCheck.setMinutes(nextQuarter, 0, 0);
    if (nextQuarter >= 60) {
      nextHealthCheck.setHours(nextHealthCheck.getHours() + 1);
      nextHealthCheck.setMinutes(0, 0, 0);
    }
    nextRuns.healthCheck = nextHealthCheck;
    
    return nextRuns;
  }

  /**
   * Log metrics for monitoring
   */
  private logMetrics(operation: string, status: 'success' | 'error', duration: number, error?: any): void {
    const timestamp = new Date().toISOString();
    const logData = {
      timestamp,
      operation,
      status,
      duration,
      error: error ? error.message : undefined
    };
    
    // In production, you might want to send these metrics to a monitoring service
    console.log(`📊 [METRICS] ${JSON.stringify(logData)}`);
  }

  /**
   * Force trigger a specific job type
   */
  async triggerJob(jobType: 'main' | 'cleanup' | 'healthCheck'): Promise<void> {
    console.log(`🔧 [SCHEDULER] Manually triggering ${jobType} job...`);
    
    switch (jobType) {
      case 'main':
        await this.runPriceTracking();
        break;
      case 'cleanup':
        await this.runCleanup();
        break;
      case 'healthCheck':
        await this.runHealthCheck();
        break;
      default:
        throw new Error(`Unknown job type: ${jobType}`);
    }
  }
}

// Singleton instance
let schedulerInstance: PriceTrackingScheduler | null = null;

/**
 * Get or create scheduler instance
 */
export function getSchedulerInstance(): PriceTrackingScheduler {
  if (!schedulerInstance) {
    schedulerInstance = new PriceTrackingScheduler();
  }
  return schedulerInstance;
}

/**
 * Initialize and start the scheduler (call this once during app startup)
 */
export function initializeScheduler(): void {
  const scheduler = getSchedulerInstance();
  
  // Only start if in production or if explicitly enabled
  const shouldStart = process.env.NODE_ENV === 'production' || 
                      process.env.ENABLE_PRICE_TRACKING === 'true';
  
  if (shouldStart) {
    scheduler.start();
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log('📴 Received SIGINT, stopping scheduler...');
      scheduler.stop();
      process.exit(0);
    });
    
    process.on('SIGTERM', () => {
      console.log('📴 Received SIGTERM, stopping scheduler...');
      scheduler.stop();
      process.exit(0);
    });
  } else {
    console.log('⚠️  Price tracking scheduler not started (set ENABLE_PRICE_TRACKING=true to enable in development)');
  }
}
