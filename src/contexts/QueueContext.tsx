'use client';

import React, { createContext, useContext, useReducer, useEffect, useRef, useCallback, useMemo } from 'react';
import { QueuePersistenceManager, useQueuePersistence } from '@/lib/queuePersistence';
import { serviceWorkerManager } from '@/lib/serviceWorkerUtils';

// Enhanced Queue Types
export interface QueueItem {
  id: string;
  url: string;
  filename?: string;
  filesize?: number;
  mimetype?: string;
  status: 'pending' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  progress: number;
  downloadSpeed?: number;
  remainingTime?: number;
  error?: string;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  metadata?: {
    title?: string;
    description?: string;
    tags?: string[];
    aiAnalysis?: AIAnalysisResult;
    collections?: string[];
  };
  scheduledFor?: Date;
  templateId?: string;
}

export interface AIAnalysisResult {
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
}

export interface QueueTemplate {
  id: string;
  name: string;
  description?: string;
  items: Omit<QueueItem, 'id' | 'status' | 'progress' | 'createdAt' | 'updatedAt'>[];
  settings: QueueSettings;
  metadata: {
    createdBy: string;
    createdAt: Date;
    lastUsed?: Date;
    useCount: number;
    isFavorite: boolean;
    tags: string[];
  };
}

export interface QueueSettings {
  maxConcurrentDownloads: number;
  retryStrategy: 'exponential' | 'linear' | 'fixed' | 'smart';
  retryDelay: number;
  enableAutoRetry: boolean;
  scheduleOptimization: boolean;
  priorityHandling: boolean;
  bandwidthLimit?: number;
  quietHours?: {
    start: string;
    end: string;
    enabled: boolean;
  };
}

export interface QueueMetrics {
  totalItems: number;
  completedItems: number;
  failedItems: number;
  totalSize: number;
  downloadedSize: number;
  averageSpeed: number;
  estimatedCompletion?: Date;
  successRate: number;
  errorRate: number;
  costEstimate?: number;
}

export interface QueueNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  itemId?: string;
  timestamp: Date;
  read: boolean;
  actions?: Array<{
    label: string;
    action: () => void;
  }>;
}

// Queue State Interface
export interface QueueState {
  items: QueueItem[];
  templates: QueueTemplate[];
  settings: QueueSettings;
  metrics: QueueMetrics;
  notifications: QueueNotification[];
  activeQueue: string | null;
  isProcessing: boolean;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  filters: {
    status?: QueueItem['status'][];
    priority?: QueueItem['priority'][];
    search?: string;
    dateRange?: [Date, Date];
  };
  sortBy: keyof QueueItem;
  sortOrder: 'asc' | 'desc';
  selectedItems: string[];
}

// Action Types
export type QueueAction =
  | { type: 'ADD_ITEMS'; payload: Omit<QueueItem, 'id' | 'createdAt' | 'updatedAt'>[] }
  | { type: 'UPDATE_ITEM'; payload: { id: string; updates: Partial<QueueItem> } }
  | { type: 'REMOVE_ITEMS'; payload: string[] }
  | { type: 'UPDATE_STATUS'; payload: { id: string; status: QueueItem['status'] } }
  | { type: 'UPDATE_PROGRESS'; payload: { id: string; progress: number; speed?: number } }
  | { type: 'SET_PRIORITY'; payload: { id: string; priority: QueueItem['priority'] } }
  | { type: 'BULK_ACTION'; payload: { ids: string[]; action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove' } }
  | { type: 'REORDER_QUEUE'; payload: { fromIndex: number; toIndex: number } }
  | { type: 'LOAD_TEMPLATE'; payload: QueueTemplate }
  | { type: 'SAVE_TEMPLATE'; payload: Omit<QueueTemplate, 'id' | 'metadata'> }
  | { type: 'DELETE_TEMPLATE'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<QueueSettings> }
  | { type: 'UPDATE_METRICS'; payload: Partial<QueueMetrics> }
  | { type: 'ADD_NOTIFICATION'; payload: Omit<QueueNotification, 'id' | 'timestamp'> }
  | { type: 'MARK_NOTIFICATION_READ'; payload: string }
  | { type: 'CLEAR_NOTIFICATIONS'; payload?: string[] }
  | { type: 'SET_FILTERS'; payload: Partial<QueueState['filters']> }
  | { type: 'SET_SORT'; payload: { sortBy: keyof QueueItem; sortOrder: 'asc' | 'desc' } }
  | { type: 'SET_SELECTED_ITEMS'; payload: string[] }
  | { type: 'SET_PROCESSING'; payload: boolean }
  | { type: 'SET_CONNECTION_STATUS'; payload: QueueState['connectionStatus'] }
  | { type: 'RESTORE_STATE'; payload: Partial<QueueState> }
  | { type: 'RESET_QUEUE' };

// Initial State
const initialState: QueueState = {
  items: [],
  templates: [],
  settings: {
    maxConcurrentDownloads: 3,
    retryStrategy: 'exponential',
    retryDelay: 1000,
    enableAutoRetry: true,
    scheduleOptimization: false,
    priorityHandling: true,
  },
  metrics: {
    totalItems: 0,
    completedItems: 0,
    failedItems: 0,
    totalSize: 0,
    downloadedSize: 0,
    averageSpeed: 0,
    successRate: 0,
    errorRate: 0,
  },
  notifications: [],
  activeQueue: null,
  isProcessing: false,
  connectionStatus: 'disconnected',
  filters: {},
  sortBy: 'createdAt',
  sortOrder: 'desc',
  selectedItems: [],
};

// Reducer Function
const queueReducer = (state: QueueState, action: QueueAction): QueueState => {
  switch (action.type) {
    case 'ADD_ITEMS':
      const newItems = action.payload.map(item => ({
        ...item,
        id: crypto.randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      return {
        ...state,
        items: [...state.items, ...newItems],
        metrics: {
          ...state.metrics,
          totalItems: state.metrics.totalItems + newItems.length,
          totalSize: state.metrics.totalSize + newItems.reduce((sum, item) => sum + (item.filesize || 0), 0),
        },
      };

    case 'UPDATE_ITEM':
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, ...action.payload.updates, updatedAt: new Date() }
            : item
        ),
      };

    case 'REMOVE_ITEMS':
      const remainingItems = state.items.filter(item => !action.payload.includes(item.id));
      const removedItems = state.items.filter(item => action.payload.includes(item.id));
      return {
        ...state,
        items: remainingItems,
        selectedItems: state.selectedItems.filter(id => !action.payload.includes(id)),
        metrics: {
          ...state.metrics,
          totalItems: remainingItems.length,
          totalSize: remainingItems.reduce((sum, item) => sum + (item.filesize || 0), 0),
        },
      };

    case 'UPDATE_STATUS':
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.payload.id
            ? {
                ...item,
                status: action.payload.status,
                updatedAt: new Date(),
                completedAt: action.payload.status === 'completed' ? new Date() : item.completedAt,
              }
            : item
        ),
        metrics: {
          ...state.metrics,
          completedItems: state.items.filter(item => 
            item.id === action.payload.id ? action.payload.status === 'completed' : item.status === 'completed'
          ).length,
          failedItems: state.items.filter(item => 
            item.id === action.payload.id ? action.payload.status === 'failed' : item.status === 'failed'
          ).length,
        },
      };

    case 'UPDATE_PROGRESS':
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.payload.id
            ? {
                ...item,
                progress: action.payload.progress,
                downloadSpeed: action.payload.speed || item.downloadSpeed,
                updatedAt: new Date(),
              }
            : item
        ),
      };

    case 'SET_PRIORITY':
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, priority: action.payload.priority, updatedAt: new Date() }
            : item
        ),
      };

    case 'BULK_ACTION':
      return {
        ...state,
        items: state.items.map(item => {
          if (!action.payload.ids.includes(item.id)) return item;
          
          const updates: Partial<QueueItem> = { updatedAt: new Date() };
          
          switch (action.payload.action) {
            case 'pause':
              updates.status = item.status === 'downloading' ? 'paused' : item.status;
              break;
            case 'resume':
              updates.status = item.status === 'paused' ? 'pending' : item.status;
              break;
            case 'cancel':
              updates.status = 'cancelled';
              break;
            case 'retry':
              updates.status = 'pending';
              updates.retryCount = (item.retryCount || 0) + 1;
              updates.error = undefined;
              break;
          }
          
          return { ...item, ...updates };
        }),
        selectedItems: action.payload.action === 'remove' 
          ? state.selectedItems.filter(id => !action.payload.ids.includes(id))
          : state.selectedItems,
      };

    case 'REORDER_QUEUE':
      const items = [...state.items];
      const [removed] = items.splice(action.payload.fromIndex, 1);
      items.splice(action.payload.toIndex, 0, removed);
      return { ...state, items };

    case 'LOAD_TEMPLATE':
      const templateItems = action.payload.items.map(item => ({
        ...item,
        id: crypto.randomUUID(),
        status: 'pending' as const,
        progress: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      return {
        ...state,
        items: [...state.items, ...templateItems],
        settings: { ...state.settings, ...action.payload.settings },
        templates: state.templates.map(template =>
          template.id === action.payload.id
            ? {
                ...template,
                metadata: {
                  ...template.metadata,
                  lastUsed: new Date(),
                  useCount: template.metadata.useCount + 1,
                }
              }
            : template
        ),
      };

    case 'SAVE_TEMPLATE':
      const newTemplate: QueueTemplate = {
        ...action.payload,
        id: crypto.randomUUID(),
        metadata: {
          createdBy: 'current-user', // Replace with actual user
          createdAt: new Date(),
          useCount: 0,
          isFavorite: false,
          tags: [],
        },
      };
      return {
        ...state,
        templates: [...state.templates, newTemplate],
      };

    case 'DELETE_TEMPLATE':
      return {
        ...state,
        templates: state.templates.filter(template => template.id !== action.payload),
      };

    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };

    case 'UPDATE_METRICS':
      return {
        ...state,
        metrics: { ...state.metrics, ...action.payload },
      };

    case 'ADD_NOTIFICATION':
      const notification: QueueNotification = {
        ...action.payload,
        id: crypto.randomUUID(),
        timestamp: new Date(),
        read: false,
      };
      return {
        ...state,
        notifications: [notification, ...state.notifications],
      };

    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map(notification =>
          notification.id === action.payload
            ? { ...notification, read: true }
            : notification
        ),
      };

    case 'CLEAR_NOTIFICATIONS':
      return {
        ...state,
        notifications: action.payload
          ? state.notifications.filter(notification => !action.payload!.includes(notification.id))
          : [],
      };

    case 'SET_FILTERS':
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };

    case 'SET_SORT':
      return {
        ...state,
        sortBy: action.payload.sortBy,
        sortOrder: action.payload.sortOrder,
      };

    case 'SET_SELECTED_ITEMS':
      return {
        ...state,
        selectedItems: action.payload,
      };

    case 'SET_PROCESSING':
      return {
        ...state,
        isProcessing: action.payload,
      };

    case 'SET_CONNECTION_STATUS':
      return {
        ...state,
        connectionStatus: action.payload,
      };

    case 'RESTORE_STATE':
      return {
        ...state,
        ...action.payload,
      };

    case 'RESET_QUEUE':
      return {
        ...initialState,
        settings: state.settings, // Keep user settings
        templates: state.templates, // Keep saved templates
      };

    default:
      return state;
  }
};

// Context Interface
export interface QueueContextValue {
  state: QueueState;
  dispatch: React.Dispatch<QueueAction>;
  
  // Computed Values
  filteredItems: QueueItem[];
  sortedItems: QueueItem[];
  activeItems: QueueItem[];
  queueStats: {
    pending: number;
    downloading: number;
    completed: number;
    failed: number;
    paused: number;
  };
  
  // Actions
  addItems: (items: Omit<QueueItem, 'id' | 'createdAt' | 'updatedAt'>[]) => void;
  updateItem: (id: string, updates: Partial<QueueItem>) => void;
  removeItems: (ids: string[]) => void;
  updateStatus: (id: string, status: QueueItem['status']) => void;
  updateProgress: (id: string, progress: number, speed?: number) => void;
  setPriority: (id: string, priority: QueueItem['priority']) => void;
  bulkAction: (ids: string[], action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove') => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  loadTemplate: (template: QueueTemplate) => void;
  saveTemplate: (template: Omit<QueueTemplate, 'id' | 'metadata'>) => void;
  deleteTemplate: (id: string) => void;
  updateSettings: (settings: Partial<QueueSettings>) => void;
  addNotification: (notification: Omit<QueueNotification, 'id' | 'timestamp'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: (ids?: string[]) => void;
  setFilters: (filters: Partial<QueueState['filters']>) => void;
  setSort: (sortBy: keyof QueueItem, sortOrder: 'asc' | 'desc') => void;
  setSelectedItems: (ids: string[]) => void;
  toggleSelectItem: (id: string) => void;
  selectAllFiltered: () => void;
  clearSelection: () => void;
  startQueue: () => void;
  pauseQueue: () => void;
  clearQueue: () => void;
  restartQueue: () => void;
}

// Create Context
const QueueContext = createContext<QueueContextValue | null>(null);

// Provider Component
export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(queueReducer, initialState);
  const persistence = useQueuePersistence();
  const eventSourceRef = useRef<EventSource | null>(null);

  // Initialize service worker and persistence
  useEffect(() => {
    const initializeQueue = async () => {
      try {
        // Initialize service worker
        const swInitialized = await serviceWorkerManager.initialize();
        
        if (swInitialized) {
          // Set up message handlers
          serviceWorkerManager.onMessage('TASK_STARTED', (data) => {
            dispatch({ type: 'UPDATE_STATUS', payload: { id: data.taskId, status: 'downloading' } });
          });
          
          serviceWorkerManager.onMessage('TASK_COMPLETED', (data) => {
            dispatch({ type: 'UPDATE_STATUS', payload: { id: data.taskId, status: 'completed' } });
            dispatch({ 
              type: 'ADD_NOTIFICATION', 
              payload: { 
                type: 'success', 
                title: 'تم التحميل', 
                message: `تم تحميل الملف بنجاح`,
                itemId: data.taskId,
                read: false
              }
            });
          });
          
          serviceWorkerManager.onMessage('TASK_FAILED', (data) => {
            dispatch({ type: 'UPDATE_STATUS', payload: { id: data.taskId, status: 'failed' } });
            dispatch({ type: 'UPDATE_ITEM', payload: { id: data.taskId, updates: { error: data.error } } });
            dispatch({ 
              type: 'ADD_NOTIFICATION', 
              payload: { 
                type: 'error', 
                title: 'فشل التحميل', 
                message: `فشل في تحميل الملف: ${data.error}`,
                itemId: data.taskId,
                read: false
              }
            });
          });
          
          serviceWorkerManager.onMessage('STATUS_UPDATE', (data) => {
            dispatch({ type: 'UPDATE_METRICS', payload: { 
              totalItems: data.queues.reduce((sum, q) => sum + q.taskCount, 0),
              completedItems: data.queues.reduce((sum, q) => sum + q.completedTasks, 0),
              failedItems: data.queues.reduce((sum, q) => sum + q.failedTasks, 0)
            }});
          });
          
          // Request notification permission
          await serviceWorkerManager.requestNotificationPermission();
        }

        // Restore persisted state - skip for now since we need userId and queueId
        // This would typically be handled differently in a real app
        // const userId = await getCurrentUserId();
        // const queueId = getDefaultQueueId();
        // const persistedState = await persistence.loadQueue(queueId, userId);
        // if (persistedState) {
        //   dispatch({ type: 'RESTORE_STATE', payload: persistedState });
        // }

        // Setup SSE connection for real-time updates
        const eventSource = new EventSource('/api/queue/stream');
        eventSourceRef.current = eventSource;
        
        eventSource.onopen = () => {
          dispatch({ type: 'SET_CONNECTION_STATUS', payload: 'connected' });
        };
        
        eventSource.onerror = () => {
          dispatch({ type: 'SET_CONNECTION_STATUS', payload: 'disconnected' });
        };
        
        eventSource.addEventListener('queue-update', (event) => {
          const data = JSON.parse(event.data);
          // Handle real-time queue updates from server
          dispatch({ type: 'UPDATE_METRICS', payload: data.metrics });
        });

      } catch (error) {
        console.error('Failed to initialize queue:', error);
        dispatch({ 
          type: 'ADD_NOTIFICATION', 
          payload: { 
            type: 'error', 
            title: 'خطأ في النظام', 
            message: 'فشل في تهيئة نظام الطوابير',
            read: false
          }
        });
      }
    };

    initializeQueue();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // Auto-save state changes - skip for now since we need userId
  useEffect(() => {
    const saveState = async () => {
      try {
        // This would typically be handled differently in a real app
        // const userId = await getCurrentUserId();
        // await persistence.saveQueue(state, userId);
      } catch (error) {
        console.error('Failed to persist queue state:', error);
      }
    };

    const debounceTimer = setTimeout(saveState, 1000);
    return () => clearTimeout(debounceTimer);
  }, [state, persistence]);

  // Computed values
  const filteredItems = useMemo(() => {
    let items = [...state.items];
    
    if (state.filters.status?.length) {
      items = items.filter(item => state.filters.status!.includes(item.status));
    }
    
    if (state.filters.priority?.length) {
      items = items.filter(item => state.filters.priority!.includes(item.priority));
    }
    
    if (state.filters.search) {
      const search = state.filters.search.toLowerCase();
      items = items.filter(item => 
        item.filename?.toLowerCase().includes(search) ||
        item.url.toLowerCase().includes(search) ||
        item.metadata?.title?.toLowerCase().includes(search) ||
        item.metadata?.tags?.some(tag => tag.toLowerCase().includes(search))
      );
    }
    
    if (state.filters.dateRange) {
      const [start, end] = state.filters.dateRange;
      items = items.filter(item => 
        item.createdAt >= start && item.createdAt <= end
      );
    }
    
    return items;
  }, [state.items, state.filters]);

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      const aValue = a[state.sortBy];
      const bValue = b[state.sortBy];
      
      // Handle undefined values
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return state.sortOrder === 'asc' ? 1 : -1;
      if (bValue == null) return state.sortOrder === 'asc' ? -1 : 1;
      
      if (aValue < bValue) return state.sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return state.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredItems, state.sortBy, state.sortOrder]);

  const activeItems = useMemo(() => {
    return state.items.filter(item => 
      item.status === 'downloading' || item.status === 'pending'
    );
  }, [state.items]);

  const queueStats = useMemo(() => {
    return state.items.reduce((stats, item) => {
      stats[item.status]++;
      return stats;
    }, {
      pending: 0,
      downloading: 0,
      completed: 0,
      failed: 0,
      paused: 0,
      cancelled: 0
    });
  }, [state.items]);

  // Action creators
  const addItems = useCallback((items: Omit<QueueItem, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    dispatch({ type: 'ADD_ITEMS', payload: items });
  }, []);

  const updateItem = useCallback((id: string, updates: Partial<QueueItem>) => {
    dispatch({ type: 'UPDATE_ITEM', payload: { id, updates } });
  }, []);

  const removeItems = useCallback((ids: string[]) => {
    dispatch({ type: 'REMOVE_ITEMS', payload: ids });
  }, []);

  const updateStatus = useCallback((id: string, status: QueueItem['status']) => {
    dispatch({ type: 'UPDATE_STATUS', payload: { id, status } });
  }, []);

  const updateProgress = useCallback((id: string, progress: number, speed?: number) => {
    dispatch({ type: 'UPDATE_PROGRESS', payload: { id, progress, speed } });
  }, []);

  const setPriority = useCallback((id: string, priority: QueueItem['priority']) => {
    dispatch({ type: 'SET_PRIORITY', payload: { id, priority } });
  }, []);

  const bulkAction = useCallback((ids: string[], action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove') => {
    if (action === 'remove') {
      dispatch({ type: 'REMOVE_ITEMS', payload: ids });
    } else {
      dispatch({ type: 'BULK_ACTION', payload: { ids, action } });
    }
  }, []);

  const reorderQueue = useCallback((fromIndex: number, toIndex: number) => {
    dispatch({ type: 'REORDER_QUEUE', payload: { fromIndex, toIndex } });
  }, []);

  const loadTemplate = useCallback((template: QueueTemplate) => {
    dispatch({ type: 'LOAD_TEMPLATE', payload: template });
  }, []);

  const saveTemplate = useCallback((template: Omit<QueueTemplate, 'id' | 'metadata'>) => {
    dispatch({ type: 'SAVE_TEMPLATE', payload: template });
  }, []);

  const deleteTemplate = useCallback((id: string) => {
    dispatch({ type: 'DELETE_TEMPLATE', payload: id });
  }, []);

  const updateSettings = useCallback((settings: Partial<QueueSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: settings });
  }, []);

  const addNotification = useCallback((notification: Omit<QueueNotification, 'id' | 'timestamp'>) => {
    dispatch({ type: 'ADD_NOTIFICATION', payload: notification });
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id });
  }, []);

  const clearNotifications = useCallback((ids?: string[]) => {
    dispatch({ type: 'CLEAR_NOTIFICATIONS', payload: ids });
  }, []);

  const setFilters = useCallback((filters: Partial<QueueState['filters']>) => {
    dispatch({ type: 'SET_FILTERS', payload: filters });
  }, []);

  const setSort = useCallback((sortBy: keyof QueueItem, sortOrder: 'asc' | 'desc') => {
    dispatch({ type: 'SET_SORT', payload: { sortBy, sortOrder } });
  }, []);

  const setSelectedItems = useCallback((ids: string[]) => {
    dispatch({ type: 'SET_SELECTED_ITEMS', payload: ids });
  }, []);

  const toggleSelectItem = useCallback((id: string) => {
    const isSelected = state.selectedItems.includes(id);
    const newSelection = isSelected
      ? state.selectedItems.filter(itemId => itemId !== id)
      : [...state.selectedItems, id];
    dispatch({ type: 'SET_SELECTED_ITEMS', payload: newSelection });
  }, [state.selectedItems]);

  const selectAllFiltered = useCallback(() => {
    const allIds = filteredItems.map(item => item.id);
    dispatch({ type: 'SET_SELECTED_ITEMS', payload: allIds });
  }, [filteredItems]);

  const clearSelection = useCallback(() => {
    dispatch({ type: 'SET_SELECTED_ITEMS', payload: [] });
  }, []);

  const startQueue = useCallback(() => {
    dispatch({ type: 'SET_PROCESSING', payload: true });
    // Send message to service worker to start processing
    if (serviceWorkerManager.isReady()) {
      serviceWorkerManager.sendMessage('START_QUEUE', { queueId: 'main-queue' });
      
      // Add active items to the service worker queue
      activeItems.forEach(item => {
        serviceWorkerManager.sendMessage('ADD_TASK', {
          queueId: 'main-queue',
          task: {
            id: item.id,
            queueId: 'main-queue',
            url: item.url,
            provider: item.metadata?.title || 'unknown',
            priority: item.priority,
            status: 'pending',
            progress: item.progress,
            retryCount: item.retryCount,
            maxRetries: item.maxRetries
          }
        });
      });
    }
  }, [activeItems]);

  const pauseQueue = useCallback(() => {
    dispatch({ type: 'SET_PROCESSING', payload: false });
    if (serviceWorkerManager.isReady()) {
      serviceWorkerManager.sendMessage('PAUSE_QUEUE', { queueId: 'main-queue' });
    }
  }, []);

  const clearQueue = useCallback(() => {
    dispatch({ type: 'RESET_QUEUE' });
  }, []);

  const restartQueue = useCallback(() => {
    // Reset failed items to pending
    const failedItems = state.items.filter(item => item.status === 'failed').map(item => item.id);
    dispatch({ type: 'BULK_ACTION', payload: { ids: failedItems, action: 'retry' } });
    startQueue();
  }, [state.items, startQueue]);

  const contextValue: QueueContextValue = {
    state,
    dispatch,
    filteredItems,
    sortedItems,
    activeItems,
    queueStats,
    addItems,
    updateItem,
    removeItems,
    updateStatus,
    updateProgress,
    setPriority,
    bulkAction,
    reorderQueue,
    loadTemplate,
    saveTemplate,
    deleteTemplate,
    updateSettings,
    addNotification,
    markNotificationRead,
    clearNotifications,
    setFilters,
    setSort,
    setSelectedItems,
    toggleSelectItem,
    selectAllFiltered,
    clearSelection,
    startQueue,
    pauseQueue,
    clearQueue,
    restartQueue,
  };

  return (
    <QueueContext.Provider value={contextValue}>
      {children}
    </QueueContext.Provider>
  );
};

// Custom Hook
export const useQueue = (): QueueContextValue => {
  const context = useContext(QueueContext);
  if (!context) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
};

// Additional utility hooks
export const useQueueItem = (id: string) => {
  const { state } = useQueue();
  return state.items.find(item => item.id === id);
};

export const useQueueStats = () => {
  const { queueStats, state } = useQueue();
  return {
    ...queueStats,
    totalSize: state.metrics.totalSize,
    downloadedSize: state.metrics.downloadedSize,
    averageSpeed: state.metrics.averageSpeed,
    successRate: state.metrics.successRate,
    errorRate: state.metrics.errorRate,
  };
};

export const useQueueNotifications = () => {
  const { state, markNotificationRead, clearNotifications } = useQueue();
  const unreadCount = state.notifications.filter(n => !n.read).length;
  const urgentCount = state.notifications.filter(n => !n.read && n.type === 'error').length;
  
  return {
    notifications: state.notifications,
    unreadCount,
    urgentCount,
    markRead: markNotificationRead,
    clear: clearNotifications,
  };
};
