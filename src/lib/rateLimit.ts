import { NextRequest } from 'next/server';
import { rateLimitError } from './errorHandler';

// In-memory store for rate limiting (use Redis in production)
const requestCounts = new Map<string, { count: number; resetTime: number }>();

// Rate limit configuration
interface RateLimitConfig {
  windowMs: number;     // Time window in milliseconds
  maxRequests: number;  // Maximum requests per window
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (request: NextRequest) => string;
  onLimitReached?: (key: string) => void;
}

// Default rate limit configs for different endpoint types
export const rateLimitConfigs = {
  // General API endpoints
  general: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100
  },
  
  // Authentication endpoints (more restrictive)
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5
  },
  
  // Admin endpoints
  admin: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 200
  },
  
  // File upload endpoints
  upload: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10
  },
  
  // Search endpoints
  search: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30
  }
};

// Generate a key for rate limiting (IP + endpoint)
function generateKey(request: NextRequest, identifier?: string): string {
  const ip = getClientIP(request);
  const url = request.url;
  return identifier ? `${identifier}_${ip}` : `${url}_${ip}`;
}

// Get client IP address
function getClientIP(request: NextRequest): string {
  // Try different headers for IP detection
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const clientIP = request.headers.get('x-client-ip');
  
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP.trim();
  }
  
  if (clientIP) {
    return clientIP.trim();
  }
  
  // Fallback to a default IP
  return 'unknown';
}

// Clean up expired entries
function cleanupExpiredEntries(): void {
  const now = Date.now();
  const entries = Array.from(requestCounts.entries());
  for (const [key, value] of entries) {
    if (now > value.resetTime) {
      requestCounts.delete(key);
    }
  }
}

// Rate limiting function
export function rateLimit(config: RateLimitConfig) {
  return async (request: NextRequest) => {
    // Clean up expired entries periodically
    if (Math.random() < 0.1) { // 10% chance
      cleanupExpiredEntries();
    }
    
    const key = config.keyGenerator ? 
      config.keyGenerator(request) : 
      generateKey(request);
    
    const now = Date.now();
    const record = requestCounts.get(key);
    
    if (!record || now > record.resetTime) {
      // First request or window has expired
      requestCounts.set(key, {
        count: 1,
        resetTime: now + config.windowMs
      });
      return null; // Allow request
    }
    
    if (record.count >= config.maxRequests) {
      // Rate limit exceeded
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);
      
      if (config.onLimitReached) {
        config.onLimitReached(key);
      }
      
      // Log rate limit violation
      console.warn(`Rate limit exceeded for key: ${key}, IP: ${getClientIP(request)}`);
      
      return rateLimitError(retryAfter);
    }
    
    // Increment counter
    record.count++;
    requestCounts.set(key, record);
    
    return null; // Allow request
  };
}

// Pre-configured rate limiters
export const rateLimiters = {
  general: rateLimit(rateLimitConfigs.general),
  auth: rateLimit(rateLimitConfigs.auth),
  admin: rateLimit(rateLimitConfigs.admin),
  upload: rateLimit(rateLimitConfigs.upload),
  search: rateLimit(rateLimitConfigs.search)
};

// Helper to apply rate limiting to API routes
export function withRateLimit(
  handler: (request: NextRequest, ...args: any[]) => Promise<Response>,
  limiter: (request: NextRequest) => Promise<Response | null>
) {
  return async (request: NextRequest, ...args: any[]) => {
    // Check rate limit
    const limitResponse = await limiter(request);
    if (limitResponse) {
      return limitResponse;
    }
    
    // Proceed with original handler
    return handler(request, ...args);
  };
}

// Custom rate limiter for specific use cases
export function createCustomRateLimit(config: Partial<RateLimitConfig> = {}) {
  const fullConfig: RateLimitConfig = {
    windowMs: 15 * 60 * 1000,
    maxRequests: 100,
    ...config
  };
  
  return rateLimit(fullConfig);
}

// Rate limiting middleware for user-specific limits
export function createUserRateLimit(userId: string, config: RateLimitConfig) {
  return rateLimit({
    ...config,
    keyGenerator: () => `user_${userId}`
  });
}

// IP-based rate limiting
export function createIPRateLimit(config: RateLimitConfig) {
  return rateLimit({
    ...config,
    keyGenerator: (request) => `ip_${getClientIP(request)}`
  });
}

// Get rate limit info for a key (useful for headers)
export function getRateLimitInfo(key: string) {
  const record = requestCounts.get(key);
  if (!record) {
    return null;
  }
  
  const now = Date.now();
  const remaining = Math.max(0, record.resetTime - now);
  
  return {
    limit: record.count,
    remaining: Math.max(0, record.count),
    resetTime: record.resetTime,
    resetIn: Math.ceil(remaining / 1000)
  };
}

// Reset rate limit for a specific key (useful for admin overrides)
export function resetRateLimit(key: string): boolean {
  return requestCounts.delete(key);
}

// Get all rate limit stats (for monitoring)
export function getRateLimitStats() {
  cleanupExpiredEntries();
  
  const stats = {
    totalKeys: requestCounts.size,
    activeWindows: 0,
    averageRequestsPerKey: 0,
    topKeys: [] as Array<{ key: string; count: number; resetIn: number }>
  };
  
  const now = Date.now();
  let totalRequests = 0;
  const activeKeys: Array<{ key: string; count: number; resetIn: number }> = [];
  
  const allEntries = Array.from(requestCounts.entries());
  for (const [key, record] of allEntries) {
    if (now <= record.resetTime) {
      stats.activeWindows++;
      totalRequests += record.count;
      activeKeys.push({
        key,
        count: record.count,
        resetIn: Math.ceil((record.resetTime - now) / 1000)
      });
    }
  }
  
  stats.averageRequestsPerKey = stats.activeWindows > 0 ? 
    Math.round(totalRequests / stats.activeWindows) : 0;
  
  // Get top 10 most active keys
  stats.topKeys = activeKeys
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  
  return stats;
}
