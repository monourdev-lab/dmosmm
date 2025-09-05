import { ServiceWorkerMessage, ServiceWorkerEvents, ServiceWorkerResponses } from '@/types/serviceWorker';

/**
 * Service Worker Utility Class
 * Provides a clean interface for communicating with the background download service worker
 */
export class ServiceWorkerManager {
  private registration: ServiceWorkerRegistration | null = null;
  private worker: ServiceWorker | null = null;
  private messageHandlers: Map<string, (data: any) => void> = new Map();

  constructor() {
    this.setupMessageListener();
  }

  /**
   * Register and initialize the service worker
   */
  async initialize(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker not supported in this browser');
      return false;
    }

    try {
      // Register the service worker
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('Service Worker registered successfully:', this.registration);

      // Wait for the service worker to be ready
      await navigator.serviceWorker.ready;

      // Get the active service worker
      this.worker = this.registration.active || this.registration.waiting || this.registration.installing;

      if (!this.worker) {
        console.error('No active service worker found');
        return false;
      }

      // Handle service worker updates
      this.registration.addEventListener('updatefound', () => {
        console.log('Service Worker update found');
        const newWorker = this.registration!.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'activated') {
              console.log('Service Worker updated and activated');
              this.worker = newWorker;
            }
          });
        }
      });

      return true;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return false;
    }
  }

  /**
   * Send a message to the service worker
   */
  sendMessage<T extends keyof ServiceWorkerEvents>(
    type: T,
    data: ServiceWorkerEvents[T]
  ): void {
    if (!this.worker) {
      console.error('Service Worker not initialized');
      return;
    }

    const message: ServiceWorkerMessage = { type, data };
    this.worker.postMessage(message);
  }

  /**
   * Listen for messages from the service worker
   */
  onMessage<T extends keyof ServiceWorkerResponses>(
    type: T,
    handler: (data: ServiceWorkerResponses[T]) => void
  ): () => void {
    this.messageHandlers.set(type, handler);

    // Return unsubscribe function
    return () => {
      this.messageHandlers.delete(type);
    };
  }

  /**
   * Setup message listener for service worker messages
   */
  private setupMessageListener(): void {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        const { type, data } = event.data;
        const handler = this.messageHandlers.get(type);
        if (handler) {
          handler(data);
        }
      });
    }
  }

  /**
   * Check if service worker is active and ready
   */
  isReady(): boolean {
    return !!(this.registration && this.worker);
  }

  /**
   * Get service worker registration
   */
  getRegistration(): ServiceWorkerRegistration | null {
    return this.registration;
  }

  /**
   * Unregister the service worker
   */
  async unregister(): Promise<boolean> {
    if (this.registration) {
      try {
        const success = await this.registration.unregister();
        if (success) {
          this.registration = null;
          this.worker = null;
          this.messageHandlers.clear();
        }
        return success;
      } catch (error) {
        console.error('Failed to unregister service worker:', error);
        return false;
      }
    }
    return true;
  }

  /**
   * Request notification permission
   */
  async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('Notifications not supported in this browser');
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  /**
   * Check if notifications are enabled
   */
  areNotificationsEnabled(): boolean {
    return 'Notification' in window && Notification.permission === 'granted';
  }
}

// Create a singleton instance
export const serviceWorkerManager = new ServiceWorkerManager();

/**
 * React hook for using the service worker manager
 */
export function useServiceWorker() {
  return serviceWorkerManager;
}

/**
 * Utility functions for service worker operations
 */
export const ServiceWorkerUtils = {
  /**
   * Start a download queue
   */
  startQueue(queueId: string): void {
    serviceWorkerManager.sendMessage('START_QUEUE', { queueId });
  },

  /**
   * Pause a download queue
   */
  pauseQueue(queueId: string): void {
    serviceWorkerManager.sendMessage('PAUSE_QUEUE', { queueId });
  },

  /**
   * Stop a download queue
   */
  stopQueue(queueId: string): void {
    serviceWorkerManager.sendMessage('STOP_QUEUE', { queueId });
  },

  /**
   * Add a task to the queue
   */
  addTask(queueId: string, task: any): void {
    serviceWorkerManager.sendMessage('ADD_TASK', { queueId, task });
  },

  /**
   * Update a task
   */
  updateTask(taskId: string, updates: any): void {
    serviceWorkerManager.sendMessage('UPDATE_TASK', { taskId, updates });
  },

  /**
   * Remove a task
   */
  removeTask(taskId: string): void {
    serviceWorkerManager.sendMessage('REMOVE_TASK', { taskId });
  },

  /**
   * Get queue status
   */
  getStatus(): void {
    serviceWorkerManager.sendMessage('GET_STATUS', undefined);
  },

  /**
   * Connect to realtime updates
   */
  connectRealtime(userId: string, token: string): void {
    serviceWorkerManager.sendMessage('CONNECT_REALTIME', { userId, token });
  },

  /**
   * Disconnect from realtime updates
   */
  disconnectRealtime(): void {
    serviceWorkerManager.sendMessage('DISCONNECT_REALTIME', undefined);
  }
};

export default serviceWorkerManager;
