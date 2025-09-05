'use client';

import { useState } from 'react';

interface QueueState {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'stopped' | 'completed';
  items: Array<{
    id: string;
    url: string;
    status: string;
    progress: number;
    priority: string;
    metadata?: any;
  }>;
  settings: any;
  lastModified: Date;
  version: number;
}

interface PersistenceConfig {
  storage: 'indexeddb' | 'localstorage' | 'sessionstorage';
  encryptData: boolean;
  compressionEnabled: boolean;
  syncInterval: number;
  maxQueueAge: number; // days
}

export class QueuePersistenceManager {
  private config: PersistenceConfig;
  private dbName = 'DownloadQueueDB';
  private dbVersion = 1;
  private storeName = 'queues';
  private db: IDBDatabase | null = null;
  private syncTimer: number | null = null;

  constructor(config: Partial<PersistenceConfig> = {}) {
    this.config = {
      storage: 'indexeddb',
      encryptData: false,
      compressionEnabled: true,
      syncInterval: 30000, // 30 seconds
      maxQueueAge: 30, // 30 days
      ...config
    };

    this.initializeStorage();
    this.startAutoSync();
  }

  private async initializeStorage(): Promise<void> {
    if (this.config.storage === 'indexeddb') {
      await this.initIndexedDB();
    }
    
    // Clean up old queues
    await this.cleanupOldQueues();
  }

  private async initIndexedDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, { keyPath: 'id' });
          store.createIndex('lastModified', 'lastModified', { unique: false });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('userId', 'userId', { unique: false });
        }
      };
    });
  }

  // Save queue state
  async saveQueue(queueState: QueueState, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      let processedItems: any = queueState.items;

      if (this.config.encryptData) {
        processedItems = await this.encryptData(processedItems);
      }

      if (this.config.compressionEnabled) {
        processedItems = await this.compressData(processedItems);
      }

      const data = {
        ...queueState,
        items: processedItems,
        userId,
        lastModified: new Date(),
        version: queueState.version + 1
      };

      switch (this.config.storage) {
        case 'indexeddb':
          await this.saveToIndexedDB(data);
          break;
        case 'localstorage':
          localStorage.setItem(`queue_${queueState.id}`, JSON.stringify(data));
          break;
        case 'sessionstorage':
          sessionStorage.setItem(`queue_${queueState.id}`, JSON.stringify(data));
          break;
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to save queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Load queue state
  async loadQueue(queueId: string, userId: string): Promise<{ success: boolean; data?: QueueState; error?: string }> {
    try {
      let data: any = null;

      switch (this.config.storage) {
        case 'indexeddb':
          data = await this.loadFromIndexedDB(queueId);
          break;
        case 'localstorage':
          const localData = localStorage.getItem(`queue_${queueId}`);
          data = localData ? JSON.parse(localData) : null;
          break;
        case 'sessionstorage':
          const sessionData = sessionStorage.getItem(`queue_${queueId}`);
          data = sessionData ? JSON.parse(sessionData) : null;
          break;
      }

      if (!data || data.userId !== userId) {
        return { success: false, error: 'Queue not found or access denied' };
      }

      if (this.config.compressionEnabled && data.items) {
        data.items = await this.decompressData(data.items as any);
      }

      if (this.config.encryptData && data.items) {
        data.items = await this.decryptData(data.items as any);
      }

      return { success: true, data };
    } catch (error) {
      console.error('Failed to load queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get all queues for user
  async getAllQueues(userId: string): Promise<{ success: boolean; data?: QueueState[]; error?: string }> {
    try {
      let queues: QueueState[] = [];

      switch (this.config.storage) {
        case 'indexeddb':
          queues = await this.getAllFromIndexedDB(userId);
          break;
        case 'localstorage':
          queues = this.getAllFromStorage(localStorage, userId);
          break;
        case 'sessionstorage':
          queues = this.getAllFromStorage(sessionStorage, userId);
          break;
      }

      // Decrypt and decompress if needed
      for (const queue of queues) {
        if (this.config.compressionEnabled && queue.items) {
          queue.items = await this.decompressData(queue.items as any);
        }
        if (this.config.encryptData && queue.items) {
          queue.items = await this.decryptData(queue.items as any);
        }
      }

      return { success: true, data: queues };
    } catch (error) {
      console.error('Failed to get all queues:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Delete queue
  async deleteQueue(queueId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      switch (this.config.storage) {
        case 'indexeddb':
          await this.deleteFromIndexedDB(queueId);
          break;
        case 'localstorage':
          localStorage.removeItem(`queue_${queueId}`);
          break;
        case 'sessionstorage':
          sessionStorage.removeItem(`queue_${queueId}`);
          break;
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to delete queue:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Sync with server
  async syncWithServer(userId: string): Promise<{ success: boolean; synced: number; errors: any[] }> {
    const errors: any[] = [];
    let synced = 0;

    try {
      // Get local queues
      const localResult = await this.getAllQueues(userId);
      if (!localResult.success || !localResult.data) {
        return { success: false, synced: 0, errors: [{ error: 'Failed to get local queues' }] };
      }

      // Get server queues
      const response = await fetch('/api/queue/manage', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${await this.getAuthToken()}`
        }
      });

      if (!response.ok) {
        throw new Error(`Server sync failed: ${response.status}`);
      }

      const serverData = await response.json();
      const serverQueues = serverData.data.queues || [];

      // Sync each local queue with server
      for (const localQueue of localResult.data) {
        try {
          const serverQueue = serverQueues.find((q: any) => q.id === localQueue.id);
          
          if (!serverQueue) {
            // Queue doesn't exist on server, upload it
            await this.uploadQueueToServer(localQueue);
            synced++;
          } else if (serverQueue.version > localQueue.version) {
            // Server is newer, update local
            await this.saveQueue(serverQueue, userId);
            synced++;
          } else if (localQueue.version > serverQueue.version) {
            // Local is newer, update server
            await this.uploadQueueToServer(localQueue);
            synced++;
          }
        } catch (error) {
          errors.push({
            queueId: localQueue.id,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      // Download server queues that don't exist locally
      for (const serverQueue of serverQueues) {
        const localExists = localResult.data.some(q => q.id === serverQueue.id);
        if (!localExists) {
          try {
            await this.saveQueue(serverQueue, userId);
            synced++;
          } catch (error) {
            errors.push({
              queueId: serverQueue.id,
              error: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        }
      }

      return { success: true, synced, errors };
    } catch (error) {
      console.error('Server sync failed:', error);
      return {
        success: false,
        synced,
        errors: [{ error: error instanceof Error ? error.message : 'Unknown error' }]
      };
    }
  }

  // IndexedDB operations
  private async saveToIndexedDB(data: any): Promise<void> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(data);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  private async loadFromIndexedDB(queueId: string): Promise<any> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(queueId);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async getAllFromIndexedDB(userId: string): Promise<QueueState[]> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('userId');
      const request = index.getAll(userId);

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  private async deleteFromIndexedDB(queueId: string): Promise<void> {
    if (!this.db) throw new Error('IndexedDB not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(queueId);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Storage operations for localStorage/sessionStorage
  private getAllFromStorage(storage: Storage, userId: string): QueueState[] {
    const queues: QueueState[] = [];
    
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && key.startsWith('queue_')) {
        try {
          const data = JSON.parse(storage.getItem(key)!);
          if (data.userId === userId) {
            queues.push(data);
          }
        } catch (error) {
          console.error(`Failed to parse queue data for key ${key}:`, error);
        }
      }
    }
    
    return queues;
  }

  // Data compression
  private async compressData(data: any): Promise<string> {
    const jsonString = JSON.stringify(data);
    
    if (typeof CompressionStream !== 'undefined') {
      try {
        const stream = new CompressionStream('gzip');
        const writer = stream.writable.getWriter();
        const reader = stream.readable.getReader();
        
        writer.write(new TextEncoder().encode(jsonString));
        writer.close();
        
        const chunks: Uint8Array[] = [];
        let done = false;
        
        while (!done) {
          const { value, done: readerDone } = await reader.read();
          done = readerDone;
          if (value) chunks.push(value);
        }
        
        const compressedData = new Uint8Array(chunks.reduce((acc, chunk) => acc + chunk.length, 0));
        let offset = 0;
        for (const chunk of chunks) {
          compressedData.set(chunk, offset);
          offset += chunk.length;
        }
        
        return btoa(String.fromCharCode(...Array.from(compressedData)));
      } catch (error) {
        console.warn('Compression failed, storing uncompressed:', error);
        return jsonString;
      }
    }
    
    return jsonString;
  }

  private async decompressData(compressedData: string): Promise<any> {
    if (typeof CompressionStream === 'undefined') {
      // No compression support, assume it's raw JSON
      try {
        return JSON.parse(compressedData);
      } catch {
        return compressedData;
      }
    }

    try {
      const binaryData = new Uint8Array(
        atob(compressedData).split('').map(char => char.charCodeAt(0))
      );
      
      const stream = new DecompressionStream('gzip');
      const writer = stream.writable.getWriter();
      const reader = stream.readable.getReader();
      
      writer.write(binaryData);
      writer.close();
      
      const chunks: Uint8Array[] = [];
      let done = false;
      
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) chunks.push(value);
      }
      
      const decompressedData = new Uint8Array(chunks.reduce((acc, chunk) => acc + chunk.length, 0));
      let offset = 0;
      for (const chunk of chunks) {
        decompressedData.set(chunk, offset);
        offset += chunk.length;
      }
      
      const jsonString = new TextDecoder().decode(decompressedData);
      return JSON.parse(jsonString);
    } catch (error) {
      console.warn('Decompression failed, trying as raw JSON:', error);
      return JSON.parse(compressedData);
    }
  }

  // Basic encryption (for sensitive data)
  private async encryptData(data: any): Promise<string> {
    if (!this.config.encryptData) return data;
    
    try {
      const jsonString = JSON.stringify(data);
      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(jsonString);
      
      // Generate a key from user session (in real app, use proper key management)
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode('queue-encryption-key-change-in-production'),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
      );
      
      const salt = crypto.getRandomValues(new Uint8Array(16));
      
      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt,
          iterations: 100000,
          hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt']
      );
      
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encryptedData = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        dataBuffer
      );
      
      // Combine salt + iv + encrypted data
      const combined = new Uint8Array(salt.length + iv.length + encryptedData.byteLength);
      combined.set(salt, 0);
      combined.set(iv, salt.length);
      combined.set(new Uint8Array(encryptedData), salt.length + iv.length);
      
      return btoa(String.fromCharCode(...Array.from(combined)));
    } catch (error) {
      console.warn('Encryption failed, storing unencrypted:', error);
      return JSON.stringify(data);
    }
  }

  private async decryptData(encryptedData: string): Promise<any> {
    if (!this.config.encryptData) return encryptedData;
    
    try {
      const combined = new Uint8Array(
        atob(encryptedData).split('').map(char => char.charCodeAt(0))
      );
      
      const salt = combined.slice(0, 16);
      const iv = combined.slice(16, 28);
      const encrypted = combined.slice(28);
      
      const encoder = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode('queue-encryption-key-change-in-production'),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
      );
      
      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt,
          iterations: 100000,
          hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['decrypt']
      );
      
      const decryptedData = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encrypted
      );
      
      const jsonString = new TextDecoder().decode(decryptedData);
      return JSON.parse(jsonString);
    } catch (error) {
      console.warn('Decryption failed, trying as raw JSON:', error);
      return JSON.parse(encryptedData);
    }
  }

  // Clean up old queues
  private async cleanupOldQueues(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.maxQueueAge);

      switch (this.config.storage) {
        case 'indexeddb':
          await this.cleanupIndexedDB(cutoffDate);
          break;
        case 'localstorage':
          this.cleanupStorage(localStorage, cutoffDate);
          break;
        case 'sessionstorage':
          this.cleanupStorage(sessionStorage, cutoffDate);
          break;
      }
    } catch (error) {
      console.error('Failed to cleanup old queues:', error);
    }
  }

  private async cleanupIndexedDB(cutoffDate: Date): Promise<void> {
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('lastModified');
      const range = IDBKeyRange.upperBound(cutoffDate);
      const request = index.openCursor(range);

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        } else {
          resolve();
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  private cleanupStorage(storage: Storage, cutoffDate: Date): void {
    const keysToDelete: string[] = [];
    
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && key.startsWith('queue_')) {
        try {
          const data = JSON.parse(storage.getItem(key)!);
          if (new Date(data.lastModified) < cutoffDate) {
            keysToDelete.push(key);
          }
        } catch (error) {
          // If we can't parse it, delete it
          keysToDelete.push(key);
        }
      }
    }
    
    keysToDelete.forEach(key => storage.removeItem(key));
  }

  // Auto-sync functionality
  private startAutoSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
    }

    this.syncTimer = window.setInterval(async () => {
      try {
        const userId = await this.getCurrentUserId();
        if (userId) {
          await this.syncWithServer(userId);
        }
      } catch (error) {
        console.error('Auto-sync failed:', error);
      }
    }, this.config.syncInterval);
  }

  private stopAutoSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
  }

  // Helper methods
  private async getCurrentUserId(): Promise<string | null> {
    try {
      const response = await fetch('/api/auth/session');
      if (response.ok) {
        const session = await response.json();
        return session.user?.id || null;
      }
    } catch (error) {
      console.error('Failed to get current user ID:', error);
    }
    return null;
  }

  private async getAuthToken(): Promise<string> {
    // Get JWT token from session storage or cookies
    return sessionStorage.getItem('auth_token') || '';
  }

  private async uploadQueueToServer(queue: QueueState): Promise<void> {
    const response = await fetch('/api/queue/manage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await this.getAuthToken()}`
      },
      body: JSON.stringify({
        action: 'create',
        data: queue
      })
    });

    if (!response.ok) {
      throw new Error(`Failed to upload queue: ${response.status}`);
    }
  }

  // Export/Import functionality
  async exportQueues(userId: string): Promise<{ success: boolean; data?: string; error?: string }> {
    try {
      const result = await this.getAllQueues(userId);
      if (!result.success || !result.data) {
        return { success: false, error: 'No queues to export' };
      }

      const exportData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        userId,
        queues: result.data
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      return { success: true, data: jsonString };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Export failed'
      };
    }
  }

  async importQueues(userId: string, importData: string): Promise<{ success: boolean; imported: number; errors: any[] }> {
    const errors: any[] = [];
    let imported = 0;

    try {
      const data = JSON.parse(importData);
      
      if (!data.queues || !Array.isArray(data.queues)) {
        return { success: false, imported: 0, errors: [{ error: 'Invalid import format' }] };
      }

      for (const queue of data.queues) {
        try {
          // Generate new ID to avoid conflicts
          const newQueue = {
            ...queue,
            id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: `${queue.name} (مستورد)`,
            lastModified: new Date(),
            version: 1
          };

          await this.saveQueue(newQueue, userId);
          imported++;
        } catch (error) {
          errors.push({
            queueName: queue.name,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      return { success: true, imported, errors };
    } catch (error) {
      return {
        success: false,
        imported: 0,
        errors: [{ error: 'Failed to parse import data' }]
      };
    }
  }

  // Queue state recovery
  async recoverQueues(userId: string): Promise<{ success: boolean; recovered: number; errors: any[] }> {
    const errors: any[] = [];
    let recovered = 0;

    try {
      const result = await this.getAllQueues(userId);
      if (!result.success || !result.data) {
        return { success: false, recovered: 0, errors: [{ error: 'No queues to recover' }] };
      }

      for (const queue of result.data) {
        try {
          // Reset processing items to pending
          const itemsToRecover = queue.items.filter(item => 
            item.status === 'processing' || item.status === 'paused'
          );

          if (itemsToRecover.length > 0) {
            const recoveredQueue = {
              ...queue,
              items: queue.items.map(item => ({
                ...item,
                status: item.status === 'processing' || item.status === 'paused' ? 'pending' : item.status,
                progress: item.status === 'processing' ? 0 : item.progress
              })),
              status: 'paused' as const,
              lastModified: new Date(),
              version: queue.version + 1
            };

            await this.saveQueue(recoveredQueue, userId);
            recovered++;
          }
        } catch (error) {
          errors.push({
            queueId: queue.id,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      return { success: true, recovered, errors };
    } catch (error) {
      return {
        success: false,
        recovered: 0,
        errors: [{ error: error instanceof Error ? error.message : 'Recovery failed' }]
      };
    }
  }

  // Backup and restore
  async createBackup(userId: string): Promise<{ success: boolean; backup?: string; error?: string }> {
    try {
      const exportResult = await this.exportQueues(userId);
      if (!exportResult.success || !exportResult.data) {
        return { success: false, error: 'Failed to create backup' };
      }

      // Add backup metadata
      const backup = {
        type: 'queue_backup',
        version: '1.0',
        createdAt: new Date().toISOString(),
        userId,
        data: exportResult.data
      };

      return { success: true, backup: JSON.stringify(backup) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Backup creation failed'
      };
    }
  }

  async restoreFromBackup(userId: string, backupData: string): Promise<{ success: boolean; restored: number; errors: any[] }> {
    try {
      const backup = JSON.parse(backupData);
      
      if (backup.type !== 'queue_backup' || backup.userId !== userId) {
        return { success: false, restored: 0, errors: [{ error: 'Invalid backup or user mismatch' }] };
      }

      const result = await this.importQueues(userId, backup.data);
      return {
        success: result.success,
        restored: result.imported,
        errors: result.errors
      };
    } catch (error) {
      return {
        success: false,
        restored: 0,
        errors: [{ error: error instanceof Error ? error.message : 'Restore failed' }]
      };
    }
  }

  // Clear all data
  async clearAllData(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await this.getAllQueues(userId);
      if (result.success && result.data) {
        for (const queue of result.data) {
          await this.deleteQueue(queue.id, userId);
        }
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Clear failed'
      };
    }
  }

  // Get storage info
  async getStorageInfo(): Promise<{
    type: string;
    used: number;
    available: number;
    percentage: number;
  }> {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage || 0;
        const available = estimate.quota || 0;
        const percentage = available > 0 ? (used / available) * 100 : 0;

        return {
          type: this.config.storage,
          used,
          available,
          percentage
        };
      }
    } catch (error) {
      console.error('Failed to get storage info:', error);
    }

    return {
      type: this.config.storage,
      used: 0,
      available: 0,
      percentage: 0
    };
  }

  // Cleanup and destroy
  destroy(): void {
    this.stopAutoSync();
    
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

// Default instance
export const queuePersistence = new QueuePersistenceManager();

// React hook for queue persistence
export function useQueuePersistence() {
  const [isLoading, setIsLoading] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const saveQueue = async (queueState: QueueState, userId: string) => {
    setIsLoading(true);
    try {
      const result = await queuePersistence.saveQueue(queueState, userId);
      if (result.success) {
        setLastSync(new Date());
      }
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const loadQueue = async (queueId: string, userId: string) => {
    setIsLoading(true);
    try {
      return await queuePersistence.loadQueue(queueId, userId);
    } finally {
      setIsLoading(false);
    }
  };

  const syncWithServer = async (userId: string) => {
    setIsLoading(true);
    try {
      const result = await queuePersistence.syncWithServer(userId);
      if (result.success) {
        setLastSync(new Date());
      }
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const exportQueues = async (userId: string) => {
    setIsLoading(true);
    try {
      return await queuePersistence.exportQueues(userId);
    } finally {
      setIsLoading(false);
    }
  };

  const importQueues = async (userId: string, data: string) => {
    setIsLoading(true);
    try {
      const result = await queuePersistence.importQueues(userId, data);
      if (result.success) {
        setLastSync(new Date());
      }
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    saveQueue,
    loadQueue,
    syncWithServer,
    exportQueues,
    importQueues,
    isLoading,
    lastSync,
    recoverQueues: (userId: string) => queuePersistence.recoverQueues(userId),
    clearAllData: (userId: string) => queuePersistence.clearAllData(userId),
    getStorageInfo: () => queuePersistence.getStorageInfo()
  };
}
