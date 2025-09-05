// Service Worker Types for Background Download Manager

export interface ServiceWorkerMessage {
  type: string;
  data?: any;
  payload?: any;
}

export interface DownloadTask {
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

export interface QueueState {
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

export interface ServiceWorkerEvents {
  'START_QUEUE': { queueId: string };
  'PAUSE_QUEUE': { queueId: string };
  'STOP_QUEUE': { queueId: string };
  'ADD_TASK': { queueId: string; task: DownloadTask };
  'UPDATE_TASK': { taskId: string; updates: Partial<DownloadTask> };
  'REMOVE_TASK': { taskId: string };
  'UPDATE_SETTINGS': { queueId: string; settings: Partial<QueueState['settings']> };
  'GET_STATUS': void;
  'CONNECT_REALTIME': { userId: string; token: string };
  'DISCONNECT_REALTIME': void;
}

export interface ServiceWorkerResponses {
  'QUEUE_STARTED': { queueId: string };
  'QUEUE_PAUSED': { queueId: string };
  'QUEUE_STOPPED': { queueId: string };
  'TASK_STARTED': { queueId: string; taskId: string; task: DownloadTask };
  'TASK_COMPLETED': { queueId: string; taskId: string; task: DownloadTask; result: any };
  'TASK_FAILED': { queueId: string; taskId: string; task: DownloadTask; error: string };
  'TASK_PAUSED': { queueId: string; taskId: string; task: DownloadTask };
  'TASK_ADDED': { queueId: string; task: DownloadTask };
  'TASK_UPDATED': { queueId: string; taskId: string; updates: Partial<DownloadTask> };
  'TASK_REMOVED': { queueId: string; taskId: string };
  'SETTINGS_UPDATED': { queueId: string; settings: Partial<QueueState['settings']> };
  'STATUS_UPDATE': {
    queues: Array<{
      id: string;
      status: string;
      taskCount: number;
      activeTasks: number;
      pendingTasks: number;
      completedTasks: number;
      failedTasks: number;
    }>;
    activeTasks: number;
    timestamp: string;
  };
  'REALTIME_CONNECTED': { userId: string };
  'REALTIME_DISCONNECTED': { userId: string };
  'REALTIME_UPDATE': any;
}

export interface DownloadResult {
  success: boolean;
  downloadUrl?: string;
  filename?: string;
  size?: number;
  error?: string;
}

export interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: any;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

// Service worker types for web workers context
declare global {
  // Service worker global scope for worker context
  interface ServiceWorkerGlobalScope extends DedicatedWorkerGlobalScope {
    clients: Clients;
    registration: ServiceWorkerRegistration;
    skipWaiting(): Promise<void>;
    addEventListener(type: 'install', listener: (event: ExtendableEvent) => void): void;
    addEventListener(type: 'activate', listener: (event: ExtendableEvent) => void): void;
    addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void;
    addEventListener(type: 'sync', listener: (event: SyncEvent) => void): void;
    addEventListener(type: 'push', listener: (event: PushEvent) => void): void;
    addEventListener(type: 'notificationclick', listener: (event: NotificationEvent) => void): void;
    addEventListener(type: 'message', listener: (event: MessageEvent<ServiceWorkerMessage>) => void): void;
  }

  interface ExtendableEvent extends Event {
    waitUntil(promise: Promise<any>): void;
  }

  interface FetchEvent extends ExtendableEvent {
    request: Request;
    respondWith(response: Response | Promise<Response>): void;
  }

  interface SyncEvent extends ExtendableEvent {
    tag: string;
  }

  interface PushEvent extends ExtendableEvent {
    data: PushMessageData | null;
  }

  interface PushMessageData {
    json(): any;
    text(): string;
    arrayBuffer(): ArrayBuffer;
    blob(): Blob;
  }

  interface NotificationEvent extends ExtendableEvent {
    notification: Notification;
    action: string;
  }

  interface Clients {
    matchAll(options?: { includeUncontrolled?: boolean; type?: 'window' | 'worker' | 'sharedworker' | 'all' }): Promise<Client[]>;
    openWindow(url: string): Promise<WindowClient>;
    claim(): Promise<void>;
  }

  interface Client {
    postMessage(message: ServiceWorkerMessage): void;
  }

  interface WindowClient extends Client {
    focus(): Promise<WindowClient>;
    navigate(url: string): Promise<WindowClient>;
  }

  // Service Worker specific globals (only in worker context)
  namespace ServiceWorkerGlobalScope {
    var self: ServiceWorkerGlobalScope;
  }
}

export {};
