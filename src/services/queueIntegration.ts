/**
 * Queue Integration Service
 * Connects frontend queue components with backend APIs, handles real-time updates,
 * and manages data synchronization for the advanced queue management system.
 */

import { QueueItem, QueueTemplate, QueueSettings, QueueMetrics } from '@/contexts/QueueContext';

// API Response Types
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface QueueOperationResponse extends ApiResponse {
  affectedItems?: number;
  operations?: Array<{
    itemId: string;
    operation: string;
    success: boolean;
    error?: string;
  }>;
}

interface AIAnalysisResponse extends ApiResponse {
  analysis: {
    qualityScore: number;
    businessValue: number;
    technicalQuality: number;
    duplicateDetection: {
      isDuplicate: boolean;
      similarItems: string[];
      confidence: number;
    };
    autoTags: string[];
    subjects: string[];
    colors: string[];
    improvements: string[];
    warnings: string[];
  };
  processingTime: number;
  cost: number;
}

interface DownloadPreviewResponse extends ApiResponse {
  preview: {
    url: string;
    filename: string;
    filesize: number;
    mimetype: string;
    title?: string;
    description?: string;
    thumbnail?: string;
    metadata?: Record<string, any>;
  };
}

// WebSocket/SSE Event Types
interface RealtimeEvent {
  type: 'progress' | 'status' | 'metrics' | 'notification' | 'queue_update';
  itemId?: string;
  queueId?: string;
  data: any;
  timestamp: string;
}

// Queue Integration Service Class
export class QueueIntegrationService {
  private baseUrl: string;
  private apiKey?: string;
  private eventSource?: EventSource;
  private websocket?: WebSocket;
  private subscriptions: Map<string, Set<(event: RealtimeEvent) => void>>;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000;

  constructor(baseUrl: string = '', apiKey?: string) {
    this.baseUrl = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    this.apiKey = apiKey;
    this.subscriptions = new Map();
  }

  // Authentication and Setup
  setApiKey(apiKey: string) {
    this.apiKey = apiKey;
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    return headers;
  }

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  // Queue Management APIs
  async createQueue(items: Omit<QueueItem, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<ApiResponse<QueueItem[]>> {
    return this.request('/api/queue/create', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  }

  async getQueueItems(params?: {
    status?: string[];
    priority?: string[];
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<QueueItem>> {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach(v => searchParams.append(key, v));
        } else if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }

    return this.request(`/api/queue/items?${searchParams.toString()}`) as Promise<PaginatedResponse<QueueItem>>;
  }

  async updateQueueItem(id: string, updates: Partial<QueueItem>): Promise<ApiResponse<QueueItem>> {
    return this.request(`/api/queue/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteQueueItems(ids: string[]): Promise<QueueOperationResponse> {
    return this.request('/api/queue/items/batch', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }

  async bulkQueueOperation(
    ids: string[], 
    operation: 'start' | 'pause' | 'resume' | 'cancel' | 'retry' | 'reorder'
  ): Promise<QueueOperationResponse> {
    return this.request('/api/queue/operations/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, operation }),
    });
  }

  async reorderQueue(fromIndex: number, toIndex: number): Promise<ApiResponse> {
    return this.request('/api/queue/reorder', {
      method: 'POST',
      body: JSON.stringify({ fromIndex, toIndex }),
    });
  }

  async startQueue(): Promise<QueueOperationResponse> {
    return this.request('/api/queue/start', {
      method: 'POST',
    });
  }

  async pauseQueue(): Promise<QueueOperationResponse> {
    return this.request('/api/queue/pause', {
      method: 'POST',
    });
  }

  async stopQueue(): Promise<QueueOperationResponse> {
    return this.request('/api/queue/stop', {
      method: 'POST',
    });
  }

  async clearQueue(): Promise<QueueOperationResponse> {
    return this.request('/api/queue/clear', {
      method: 'POST',
    });
  }

  // Queue Templates APIs
  async getTemplates(): Promise<ApiResponse<QueueTemplate[]>> {
    return this.request('/api/queue/templates');
  }

  async createTemplate(template: Omit<QueueTemplate, 'id' | 'metadata'>): Promise<ApiResponse<QueueTemplate>> {
    return this.request('/api/queue/templates', {
      method: 'POST',
      body: JSON.stringify(template),
    });
  }

  async loadTemplate(templateId: string): Promise<ApiResponse<QueueItem[]>> {
    return this.request(`/api/queue/templates/${templateId}/load`, {
      method: 'POST',
    });
  }

  async deleteTemplate(templateId: string): Promise<ApiResponse> {
    return this.request(`/api/queue/templates/${templateId}`, {
      method: 'DELETE',
    });
  }

  // Queue Settings APIs
  async getSettings(): Promise<ApiResponse<QueueSettings>> {
    return this.request('/api/queue/settings');
  }

  async updateSettings(settings: Partial<QueueSettings>): Promise<ApiResponse<QueueSettings>> {
    return this.request('/api/queue/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
  }

  // Metrics and Analytics APIs
  async getMetrics(timeRange?: string): Promise<ApiResponse<QueueMetrics & {
    historical: Array<{
      timestamp: string;
      downloads: number;
      completed: number;
      failed: number;
      speed: number;
      cost: number;
    }>;
  }>> {
    const params = timeRange ? `?timeRange=${timeRange}` : '';
    return this.request(`/api/queue/metrics${params}`);
  }

  async getDetailedAnalytics(params?: {
    timeRange?: string;
    groupBy?: 'hour' | 'day' | 'week' | 'month';
    includeErrors?: boolean;
  }): Promise<ApiResponse<{
    performance: any[];
    errors: any[];
    insights: any[];
    recommendations: any[];
  }>> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }

    return this.request(`/api/queue/analytics?${searchParams.toString()}`);
  }

  // AI Analysis APIs
  async analyzeUrl(url: string): Promise<AIAnalysisResponse> {
    return this.request('/api/ai/analyze', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }) as Promise<AIAnalysisResponse>;
  }

  async batchAnalyze(urls: string[]): Promise<ApiResponse<AIAnalysisResponse[]>> {
    return this.request('/api/ai/analyze/batch', {
      method: 'POST',
      body: JSON.stringify({ urls }),
    });
  }

  async getAnalysisResults(itemId: string): Promise<AIAnalysisResponse> {
    return this.request(`/api/ai/analysis/${itemId}`) as Promise<AIAnalysisResponse>;
  }

  async provideFeedback(itemId: string, feedback: {
    qualityRating?: number;
    usefulness?: number;
    accuracy?: number;
    comments?: string;
  }): Promise<ApiResponse> {
    return this.request(`/api/ai/feedback/${itemId}`, {
      method: 'POST',
      body: JSON.stringify(feedback),
    });
  }

  // Download Preview APIs
  async previewUrl(url: string): Promise<DownloadPreviewResponse> {
    return this.request('/api/preview', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }) as Promise<DownloadPreviewResponse>;
  }

  async batchPreview(urls: string[]): Promise<ApiResponse<DownloadPreviewResponse[]>> {
    return this.request('/api/preview/batch', {
      method: 'POST',
      body: JSON.stringify({ urls }),
    });
  }

  // Notification APIs
  async getNotifications(params?: {
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<PaginatedResponse<any>> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }

    return this.request(`/api/notifications?${searchParams.toString()}`) as Promise<PaginatedResponse<any>>;
  }

  async markNotificationRead(notificationId: string): Promise<ApiResponse> {
    return this.request(`/api/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
  }

  async clearNotifications(notificationIds?: string[]): Promise<ApiResponse> {
    const body = notificationIds ? { ids: notificationIds } : {};
    return this.request('/api/notifications/clear', {
      method: 'DELETE',
      body: JSON.stringify(body),
    });
  }

  // Real-time Connection Management
  connectRealtime(onEvent?: (event: RealtimeEvent) => void): void {
    this.disconnectRealtime();
    
    // Try WebSocket first, fallback to SSE
    this.tryWebSocketConnection(onEvent) || this.trySSEConnection(onEvent);
  }

  private tryWebSocketConnection(onEvent?: (event: RealtimeEvent) => void): boolean {
    try {
      const wsUrl = `${this.baseUrl.replace('http', 'ws')}/api/queue/ws`;
      this.websocket = new WebSocket(wsUrl);

      this.websocket.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        
        // Send authentication if available
        if (this.apiKey) {
          this.websocket?.send(JSON.stringify({
            type: 'auth',
            token: this.apiKey,
          }));
        }
      };

      this.websocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as RealtimeEvent;
          this.handleRealtimeEvent(data);
          onEvent?.(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.websocket.onclose = () => {
        console.log('WebSocket disconnected');
        this.handleReconnect();
      };

      this.websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.websocket = undefined;
      };

      return true;
    } catch (error) {
      console.error('Failed to establish WebSocket connection:', error);
      return false;
    }
  }

  private trySSEConnection(onEvent?: (event: RealtimeEvent) => void): boolean {
    try {
      const sseUrl = `${this.baseUrl}/api/queue/stream`;
      this.eventSource = new EventSource(sseUrl);

      this.eventSource.onopen = () => {
        console.log('SSE connected');
        this.reconnectAttempts = 0;
      };

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as RealtimeEvent;
          this.handleRealtimeEvent(data);
          onEvent?.(data);
        } catch (error) {
          console.error('Failed to parse SSE message:', error);
        }
      };

      this.eventSource.onerror = () => {
        console.error('SSE connection error');
        this.handleReconnect();
      };

      // Listen for specific event types
      ['progress', 'status', 'metrics', 'notification', 'queue_update'].forEach(eventType => {
        this.eventSource?.addEventListener(eventType, (event) => {
          try {
            const data = JSON.parse((event as MessageEvent).data) as RealtimeEvent;
            this.handleRealtimeEvent(data);
            onEvent?.(data);
          } catch (error) {
            console.error(`Failed to parse ${eventType} event:`, error);
          }
        });
      });

      return true;
    } catch (error) {
      console.error('Failed to establish SSE connection:', error);
      return false;
    }
  }

  private handleRealtimeEvent(event: RealtimeEvent): void {
    // Notify all subscribers for this event type
    const subscribers = this.subscriptions.get(event.type);
    if (subscribers) {
      subscribers.forEach(callback => {
        try {
          callback(event);
        } catch (error) {
          console.error('Error in realtime event callback:', error);
        }
      });
    }

    // Notify global subscribers
    const globalSubscribers = this.subscriptions.get('*');
    if (globalSubscribers) {
      globalSubscribers.forEach(callback => {
        try {
          callback(event);
        } catch (error) {
          console.error('Error in global realtime event callback:', error);
        }
      });
    }
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connectRealtime();
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  disconnectRealtime(): void {
    if (this.websocket) {
      this.websocket.close();
      this.websocket = undefined;
    }

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = undefined;
    }
  }

  // Event Subscription Management
  subscribe(eventType: string, callback: (event: RealtimeEvent) => void): () => void {
    if (!this.subscriptions.has(eventType)) {
      this.subscriptions.set(eventType, new Set());
    }
    
    this.subscriptions.get(eventType)!.add(callback);

    // Return unsubscribe function
    return () => {
      const subscribers = this.subscriptions.get(eventType);
      if (subscribers) {
        subscribers.delete(callback);
        if (subscribers.size === 0) {
          this.subscriptions.delete(eventType);
        }
      }
    };
  }

  subscribeToProgress(callback: (event: RealtimeEvent) => void): () => void {
    return this.subscribe('progress', callback);
  }

  subscribeToStatus(callback: (event: RealtimeEvent) => void): () => void {
    return this.subscribe('status', callback);
  }

  subscribeToMetrics(callback: (event: RealtimeEvent) => void): () => void {
    return this.subscribe('metrics', callback);
  }

  subscribeToNotifications(callback: (event: RealtimeEvent) => void): () => void {
    return this.subscribe('notification', callback);
  }

  subscribeToAll(callback: (event: RealtimeEvent) => void): () => void {
    return this.subscribe('*', callback);
  }

  // Utility Methods
  async ping(): Promise<ApiResponse<{ timestamp: string; latency: number }>> {
    const startTime = Date.now();
    const response = await this.request('/api/ping');
    const latency = Date.now() - startTime;
    
    return {
      ...response,
      data: {
        timestamp: new Date().toISOString(),
        latency,
      },
    };
  }

  async getHealth(): Promise<ApiResponse<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    services: Record<string, boolean>;
    version: string;
  }>> {
    return this.request('/api/health');
  }

  // Cleanup
  destroy(): void {
    this.disconnectRealtime();
    this.subscriptions.clear();
  }
}

// Singleton instance
let queueIntegrationInstance: QueueIntegrationService | null = null;

export const getQueueIntegration = (baseUrl?: string, apiKey?: string): QueueIntegrationService => {
  if (!queueIntegrationInstance) {
    queueIntegrationInstance = new QueueIntegrationService(baseUrl, apiKey);
  }
  return queueIntegrationInstance;
};

// React Hook for Queue Integration
export const useQueueIntegration = () => {
  return getQueueIntegration();
};

// Export types for use in other components
export type {
  ApiResponse,
  PaginatedResponse,
  QueueOperationResponse,
  AIAnalysisResponse,
  DownloadPreviewResponse,
  RealtimeEvent,
};
