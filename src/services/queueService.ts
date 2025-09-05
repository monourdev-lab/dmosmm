// Queue Management Service
// Handles smart queue system, batch processing, and background operations

import { 
  DownloadQueue, 
  QueueItem, 
  QueueSettings, 
  QueueProcessingResult,
  APIResponse,
  BackgroundJob,
  JobType
} from '@/types/enhanced-downloads';
import { parseStockUrl, downloadFile } from '@/services/stockApi';

export class QueueService {
  private static instance: QueueService;
  private activeQueues = new Map<string, DownloadQueue>();
  private processingJobs = new Map<string, BackgroundJob>();

  static getInstance(): QueueService {
    if (!QueueService.instance) {
      QueueService.instance = new QueueService();
    }
    return QueueService.instance;
  }

  // =====================================================
  // QUEUE MANAGEMENT
  // =====================================================

  /**
   * Create a new download queue
   */
  async createQueue(
    userId: string, 
    name: string, 
    urls: string[], 
    options?: Partial<QueueSettings>
  ): Promise<APIResponse<DownloadQueue>> {
    try {
      // Default queue settings
      const defaultSettings: QueueSettings = {
        autoRetry: true,
        maxRetries: 3,
        retryDelay: 2, // seconds
        batchSize: 5,
        pauseOnError: false,
        notifyOnComplete: true,
        autoOrganize: false,
        costOptimization: true,
        ...options
      };

      // Parse URLs and create queue items
      const queueItems: Omit<QueueItem, 'id' | 'queueId' | 'createdAt' | 'updatedAt'>[] = [];
      
      for (let i = 0; i < urls.length && i < 50; i++) { // Max 50 URLs
        const url = urls[i].trim();
        if (!url) continue;

        const parsedUrl = parseStockUrl(url);
        const estimatedCost = this.getEstimatedCost(parsedUrl.site);

        queueItems.push({
          url,
          site: parsedUrl.site ?? undefined,
          imageId: parsedUrl.id ?? undefined,
          priority: i, // Order matters for priority
          status: 'pending',
          retryCount: 0,
          maxRetries: defaultSettings.maxRetries,
          estimatedCost,
          metadata: {
            originalIndex: i,
            parsedUrl
          }
        });
      }

      // Create queue in database
      const response = await fetch('/api/queue/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          name,
          settings: defaultSettings,
          items: queueItems
        })
      });

      const result = await response.json();
      
      if (result.success) {
        // Cache the queue locally
        this.activeQueues.set(result.data.id, result.data);
      }

      return result;
    } catch (error) {
      console.error('Error creating queue:', error);
      return {
        success: false,
        message: 'Failed to create download queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Process a download queue
   */
  async processQueue(queueId: string): Promise<APIResponse<QueueProcessingResult>> {
    try {
      const queue = this.activeQueues.get(queueId) || await this.getQueue(queueId);
      if (!queue) {
        return { success: false, message: 'Queue not found' };
      }

      // Start background processing job
      const job = await this.createBackgroundJob('process_queue', {
        queueId,
        settings: queue.settings
      });

      // Update queue status
      await this.updateQueueStatus(queueId, 'processing');

      // Process in background using service worker or web worker
      this.processQueueInBackground(queue, job.id);

      return {
        success: true,
        data: {
          queueId,
          processed: 0,
          successful: 0,
          failed: 0,
          totalCost: 0,
          errors: []
        },
        message: 'Queue processing started'
      };
    } catch (error) {
      console.error('Error processing queue:', error);
      return {
        success: false,
        message: 'Failed to process queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Process queue in background with smart batching
   */
  private async processQueueInBackground(queue: DownloadQueue, jobId: string): Promise<void> {
    const job = this.processingJobs.get(jobId);
    if (!job) return;

    const batchSize = queue.settings.batchSize || 5;
    const items = queue.items?.filter(item => item.status === 'pending') || [];
    let processed = 0;
    let successful = 0;
    let failed = 0;
    let totalCost = 0;

    try {
      // Process items in batches
      for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        
        // Process batch in parallel
        const batchPromises = batch.map(item => this.processQueueItem(item));
        const results = await Promise.allSettled(batchPromises);

        // Update statistics
        for (let index = 0; index < results.length; index++) {
          const result = results[index];
          processed++;
          const item = batch[index];
          
          if (result.status === 'fulfilled' && result.value.success) {
            successful++;
            totalCost += result.value.cost || 0;
            this.updateItemStatus(item.id, 'completed', { 
              downloadUrl: result.value.downloadUrl,
              actualCost: result.value.cost
            });
          } else {
            failed++;
            const error = result.status === 'rejected' ? result.reason : result.value.error;
            this.updateItemStatus(item.id, 'error', { errorMessage: error });
            
            // Auto-retry logic
            if (queue.settings.autoRetry && item.retryCount < item.maxRetries) {
              await this.scheduleRetry(item, queue.settings.retryDelay);
            }
          }
        }

        // Update job progress
        const progress = Math.round((processed / items.length) * 100);
        await this.updateJobProgress(jobId, progress, {
          processed,
          successful,
          failed,
          totalCost
        });

        // Pause between batches to avoid rate limiting
        if (i + batchSize < items.length) {
          await this.delay(1000); // 1 second between batches
        }
      }

      // Complete the job
      await this.completeJob(jobId, {
        processed,
        successful,
        failed,
        totalCost
      });

      // Update queue status
      const finalStatus = failed === 0 ? 'completed' : 'error';
      await this.updateQueueStatus(queue.id, finalStatus);

      // Send notification if enabled
      if (queue.settings.notifyOnComplete) {
        await this.sendNotification(queue.userId, 'queue_completed', {
          queueName: queue.name,
          processed,
          successful,
          failed,
          totalCost
        });
      }

    } catch (error) {
      console.error('Error in background processing:', error);
      await this.failJob(jobId, error instanceof Error ? error.message : 'Unknown error');
      await this.updateQueueStatus(queue.id, 'error');
    }
  }

  /**
   * Process individual queue item
   */
  private async processQueueItem(item: QueueItem): Promise<{ success: boolean; cost?: number; downloadUrl?: string; error?: string }> {
    try {
      if (!item.site || !item.imageId) {
        throw new Error('Invalid URL - site or image ID missing');
      }

      // Update item status to processing
      await this.updateItemStatus(item.id, 'processing');

      // Download the file
      const downloadResult = await downloadFile(
        item.url,
        item.site,
        item.imageId,
        'credit'
      );

      if (downloadResult.success && downloadResult.data?.downloadUrl) {
        return {
          success: true,
          cost: downloadResult.data.cost || item.estimatedCost,
          downloadUrl: downloadResult.data.downloadUrl
        };
      } else {
        throw new Error(downloadResult.message || 'Download failed');
      }
    } catch (error) {
      console.error('Error processing queue item:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Schedule retry for failed item
   */
  private async scheduleRetry(item: QueueItem, delaySeconds: number): Promise<void> {
    const retryDelay = Math.pow(2, item.retryCount) * delaySeconds * 1000; // Exponential backoff
    
    setTimeout(async () => {
      await this.updateItemStatus(item.id, 'retrying', {
        retryCount: item.retryCount + 1
      });
      
      // Process the item again
      const result = await this.processQueueItem({
        ...item,
        retryCount: item.retryCount + 1,
        status: 'retrying'
      });

      if (result.success) {
        await this.updateItemStatus(item.id, 'completed', {
          downloadUrl: result.downloadUrl,
          actualCost: result.cost
        });
      } else if (item.retryCount + 1 >= item.maxRetries) {
        await this.updateItemStatus(item.id, 'error', {
          errorMessage: result.error,
          retryCount: item.retryCount + 1
        });
      }
    }, retryDelay);
  }

  // =====================================================
  // QUEUE OPERATIONS
  // =====================================================

  /**
   * Get queue by ID
   */
  async getQueue(queueId: string): Promise<DownloadQueue | null> {
    try {
      const response = await fetch(`/api/queue/${queueId}`);
      const result = await response.json();
      
      if (result.success) {
        this.activeQueues.set(queueId, result.data);
        return result.data;
      }
      return null;
    } catch (error) {
      console.error('Error getting queue:', error);
      return null;
    }
  }

  /**
   * Get user's queues
   */
  async getUserQueues(userId: string, includeTemplates = false): Promise<DownloadQueue[]> {
    try {
      const response = await fetch(`/api/queue/list?userId=${userId}&includeTemplates=${includeTemplates}`);
      const result = await response.json();
      
      if (result.success) {
        // Cache active queues
        result.data.forEach((queue: DownloadQueue) => {
          if (queue.status === 'processing' || queue.status === 'pending') {
            this.activeQueues.set(queue.id, queue);
          }
        });
        return result.data;
      }
      return [];
    } catch (error) {
      console.error('Error getting user queues:', error);
      return [];
    }
  }

  /**
   * Update queue status
   */
  private async updateQueueStatus(queueId: string, status: string): Promise<void> {
    try {
      await fetch(`/api/queue/${queueId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });

      // Update local cache
      const queue = this.activeQueues.get(queueId);
      if (queue) {
        queue.status = status as any;
        this.activeQueues.set(queueId, queue);
      }
    } catch (error) {
      console.error('Error updating queue status:', error);
    }
  }

  /**
   * Update item status
   */
  private async updateItemStatus(itemId: string, status: string, data?: Record<string, any>): Promise<void> {
    try {
      await fetch(`/api/queue/items/${itemId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...data })
      });
    } catch (error) {
      console.error('Error updating item status:', error);
    }
  }

  /**
   * Pause queue processing
   */
  async pauseQueue(queueId: string): Promise<APIResponse> {
    try {
      await this.updateQueueStatus(queueId, 'paused');
      
      // Cancel any pending jobs for this queue
      for (const [jobId, job] of this.processingJobs) {
        if (job.data.queueId === queueId && job.status === 'processing') {
          await this.cancelJob(jobId);
        }
      }

      return { success: true, message: 'Queue paused successfully' };
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to pause queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Resume queue processing
   */
  async resumeQueue(queueId: string): Promise<APIResponse> {
    try {
      const queue = await this.getQueue(queueId);
      if (!queue) {
        return { success: false, message: 'Queue not found' };
      }

      await this.updateQueueStatus(queueId, 'processing');
      
      // Create new processing job
      const job = await this.createBackgroundJob('process_queue', { queueId });
      this.processQueueInBackground(queue, job.id);

      return { success: true, message: 'Queue resumed successfully' };
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to resume queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Delete queue
   */
  async deleteQueue(queueId: string): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      
      if (result.success) {
        this.activeQueues.delete(queueId);
        
        // Cancel any related jobs
        for (const [jobId, job] of this.processingJobs) {
          if (job.data.queueId === queueId) {
            await this.cancelJob(jobId);
          }
        }
      }

      return result;
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to delete queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  // =====================================================
  // QUEUE TEMPLATES
  // =====================================================

  /**
   * Save queue as template
   */
  async saveAsTemplate(queueId: string, templateName: string): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}/save-template`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateName })
      });

      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to save template',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Create queue from template
   */
  async createFromTemplate(userId: string, templateId: string, name: string): Promise<APIResponse<DownloadQueue>> {
    try {
      const response = await fetch('/api/queue/create-from-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          templateId,
          name
        })
      });

      const result = await response.json();
      
      if (result.success) {
        this.activeQueues.set(result.data.id, result.data);
      }

      return result;
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to create queue from template',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Get user's queue templates
   */
  async getTemplates(userId: string): Promise<DownloadQueue[]> {
    try {
      const response = await fetch(`/api/queue/templates?userId=${userId}`);
      const result = await response.json();
      
      return result.success ? result.data : [];
    } catch (error) {
      console.error('Error getting templates:', error);
      return [];
    }
  }

  // =====================================================
  // BACKGROUND JOB MANAGEMENT
  // =====================================================

  /**
   * Create background job
   */
  private async createBackgroundJob(type: JobType, data: Record<string, any>): Promise<BackgroundJob> {
    const job: BackgroundJob = {
      id: this.generateId(),
      type,
      status: 'pending',
      progress: 0,
      data,
      createdAt: new Date(),
      retryCount: 0,
      maxRetries: 3
    };

    this.processingJobs.set(job.id, job);
    return job;
  }

  /**
   * Update job progress
   */
  private async updateJobProgress(jobId: string, progress: number, result?: Record<string, any>): Promise<void> {
    const job = this.processingJobs.get(jobId);
    if (job) {
      job.progress = progress;
      job.result = { ...job.result, ...result };
      this.processingJobs.set(jobId, job);

      // Emit real-time update
      this.emitRealtimeUpdate('queue_progress', job.data.userId || '', {
        jobId,
        progress,
        result
      });
    }
  }

  /**
   * Complete job
   */
  private async completeJob(jobId: string, result: Record<string, any>): Promise<void> {
    const job = this.processingJobs.get(jobId);
    if (job) {
      job.status = 'completed';
      job.progress = 100;
      job.result = result;
      job.completedAt = new Date();
      this.processingJobs.set(jobId, job);

      // Clean up after some time
      setTimeout(() => {
        this.processingJobs.delete(jobId);
      }, 300000); // 5 minutes
    }
  }

  /**
   * Fail job
   */
  private async failJob(jobId: string, error: string): Promise<void> {
    const job = this.processingJobs.get(jobId);
    if (job) {
      job.status = 'failed';
      job.error = error;
      this.processingJobs.set(jobId, job);
    }
  }

  /**
   * Cancel job
   */
  private async cancelJob(jobId: string): Promise<void> {
    const job = this.processingJobs.get(jobId);
    if (job) {
      job.status = 'cancelled';
      this.processingJobs.set(jobId, job);
    }
  }

  // =====================================================
  // UTILITY FUNCTIONS
  // =====================================================

  /**
   * Get estimated cost for a site
   */
  private getEstimatedCost(site: string | null): number {
    const costMap: Record<string, number> = {
      'shutterstock': 1,
      'adobestock': 2,
      'adobe stock': 2,
      'istockphoto': 3,
      'freepik': 1,
      'depositphotos': 2,
      'dreamstime': 1,
      'vectorstock': 1,
      '123rf': 2
    };

    return site ? costMap[site.toLowerCase()] || 1 : 1;
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Delay function for rate limiting
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Emit real-time update
   */
  private async emitRealtimeUpdate(type: string, userId: string, data: Record<string, any>): Promise<void> {
    try {
      // Send real-time update via WebSocket or Server-Sent Events
      await fetch('/api/realtime/emit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          userId,
          data,
          timestamp: new Date()
        })
      });
    } catch (error) {
      console.error('Error emitting real-time update:', error);
    }
  }

  /**
   * Send notification
   */
  private async sendNotification(userId: string, type: string, data: Record<string, any>): Promise<void> {
    try {
      await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          type,
          data
        })
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  // =====================================================
  // BULK OPERATIONS
  // =====================================================

  /**
   * Add multiple URLs to existing queue
   */
  async addUrlsToQueue(queueId: string, urls: string[]): Promise<APIResponse> {
    try {
      const queue = await this.getQueue(queueId);
      if (!queue) {
        return { success: false, message: 'Queue not found' };
      }

      // Check queue size limits
      const currentSize = queue.items?.length || 0;
      const maxSize = 50; // Maximum queue size
      const availableSlots = maxSize - currentSize;

      if (availableSlots <= 0) {
        return { success: false, message: 'Queue is full (maximum 50 items)' };
      }

      const urlsToAdd = urls.slice(0, availableSlots);
      const queueItems: Omit<QueueItem, 'id' | 'queueId' | 'createdAt' | 'updatedAt'>[] = [];

      for (let i = 0; i < urlsToAdd.length; i++) {
        const url = urlsToAdd[i].trim();
        if (!url) continue;

        const parsedUrl = parseStockUrl(url);
        const estimatedCost = this.getEstimatedCost(parsedUrl.site);

        queueItems.push({
          url,
          site: parsedUrl.site ?? undefined,
          imageId: parsedUrl.id ?? undefined,
          priority: currentSize + i,
          status: 'pending',
          retryCount: 0,
          maxRetries: queue.settings.maxRetries,
          estimatedCost,
          metadata: {
            originalIndex: currentSize + i,
            parsedUrl
          }
        });
      }

      const response = await fetch(`/api/queue/${queueId}/add-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: queueItems })
      });

      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to add URLs to queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Remove items from queue
   */
  async removeItemsFromQueue(queueId: string, itemIds: string[]): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}/remove-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds })
      });

      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to remove items from queue',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Reorder queue items
   */
  async reorderQueueItems(queueId: string, itemIds: string[]): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}/reorder`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemIds })
      });

      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to reorder queue items',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  // =====================================================
  // COST OPTIMIZATION
  // =====================================================

  /**
   * Get cost optimization suggestions for queue
   */
  async getCostOptimization(queueId: string): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}/optimize-cost`);
      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to get cost optimization',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Apply cost optimization suggestions
   */
  async applyCostOptimization(queueId: string, optimizations: string[]): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}/apply-optimization`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optimizations })
      });

      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to apply cost optimization',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  // =====================================================
  // QUEUE STATISTICS
  // =====================================================

  /**
   * Get queue statistics
   */
  async getQueueStats(queueId: string): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/queue/${queueId}/stats`);
      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to get queue statistics',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Get user's download statistics
   */
  async getUserDownloadStats(userId: string, period: 'daily' | 'weekly' | 'monthly' = 'monthly'): Promise<APIResponse> {
    try {
      const response = await fetch(`/api/analytics/user-stats?userId=${userId}&period=${period}`);
      return await response.json();
    } catch (error) {
      return { 
        success: false, 
        message: 'Failed to get user statistics',
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }
}

// =====================================================
// UTILITY CLASSES
// =====================================================

/**
 * URL Validator with enhanced validation rules
 */
export class URLValidator {
  private static supportedSites = [
    'shutterstock.com',
    'stock.adobe.com',
    'istockphoto.com',
    'freepik.com',
    'depositphotos.com',
    'dreamstime.com',
    '123rf.com',
    'vectorstock.com'
  ];

  static validateURL(url: string): { isValid: boolean; site?: string; errors: string[] } {
    const errors: string[] = [];
    
    // Basic URL validation
    try {
      const urlObj = new URL(url);
      
      // Check if domain is supported
      const hostname = urlObj.hostname.toLowerCase();
      const supportedSite = this.supportedSites.find(site => hostname.includes(site));
      
      if (!supportedSite) {
        errors.push('Unsupported site - please use supported stock photo sites');
      }

      // Check for malicious patterns
      if (this.containsMaliciousPatterns(url)) {
        errors.push('URL contains potentially malicious patterns');
      }

      // Check URL length
      if (url.length > 2000) {
        errors.push('URL is too long');
      }

      return {
        isValid: errors.length === 0,
        site: supportedSite ? this.getSiteNameFromDomain(supportedSite) : undefined,
        errors
      };
    } catch (error) {
      errors.push('Invalid URL format');
      return { isValid: false, errors };
    }
  }

  private static containsMaliciousPatterns(url: string): boolean {
    const maliciousPatterns = [
      /javascript:/i,
      /data:/i,
      /vbscript:/i,
      /<script/i,
      /onclick/i,
      /onerror/i
    ];

    return maliciousPatterns.some(pattern => pattern.test(url));
  }

  private static getSiteNameFromDomain(domain: string): string {
    const siteMap: Record<string, string> = {
      'shutterstock.com': 'shutterstock',
      'stock.adobe.com': 'adobestock',
      'istockphoto.com': 'istockphoto',
      'freepik.com': 'freepik',
      'depositphotos.com': 'depositphotos',
      'dreamstime.com': 'dreamstime',
      '123rf.com': '123rf',
      'vectorstock.com': 'vectorstock'
    };

    return siteMap[domain] || domain.split('.')[0];
  }

  /**
   * Batch validate URLs
   */
  static validateURLs(urls: string[]): Array<{ url: string; isValid: boolean; site?: string; errors: string[] }> {
    return urls.map(url => ({
      url,
      ...this.validateURL(url)
    }));
  }
}

/**
 * Cost Calculator with optimization logic
 */
export class CostCalculator {
  static calculateQueueCost(items: QueueItem[]): number {
    return items.reduce((total, item) => total + item.estimatedCost, 0);
  }

  static findCostOptimizations(items: QueueItem[]): Array<{
    type: string;
    description: string;
    savings: number;
    items: string[];
  }> {
    const optimizations: Array<{
      type: string;
      description: string;
      savings: number;
      items: string[];
    }> = [];

    // Group by site to find bulk opportunities
    const siteGroups = this.groupItemsBySite(items);
    
    Object.entries(siteGroups).forEach(([site, siteItems]) => {
      if (siteItems.length >= 5) {
        const savings = siteItems.length * 0.1; // 10% bulk discount
        optimizations.push({
          type: 'bulk_discount',
          description: `Get ${Math.round(savings * 100) / 100} credits discount for bulk download from ${site}`,
          savings,
          items: siteItems.map(item => item.id)
        });
      }
    });

    return optimizations;
  }

  private static groupItemsBySite(items: QueueItem[]): Record<string, QueueItem[]> {
    return items.reduce((groups, item) => {
      const site = item.site || 'unknown';
      if (!groups[site]) groups[site] = [];
      groups[site].push(item);
      return groups;
    }, {} as Record<string, QueueItem[]>);
  }
}

// Export the singleton instance
export const queueService = QueueService.getInstance();
