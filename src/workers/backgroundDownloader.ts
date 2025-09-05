// Background Download Service Worker
// This service worker handles downloads in the background even when the user navigates away

declare const self: ServiceWorkerGlobalScope;

interface DownloadTask {
  id: string;
  queueId: string;
  url: string;
  provider: string;
  imageId?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'paused';
  progress: number;
  startedAt?: Date;
  retryCount: number;
  maxRetries: number;
  metadata?: any;
}

interface QueueState {
  id: string;
  status: 'active' | 'paused' | 'stopped';
  settings: {
    maxConcurrent: number;
    autoRetry: boolean;
    retryDelay: number;
    pauseOnError: boolean;
  };
  tasks: DownloadTask[];
}

class BackgroundDownloadManager {
  private queues: Map<string, QueueState> = new Map();
  private activeTasks: Map<string, AbortController> = new Map();
  private retryTimeouts: Map<string, NodeJS.Timeout> = new Map();
  private eventSource: EventSource | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor() {
    this.setupEventListeners();
    this.startHeartbeat();
  }

  private setupEventListeners() {
    // Listen for messages from main thread
    self.addEventListener('message', (event) => {
      const { type, data } = event.data;

      switch (type) {
        case 'START_QUEUE':
          this.startQueue(data.queueId);
          break;
        case 'PAUSE_QUEUE':
          this.pauseQueue(data.queueId);
          break;
        case 'STOP_QUEUE':
          this.stopQueue(data.queueId);
          break;
        case 'ADD_TASK':
          this.addTask(data.queueId, data.task);
          break;
        case 'UPDATE_TASK':
          this.updateTask(data.taskId, data.updates);
          break;
        case 'REMOVE_TASK':
          this.removeTask(data.taskId);
          break;
        case 'UPDATE_SETTINGS':
          this.updateQueueSettings(data.queueId, data.settings);
          break;
        case 'GET_STATUS':
          this.sendStatus();
          break;
        case 'CONNECT_REALTIME':
          this.connectRealtime(data.userId, data.token);
          break;
        case 'DISCONNECT_REALTIME':
          this.disconnectRealtime();
          break;
      }
    });

    // Handle fetch events for API calls
    self.addEventListener('fetch', (event) => {
      if (event.request.url.includes('/api/download') && event.request.method === 'POST') {
        event.respondWith(this.handleDownloadRequest(event.request));
      }
    });

    // Handle background sync
    self.addEventListener('sync', (event) => {
      if (event.tag === 'background-download') {
        event.waitUntil(this.syncDownloads());
      }
    });

    // Handle push notifications
    self.addEventListener('push', (event) => {
      if (event.data) {
        const data = event.data.json();
        if (data.type === 'download_complete' || data.type === 'download_failed') {
          event.waitUntil(this.handleDownloadNotification(data));
        }
      }
    });
  }

  private async startQueue(queueId: string) {
    const queue = this.queues.get(queueId);
    if (!queue) return;

    queue.status = 'active';
    this.queues.set(queueId, queue);

    // Start processing pending tasks
    const pendingTasks = queue.tasks.filter(task => task.status === 'pending');
    const concurrentSlots = Math.min(pendingTasks.length, queue.settings.maxConcurrent);

    for (let i = 0; i < concurrentSlots; i++) {
      if (pendingTasks[i]) {
        this.processTask(queueId, pendingTasks[i].id);
      }
    }

    this.notifyMainThread('QUEUE_STARTED', { queueId });
  }

  private async pauseQueue(queueId: string) {
    const queue = this.queues.get(queueId);
    if (!queue) return;

    queue.status = 'paused';
    
    // Pause all active tasks
    queue.tasks.forEach(task => {
      if (task.status === 'processing') {
        this.pauseTask(task.id);
      }
    });

    this.queues.set(queueId, queue);
    this.notifyMainThread('QUEUE_PAUSED', { queueId });
  }

  private async stopQueue(queueId: string) {
    const queue = this.queues.get(queueId);
    if (!queue) return;

    queue.status = 'stopped';
    
    // Cancel all active tasks
    queue.tasks.forEach(task => {
      if (task.status === 'processing') {
        this.cancelTask(task.id);
      }
    });

    this.queues.set(queueId, queue);
    this.notifyMainThread('QUEUE_STOPPED', { queueId });
  }

  private async processTask(queueId: string, taskId: string) {
    const queue = this.queues.get(queueId);
    if (!queue || queue.status !== 'active') return;

    const task = queue.tasks.find(t => t.id === taskId);
    if (!task || task.status !== 'pending') return;

    // Update task status
    task.status = 'processing';
    task.startedAt = new Date();
    task.progress = 0;

    const abortController = new AbortController();
    this.activeTasks.set(taskId, abortController);

    try {
      // Notify start
      this.notifyMainThread('TASK_STARTED', { queueId, taskId, task });

      // Process the download
      const result = await this.downloadFile(task, abortController.signal);

      if (result.success) {
        task.status = 'completed';
        task.progress = 100;
        
        // Send notification
        await this.sendNotification({
          title: 'تم التحميل بنجاح',
          body: `تم تحميل الملف من ${task.provider}`,
          icon: '/icons/download-success.png',
          data: { taskId, queueId, downloadUrl: result.downloadUrl }
        });

        this.notifyMainThread('TASK_COMPLETED', { queueId, taskId, task, result });
      } else {
        throw new Error(result.error || 'Download failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Handle retry logic
      if (queue.settings.autoRetry && task.retryCount < task.maxRetries) {
        task.retryCount++;
        task.status = 'pending';
        
        // Calculate retry delay
        const delay = this.calculateRetryDelay(task.retryCount, queue.settings.retryDelay);
        
        // Schedule retry
        const timeoutId = setTimeout(() => {
          this.retryTimeouts.delete(taskId);
          this.processTask(queueId, taskId);
        }, delay * 1000);
        
        this.retryTimeouts.set(taskId, timeoutId);
        
        this.notifyMainThread('TASK_RETRY_SCHEDULED', { 
          queueId, 
          taskId, 
          task, 
          retryIn: delay,
          error: errorMessage 
        });
      } else {
        task.status = 'failed';
        task.metadata = { ...task.metadata, error: errorMessage };
        
        // Send failure notification
        await this.sendNotification({
          title: 'فشل التحميل',
          body: `فشل تحميل الملف من ${task.provider}: ${errorMessage}`,
          icon: '/icons/download-failed.png',
          data: { taskId, queueId, error: errorMessage }
        });

        this.notifyMainThread('TASK_FAILED', { queueId, taskId, task, error: errorMessage });

        // Pause queue on error if configured
        if (queue.settings.pauseOnError) {
          this.pauseQueue(queueId);
        }
      }
    } finally {
      this.activeTasks.delete(taskId);
    }

    // Start next pending task if queue is still active
    if (queue.status === 'active') {
      const nextTask = queue.tasks.find(t => t.status === 'pending');
      if (nextTask && this.activeTasks.size < queue.settings.maxConcurrent) {
        this.processTask(queueId, nextTask.id);
      }
    }
  }

  private async downloadFile(
    task: DownloadTask,
    signal: AbortSignal
  ): Promise<{ success: boolean; downloadUrl?: string; error?: string }> {
    try {
      // Make API call to download endpoint
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: task.url,
          source: task.provider,
          imageId: task.imageId
        }),
        signal
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Download API returned error');
      }

      return {
        success: true,
        downloadUrl: data.data.downloadUrl
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return { success: false, error: 'Download cancelled' };
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private calculateRetryDelay(attempt: number, baseDelay: number): number {
    // Exponential backoff: 1s → 2s → 4s → 8s → 16s
    return Math.min(baseDelay * Math.pow(2, attempt - 1), 300); // Max 5 minutes
  }

  private pauseTask(taskId: string) {
    const controller = this.activeTasks.get(taskId);
    if (controller) {
      controller.abort();
      this.activeTasks.delete(taskId);
    }

    // Clear retry timeout if exists
    const timeoutId = this.retryTimeouts.get(taskId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.retryTimeouts.delete(taskId);
    }

    // Find and update task status
    for (const queue of this.queues.values()) {
      const task = queue.tasks.find(t => t.id === taskId);
      if (task && task.status === 'processing') {
        task.status = 'paused';
        break;
      }
    }
  }

  private cancelTask(taskId: string) {
    this.pauseTask(taskId);
    
    // Find and remove task
    for (const queue of this.queues.values()) {
      const taskIndex = queue.tasks.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        queue.tasks.splice(taskIndex, 1);
        break;
      }
    }
  }

  private addTask(queueId: string, task: DownloadTask) {
    let queue = this.queues.get(queueId);
    if (!queue) {
      // Create new queue
      queue = {
        id: queueId,
        status: 'active',
        settings: {
          maxConcurrent: 3,
          autoRetry: true,
          retryDelay: 2,
          pauseOnError: false
        },
        tasks: []
      };
    }

    queue.tasks.push(task);
    this.queues.set(queueId, queue);

    // Start processing if queue is active and has capacity
    if (queue.status === 'active' && this.activeTasks.size < queue.settings.maxConcurrent) {
      this.processTask(queueId, task.id);
    }
  }

  private updateTask(taskId: string, updates: Partial<DownloadTask>) {
    for (const queue of this.queues.values()) {
      const task = queue.tasks.find(t => t.id === taskId);
      if (task) {
        Object.assign(task, updates);
        break;
      }
    }
  }

  private removeTask(taskId: string) {
    this.cancelTask(taskId);
  }

  private updateQueueSettings(queueId: string, settings: Partial<QueueState['settings']>) {
    const queue = this.queues.get(queueId);
    if (queue) {
      queue.settings = { ...queue.settings, ...settings };
      this.queues.set(queueId, queue);
    }
  }

  private notifyMainThread(type: string, data: any) {
    // Send message to all clients
    self.clients.matchAll().then(clients => {
      clients.forEach(client => {
        client.postMessage({ type, data });
      });
    });
  }

  private sendStatus() {
    const status = {
      queues: Array.from(this.queues.entries()).map(([id, queue]) => ({
        id,
        status: queue.status,
        totalTasks: queue.tasks.length,
        pendingTasks: queue.tasks.filter(t => t.status === 'pending').length,
        processingTasks: queue.tasks.filter(t => t.status === 'processing').length,
        completedTasks: queue.tasks.filter(t => t.status === 'completed').length,
        failedTasks: queue.tasks.filter(t => t.status === 'failed').length
      })),
      activeTasks: this.activeTasks.size,
      pendingRetries: this.retryTimeouts.size
    };

    this.notifyMainThread('STATUS_UPDATE', status);
  }

  private async sendNotification(notification: {
    title: string;
    body: string;
    icon?: string;
    data?: any;
  }) {
    try {
      await self.registration.showNotification(notification.title, {
        body: notification.body,
        icon: notification.icon || '/icons/download-default.png',
        badge: '/icons/badge.png',
        data: notification.data,
        requireInteraction: false,
        silent: false
      } as any);
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  private connectRealtime(userId: string, token: string) {
    if (this.eventSource) {
      this.eventSource.close();
    }

    this.eventSource = new EventSource(
      `/api/realtime/progress?userId=${userId}&token=${token}`
    );

    this.eventSource.onopen = () => {
      console.log('Background: Real-time connection established');
      this.reconnectAttempts = 0;
      this.notifyMainThread('REALTIME_CONNECTED', {});
    };

    this.eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleRealtimeUpdate(data);
      } catch (error) {
        console.error('Failed to parse real-time data:', error);
      }
    };

    this.eventSource.onerror = () => {
      console.error('Background: Real-time connection error');
      this.notifyMainThread('REALTIME_DISCONNECTED', {});
      
      // Attempt to reconnect with exponential backoff
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        const delay = Math.pow(2, this.reconnectAttempts) * 1000;
        this.reconnectAttempts++;
        
        setTimeout(() => {
          this.connectRealtime(userId, token);
        }, delay);
      }
    };
  }

  private disconnectRealtime() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.notifyMainThread('REALTIME_DISCONNECTED', {});
  }

  private handleRealtimeUpdate(data: any) {
    switch (data.type) {
      case 'queue_status_changed':
        this.updateQueueFromRealtime(data.queueId, data.status);
        break;
      case 'task_progress_updated':
        this.updateTaskProgress(data.taskId, data.progress);
        break;
      case 'task_completed':
        this.handleTaskCompletion(data.taskId, data.result);
        break;
      case 'task_failed':
        this.handleTaskFailure(data.taskId, data.error);
        break;
    }
    
    // Forward to main thread
    this.notifyMainThread('REALTIME_UPDATE', data);
  }

  private updateQueueFromRealtime(queueId: string, status: string) {
    const queue = this.queues.get(queueId);
    if (queue) {
      queue.status = status as QueueState['status'];
      this.queues.set(queueId, queue);
    }
  }

  private updateTaskProgress(taskId: string, progress: number) {
    for (const queue of this.queues.values()) {
      const task = queue.tasks.find(t => t.id === taskId);
      if (task) {
        task.progress = progress;
        this.notifyMainThread('TASK_PROGRESS', { taskId, progress });
        break;
      }
    }
  }

  private handleTaskCompletion(taskId: string, result: any) {
    for (const queue of this.queues.values()) {
      const task = queue.tasks.find(t => t.id === taskId);
      if (task) {
        task.status = 'completed';
        task.progress = 100;
        task.metadata = { ...task.metadata, result };
        this.activeTasks.delete(taskId);
        
        // Start next task if available
        if (queue.status === 'active') {
          const nextTask = queue.tasks.find(t => t.status === 'pending');
          if (nextTask && this.activeTasks.size < queue.settings.maxConcurrent) {
            this.processTask(queue.id, nextTask.id);
          }
        }
        break;
      }
    }
  }

  private handleTaskFailure(taskId: string, error: string) {
    for (const queue of this.queues.values()) {
      const task = queue.tasks.find(t => t.id === taskId);
      if (task) {
        // Handle retry or mark as failed
        if (queue.settings.autoRetry && task.retryCount < task.maxRetries) {
          task.retryCount++;
          task.status = 'pending';
          
          const delay = this.calculateRetryDelay(task.retryCount, queue.settings.retryDelay);
          
          const timeoutId = setTimeout(() => {
            this.retryTimeouts.delete(taskId);
            this.processTask(queue.id, taskId);
          }, delay * 1000) as any;
          
          this.retryTimeouts.set(taskId, timeoutId);
        } else {
          task.status = 'failed';
          task.metadata = { ...task.metadata, error };
          this.activeTasks.delete(taskId);
        }
        break;
      }
    }
  }

  private async syncDownloads() {
    console.log('Background: Syncing downloads');
    
    // Sync queue states with server
    for (const [queueId, queue] of this.queues.entries()) {
      try {
        const response = await fetch(`/api/queue/manage?id=${queueId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${await this.getStoredToken()}`
          }
        });

        if (response.ok) {
          const serverQueue = await response.json();
          
          // Update local queue with server state
          queue.tasks.forEach(localTask => {
            const serverTask = serverQueue.data.items.find((t: any) => t.id === localTask.id);
            if (serverTask && serverTask.status !== localTask.status) {
              localTask.status = serverTask.status;
              localTask.progress = serverTask.progress || 0;
            }
          });
        }
      } catch (error) {
        console.error(`Failed to sync queue ${queueId}:`, error);
      }
    }
  }

  private async getStoredToken(): Promise<string> {
    // Get auth token from IndexedDB or localStorage
    return new Promise((resolve) => {
      // This would retrieve the stored auth token
      // For now, return empty string
      resolve('');
    });
  }

  private startHeartbeat() {
    // Send periodic status updates
    setInterval(() => {
      this.sendStatus();
    }, 30000); // Every 30 seconds
  }

  private async handleDownloadNotification(data: any): Promise<void> {
    try {
      if (data.type === 'download_complete') {
        // Handle successful download notification
        await this.sendNotification({
          title: 'تم التحميل بنجاح',
          body: data.message || 'تم تحميل الملف بنجاح',
          icon: '/icons/download-success.png',
          data: data
        });
      } else if (data.type === 'download_failed') {
        // Handle failed download notification
        await this.sendNotification({
          title: 'فشل التحميل',
          body: data.message || 'فشل في تحميل الملف',
          icon: '/icons/download-failed.png',
          data: data
        });
      }

      // Notify main thread about the notification
      this.notifyMainThread('PUSH_NOTIFICATION_HANDLED', {
        type: data.type,
        taskId: data.taskId,
        queueId: data.queueId
      });
    } catch (error) {
      console.error('Error handling download notification:', error);
    }
  }

  private async handleDownloadRequest(request: Request): Promise<Response> {
    try {
      // Parse the download request
      const body = await request.json();
      
      // Add to background queue for processing
      const taskId = this.generateTaskId();
      const task: DownloadTask = {
        id: taskId,
        queueId: 'background-queue',
        url: body.url,
        provider: body.source,
        imageId: body.imageId,
        priority: 'normal',
        status: 'pending',
        progress: 0,
        retryCount: 0,
        maxRetries: 3
      };

      this.addTask('background-queue', task);

      // Return immediate response
      return new Response(JSON.stringify({
        success: true,
        data: {
          taskId,
          message: 'تم إضافة التحميل إلى الطابور الخلفي'
        }
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Failed to process background download'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Initialize the background download manager
const backgroundManager = new BackgroundDownloadManager();

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'view') {
    // Open the downloads page
    event.waitUntil(
      self.clients.openWindow('/dashboard/downloads')
    );
  }
});

// Handle installation
self.addEventListener('install', (event) => {
  console.log('Background downloader service worker installed');
  self.skipWaiting();
});

// Handle activation
self.addEventListener('activate', (event) => {
  console.log('Background downloader service worker activated');
  event.waitUntil(self.clients.claim());
});

// Export for TypeScript
export default backgroundManager;
