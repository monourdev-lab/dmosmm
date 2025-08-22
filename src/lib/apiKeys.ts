import crypto from 'crypto';

// Your website's unique identifier - change this to match your brand
const API_KEY_PREFIX = 'dms_'; // دكان مصمم - DMS (Designer Shop)
const KEY_LENGTH = 32; // 32 bytes = 256 bits for strong security

export interface ApiKey {
  id: string;
  userId: string;
  keyHash: string;
  keyPrefix: string;
  name?: string;
  permissions: string[];
  isActive: boolean;
  lastUsed?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiKeyUsage {
  id: string;
  apiKeyId: string;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTime: number;
  userAgent?: string;
  ipAddress?: string;
  createdAt: Date;
}

/**
 * Generate a secure API key unique to your website
 */
export function generateApiKey(): { key: string; hash: string } {
  // Generate random bytes for the key
  const randomBytes = crypto.randomBytes(KEY_LENGTH);
  const keyBody = randomBytes.toString('hex');
  
  // Create the full API key with your prefix
  const apiKey = `${API_KEY_PREFIX}${keyBody}`;
  
  // Hash the key for secure storage
  const hash = crypto.createHash('sha256').update(apiKey).digest('hex');
  
  return {
    key: apiKey,
    hash: hash
  };
}

/**
 * Validate an API key format
 */
export function isValidApiKeyFormat(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  
  // Check if it starts with your prefix
  if (!key.startsWith(API_KEY_PREFIX)) return false;
  
  // Check length (prefix + 64 hex characters)
  const expectedLength = API_KEY_PREFIX.length + (KEY_LENGTH * 2);
  if (key.length !== expectedLength) return false;
  
  // Check if the body is valid hex
  const keyBody = key.slice(API_KEY_PREFIX.length);
  return /^[a-f0-9]+$/.test(keyBody);
}

/**
 * Hash an API key for comparison
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

/**
 * Generate a masked version of API key for display
 */
export function maskApiKey(key: string): string {
  if (!key || key.length < 12) return '••••••••••••••••';
  
  const start = key.slice(0, 8);
  const end = key.slice(-4);
  const masked = '•'.repeat(key.length - 12);
  
  return `${start}${masked}${end}`;
}

/**
 * Extract key info without revealing the actual key
 */
export function getApiKeyInfo(key: string) {
  return {
    prefix: API_KEY_PREFIX,
    masked: maskApiKey(key),
    length: key.length,
    isValid: isValidApiKeyFormat(key),
    createdWith: 'دكان مصمم API System'
  };
}

/**
 * Default permissions for new API keys
 */
export const DEFAULT_API_PERMISSIONS = [
  'search:read',
  'download:basic',
  'profile:read',
  'stats:read'
];

/**
 * Premium permissions (can be granted based on user plan)
 */
export const PREMIUM_API_PERMISSIONS = [
  ...DEFAULT_API_PERMISSIONS,
  'download:unlimited',
  'search:advanced',
  'bulk:operations',
  'webhooks:manage'
];

/**
 * Rate limiting configurations
 */
export const API_RATE_LIMITS = {
  free: {
    requestsPerHour: 100,
    requestsPerDay: 1000,
    requestsPerMonth: 10000,
    downloadsPerMonth: 100
  },
  premium: {
    requestsPerHour: 1000,
    requestsPerDay: 10000, 
    requestsPerMonth: 100000,
    downloadsPerMonth: 1000
  },
  enterprise: {
    requestsPerHour: 5000,
    requestsPerDay: 50000,
    requestsPerMonth: 500000,
    downloadsPerMonth: 10000
  }
};

/**
 * Create API usage record
 */
export function createUsageRecord(
  apiKeyId: string,
  endpoint: string,
  method: string,
  statusCode: number,
  responseTime: number,
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
  }
): Omit<ApiKeyUsage, 'id' | 'createdAt'> {
  return {
    apiKeyId,
    endpoint,
    method,
    statusCode,
    responseTime,
    userAgent: metadata?.userAgent,
    ipAddress: metadata?.ipAddress,
  };
}
