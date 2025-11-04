// Background Download Service Worker
// This service worker handles downloads in the background even when the user navigates away

const CACHE_NAME = 'dmosmm-downloads-v1';
const API_CACHE = 'dmosmm-api-v1';

class BackgroundDownloadManager {
  constructor() {
    this.queues = new Map();
    this.activeTasks = new Map();
    this.retryTimeouts = new Map();
    this.eventSource = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    
    this.setupEventListeners();
    this.startHeartbeat();
  }

  setupEventListeners() {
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
      // Only intercept download requests that are specifically marked for background processing
      if (event.request.url.includes('/api/download') && 
          event.request.method === 'POST' && 
          event.request.headers.get('X-Background-Download') === 'true') {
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

  async startQueue(queueId) {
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

  async pauseQueue(queueId) {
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

  async stopQueue(queueId) {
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

  async processTask(queueId, taskId) {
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
      if (error.name === 'AbortError') {
        task.status = 'paused';
        this.notifyMainThread('TASK_PAUSED', { queueId, taskId, task });
      } else {
        task.status = 'failed';
        task.error = error.message;
        task.retryCount++;

        // Auto retry if enabled and within limits
        if (queue.settings.autoRetry && task.retryCount < task.maxRetries) {
          setTimeout(() => {
            task.status = 'pending';
            this.processTask(queueId, taskId);
          }, queue.settings.retryDelay);
        } else {
          // Send failure notification
          await this.sendNotification({
            title: 'فشل في التحميل',
            body: `فشل تحميل الملف من ${task.provider}: ${error.message}`,
            icon: '/icons/download-error.png',
            data: { taskId, queueId }
          });
        }

        this.notifyMainThread('TASK_FAILED', { queueId, taskId, task, error: error.message });
      }
    } finally {
      this.activeTasks.delete(taskId);
      
      // Start next pending task if queue is still active
      if (queue.status === 'active') {
        const nextPending = queue.tasks.find(t => t.status === 'pending');
        if (nextPending) {
          this.processTask(queueId, nextPending.id);
        }
      }
    }
  }

  async downloadFile(task, signal) {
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
          imageId: task.imageId,
          queueId: task.queueId,
          taskId: task.id
        }),
        signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        return {
          success: true,
          downloadUrl: result.data.downloadUrl,
          filename: result.data.filename,
          size: result.data.size
        };
      } else {
        throw new Error(result.error || 'Download failed');
      }
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  pauseTask(taskId) {
    const controller = this.activeTasks.get(taskId);
    if (controller) {
      controller.abort();
    }
  }

  cancelTask(taskId) {
    const controller = this.activeTasks.get(taskId);
    if (controller) {
      controller.abort();
    }
    
    // Clear any retry timeouts
    const timeout = this.retryTimeouts.get(taskId);
    if (timeout) {
      clearTimeout(timeout);
      this.retryTimeouts.delete(taskId);
    }
  }

  addTask(queueId, task) {
    let queue = this.queues.get(queueId);
    if (!queue) {
      // Create default queue
      queue = {
        id: queueId,
        status: 'active',
        settings: {
          maxConcurrent: 3,
          autoRetry: true,
          retryDelay: 5000,
          pauseOnError: false
        },
        tasks: []
      };
      this.queues.set(queueId, queue);
    }

    queue.tasks.push({
      ...task,
      retryCount: task.retryCount || 0,
      maxRetries: task.maxRetries || 3
    });

    // Start processing if queue is active and we have available slots
    if (queue.status === 'active') {
      const activeTasks = queue.tasks.filter(t => t.status === 'processing').length;
      if (activeTasks < queue.settings.maxConcurrent) {
        this.processTask(queueId, task.id);
      }
    }

    this.notifyMainThread('TASK_ADDED', { queueId, task });
  }

  updateTask(taskId, updates) {
    for (const [queueId, queue] of this.queues) {
      const taskIndex = queue.tasks.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        Object.assign(queue.tasks[taskIndex], updates);
        this.notifyMainThread('TASK_UPDATED', { queueId, taskId, updates });
        break;
      }
    }
  }

  removeTask(taskId) {
    for (const [queueId, queue] of this.queues) {
      const taskIndex = queue.tasks.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        // Cancel if active
        if (queue.tasks[taskIndex].status === 'processing') {
          this.cancelTask(taskId);
        }
        
        queue.tasks.splice(taskIndex, 1);
        this.notifyMainThread('TASK_REMOVED', { queueId, taskId });
        break;
      }
    }
  }

  updateQueueSettings(queueId, settings) {
    const queue = this.queues.get(queueId);
    if (queue) {
      Object.assign(queue.settings, settings);
      this.notifyMainThread('SETTINGS_UPDATED', { queueId, settings });
    }
  }

  async sendNotification(options) {
    if ('Notification' in self && Notification.permission === 'granted') {
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon,
        badge: '/icons/badge.png',
        data: options.data,
        actions: [
          { action: 'view', title: 'عرض', icon: '/icons/view.png' },
          { action: 'dismiss', title: 'إغلاق', icon: '/icons/dismiss.png' }
        ]
      });

      return notification;
    }
  }

  notifyMainThread(type, data) {
    self.clients.matchAll().then(clients => {
      clients.forEach(client => {
        client.postMessage({ type, data });
      });
    });
  }

  sendStatus() {
    const status = {
      queues: Array.from(this.queues.entries()).map(([id, queue]) => ({
        id,
        status: queue.status,
        taskCount: queue.tasks.length,
        activeTasks: queue.tasks.filter(t => t.status === 'processing').length,
        pendingTasks: queue.tasks.filter(t => t.status === 'pending').length,
        completedTasks: queue.tasks.filter(t => t.status === 'completed').length,
        failedTasks: queue.tasks.filter(t => t.status === 'failed').length
      })),
      activeTasks: this.activeTasks.size,
      timestamp: new Date().toISOString()
    };

    this.notifyMainThread('STATUS_UPDATE', status);
  }

  connectRealtime(userId, token) {
    this.disconnectRealtime();

    try {
      this.eventSource = new EventSource(`/api/queue/stream?userId=${userId}&token=${token}`);
      
      this.eventSource.onopen = () => {
        this.reconnectAttempts = 0;
        this.notifyMainThread('REALTIME_CONNECTED', { userId });
      };
      
      this.eventSource.onerror = () => {
        this.notifyMainThread('REALTIME_DISCONNECTED', { userId });
        
        // Auto-reconnect with exponential backoff
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          const delay = Math.pow(2, this.reconnectAttempts) * 1000;
          setTimeout(() => {
            this.reconnectAttempts++;
            this.connectRealtime(userId, token);
          }, delay);
        }
      };
      
      this.eventSource.addEventListener('queue-update', (event) => {
        const data = JSON.parse(event.data);
        this.handleRealtimeUpdate(data);
      });

    } catch (error) {
      console.error('Failed to connect realtime:', error);
    }
  }

  disconnectRealtime() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  handleRealtimeUpdate(data) {
    // Handle real-time updates from server
    this.notifyMainThread('REALTIME_UPDATE', data);
  }

  async syncDownloads() {
    // Sync download queues with server
    for (const [queueId, queue] of this.queues) {
      try {
        const response = await fetch(`/api/queue/${queueId}/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tasks: queue.tasks,
            status: queue.status
          })
        });

        if (response.ok) {
          const serverQueue = await response.json();
          
          // Update local queue with server state
          queue.tasks.forEach(localTask => {
            const serverTask = serverQueue.data.items.find(t => t.id === localTask.id);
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

  startHeartbeat() {
    // Send periodic status updates
    setInterval(() => {
      this.sendStatus();
    }, 30000); // Every 30 seconds
  }

  async handleDownloadRequest(request) {
    try {
      // Parse the download request
      const body = await request.json();
      
      // Add to background queue for processing
      const taskId = this.generateTaskId();
      const task = {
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

  async handleDownloadNotification(data) {
    await this.sendNotification({
      title: data.type === 'download_complete' ? 'تم التحميل' : 'فشل التحميل',
      body: data.message,
      icon: data.type === 'download_complete' ? '/icons/download-success.png' : '/icons/download-error.png',
      data: data
    });
  }

  generateTaskId() {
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
