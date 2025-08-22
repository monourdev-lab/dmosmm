import { NextRequest, NextResponse } from 'next/server';
import { sanitizeText, generateRateLimitKey } from './validation';

interface RateLimitData {
  count: number;
  resetTime: number;
  blocked: boolean;
  blockUntil?: number;
  failedAttempts?: number;
  escalationLevel?: number;
}

// In-memory store for rate limiting (in production, use Redis)
const rateLimitStore = new Map<string, RateLimitData>();
const suspiciousIPs = new Map<string, { attempts: number; lastAttempt: number; blocked: boolean; blockUntil?: number }>();

export interface RateLimitConfig {
  windowMs: number;      // Time window in milliseconds
  maxAttempts: number;   // Max attempts per window
  blockDurationMs: number; // How long to block after exceeding limit
  skipSuccessfulAttempts?: boolean;
  message?: string;
}

export interface BruteForceConfig extends RateLimitConfig {
  failedAttemptsThreshold: number; // Failed attempts before aggressive action
  escalatingBlocks: number[]; // Escalating block durations in minutes
  requireCaptchaAfter: number; // Require CAPTCHA after N failed attempts
}

// Predefined rate limiting configurations
export const RATE_LIMITS = {
  // Authentication endpoints
  LOGIN: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxAttempts: 5,
    blockDurationMs: 15 * 60 * 1000, // 15 minutes
    message: 'Too many login attempts. Please try again later.'
  } as BruteForceConfig,

  PASSWORD_RESET: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxAttempts: 3,
    blockDurationMs: 60 * 60 * 1000, // 1 hour
    message: 'Too many password reset attempts. Please try again later.'
  } as BruteForceConfig,

  SIGNUP: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxAttempts: 3,
    blockDurationMs: 30 * 60 * 1000, // 30 minutes
    message: 'Too many signup attempts. Please try again later.'
  } as RateLimitConfig,

  // API endpoints
  API_GENERAL: {
    windowMs: 60 * 1000, // 1 minute
    maxAttempts: 60,
    blockDurationMs: 5 * 60 * 1000, // 5 minutes
    skipSuccessfulAttempts: true,
    message: 'Rate limit exceeded. Please slow down.'
  } as RateLimitConfig,

  API_SENSITIVE: {
    windowMs: 60 * 1000, // 1 minute
    maxAttempts: 10,
    blockDurationMs: 10 * 60 * 1000, // 10 minutes
    message: 'Rate limit exceeded for sensitive operation.'
  } as RateLimitConfig,

  // Admin endpoints
  ADMIN_LOGIN: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxAttempts: 3,
    blockDurationMs: 30 * 60 * 1000, // 30 minutes
    failedAttemptsThreshold: 2,
    escalatingBlocks: [30, 60, 120, 240], // 30min, 1hr, 2hr, 4hr
    requireCaptchaAfter: 1,
    message: 'Too many admin login attempts. Account temporarily locked.'
  } as BruteForceConfig,

  // File operations
  FILE_UPLOAD: {
    windowMs: 60 * 1000, // 1 minute
    maxAttempts: 5,
    blockDurationMs: 5 * 60 * 1000, // 5 minutes
    message: 'Too many file upload attempts.'
  } as RateLimitConfig,

  FILE_DOWNLOAD: {
    windowMs: 60 * 1000, // 1 minute
    maxAttempts: 30,
    blockDurationMs: 2 * 60 * 1000, // 2 minutes
    skipSuccessfulAttempts: true,
    message: 'Download rate limit exceeded.'
  } as RateLimitConfig,
};

/**
 * Enhanced rate limiting middleware
 */
export function createRateLimit(config: RateLimitConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    try {
      const ip = getClientIP(request);
      const userAgent = request.headers.get('user-agent') || 'unknown';
      const endpoint = request.nextUrl.pathname;
      
      // Generate unique key for this request
      const key = generateRateLimitKey(ip, endpoint);
      
      // Check if IP is globally blocked for suspicious activity
      if (await isIPBlocked(ip)) {
        await logSecurityEvent(ip, userAgent, endpoint, 'IP_BLOCKED', 'high');
        
        return NextResponse.json(
          { 
            error: 'Access denied. Your IP has been temporarily blocked.',
            retryAfter: Math.ceil((suspiciousIPs.get(ip)?.blockUntil || Date.now()) - Date.now()) / 1000
          },
          { status: 429 }
        );
      }

      const now = Date.now();
    const currentData: RateLimitData = rateLimitStore.get(key) || { count: 0, resetTime: now + config.windowMs, blocked: false };

      // Reset counter if window has expired
      if (now > currentData.resetTime) {
        currentData.count = 0;
        currentData.resetTime = now + config.windowMs;
        currentData.blocked = false;
        delete currentData.blockUntil;
      }

      // Check if currently blocked
      if (currentData.blocked && currentData.blockUntil && now < currentData.blockUntil) {
        const retryAfter = Math.ceil((currentData.blockUntil - now) / 1000);
        
        await logSecurityEvent(ip, userAgent, endpoint, 'RATE_LIMIT_BLOCKED', 'medium');
        
        return NextResponse.json(
          {
            error: config.message || 'Rate limit exceeded',
            retryAfter
          },
          { 
            status: 429,
            headers: {
              'Retry-After': retryAfter.toString(),
              'X-RateLimit-Limit': config.maxAttempts.toString(),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': currentData.blockUntil.toString()
            }
          }
        );
      }

      // Increment counter
      currentData.count++;

      // Check if limit exceeded
      if (currentData.count > config.maxAttempts) {
        currentData.blocked = true;
        currentData.blockUntil = now + config.blockDurationMs;
        
        // Mark IP as suspicious if too many rate limit violations
        await markSuspiciousActivity(ip, userAgent, endpoint);
        
        await logSecurityEvent(ip, userAgent, endpoint, 'RATE_LIMIT_EXCEEDED', 'high');
      }

      // Store updated data
      rateLimitStore.set(key, currentData);

      // Add rate limit headers to response
      const remaining = Math.max(0, config.maxAttempts - currentData.count);
      const resetTime = Math.ceil(currentData.resetTime / 1000);

      return null; // Continue with request
      
    } catch (error) {
      console.error('Rate limiting error:', error);
      // On error, allow request to continue (fail open)
      return null;
    }
  };
}

/**
 * Brute force protection for authentication endpoints
 */
export function createBruteForceProtection(config: BruteForceConfig) {
  return async (request: NextRequest, failed: boolean = false): Promise<NextResponse | null> => {
    try {
      const ip = getClientIP(request);
      const userAgent = request.headers.get('user-agent') || 'unknown';
      const endpoint = request.nextUrl.pathname;
      
      const key = `bf:${generateRateLimitKey(ip, endpoint)}`;
      const now = Date.now();
      
      let bruteForceData: RateLimitData = rateLimitStore.get(key) || { 
        count: 0, 
        resetTime: now + config.windowMs, 
        blocked: false,
        failedAttempts: 0,
        escalationLevel: 0
      };

      // Reset if window expired
      if (now > bruteForceData.resetTime) {
        bruteForceData = { 
          count: 0, 
          resetTime: now + config.windowMs, 
          blocked: false,
          failedAttempts: 0,
          escalationLevel: 0
        } as RateLimitData;
      }

      // If this is a failed attempt
      if (failed) {
        bruteForceData.failedAttempts = (bruteForceData.failedAttempts || 0) + 1;
        bruteForceData.count++;

        // Check if CAPTCHA should be required
        if (config.requireCaptchaAfter && (bruteForceData.failedAttempts || 0) >= config.requireCaptchaAfter) {
          const captchaRequired = !request.headers.get('x-captcha-verified');
          
          if (captchaRequired) {
            await logSecurityEvent(ip, userAgent, endpoint, 'CAPTCHA_REQUIRED', 'medium');
            
            return NextResponse.json(
              { 
                error: 'CAPTCHA verification required',
                requiresCaptcha: true,
                failedAttempts: bruteForceData.failedAttempts || 0
              },
              { status: 400 }
            );
          }
        }

        // Apply escalating blocks
        if (config.escalatingBlocks && (bruteForceData.failedAttempts || 0) > config.failedAttemptsThreshold) {
          const level = Math.min(bruteForceData.escalationLevel || 0, config.escalatingBlocks.length - 1);
          const blockDuration = config.escalatingBlocks[level] * 60 * 1000; // Convert minutes to ms
          
          bruteForceData.blocked = true;
          bruteForceData.blockUntil = now + blockDuration;
          bruteForceData.escalationLevel = (bruteForceData.escalationLevel || 0) + 1;
          
          // Mark as highly suspicious
          await markSuspiciousActivity(ip, userAgent, endpoint, 'high');
          
          await logSecurityEvent(ip, userAgent, endpoint, 'BRUTE_FORCE_DETECTED', 'critical');
          
          return NextResponse.json(
            { 
              error: 'Account temporarily locked due to repeated failed attempts',
              lockedUntil: bruteForceData.blockUntil,
              escalationLevel: level + 1
            },
            { status: 429 }
          );
        }
      } else {
        // Successful attempt - reset failed attempts but not completely (gradual forgiveness)
        bruteForceData.failedAttempts = Math.max(0, (bruteForceData.failedAttempts || 0) - 1);
      }

      // Store updated data
      rateLimitStore.set(key, bruteForceData);
      
      return null; // Continue with request
      
    } catch (error) {
      console.error('Brute force protection error:', error);
      return null; // Fail open
    }
  };
}

/**
 * Get client IP address with proxy support
 */
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfIP = request.headers.get('cf-connecting-ip');
  
  if (cfIP) return sanitizeText(cfIP);
  if (realIP) return sanitizeText(realIP);
  if (forwarded) {
    const ips = forwarded.split(',');
    return sanitizeText(ips[0].trim());
  }
  
  return 'unknown';
}

/**
 * Check if IP is globally blocked
 */
async function isIPBlocked(ip: string): Promise<boolean> {
  const suspiciousData = suspiciousIPs.get(ip);
  if (!suspiciousData) return false;
  
  if (suspiciousData.blocked && suspiciousData.blockUntil && Date.now() < suspiciousData.blockUntil) {
    return true;
  }
  
  // Unblock if time expired
  if (suspiciousData.blocked && suspiciousData.blockUntil && Date.now() >= suspiciousData.blockUntil) {
    suspiciousData.blocked = false;
    delete suspiciousData.blockUntil;
    suspiciousIPs.set(ip, suspiciousData);
  }
  
  return false;
}

/**
 * Mark IP for suspicious activity
 */
async function markSuspiciousActivity(ip: string, userAgent: string, endpoint: string, severity: 'low' | 'medium' | 'high' = 'medium'): Promise<void> {
  let suspiciousData = suspiciousIPs.get(ip) || { attempts: 0, lastAttempt: 0, blocked: false };
  
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  
  // Reset if more than an hour since last attempt
  if (now - suspiciousData.lastAttempt > oneHour) {
    suspiciousData.attempts = 0;
  }
  
  suspiciousData.attempts++;
  suspiciousData.lastAttempt = now;
  
  // Block IP if too many suspicious activities
  const threshold = severity === 'high' ? 3 : severity === 'medium' ? 5 : 10;
  const blockDuration = severity === 'high' ? 4 * oneHour : severity === 'medium' ? 2 * oneHour : oneHour;
  
  if (suspiciousData.attempts >= threshold) {
    suspiciousData.blocked = true;
    suspiciousData.blockUntil = now + blockDuration;
    
    await logSecurityEvent(ip, userAgent, endpoint, 'IP_AUTO_BLOCKED', 'critical');
  }
  
  suspiciousIPs.set(ip, suspiciousData);
}

/**
 * Log security events (implement according to your logging system)
 */
async function logSecurityEvent(
  ip: string, 
  userAgent: string, 
  endpoint: string, 
  eventType: string, 
  severity: 'low' | 'medium' | 'high' | 'critical'
): Promise<void> {
  const logEntry = {
    timestamp: new Date().toISOString(),
    ip: sanitizeText(ip),
    userAgent: sanitizeText(userAgent),
    endpoint: sanitizeText(endpoint),
    eventType,
    severity,
    metadata: {
      rateLimitData: rateLimitStore.get(generateRateLimitKey(ip, endpoint)),
      suspiciousData: suspiciousIPs.get(ip)
    }
  };
  
  // Log to console for now (implement proper logging in production)
  console.warn(`[SECURITY] ${severity.toUpperCase()}: ${eventType} - IP: ${ip}, Endpoint: ${endpoint}`);
  
  // TODO: Implement database logging to security_events table
  // await prisma.securityEvent.create({ data: logEntry });
}

/**
 * Middleware wrapper for Next.js API routes
 */
export function withRateLimit(config: RateLimitConfig) {
  return function (handler: Function) {
    return async function (request: NextRequest, ...args: any[]) {
      const rateLimitResult = await createRateLimit(config)(request);
      
      if (rateLimitResult) {
        return rateLimitResult; // Return rate limit error
      }
      
      // Continue with the original handler
      return handler(request, ...args);
    };
  };
}

/**
 * Middleware wrapper for brute force protection
 */
export function withBruteForceProtection(config: BruteForceConfig) {
  return function (handler: Function) {
    return async function (request: NextRequest, ...args: any[]) {
      // Check brute force before processing
      const bruteForceResult = await createBruteForceProtection(config)(request);
      
      if (bruteForceResult) {
        return bruteForceResult;
      }
      
      // Continue with original handler
      const result = await handler(request, ...args);
      
      // Check if authentication failed and update brute force data
      if (result instanceof NextResponse) {
        const isAuthFailure = result.status === 401 || result.status === 403;
        if (isAuthFailure) {
          await createBruteForceProtection(config)(request, true);
        }
      }
      
      return result;
    };
  };
}

/**
 * Clear rate limit data for an IP (admin function)
 */
export function clearRateLimit(ip: string, endpoint?: string): void {
  if (endpoint) {
    const key = generateRateLimitKey(ip, endpoint);
    rateLimitStore.delete(key);
  } else {
    // Clear all entries for this IP
    for (const key of Array.from(rateLimitStore.keys())) {
      if (key.includes(ip)) {
        rateLimitStore.delete(key);
      }
    }
  }
  
  // Also clear suspicious IP data
  suspiciousIPs.delete(ip);
}

/**
 * Get rate limit status for monitoring
 */
export function getRateLimitStatus(): {
  activeRateLimits: number;
  blockedIPs: number;
  suspiciousIPs: number;
} {
  const now = Date.now();
  let blocked = 0;
  let active = 0;
  
  for (const [key, data] of Array.from(rateLimitStore.entries())) {
    if (now <= data.resetTime) {
      active++;
      if (data.blocked) blocked++;
    }
  }
  
  const suspiciousCount = Array.from(suspiciousIPs.values()).filter(data => 
    data.blocked && data.blockUntil && now < data.blockUntil
  ).length;
  
  return {
    activeRateLimits: active,
    blockedIPs: blocked,
    suspiciousIPs: suspiciousCount
  };
}
