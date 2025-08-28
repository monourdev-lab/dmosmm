# Background Processing System Architecture

## Overview
This document outlines the architecture for a robust background processing system that handles downloads, AI analysis, notifications, and other asynchronous tasks with real-time progress tracking and scalable worker management.

## 1. Job Queue System

### 1.1 Redis-Based Job Queue
```typescript
// src/lib/queue/jobQueue.ts
import { Redis } from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

interface Job {
  id: string;
  type: JobType;
  payload: any;
  priority: JobPriority;
  attempts: number;
  maxAttempts: number;
  delay: number;
  timeout: number;
  createdAt: Date;
  processedAt?: Date;
  completedAt?: Date;
  failedAt?: Date;
  error?: string;
  progress?: JobProgress;
}

interface JobProgress {
  percentage: number;
  message: string;
  data?: any;
}

enum JobType {
  DOWNLOAD_FILE = 'download_file',
  AI_ANALYSIS = 'ai_analysis',
  THUMBNAIL_GENERATION = 'thumbnail_generation',
  METADATA_EXTRACTION = 'metadata_extraction',
  DUPLICATE_DETECTION = 'duplicate_detection',
  SEND_NOTIFICATION = 'send_notification',
  CLEANUP_TASK = 'cleanup_task',
  EXPORT_DATA = 'export_data',
  BACKUP_DATA = 'backup_data'
}

enum JobPriority {
  LOW = 1,
  NORMAL = 5,
  HIGH = 10,
  URGENT = 20
}

enum JobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  RETRYING = 'retrying',
  CANCELLED = 'cancelled'
}

export class JobQueue {
  private redis: Redis;
  private readonly queueKey = 'jobs:queue';
  private readonly processingKey = 'jobs:processing';
  private readonly completedKey = 'jobs:completed';
  private readonly failedKey = 'jobs:failed';

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl);
  }

  async addJob(
    type: JobType,
    payload: any,
    options: {
      priority?: JobPriority;
      delay?: number;
      timeout?: number;
      maxAttempts?: number;
    } = {}
  ): Promise<string> {
    const job: Job = {
      id: uuidv4(),
      type,
      payload,
      priority: options.priority || JobPriority.NORMAL,
      attempts: 0,
      maxAttempts: options.maxAttempts || 3,
      delay: options.delay || 0,
      timeout: options.timeout || 300000, // 5 minutes default
      createdAt: new Date()
    };

    // Store job data
    await this.redis.hset(`job:${job.id}`, {
      data: JSON.stringify(job),
      status: JobStatus.PENDING
    });

    // Add to priority queue
    const score = Date.now() + (job.delay * 1000) + (job.priority * 1000000);
    await this.redis.zadd(this.queueKey, score, job.id);

    // Store in database for persistence
    await this.persistJob(job);

    return job.id;
  }

  async getNextJob(): Promise<Job | null> {
    // Get highest priority job that's ready to process
    const now = Date.now();
    const jobs = await this.redis.zrangebyscore(
      this.queueKey,
      0,
      now + (JobPriority.URGENT * 1000000),
      'LIMIT', 0, 1
    );

    if (jobs.length === 0) return null;

    const jobId = jobs[0];
    
    // Atomically move job from queue to processing
    const pipeline = this.redis.pipeline();
    pipeline.zrem(this.queueKey, jobId);
    pipeline.zadd(this.processingKey, Date.now(), jobId);
    pipeline.hset(`job:${jobId}`, 'status', JobStatus.PROCESSING);
    
    await pipeline.exec();

    // Get job data
    const jobData = await this.redis.hget(`job:${jobId}`, 'data');
    if (!jobData) return null;

    const job: Job = JSON.parse(jobData);
    job.processedAt = new Date();

    return job;
  }

  async completeJob(jobId: string, result?: any): Promise<void> {
    const pipeline = this.redis.pipeline();
    
    pipeline.zrem(this.processingKey, jobId);
    pipeline.zadd(this.completedKey, Date.now(), jobId);
    pipeline.hset(`job:${jobId}`, {
      status: JobStatus.COMPLETED,
      result: result ? JSON.stringify(result) : '',
      completedAt: new Date().toISOString()
    });

    await pipeline.exec();

    // Update database
    await this.updateJobStatus(jobId, JobStatus.COMPLETED, null, result);

    // Publish completion event
    await this.publishJobEvent(jobId, 'completed', { result });
  }

  async failJob(jobId: string, error: string): Promise<void> {
    const jobData = await this.redis.hget(`job:${jobId}`, 'data');
    if (!jobData) return;

    const job: Job = JSON.parse(jobData);
    job.attempts++;

    if (job.attempts < job.maxAttempts) {
      // Retry with exponential backoff
      const delay = Math.pow(2, job.attempts) * 1000; // 2s, 4s, 8s, etc.
      const retryScore = Date.now() + delay + (job.priority * 1000000);

      const pipeline = this.redis.pipeline();
      pipeline.zrem(this.processingKey, jobId);
      pipeline.zadd(this.queueKey, retryScore, jobId);
      pipeline.hset(`job:${jobId}`, {
        data: JSON.stringify(job),
        status: JobStatus.RETRYING
      });

      await pipeline.exec();

      await this.updateJobStatus(jobId, JobStatus.RETRYING, error);
      await this.publishJobEvent(jobId, 'retrying', { attempt: job.attempts, error });
    } else {
      // Max attempts reached, mark as failed
      const pipeline = this.redis.pipeline();
      pipeline.zrem(this.processingKey, jobId);
      pipeline.zadd(this.failedKey, Date.now(), jobId);
      pipeline.hset(`job:${jobId}`, {
        status: JobStatus.FAILED,
        error,
        failedAt: new Date().toISOString()
      });

      await pipeline.exec();

      await this.updateJobStatus(jobId, JobStatus.FAILED, error);
      await this.publishJobEvent(jobId, 'failed', { error, attempts: job.attempts });
    }
  }

  async updateJobProgress(jobId: string, progress: JobProgress): Promise<void> {
    await this.redis.hset(`job:${jobId}`, 'progress', JSON.stringify(progress));
    await this.publishJobEvent(jobId, 'progress', progress);
  }

  async cancelJob(jobId: string): Promise<boolean> {
    // Try to remove from queue first
    const removedFromQueue = await this.redis.zrem(this.queueKey, jobId);
    
    if (removedFromQueue) {
      await this.redis.hset(`job:${jobId}`, 'status', JobStatus.CANCELLED);
      await this.updateJobStatus(jobId, JobStatus.CANCELLED);
      await this.publishJobEvent(jobId, 'cancelled');
      return true;
    }

    // Check if job is currently processing
    const isProcessing = await this.redis.zscore(this.processingKey, jobId);
    if (isProcessing !== null) {
      // Mark for cancellation (worker will handle)
      await this.redis.hset(`job:${jobId}`, 'cancelRequested', 'true');
      await this.publishJobEvent(jobId, 'cancel_requested');
      return true;
    }

    return false;
  }

  private async persistJob(job: Job): Promise<void> {
    await database.query(`
      INSERT INTO background_jobs (
        id, job_type, job_name, payload, priority, max_retries,
        scheduled_at, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      job.id,
      job.type,
      `${job.type}_${job.id.slice(-8)}`,
      JSON.stringify(job.payload),
      job.priority,
      job.maxAttempts,
      new Date(Date.now() + job.delay),
      job.createdAt
    ]);
  }

  private async updateJobStatus(
    jobId: string,
    status: JobStatus,
    error?: string | null,
    result?: any
  ): Promise<void> {
    const updateFields: any = { status };
    
    if (error) updateFields.error_message = error;
    if (result) updateFields.result = JSON.stringify(result);
    
    if (status === JobStatus.PROCESSING) {
      updateFields.started_at = new Date();
    } else if (status === JobStatus.COMPLETED || status === JobStatus.FAILED) {
      updateFields.completed_at = new Date();
    }

    const setClause = Object.keys(updateFields)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');

    await database.query(
      `UPDATE background_jobs SET ${setClause} WHERE id = $1`,
      [jobId, ...Object.values(updateFields)]
    );
  }

  private async publishJobEvent(
    jobId: string,
    event: string,
    data?: any
  ): Promise<void> {
    const eventData = {
      jobId,
      event,
      timestamp: new Date(),
      data
    };

    await this.redis.publish(`job:events:${jobId}`, JSON.stringify(eventData));
    await this.redis.publish('job:events:all', JSON.stringify(eventData));
  }

  async getJobStatus(jobId: string): Promise<{
    status: JobStatus;
    progress?: JobProgress;
    error?: string;
    result?: any;
  } | null> {
    const jobInfo = await this.redis.hmget(
      `job:${jobId}`,
      'status', 'progress', 'error', 'result'
    );

    if (!jobInfo[0]) return null;

    return {
      status: jobInfo[0] as JobStatus,
      progress: jobInfo[1] ? JSON.parse(jobInfo[1]) : undefined,
      error: jobInfo[2] || undefined,
      result: jobInfo[3] ? JSON.parse(jobInfo[3]) : undefined
    };
  }

  async getQueueStats(): Promise<{
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  }> {
    const [pending, processing, completed, failed] = await Promise.all([
      this.redis.zcard(this.queueKey),
      this.redis.zcard(this.processingKey),
      this.redis.zcard(this.completedKey),
      this.redis.zcard(this.failedKey)
    ]);

    return { pending, processing, completed, failed };
  }
}
```

### 1.2 Worker Management System
```typescript
// src/lib/queue/workerManager.ts
import { Worker } from 'worker_threads';
import { EventEmitter } from 'events';

interface WorkerConfig {
  id: string;
  jobTypes: JobType[];
  concurrency: number;
  timeout: number;
  memoryLimit: number;
}

interface WorkerStats {
  id: string;
  status: 'idle' | 'busy' | 'error' | 'stopped';
  jobsProcessed: number;
  currentJob?: string;
  lastActivity: Date;
  memoryUsage: number;
  cpuUsage: number;
}

export class WorkerManager extends EventEmitter {
  private workers: Map<string, Worker> = new Map();
  private workerConfigs: Map<string, WorkerConfig> = new Map();
  private workerStats: Map<string, WorkerStats> = new Map();
  private jobQueue: JobQueue;

  constructor(jobQueue: JobQueue) {
    super();
    this.jobQueue = jobQueue;
    this.initializeWorkers();
  }

  private initializeWorkers(): void {
    const configs: WorkerConfig[] = [
      {
        id: 'download-worker-1',
        jobTypes: [JobType.DOWNLOAD_FILE],
        concurrency: 3,
        timeout: 600000, // 10 minutes
        memoryLimit: 512 * 1024 * 1024 // 512MB
      },
      {
        id: 'download-worker-2',
        jobTypes: [JobType.DOWNLOAD_FILE],
        concurrency: 3,
        timeout: 600000,
        memoryLimit: 512 * 1024 * 1024
      },
      {
        id: 'ai-worker-1',
        jobTypes: [JobType.AI_ANALYSIS, JobType.DUPLICATE_DETECTION],
        concurrency: 2,
        timeout: 300000, // 5 minutes
        memoryLimit: 1024 * 1024 * 1024 // 1GB
      },
      {
        id: 'media-worker-1',
        jobTypes: [JobType.THUMBNAIL_GENERATION, JobType.METADATA_EXTRACTION],
        concurrency: 4,
        timeout: 120000, // 2 minutes
        memoryLimit: 256 * 1024 * 1024 // 256MB
      },
      {
        id: 'utility-worker-1',
        jobTypes: [JobType.SEND_NOTIFICATION, JobType.CLEANUP_TASK],
        concurrency: 5,
        timeout: 60000, // 1 minute
        memoryLimit: 128 * 1024 * 1024 // 128MB
      }
    ];

    configs.forEach(config => this.createWorker(config));
  }

  private createWorker(config: WorkerConfig): void {
    const worker = new Worker('./src/workers/jobWorker.js', {
      workerData: {
        workerId: config.id,
        jobTypes: config.jobTypes,
        concurrency: config.concurrency
      }
    });

    // Worker event handlers
    worker.on('message', (message) => {
      this.handleWorkerMessage(config.id, message);
    });

    worker.on('error', (error) => {
      console.error(`Worker ${config.id} error:`, error);
      this.handleWorkerError(config.id, error);
    });

    worker.on('exit', (code) => {
      if (code !== 0) {
        console.error(`Worker ${config.id} exited with code ${code}`);
        this.restartWorker(config);
      }
    });

    this.workers.set(config.id, worker);
    this.workerConfigs.set(config.id, config);
    this.workerStats.set(config.id, {
      id: config.id,
      status: 'idle',
      jobsProcessed: 0,
      lastActivity: new Date(),
      memoryUsage: 0,
      cpuUsage: 0
    });
  }

  private handleWorkerMessage(workerId: string, message: any): void {
    const stats = this.workerStats.get(workerId);
    if (!stats) return;

    switch (message.type) {
      case 'job_started':
        stats.status = 'busy';
        stats.currentJob = message.jobId;
        break;

      case 'job_progress':
        this.jobQueue.updateJobProgress(message.jobId, message.progress);
        break;

      case 'job_completed':
        stats.status = 'idle';
        stats.jobsProcessed++;
        stats.currentJob = undefined;
        stats.lastActivity = new Date();
        this.jobQueue.completeJob(message.jobId, message.result);
        break;

      case 'job_failed':
        stats.status = 'idle';
        stats.currentJob = undefined;
        stats.lastActivity = new Date();
        this.jobQueue.failJob(message.jobId, message.error);
        break;

      case 'stats_update':
        stats.memoryUsage = message.memoryUsage;
        stats.cpuUsage = message.cpuUsage;
        break;
    }

    this.workerStats.set(workerId, stats);
    this.emit('worker_update', { workerId, stats });
  }

  private handleWorkerError(workerId: string, error: Error): void {
    const stats = this.workerStats.get(workerId);
    if (stats) {
      stats.status = 'error';
      this.workerStats.set(workerId, stats);
    }

    // Log error
    console.error(`Worker ${workerId} error:`, error);

    // Restart worker if it's critical
    const config = this.workerConfigs.get(workerId);
    if (config) {
      setTimeout(() => this.restartWorker(config), 5000);
    }
  }

  private restartWorker(config: WorkerConfig): void {
    // Terminate existing worker
    const existingWorker = this.workers.get(config.id);
    if (existingWorker) {
      existingWorker.terminate();
      this.workers.delete(config.id);
    }

    // Create new worker
    this.createWorker(config);
  }

  async scaleWorkers(jobType: JobType, targetCount: number): Promise<void> {
    const currentWorkers = Array.from(this.workerConfigs.values())
      .filter(config => config.jobTypes.includes(jobType));

    if (currentWorkers.length < targetCount) {
      // Add more workers
      const needed = targetCount - currentWorkers.length;
      for (let i = 0; i < needed; i++) {
        const newConfig: WorkerConfig = {
          id: `${jobType}-worker-${Date.now()}-${i}`,
          jobTypes: [jobType],
          concurrency: 2,
          timeout: 300000,
          memoryLimit: 512 * 1024 * 1024
        };
        this.createWorker(newConfig);
      }
    } else if (currentWorkers.length > targetCount) {
      // Remove excess workers
      const excess = currentWorkers.length - targetCount;
      const workersToRemove = currentWorkers
        .sort((a, b) => {
          const statsA = this.workerStats.get(a.id);
          const statsB = this.workerStats.get(b.id);
          return (statsA?.jobsProcessed || 0) - (statsB?.jobsProcessed || 0);
        })
        .slice(0, excess);

      for (const config of workersToRemove) {
        await this.gracefullyStopWorker(config.id);
      }
    }
  }

  private async gracefullyStopWorker(workerId: string): Promise<void> {
    const worker = this.workers.get(workerId);
    const stats = this.workerStats.get(workerId);

    if (worker && stats) {
      // Wait for current job to complete if busy
      if (stats.status === 'busy') {
        worker.postMessage({ type: 'finish_current_and_stop' });
        
        // Wait up to 5 minutes for graceful shutdown
        await new Promise((resolve) => {
          const timeout = setTimeout(resolve, 300000);
          
          const checkComplete = () => {
            const currentStats = this.workerStats.get(workerId);
            if (currentStats?.status === 'idle') {
              clearTimeout(timeout);
              resolve(undefined);
            } else {
              setTimeout(checkComplete, 1000);
            }
          };
          
          checkComplete();
        });
      }

      worker.terminate();
      this.workers.delete(workerId);
      this.workerConfigs.delete(workerId);
      this.workerStats.delete(workerId);
    }
  }

  getWorkerStats(): WorkerStats[] {
    return Array.from(this.workerStats.values());
  }

  async getSystemHealth(): Promise<{
    totalWorkers: number;
    activeWorkers: number;
    queueBacklog: number;
    avgProcessingTime: number;
    errorRate: number;
  }> {
    const stats = this.getWorkerStats();
    const queueStats = await this.jobQueue.getQueueStats();

    const totalWorkers = stats.length;
    const activeWorkers = stats.filter(s => s.status === 'busy').length;
    
    // Calculate metrics from database
    const metricsQuery = `
      SELECT 
        AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) as avg_processing_time,
        COUNT(*) FILTER (WHERE status = 'failed') * 100.0 / COUNT(*) as error_rate
      FROM background_jobs
      WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '1 hour'
    `;
    
    const metricsResult = await database.query(metricsQuery);
    const metrics = metricsResult.rows[0] || {};

    return {
      totalWorkers,
      activeWorkers,
      queueBacklog: queueStats.pending,
      avgProcessingTime: parseFloat(metrics.avg_processing_time) || 0,
      errorRate: parseFloat(metrics.error_rate) || 0
    };
  }
}
```

## 2. Worker Implementation

### 2.1 Universal Job Worker
```typescript
// src/workers/jobWorker.ts
import { parentPort, workerData } from 'worker_threads';
import { JobQueue } from '../lib/queue/jobQueue';
import { DownloadProcessor } from './processors/downloadProcessor';
import { AIAnalysisProcessor } from './processors/aiAnalysisProcessor';
import { MediaProcessor } from './processors/mediaProcessor';
import { NotificationProcessor } from './processors/notificationProcessor';

interface WorkerMessage {
  type: string;
  [key: string]: any;
}

class JobWorker {
  private processors: Map<JobType, any> = new Map();
  private isRunning = true;
  private currentJobs = new Set<string>();
  private readonly maxConcurrency: number;

  constructor() {
    this.maxConcurrency = workerData.concurrency || 1;
    this.initializeProcessors();
    this.startProcessing();
    this.setupMessageHandling();
    this.startStatsReporting();
  }

  private initializeProcessors(): void {
    this.processors.set(JobType.DOWNLOAD_FILE, new DownloadProcessor());
    this.processors.set(JobType.AI_ANALYSIS, new AIAnalysisProcessor());
    this.processors.set(JobType.THUMBNAIL_GENERATION, new MediaProcessor());
    this.processors.set(JobType.METADATA_EXTRACTION, new MediaProcessor());
    this.processors.set(JobType.DUPLICATE_DETECTION, new AIAnalysisProcessor());
    this.processors.set(JobType.SEND_NOTIFICATION, new NotificationProcessor());
  }

  private async startProcessing(): Promise<void> {
    const jobQueue = new JobQueue(process.env.REDIS_URL!);

    while (this.isRunning) {
      try {
        if (this.currentJobs.size < this.maxConcurrency) {
          const job = await jobQueue.getNextJob();
          
          if (job && this.processors.has(job.type)) {
            this.processJob(job);
          } else {
            // No jobs available, wait before checking again
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } else {
          // At max concurrency, wait for jobs to complete
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (error) {
        console.error('Worker processing error:', error);
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }

  private async processJob(job: Job): Promise<void> {
    this.currentJobs.add(job.id);
    
    // Notify parent of job start
    this.sendMessage({
      type: 'job_started',
      jobId: job.id,
      jobType: job.type
    });

    try {
      const processor = this.processors.get(job.type);
      if (!processor) {
        throw new Error(`No processor found for job type: ${job.type}`);
      }

      // Set up progress reporting
      const progressCallback = (progress: JobProgress) => {
        this.sendMessage({
          type: 'job_progress',
          jobId: job.id,
          progress
        });
      };

      // Process the job with timeout
      const result = await Promise.race([
        processor.process(job.payload, progressCallback),
        this.createTimeoutPromise(job.timeout)
      ]);

      // Job completed successfully
      this.sendMessage({
        type: 'job_completed',
        jobId: job.id,
        result
      });

    } catch (error) {
      // Job failed
      this.sendMessage({
        type: 'job_failed',
        jobId: job.id,
        error: error.message
      });
    } finally {
      this.currentJobs.delete(job.id);
    }
  }

  private createTimeoutPromise(timeout: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Job timeout')), timeout);
    });
  }

  private setupMessageHandling(): void {
    if (parentPort) {
      parentPort.on('message', (message: WorkerMessage) => {
        switch (message.type) {
          case 'stop':
            this.gracefulShutdown();
            break;
          case 'finish_current_and_stop':
            this.finishCurrentAndStop();
            break;
          case 'get_stats':
            this.sendStats();
            break;
        }
      });
    }
  }

  private startStatsReporting(): void {
    setInterval(() => {
      this.sendStats();
    }, 10000); // Report stats every 10 seconds
  }

  private sendStats(): void {
    const memUsage = process.memoryUsage();
    
    this.sendMessage({
      type: 'stats_update',
      memoryUsage: memUsage.heapUsed,
      cpuUsage: process.cpuUsage().user + process.cpuUsage().system,
      activeJobs: this.currentJobs.size
    });
  }

  private sendMessage(message: any): void {
    if (parentPort) {
      parentPort.postMessage(message);
    }
  }

  private gracefulShutdown(): void {
    this.isRunning = false;
    
    // Wait for current jobs to complete
    const waitForJobs = () => {
      if (this.currentJobs.size === 0) {
        process.exit(0);
      } else {
        setTimeout(waitForJobs, 1000);
      }
    };
    
    setTimeout(() => {
      // Force exit after 30 seconds
      process.exit(1);
    }, 30000);
    
    waitForJobs();
  }

  private finishCurrentAndStop(): void {
    this.isRunning = false;
    // Continue processing current jobs but don't accept new ones
  }
}

// Initialize worker
new JobWorker();
```

### 2.2 Download Processor
```typescript
// src/workers/processors/downloadProcessor.ts
import axios, { AxiosResponse } from 'axios';
import { createWriteStream, promises as fs } from 'fs';
import { pipeline } from 'stream/promises';
import path from 'path';

interface DownloadJob {
  url: string;
  filename: string;
  destination: string;
  queueItemId: string;
  userId: string;
}

export class DownloadProcessor {
  async process(
    payload: DownloadJob,
    progressCallback: (progress: JobProgress) => void
  ): Promise<{ filePath: string; fileSize: number }> {
    
    progressCallback({
      percentage: 0,
      message: 'Validating download URL...'
    });

    // Validate URL and get file info
    const fileInfo = await this.validateDownloadUrl(payload.url);
    
    progressCallback({
      percentage: 10,
      message: 'Starting download...'
    });

    // Create download directory if it doesn't exist
    const downloadDir = path.join(payload.destination, payload.userId);
    await fs.mkdir(downloadDir, { recursive: true });

    const filePath = path.join(downloadDir, payload.filename);
    
    // Download file with progress tracking
    const downloadResult = await this.downloadWithProgress(
      payload.url,
      filePath,
      progressCallback
    );

    progressCallback({
      percentage: 90,
      message: 'Validating downloaded file...'
    });

    // Validate downloaded file
    await this.validateDownloadedFile(filePath, fileInfo.expectedSize);

    progressCallback({
      percentage: 100,
      message: 'Download completed successfully'
    });

    // Update queue item status
    await this.updateQueueItemStatus(payload.queueItemId, 'completed', {
      localPath: filePath,
      fileSize: downloadResult.fileSize
    });

    return {
      filePath,
      fileSize: downloadResult.fileSize
    };
  }

  private async validateDownloadUrl(url: string): Promise<{
    contentType: string;
    expectedSize: number;
  }> {
    try {
      const response = await axios.head(url, {
        timeout: 10000,
        maxRedirects: 5
      });

      const contentType = response.headers['content-type'] || 'application/octet-stream';
      const expectedSize = parseInt(response.headers['content-length'] || '0');

      // Validate content type
      const allowedTypes = [
        'image/', 'video/', 'audio/', 'application/pdf', 'text/'
      ];

      if (!allowedTypes.some(type => contentType.startsWith(type))) {
        throw new Error(`Unsupported content type: ${contentType}`);
      }

      return { contentType, expectedSize };
    } catch (error) {
      throw new Error(`URL validation failed: ${error.message}`);
    }
  }

  private async downloadWithProgress(
    url: string,
    filePath: string,
    progressCallback: (progress: JobProgress) => void
  ): Promise<{ fileSize: number }> {
    const response = await axios({
      method: 'GET',
      url,
      responseType: 'stream',
      timeout: 300000, // 5 minutes
      headers: {
        'User-Agent': 'DMOSMM-Downloads/1.0'
      }
    });

    const totalSize = parseInt(response.headers['content-length'] || '0');
    let downloadedSize = 0;

    const writeStream = createWriteStream(filePath);
    
    // Track download progress
    response.data.on('data', (chunk: Buffer) => {
      downloadedSize += chunk.length;
      
      if (totalSize > 0) {
        const percentage = Math.min(89, 10 + (downloadedSize / totalSize) * 79);
        progressCallback({
          percentage,
          message: `Downloading... ${this.formatBytes(downloadedSize)}/${this.formatBytes(totalSize)}`
        });
      }
    });

    // Download the file
    await pipeline(response.data, writeStream);

    return { fileSize: downloadedSize };
  }

  private async validateDownloadedFile(filePath: string, expectedSize: number): Promise<void> {
    const stats = await fs.stat(filePath);
    
    // Check file size
    if (expectedSize > 0 && Math.abs(stats.size - expectedSize) > expectedSize * 0.05) {
      throw new Error('Downloaded file size mismatch');
    }

    // Check file integrity (basic check)
    if (stats.size === 0) {
      throw new Error('Downloaded file is empty');
    }

    // Additional validation based on file type could be added here
  }

  private async updateQueueItemStatus(
    itemId: string,
    status: string,
    metadata?: any
  ): Promise<void> {
    const updateData: any = { status };
    
    if (metadata) {
      updateData.metadata = JSON.stringify(metadata);
      if (metadata.localPath) updateData.local_path = metadata.localPath;
      if (metadata.fileSize) updateData.downloaded_size = metadata.fileSize;
    }

    if (status === 'completed') {
      updateData.completed_at = new Date();
      updateData.progress = 100;
    }

    const setClause = Object.keys(updateData)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');

    await database.query(
      `UPDATE queue_items SET ${setClause} WHERE id = $1`,
      [itemId, ...Object.values(updateData)]
    );
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  }
}
```

### 2.3 AI Analysis Processor
```typescript
// src/workers/processors/aiAnalysisProcessor.ts
import { ContentAnalyzer } from '../../lib/ai/contentAnalyzer';
import { DuplicateDetector } from '../../lib/ai/duplicateDetector';
import { AutoTagger } from '../../lib/ai/autoTagger';

interface AIAnalysisJob {
  queueItemId: string;
  fileUrl: string;
  mimeType: string;
  fileName: string;
  analysisType: 'full' | 'duplicate_only' | 'quality_only';
}

export class AIAnalysisProcessor {
  private contentAnalyzer = new ContentAnalyzer();
  private duplicateDetector = new DuplicateDetector();
  private autoTagger = new AutoTagger();

  async process(
    payload: AIAnalysisJob,
    progressCallback: (progress: JobProgress) => void
  ): Promise<any> {
    
    progressCallback({
      percentage: 0,
      message: 'Preparing for AI analysis...'
    });

    let analysisResult: any = {};

    try {
      if (payload.analysisType === 'duplicate_only') {
        analysisResult = await this.processDuplicateDetection(payload, progressCallback);
      } else {
        analysisResult = await this.processFullAnalysis(payload, progressCallback);
      }

      // Store results in database
      await this.storeAnalysisResults(payload.queueItemId, analysisResult);

      progressCallback({
        percentage: 100,
        message: 'AI analysis completed successfully'
      });

      return analysisResult;

    } catch (error) {
      // Store failed analysis
      await this.storeAnalysisError(payload.queueItemId, error.message);
      throw error;
    }
  }

  private async processFullAnalysis(
    payload: AIAnalysisJob,
    progressCallback: (progress: JobProgress) => void
  ): Promise<any> {
    
    progressCallback({
      percentage: 10,
      message: 'Downloading file for analysis...'
    });

    // Download file for analysis
    const fileBuffer = await this.downloadFileForAnalysis(payload.fileUrl);

    progressCallback({
      percentage: 30,
      message: 'Performing content analysis...'
    });

    // Perform content analysis
    const contentAnalysis = await this.contentAnalyzer.analyzeContent(
      payload.fileUrl,
      payload.mimeType
    );

    progressCallback({
      percentage: 60,
      message: 'Detecting duplicates...'
    });

    // Check for duplicates
    const duplicateResult = await this.duplicateDetector.detectDuplicates(
      payload.fileUrl,
      fileBuffer,
      payload.mimeType
    );

    progressCallback({
      percentage: 80,
      message: 'Generating tags...'
    });

    // Generate auto tags
    const tagSuggestions = await this.autoTagger.generateTags(
      contentAnalysis,
      payload.fileName,
      contentAnalysis.technicalQuality
    );

    progressCallback({
      percentage: 95,
      message: 'Finalizing analysis...'
    });

    return {
      contentAnalysis,
      duplicateResult,
      tagSuggestions,
      analysisTimestamp: new Date(),
      processingTime: Date.now() - payload.startTime
    };
  }

  private async processDuplicateDetection(
    payload: AIAnalysisJob,
    progressCallback: (progress: JobProgress) => void
  ): Promise<any> {
    
    progressCallback({
      percentage: 20,
      message: 'Downloading file for duplicate detection...'
    });

    const fileBuffer = await this.downloadFileForAnalysis(payload.fileUrl);

    progressCallback({
      percentage: 80,
      message: 'Analyzing for duplicates...'
    });

    const duplicateResult = await this.duplicateDetector.detectDuplicates(
      payload.fileUrl,
      fileBuffer,
      payload.mimeType
    );

    return {
      duplicateResult,
      analysisTimestamp: new Date()
    };
  }

  private async downloadFileForAnalysis(url: string): Promise<Buffer> {
    const response = await axios({
      method: 'GET',
      url,
      responseType: 'arraybuffer',
      timeout: 120000, // 2 minutes
      maxContentLength: 100 * 1024 * 1024 // 100MB limit
    });

    return Buffer.from(response.data);
  }

  private async storeAnalysisResults(queueItemId: string, results: any): Promise<void> {
    await database.query(`
      INSERT INTO ai_analysis_results (
        queue_item_id, file_url, analysis_status, confidence,
        quality_score, content_type, category, subcategory,
        subjects, colors, emotions, style, commercial_value,
        seo_score, suggested_keywords, suggested_tags, suggested_categories,
        improvements, warnings, similar_content, duplicates,
        analysis_time, model_name, model_version
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24
      )
      ON CONFLICT (queue_item_id) DO UPDATE SET
        analysis_status = $3,
        confidence = $4,
        quality_score = $5,
        content_type = $6,
        category = $7,
        subcategory = $8,
        subjects = $9,
        colors = $10,
        emotions = $11,
        style = $12,
        commercial_value = $13,
        seo_score = $14,
        suggested_keywords = $15,
        suggested_tags = $16,
        suggested_categories = $17,
        improvements = $18,
        warnings = $19,
        similar_content = $20,
        duplicates = $21,
        analysis_time = $22,
        model_name = $23,
        model_version = $24,
        updated_at = CURRENT_TIMESTAMP
    `, [
      queueItemId,
      results.fileUrl,
      'completed',
      results.contentAnalysis?.confidence || 0.8,
      results.contentAnalysis?.qualityScore || null,
      results.contentAnalysis?.contentType || null,
      results.contentAnalysis?.category || null,
      results.contentAnalysis?.subcategory || null,
      JSON.stringify(results.contentAnalysis?.visualAnalysis?.subjects || []),
      JSON.stringify(results.contentAnalysis?.visualAnalysis?.colors || {}),
      JSON.stringify(results.contentAnalysis?.visualAnalysis?.emotions || []),
      JSON.stringify(results.contentAnalysis?.visualAnalysis?.style || {}),
      JSON.stringify(results.contentAnalysis?.businessValue || {}),
      results.contentAnalysis?.seoRecommendations?.suggestedKeywords?.length || 0,
      JSON.stringify(results.contentAnalysis?.seoRecommendations?.suggestedKeywords || []),
      JSON.stringify(results.tagSuggestions?.map(t => t.tag) || []),
      JSON.stringify(results.contentAnalysis?.seoRecommendations?.suggestedCategories || []),
      JSON.stringify(results.contentAnalysis?.improvements || []),
      JSON.stringify(results.contentAnalysis?.warnings || []),
      JSON.stringify(results.duplicateResult?.similarFiles || []),
      JSON.stringify(results.duplicateResult?.isDuplicate ? results.duplicateResult.similarFiles : []),
      results.processingTime || null,
      'gpt-4-vision-preview',
      '1.0'
    ]);
  }

  private async storeAnalysisError(queueItemId: string, errorMessage: string): Promise<void> {
    await database.query(`
      INSERT INTO ai_analysis_results (queue_item_id, analysis_status, error_message)
      VALUES ($1, $2, $3)
      ON CONFLICT (queue_item_id) DO UPDATE SET
        analysis_status = $2,
        error_message = $3,
        updated_at = CURRENT_TIMESTAMP
    `, [queueItemId, 'failed', errorMessage]);
  }
}
```

## 3. Real-Time Updates System

### 3.1 WebSocket Progress Updates
```typescript
// src/lib/realtime/progressUpdater.ts
import { Server as SocketIOServer } from 'socket.io';
import { Redis } from 'ioredis';

interface ProgressUpdate {
  type: 'queue' | 'job' | 'system';
  id: string;
  data: any;
  timestamp: Date;
}

export class ProgressUpdater {
  private io: SocketIOServer;
  private redis: Redis;
  private subscriber: Redis;

  constructor(io: SocketIOServer, redisUrl: string) {
    this.io = io;
    this.redis = new Redis(redisUrl);
    this.subscriber = new Redis(redisUrl);
    this.setupSubscriptions();
  }

  private setupSubscriptions(): void {
    // Subscribe to job events
    this.subscriber.psubscribe('job:events:*');
    
    this.subscriber.on('pmessage', (pattern, channel, message) => {
      this.handleJobEvent(channel, JSON.parse(message));
    });

    // Subscribe to queue events
    this.subscriber.subscribe('queue:updates');
    this.subscriber.on('message', (channel, message) => {
      if (channel === 'queue:updates') {
        this.handleQueueUpdate(JSON.parse(message));
      }
    });
  }

  private handleJobEvent(channel: string, event: any): void {
    const jobId = event.jobId;
    const eventType = event.event;

    // Send to specific job subscribers
    this.io.to(`job:${jobId}`).emit('job_update', {
      jobId,
      event: eventType,
      data: event.data,
      timestamp: event.timestamp
    });

    // Send to queue subscribers if job belongs to a queue
    if (event.queueId) {
      this.io.to(`queue:${event.queueId}`).emit('queue_job_update', {
        queueId: event.queueId,
        jobId,
        event: eventType,
        data: event.data
      });
    }

    // Send to user subscribers
    if (event.userId) {
      this.io.to(`user:${event.userId}`).emit('user_job_update', {
        userId: event.userId,
        jobId,
        event: eventType,
        data: event.data
      });
    }
  }

  private handleQueueUpdate(update: any): void {
    const { queueId, userId, updateType, data } = update;

    // Send to queue subscribers
    this.io.to(`queue:${queueId}`).emit('queue_update', {
      queueId,
      updateType,
      data,
      timestamp: new Date()
    });

    // Send to user subscribers
    this.io.to(`user:${userId}`).emit('user_queue_update', {
      queueId,
      updateType,
      data
    });
  }

  async publishQueueUpdate(
    queueId: string,
    userId: string,
    updateType: string,
    data: any
  ): Promise<void> {
    await this.redis.publish('queue:updates', JSON.stringify({
      queueId,
      userId,
      updateType,
      data,
      timestamp: new Date()
    }));
  }

  async publishSystemUpdate(updateType: string, data: any): Promise<void> {
    this.io.emit('system_update', {
      updateType,
      data,
      timestamp: new Date()
    });
  }

  // Socket connection handling
  handleConnection(socket: any): void {
    socket.on('subscribe_job', (jobId: string) => {
      socket.join(`job:${jobId}`);
    });

    socket.on('subscribe_queue', (queueId: string) => {
      socket.join(`queue:${queueId}`);
    });

    socket.on('subscribe_user', (userId: string) => {
      socket.join(`user:${userId}`);
    });

    socket.on('unsubscribe_job', (jobId: string) => {
      socket.leave(`job:${jobId}`);
    });

    socket.on('unsubscribe_queue', (queueId: string) => {
      socket.leave(`queue:${queueId}`);
    });

    socket.on('unsubscribe_user', (userId: string) => {
      socket.leave(`user:${userId}`);
    });

    socket.on('get_job_status', async (jobId: string) => {
      const jobQueue = new JobQueue(process.env.REDIS_URL!);
      const status = await jobQueue.getJobStatus(jobId);
      socket.emit('job_status', { jobId, status });
    });
  }
}
```

### 3.2 Server-Sent Events (SSE) Alternative
```typescript
// src/lib/realtime/sseUpdater.ts
import { Request, Response } from 'express';
import { Redis } from 'ioredis';

interface SSEConnection {
  id: string;
  userId: string;
  response: Response;
  subscriptions: Set<string>;
  lastPing: Date;
}

export class SSEUpdater {
  private connections: Map<string, SSEConnection> = new Map();
  private redis: Redis;
  private subscriber: Redis;

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl);
    this.subscriber = new Redis(redisUrl);
    this.setupSubscriptions();
    this.startPingInterval();
  }

  createConnection(req: Request, res: Response, userId: string): string {
    const connectionId = `sse_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    const connection: SSEConnection = {
      id: connectionId,
      userId,
      response: res,
      subscriptions: new Set(),
      lastPing: new Date()
    };

    this.connections.set(connectionId, connection);

    // Send initial connection message
    this.sendToConnection(connectionId, 'connected', {
      connectionId,
      timestamp: new Date()
    });

    // Handle client disconnect
    req.on('close', () => {
      this.removeConnection(connectionId);
    });

    // Auto-subscribe to user events
    this.subscribeConnection(connectionId, `user:${userId}`);

    return connectionId;
  }

  subscribeConnection(connectionId: string, channel: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.subscriptions.add(channel);
    }
  }

  unsubscribeConnection(connectionId: string, channel: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.subscriptions.delete(channel);
    }
  }

  private removeConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      try {
        connection.response.end();
      } catch (error) {
        // Connection already closed
      }
      this.connections.delete(connectionId);
    }
  }

  private sendToConnection(connectionId: string, event: string, data: any): void {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    try {
      const sseData = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
      connection.response.write(sseData);
    } catch (error) {
      // Connection lost, remove it
      this.removeConnection(connectionId);
    }
  }

  private setupSubscriptions(): void {
    this.subscriber.psubscribe('job:events:*', 'queue:updates', 'system:updates');
    
    this.subscriber.on('pmessage', (pattern, channel, message) => {
      this.broadcastUpdate(channel, JSON.parse(message));
    });
  }

  private broadcastUpdate(channel: string, data: any): void {
    for (const [connectionId, connection] of this.connections) {
      // Check if connection is subscribed to this channel
      const relevantChannels = [
        `user:${connection.userId}`,
        `job:${data.jobId}`,
        `queue:${data.queueId}`
      ].filter(Boolean);

      const shouldReceive = relevantChannels.some(ch => 
        connection.subscriptions.has(ch)
      );

      if (shouldReceive) {
        this.sendToConnection(connectionId, 'update', {
          channel,
          data,
          timestamp: new Date()
        });
      }
    }
  }

  private startPingInterval(): void {
    setInterval(() => {
      const now = new Date();
      
      for (const [connectionId, connection] of this.connections) {
        // Send ping to keep connection alive
        this.sendToConnection(connectionId, 'ping', { timestamp: now });
        
        // Remove stale connections (no ping response for 60 seconds)
        const timeSinceLastPing = now.getTime() - connection.lastPing.getTime();
        if (timeSinceLastPing > 60000) {
          this.removeConnection(connectionId);
        }
      }
    }, 30000); // Every 30 seconds
  }

  getConnectionStats(): {
    totalConnections: number;
    connectionsByUser: Map<string, number>;
  } {
    const connectionsByUser = new Map<string, number>();
    
    for (const connection of this.connections.values()) {
      const current = connectionsByUser.get(connection.userId) || 0;
      connectionsByUser.set(connection.userId, current + 1);
    }

    return {
      totalConnections: this.connections.size,
      connectionsByUser
    };
  }
}
```

## 4. Notification System Integration

### 4.1 Multi-Channel Notification Processor
```typescript
// src/workers/processors/notificationProcessor.ts
import nodemailer from 'nodemailer';
import { Redis } from 'ioredis';

interface NotificationJob {
  userId: string;
  type: string;
  title: string;
  message: string;
  channels: ('email' | 'push' | 'websocket' | 'sms')[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  metadata?: any;
}

export class NotificationProcessor {
  private emailTransporter: nodemailer.Transporter;
  private redis: Redis;

  constructor() {
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });

    this.redis = new Redis(process.env.REDIS_URL!);
  }

  async process(
    payload: NotificationJob,
    progressCallback: (progress: JobProgress) => void
  ): Promise<{ sent: string[]; failed: string[] }> {
    
    progressCallback({
      percentage: 0,
      message: 'Preparing notification...'
    });

    const results = { sent: [] as string[], failed: [] as string[] };
    const totalChannels = payload.channels.length;

    for (let i = 0; i < payload.channels.length; i++) {
      const channel = payload.channels[i];
      
      progressCallback({
        percentage: (i / totalChannels) * 90,
        message: `Sending via ${channel}...`
      });

      try {
        await this.sendViaChannel(payload, channel);
        results.sent.push(channel);
      } catch (error) {
        console.error(`Failed to send notification via ${channel}:`, error);
        results.failed.push(channel);
      }
    }

    // Store notification in database
    await this.storeNotification(payload);

    progressCallback({
      percentage: 100,
      message: 'Notification processing completed'
    });

    return results;
  }

  private async sendViaChannel(
    notification: NotificationJob,
    channel: 'email' | 'push' | 'websocket' | 'sms'
  ): Promise<void> {
    switch (channel) {
      case 'email':
        await this.sendEmail(notification);
        break;
      case 'push':
        await this.sendPushNotification(notification);
        break;
      case 'websocket':
        await this.sendWebSocketNotification(notification);
        break;
      case 'sms':
        await this.sendSMS(notification);
        break;
    }
  }

  private async sendEmail(notification: NotificationJob): Promise<void> {
    const user = await this.getUserDetails(notification.userId);
    if (!user?.email) throw new Error('User email not found');

    const emailTemplate = await this.getEmailTemplate(notification.type);
    
    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: user.email,
      subject: notification.title,
      html: this.renderEmailTemplate(emailTemplate, {
        user,
        notification,
        unsubscribeUrl: `${process.env.APP_URL}/unsubscribe?token=${user.unsubscribeToken}`
      })
    };

    await this.emailTransporter.sendMail(mailOptions);
  }

  private async sendPushNotification(notification: NotificationJob): Promise<void> {
    const userDevices = await this.getUserPushTokens(notification.userId);
    
    if (userDevices.length === 0) {
      throw new Error('No push tokens found for user');
    }

    const pushPayload = {
      title: notification.title,
      body: notification.message,
      icon: '/icons/notification-icon.png',
      badge: '/icons/badge-icon.png',
      data: {
        type: notification.type,
        metadata: notification.metadata
      }
    };

    // Send to all user devices
    const promises = userDevices.map(token => 
      this.sendToDevice(token, pushPayload)
    );

    await Promise.allSettled(promises);
  }

  private async sendWebSocketNotification(notification: NotificationJob): Promise<void> {
    await this.redis.publish(`user:${notification.userId}:notifications`, JSON.stringify({
      type: 'notification',
      data: notification,
      timestamp: new Date()
    }));
  }

  private async sendSMS(notification: NotificationJob): Promise<void> {
    const user = await this.getUserDetails(notification.userId);
    if (!user?.phone) throw new Error('User phone number not found');

    // Only send SMS for urgent notifications
    if (notification.priority !== 'urgent') {
      throw new Error('SMS only for urgent notifications');
    }

    // Implementation would integrate with SMS service (Twilio, etc.)
    console.log(`SMS to ${user.phone}: ${notification.message}`);
  }

  private async storeNotification(notification: NotificationJob): Promise<void> {
    await database.query(`
      INSERT INTO notifications (
        user_id, type, title, message, priority, metadata, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
    `, [
      notification.userId,
      notification.type,
      notification.title,
      notification.message,
      notification.priority,
      JSON.stringify(notification.metadata || {})
    ]);
  }

  private async getUserDetails(userId: string): Promise<any> {
    const result = await database.query(
      'SELECT email, phone, name, unsubscribe_token FROM users WHERE id = $1',
      [userId]
    );
    
    return result.rows[0] || null;
  }

  private async getUserPushTokens(userId: string): Promise<string[]> {
    const result = await database.query(
      'SELECT push_token FROM user_devices WHERE user_id = $1 AND push_token IS NOT NULL',
      [userId]
    );
    
    return result.rows.map(row => row.push_token);
  }

  private async getEmailTemplate(type: string): Promise<string> {
    // This would load email templates from database or files
    const templates = {
      download_complete: `
        <h2>تم التحميل بنجاح</h2>
        <p>مرحباً {{user.name}},</p>
        <p>تم تحميل الملف "{{notification.metadata.filename}}" بنجاح.</p>
        <a href="{{notification.metadata.downloadUrl}}">عرض الملف</a>
      `,
      queue_complete: `
        <h2>اكتملت قائمة التحميل</h2>
        <p>تم الانتهاء من تحميل جميع الملفات في قائمة "{{notification.metadata.queueName}}".</p>
      `,
      ai_analysis_complete: `
        <h2>اكتمل التحليل الذكي</h2>
        <p>تم تحليل المحتوى بنجاح. النتيجة: {{notification.metadata.qualityScore}}/100</p>
      `
    };

    return templates[type as keyof typeof templates] || '<p>{{notification.message}}</p>';
  }

  private renderEmailTemplate(template: string, data: any): string {
    return template.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
      const value = path.split('.').reduce((obj: any, key: string) => obj?.[key], data);
      return value?.toString() || match;
    });
  }

  private async sendToDevice(token: string, payload: any): Promise<void> {
    // This would integrate with Firebase Cloud Messaging or similar
    console.log(`Push notification to ${token}:`, payload);
  }
}
```

## 5. System Monitoring & Health Checks

### 5.1 Health Monitor
```typescript
// src/lib/monitoring/healthMonitor.ts
interface HealthCheck {
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime: number;
  message?: string;
  details?: any;
}

interface SystemHealth {
  overall: 'healthy' | 'degraded' | 'unhealthy';
  checks: HealthCheck[];
  timestamp: Date;
}

export class HealthMonitor {
  private redis: Redis;
  private checks: Map<string, () => Promise<HealthCheck>> = new Map();

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl);
    this.initializeChecks();
  }

  private initializeChecks(): void {
    this.checks.set('database', this.checkDatabase.bind(this));
    this.checks.set('redis', this.checkRedis.bind(this));
    this.checks.set('file_system', this.checkFileSystem.bind(this));
    this.checks.set('external_apis', this.checkExternalAPIs.bind(this));
    this.checks.set('worker_health', this.checkWorkerHealth.bind(this));
    this.checks.set('queue_health', this.checkQueueHealth.bind(this));
  }

  async performHealthCheck(): Promise<SystemHealth> {
    const checks: HealthCheck[] = [];
    
    for (const [name, checkFunction] of this.checks) {
      try {
        const result = await checkFunction();
        checks.push(result);
      } catch (error) {
        checks.push({
          name,
          status: 'unhealthy',
          responseTime: 0,
          message: error.message
        });
      }
    }

    const overall = this.determineOverallHealth(checks);

    const health: SystemHealth = {
      overall,
      checks,
      timestamp: new Date()
    };

    // Store health check results
    await this.storeHealthCheck(health);

    return health;
  }

  private async checkDatabase(): Promise<HealthCheck> {
    const start = Date.now();
    
    try {
      await database.query('SELECT 1');
      return {
        name: 'database',
        status: 'healthy',
        responseTime: Date.now() - start
      };
    } catch (error) {
      return {
        name: 'database',
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error.message
      };
    }
  }

  private async checkRedis(): Promise<HealthCheck> {
    const start = Date.now();
    
    try {
      await this.redis.ping();
      return {
        name: 'redis',
        status: 'healthy',
        responseTime: Date.now() - start
      };
    } catch (error) {
      return {
        name: 'redis',
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error.message
      };
    }
  }

  private async checkFileSystem(): Promise<HealthCheck> {
    const start = Date.now();
    
    try {
      const uploadDir = process.env.UPLOAD_DIR || './uploads';
      await fs.access(uploadDir);
      
      // Check disk space
      const stats = await fs.statfs(uploadDir);
      const freeSpaceGB = (stats.bavail * stats.bsize) / (1024 * 1024 * 1024);
      
      const status = freeSpaceGB > 10 ? 'healthy' : 
                   freeSpaceGB > 5 ? 'degraded' : 'unhealthy';
      
      return {
        name: 'file_system',
        status,
        responseTime: Date.now() - start,
        details: { freeSpaceGB }
      };
    } catch (error) {
      return {
        name: 'file_system',
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error.message
      };
    }
  }

  private async checkExternalAPIs(): Promise<HealthCheck> {
    const start = Date.now();
    
    const apiChecks = await Promise.allSettled([
      this.checkOpenAIAPI(),
      this.checkOtherExternalAPIs()
    ]);

    const failedChecks = apiChecks.filter(result => result.status === 'rejected').length;
    const status = failedChecks === 0 ? 'healthy' : 
                  failedChecks < apiChecks.length ? 'degraded' : 'unhealthy';

    return {
      name: 'external_apis',
      status,
      responseTime: Date.now() - start,
      details: {
        totalChecks: apiChecks.length,
        failedChecks
      }
    };
  }

  private async checkOpenAIAPI(): Promise<void> {
    // Simple API availability check
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: { 'Authorization': `Bearer ${process.env.OPENAI_API_KEY}` }
    });
    
    if (!response.ok) {
      throw new Error(`OpenAI API check failed: ${response.status}`);
    }
  }

  private async checkWorkerHealth(): Promise<HealthCheck> {
    const start = Date.now();
    
    try {
      // Check worker statistics
      const workerStats = await this.redis.hgetall('worker:stats');
      const activeWorkers = Object.keys(workerStats).length;
      
      const status = activeWorkers >= 3 ? 'healthy' : 
                   activeWorkers >= 1 ? 'degraded' : 'unhealthy';
      
      return {
        name: 'worker_health',
        status,
        responseTime: Date.now() - start,
        details: { activeWorkers }
      };
    } catch (error) {
      return {
        name: 'worker_health',
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error.message
      };
    }
  }

  private async checkQueueHealth(): Promise<HealthCheck> {
    const start = Date.now();
    
    try {
      const jobQueue = new JobQueue(process.env.REDIS_URL!);
      const queueStats = await jobQueue.getQueueStats();
      
      const backlogSize = queueStats.pending;
      const status = backlogSize < 100 ? 'healthy' : 
                   backlogSize < 500 ? 'degraded' : 'unhealthy';
      
      return {
        name: 'queue_health',
        status,
        responseTime: Date.now() - start,
        details: queueStats
      };
    } catch (error) {
      return {
        name: 'queue_health',
        status: 'unhealthy',
        responseTime: Date.now() - start,
        message: error.message
      };
    }
  }

  private determineOverallHealth(checks: HealthCheck[]): 'healthy' | 'degraded' | 'unhealthy' {
    const unhealthyCount = checks.filter(c => c.status === 'unhealthy').length;
    const degradedCount = checks.filter(c => c.status === 'degraded').length;

    if (unhealthyCount > 0) return 'unhealthy';
    if (degradedCount > 0) return 'degraded';
    return 'healthy';
  }

  private async storeHealthCheck(health: SystemHealth): Promise<void> {
    await database.query(`
      INSERT INTO system_health_checks (
        overall_status, check_results, timestamp
      ) VALUES ($1, $2, $3)
    `, [
      health.overall,
      JSON.stringify(health.checks),
      health.timestamp
    ]);
  }

  async startContinuousMonitoring(): Promise<void> {
    setInterval(async () => {
      try {
        const health = await this.performHealthCheck();
        
        // Publish health update
        await this.redis.publish('system:health', JSON.stringify(health));
        
        // Alert on unhealthy status
        if (health.overall === 'unhealthy') {
          await this.sendHealthAlert(health);
        }
      } catch (error) {
        console.error('Health check failed:', error);
      }
    }, 60000); // Every minute
  }

  private async sendHealthAlert(health: SystemHealth): Promise<void> {
    const unhealthyChecks = health.checks.filter(c => c.status === 'unhealthy');
    
    const alertMessage = `System health alert: ${unhealthyChecks.length} components unhealthy - ${
      unhealthyChecks.map(c => c.name).join(', ')
    }`;

    // Send to admin notification queue
    const jobQueue = new JobQueue(process.env.REDIS_URL!);
    await jobQueue.addJob(JobType.SEND_NOTIFICATION, {
      userId: 'admin',
      type: 'system_alert',
      title: 'System Health Alert',
      message: alertMessage,
      channels: ['email', 'push'],
      priority: 'urgent',
      metadata: { healthCheck: health }
    });
  }
}
```

This comprehensive background processing architecture provides scalable job queues, intelligent worker management, real-time progress tracking, and robust monitoring. The system is designed to handle high throughput while maintaining reliability and providing excellent user experience through real-time updates.
