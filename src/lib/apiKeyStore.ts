import { ApiKey, ApiKeyUsage, generateApiKey, hashApiKey, DEFAULT_API_PERMISSIONS } from './apiKeys';

// In-memory storage (replace with your database in production)
class ApiKeyStore {
  private apiKeys: Map<string, ApiKey> = new Map();
  private apiUsages: ApiKeyUsage[] = [];
  private userApiKeys: Map<string, string[]> = new Map(); // userId -> apiKeyIds[]

  /**
   * Create a new API key for a user
   */
  async createApiKey(userId: string, name?: string): Promise<{ apiKey: ApiKey; rawKey: string }> {
    const { key, hash } = generateApiKey();
    const keyId = this.generateId();
    
    const apiKey: ApiKey = {
      id: keyId,
      userId,
      keyHash: hash,
      keyPrefix: 'dms_',
      name: name || 'Default API Key',
      permissions: DEFAULT_API_PERMISSIONS,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.apiKeys.set(keyId, apiKey);
    
    // Track user's API keys
    const userKeys = this.userApiKeys.get(userId) || [];
    userKeys.push(keyId);
    this.userApiKeys.set(userId, userKeys);

    return { apiKey, rawKey: key };
  }

  /**
   * Get API key by ID
   */
  async getApiKey(keyId: string): Promise<ApiKey | null> {
    return this.apiKeys.get(keyId) || null;
  }

  /**
   * Get API key by hash (for validation)
   */
  async getApiKeyByHash(keyHash: string): Promise<ApiKey | null> {
    const apiKeysArray = Array.from(this.apiKeys.values());
    for (const apiKey of apiKeysArray) {
      if (apiKey.keyHash === keyHash && apiKey.isActive) {
        return apiKey;
      }
    }
    return null;
  }

  /**
   * Get all API keys for a user
   */
  async getUserApiKeys(userId: string): Promise<ApiKey[]> {
    const keyIds = this.userApiKeys.get(userId) || [];
    return keyIds.map(id => this.apiKeys.get(id)).filter(Boolean) as ApiKey[];
  }

  /**
   * Validate an API key
   */
  async validateApiKey(rawKey: string): Promise<ApiKey | null> {
    const keyHash = hashApiKey(rawKey);
    return this.getApiKeyByHash(keyHash);
  }

  /**
   * Update API key last used timestamp
   */
  async updateLastUsed(keyId: string): Promise<void> {
    const apiKey = this.apiKeys.get(keyId);
    if (apiKey) {
      apiKey.lastUsed = new Date();
      apiKey.updatedAt = new Date();
      this.apiKeys.set(keyId, apiKey);
    }
  }

  /**
   * Revoke/deactivate an API key
   */
  async revokeApiKey(keyId: string, userId: string): Promise<boolean> {
    const apiKey = this.apiKeys.get(keyId);
    if (apiKey && apiKey.userId === userId) {
      apiKey.isActive = false;
      apiKey.updatedAt = new Date();
      this.apiKeys.set(keyId, apiKey);
      return true;
    }
    return false;
  }

  /**
   * Delete an API key completely
   */
  async deleteApiKey(keyId: string, userId: string): Promise<boolean> {
    const apiKey = this.apiKeys.get(keyId);
    if (apiKey && apiKey.userId === userId) {
      this.apiKeys.delete(keyId);
      
      // Remove from user's key list
      const userKeys = this.userApiKeys.get(userId) || [];
      const updatedKeys = userKeys.filter(id => id !== keyId);
      this.userApiKeys.set(userId, updatedKeys);
      
      return true;
    }
    return false;
  }

  /**
   * Record API usage
   */
  async recordUsage(
    apiKeyId: string,
    endpoint: string,
    method: string,
    statusCode: number,
    responseTime: number,
    metadata?: { userAgent?: string; ipAddress?: string }
  ): Promise<void> {
    const usage: ApiKeyUsage = {
      id: this.generateId(),
      apiKeyId,
      endpoint,
      method,
      statusCode,
      responseTime,
      userAgent: metadata?.userAgent,
      ipAddress: metadata?.ipAddress,
      createdAt: new Date(),
    };

    this.apiUsages.push(usage);
    
    // Keep only last 1000 usage records per key to prevent memory bloat
    this.apiUsages = this.apiUsages
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 1000);

    // Update last used timestamp
    await this.updateLastUsed(apiKeyId);
  }

  /**
   * Get API usage statistics for a user
   */
  async getUsageStats(userId: string, timeframe: 'hour' | 'day' | 'month' = 'month'): Promise<{
    requests: number;
    downloads: number;
    errors: number;
    successRate: number;
    recentActivity: ApiKeyUsage[];
  }> {
    const userKeys = await this.getUserApiKeys(userId);
    const keyIds = userKeys.map(key => key.id);
    
    const now = new Date();
    let startTime: Date;
    
    switch (timeframe) {
      case 'hour':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'month':
      default:
        startTime = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }

    const relevantUsage = this.apiUsages.filter(usage => 
      keyIds.includes(usage.apiKeyId) && 
      usage.createdAt >= startTime
    );

    const requests = relevantUsage.length;
    const downloads = relevantUsage.filter(usage => 
      usage.endpoint.includes('download') && usage.statusCode === 200
    ).length;
    const errors = relevantUsage.filter(usage => usage.statusCode >= 400).length;
    const successRate = requests > 0 ? ((requests - errors) / requests) * 100 : 100;

    // Get recent activity (last 10 records)
    const recentActivity = relevantUsage
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10);

    return {
      requests,
      downloads,
      errors,
      successRate,
      recentActivity,
    };
  }

  /**
   * Generate a unique ID
   */
  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Initialize with some sample data for development
   */
  initializeSampleData(): void {
    // This is just for development - remove in production
    console.log('🔑 Initializing API Key Store with sample data for development');
  }
}

// Export singleton instance
export const apiKeyStore = new ApiKeyStore();

// Initialize sample data in development
if (process.env.NODE_ENV === 'development') {
  apiKeyStore.initializeSampleData();
}

export default apiKeyStore;
