import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import helmet from 'helmet';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import DOMPurify from 'isomorphic-dompurify';

const prisma = new PrismaClient();

// Security configuration
export const securityConfig = {
  // Rate limiting configurations
  rateLimits: {
    global: { windowMs: 15 * 60 * 1000, max: 1000 }, // 1000 requests per 15 minutes globally
    api: { windowMs: 15 * 60 * 1000, max: 300 }, // 300 API calls per 15 minutes
    download: { windowMs: 10 * 60 * 1000, max: 50 }, // 50 downloads per 10 minutes
    upload: { windowMs: 60 * 60 * 1000, max: 100 }, // 100 uploads per hour
    auth: { windowMs: 15 * 60 * 1000, max: 10 }, // 10 auth attempts per 15 minutes
    sensitive: { windowMs: 5 * 60 * 1000, max: 5 }, // 5 sensitive operations per 5 minutes
    ai: { windowMs: 60 * 60 * 1000, max: 200 }, // 200 AI requests per hour
    websocket: { windowMs: 60 * 1000, max: 10 } // 10 WebSocket connections per minute
  },
  
  // Input validation schemas
  validation: {
    maxUrlLength: 2048,
    maxFileSize: 500 * 1024 * 1024, // 500MB
    allowedFileTypes: [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4',
      'application/pdf', 'application/zip'
    ],
    maxTextLength: 10000,
    maxArrayLength: 100
  },

  // Security headers
  headers: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': `
      default-src 'self';
      script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live;
      style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
      img-src 'self' data: blob: https: http:;
      font-src 'self' https://fonts.gstatic.com;
      connect-src 'self' https: wss: data:;
      media-src 'self' blob: data:;
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      frame-ancestors 'none';
      upgrade-insecure-requests;
    `.replace(/\s+/g, ' ').trim()
  }
};

// Rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Input validation schemas
export const validationSchemas = {
  url: z.string()
    .url('Invalid URL format')
    .max(securityConfig.validation.maxUrlLength, 'URL too long')
    .refine(url => {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol);
    }, 'Only HTTP/HTTPS URLs allowed'),

  downloadRequest: z.object({
    url: z.string().url().max(2048),
    source: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/, 'Invalid source format'),
    imageId: z.string().min(1).max(200).optional(),
    selectedPlan: z.enum(['credit', 'monthly']).optional(),
    priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
    metadata: z.record(z.any()).optional()
  }),

  queueRequest: z.object({
    name: z.string().min(1).max(200).trim(),
    description: z.string().max(1000).optional(),
    items: z.array(z.object({
      url: z.string().url(),
      site: z.string(),
      imageId: z.string().optional(),
      priority: z.number().min(0).max(100).default(0),
      estimatedCost: z.number().min(0).max(100).default(1),
      metadata: z.record(z.any()).optional()
    })).min(1).max(50),
    settings: z.object({
      autoRetry: z.boolean().default(true),
      maxRetries: z.number().min(0).max(10).default(3),
      retryDelay: z.number().min(1).max(300).default(30),
      batchSize: z.number().min(1).max(20).default(5),
      pauseOnError: z.boolean().default(false),
      notifyOnComplete: z.boolean().default(true),
      costOptimization: z.boolean().default(true)
    }).optional()
  }),

  textInput: z.string()
    .max(securityConfig.validation.maxTextLength, 'Text too long')
    .transform(text => DOMPurify.sanitize(text)),

  searchQuery: z.string()
    .max(200, 'Search query too long')
    .regex(/^[a-zA-Z0-9\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF._-]*$/, 'Invalid search characters'),

  pagination: z.object({
    page: z.number().min(1).max(1000).default(1),
    limit: z.number().min(1).max(100).default(20),
    sortBy: z.string().max(50).optional(),
    sortOrder: z.enum(['asc', 'desc']).default('desc')
  })
};

// Enhanced rate limiting with Redis-like functionality
export function checkRateLimit(
  request: NextRequest,
  config: { windowMs: number; max: number; identifier?: string }
): { allowed: boolean; remaining: number; resetTime: number } {
  const identifier = config.identifier || 
    request.headers.get('x-forwarded-for') || 
    request.headers.get('x-real-ip') || 
    'unknown';
  
  const key = `rate_limit:${identifier}`;
  const now = Date.now();
  const windowStart = now - config.windowMs;

  // Clean up old entries
  for (const [key, data] of rateLimitStore.entries()) {
    if (data.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }

  const current = rateLimitStore.get(key);
  
  if (!current || current.resetTime < now) {
    // Create new window
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + config.windowMs
    });
    return {
      allowed: true,
      remaining: config.max - 1,
      resetTime: now + config.windowMs
    };
  }

  if (current.count >= config.max) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: current.resetTime
    };
  }

  // Increment count
  current.count++;
  rateLimitStore.set(key, current);

  return {
    allowed: true,
    remaining: config.max - current.count,
    resetTime: current.resetTime
  };
}

// Input validation and sanitization
export const validate = {
  downloadRequest: (data: any) => {
    const result = validationSchemas.downloadRequest.safeParse(data);
    if (!result.success) {
      return {
        success: false,
        error: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
      };
    }
    return { success: true, data: result.data };
  },

  queueRequest: (data: any) => {
    const result = validationSchemas.queueRequest.safeParse(data);
    if (!result.success) {
      return {
        success: false,
        error: result.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
      };
    }
    return { success: true, data: result.data };
  },

  url: (url: string) => {
    const result = validationSchemas.url.safeParse(url);
    return {
      success: result.success,
      data: result.success ? result.data : null,
      error: result.success ? null : result.error.errors[0]?.message
    };
  },

  searchQuery: (query: string) => {
    const result = validationSchemas.searchQuery.safeParse(query);
    return {
      success: result.success,
      data: result.success ? result.data : null,
      error: result.success ? null : result.error.errors[0]?.message
    };
  },

  sanitizeHtml: (html: string) => {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'],
      ALLOWED_ATTR: []
    });
  }
};

// File security validation
export const fileValidation = {
  validateFileType: (file: File): { valid: boolean; error?: string } => {
    if (!securityConfig.validation.allowedFileTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} not allowed`
      };
    }
    return { valid: true };
  },

  validateFileSize: (file: File): { valid: boolean; error?: string } => {
    if (file.size > securityConfig.validation.maxFileSize) {
      return {
        valid: false,
        error: `File size ${file.size} exceeds maximum allowed size`
      };
    }
    return { valid: true };
  },

  scanFileContent: async (file: File): Promise<{ safe: boolean; threats?: string[] }> => {
    // Basic file content scanning
    // In production, integrate with actual antivirus/malware scanning services
    
    const threats: string[] = [];
    
    // Check file signature/magic bytes
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer.slice(0, 16));
    
    // Basic signature validation
    if (file.type.startsWith('image/')) {
      const validSignatures = {
        'image/jpeg': [[0xFF, 0xD8, 0xFF]],
        'image/png': [[0x89, 0x50, 0x4E, 0x47]],
        'image/gif': [[0x47, 0x49, 0x46, 0x38]],
        'image/webp': [[0x52, 0x49, 0x46, 0x46]]
      };
      
      const expectedSignatures = validSignatures[file.type as keyof typeof validSignatures];
      if (expectedSignatures) {
        const isValid = expectedSignatures.some(sig => 
          sig.every((byte, i) => bytes[i] === byte)
        );
        
        if (!isValid) {
          threats.push('Invalid file signature');
        }
      }
    }
    
    // Check for suspicious patterns in filename
    const suspiciousPatterns = [
      /\.exe$/i, /\.scr$/i, /\.bat$/i, /\.cmd$/i, /\.com$/i, /\.pif$/i,
      /\.vbs$/i, /\.js$/i, /\.jar$/i, /\.php$/i, /\.asp$/i, /\.jsp$/i
    ];
    
    if (suspiciousPatterns.some(pattern => pattern.test(file.name))) {
      threats.push('Suspicious file extension');
    }
    
    return {
      safe: threats.length === 0,
      threats: threats.length > 0 ? threats : undefined
    };
  },

  generateFileHash: (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const buffer = reader.result as ArrayBuffer;
        const hash = crypto.createHash('sha256');
        hash.update(new Uint8Array(buffer));
        resolve(hash.digest('hex'));
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }
};

// Security logger for audit trails
export const securityLogger = {
  logSecurityEvent: async (event: {
    type: 'RATE_LIMIT_EXCEEDED' | 'INVALID_INPUT' | 'SUSPICIOUS_ACTIVITY' | 'AUTH_FAILURE' | 'FILE_SCAN_FAILED' | 'ACCESS_DENIED' | 'DATA_BREACH_ATTEMPT';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    user?: string;
    ip: string;
    userAgent: string;
    details: any;
    timestamp?: Date;
  }) => {
    try {
      await prisma.securityEvent.create({
        data: {
          type: event.type,
          severity: event.severity,
          userEmail: event.user,
          ipAddress: event.ip,
          userAgent: event.userAgent,
          details: event.details,
          timestamp: event.timestamp || new Date(),
          resolved: false
        }
      });

      // Alert on critical events
      if (event.severity === 'CRITICAL') {
        await alertSecurityTeam(event);
      }
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  },

  logUserActivity: async (activity: {
    userId: string;
    action: string;
    resource?: string;
    ip: string;
    userAgent: string;
    success: boolean;
    details?: any;
  }) => {
    try {
      await prisma.userActivity.create({
        data: {
          userId: activity.userId,
          activityType: activity.action,
          resourceType: activity.resource || 'unknown',
          resourceId: activity.details?.resourceId || 'unknown',
          metadata: activity.details || {},
          ipAddress: activity.ip,
          userAgent: activity.userAgent,
          success: activity.success
        }
      });
    } catch (error) {
      console.error('Failed to log user activity:', error);
    }
  },

  logDataAccess: async (access: {
    userId: string;
    dataType: string;
    action: 'READ' | 'WRITE' | 'DELETE' | 'EXPORT';
    recordIds?: string[];
    ip: string;
    authorized: boolean;
    sensitive?: boolean;
  }) => {
    try {
      await prisma.dataAccessLog.create({
        data: {
          userId: access.userId,
          dataType: access.dataType,
          action: access.action,
          recordIds: access.recordIds || [],
          ipAddress: access.ip,
          authorized: access.authorized,
          sensitive: access.sensitive || false,
          timestamp: new Date()
        }
      });
    } catch (error) {
      console.error('Failed to log data access:', error);
    }
  }
};

// Content Security Policy
export const cspDirectives = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://vercel.live"],
  'style-src': ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  'img-src': ["'self'", "data:", "blob:", "https:", "http:"],
  'font-src': ["'self'", "https://fonts.gstatic.com"],
  'connect-src': ["'self'", "https:", "wss:", "data:"],
  'media-src': ["'self'", "blob:", "data:"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'upgrade-insecure-requests': []
};

// IP allowlist/blocklist management
const ipBlocklist = new Set<string>();
const ipAllowlist = new Set<string>();

export const ipSecurity = {
  isBlocked: (ip: string): boolean => {
    return ipBlocklist.has(ip);
  },

  isAllowed: (ip: string): boolean => {
    if (ipAllowlist.size === 0) return true; // No allowlist means all IPs allowed
    return ipAllowlist.has(ip);
  },

  blockIP: async (ip: string, reason: string, duration?: number) => {
    ipBlocklist.add(ip);
    
    // Log the block
    await securityLogger.logSecurityEvent({
      type: 'SUSPICIOUS_ACTIVITY',
      severity: 'MEDIUM',
      ip,
      userAgent: 'system',
      details: { action: 'ip_blocked', reason, duration }
    });

    // Auto-unblock after duration
    if (duration) {
      setTimeout(() => {
        ipBlocklist.delete(ip);
      }, duration);
    }
  },

  addToAllowlist: (ip: string) => {
    ipAllowlist.add(ip);
  }
};

// SQL injection and XSS protection
export const inputSanitization = {
  sanitizeString: (input: string): string => {
    // Remove null bytes and control characters
    let sanitized = input.replace(/[\x00-\x1F\x7F-\x9F]/g, '');
    
    // Basic SQL injection patterns
    const sqlPatterns = [
      /(\b(ALTER|CREATE|DELETE|DROP|EXEC|INSERT|SELECT|UNION|UPDATE)\b)/gi,
      /(--|\/\*|\*\/|;|'|"|`)/g,
      /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
      /(\b(OR|AND)\s+'.*?'\s*=\s*'.*?')/gi
    ];
    
    for (const pattern of sqlPatterns) {
      sanitized = sanitized.replace(pattern, '');
    }
    
    // XSS patterns
    const xssPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /<iframe\b[^>]*>/gi,
      /<object\b[^>]*>/gi,
      /<embed\b[^>]*>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi
    ];
    
    for (const pattern of xssPatterns) {
      sanitized = sanitized.replace(pattern, '');
    }
    
    return sanitized.trim();
  },

  validateJSONInput: (input: any, maxDepth: number = 5): { valid: boolean; error?: string } => {
    try {
      const checkDepth = (obj: any, depth: number = 0): boolean => {
        if (depth > maxDepth) return false;
        
        if (typeof obj === 'object' && obj !== null) {
          if (Array.isArray(obj)) {
            if (obj.length > securityConfig.validation.maxArrayLength) return false;
            return obj.every(item => checkDepth(item, depth + 1));
          } else {
            const keys = Object.keys(obj);
            if (keys.length > 100) return false; // Max 100 properties
            return keys.every(key => 
              key.length <= 100 && // Max key length
              checkDepth(obj[key], depth + 1)
            );
          }
        }
        
        return true;
      };

      if (!checkDepth(input)) {
        return { valid: false, error: 'JSON structure too complex or deep' };
      }

      return { valid: true };
    } catch (error) {
      return { valid: false, error: 'Invalid JSON structure' };
    }
  }
};

// Crypto utilities for secure operations
export const cryptoUtils = {
  generateSecureToken: (length: number = 32): string => {
    return crypto.randomBytes(length).toString('hex');
  },

  hashPassword: async (password: string): Promise<string> => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  },

  verifyPassword: async (password: string, hashedPassword: string): Promise<boolean> => {
    const [salt, hash] = hashedPassword.split(':');
    const verifyHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return hash === verifyHash;
  },

  encryptSensitiveData: (data: string, key?: string): string => {
    const encryptionKey = key || process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const cipher = crypto.createCipher('aes-256-cbc', encryptionKey);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  },

  decryptSensitiveData: (encryptedData: string, key?: string): string => {
    const encryptionKey = key || process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const decipher = crypto.createDecipher('aes-256-cbc', encryptionKey);
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
};

// Session security
export const sessionSecurity = {
  validateSession: async (request: NextRequest): Promise<{ valid: boolean; user?: any; error?: string }> => {
    try {
      const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET
      });

      if (!token || !token.sub) {
        return { valid: false, error: 'No valid session' };
      }

      // Check if user exists and is active
      const user = await prisma.user.findUnique({
        where: { id: token.sub },
        select: {
          id: true,
          email: true,
          status: true,
          role: true,
          lastLoginAt: true,
          securitySettings: true
        }
      });

      if (!user) {
        return { valid: false, error: 'User not found' };
      }

      if (user.status !== 'ACTIVE') {
        return { valid: false, error: 'User account suspended' };
      }

      // Check for suspicious session activity
      const recentActivity = await prisma.userActivity.findFirst({
        where: {
          userId: user.id,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return { valid: true, user };
    } catch (error) {
      return { valid: false, error: 'Session validation failed' };
    }
  },

  checkPermissions: async (userId: string, resource: string, action: string): Promise<boolean> => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { role: true }
      });

      if (!user || !user.role) return false;

      // Check role-based permissions
      const permissions = user.role.permissions as any;
      return permissions?.[resource]?.includes(action) || false;
    } catch (error) {
      console.error('Permission check failed:', error);
      return false;
    }
  }
};

// Security middleware factory
export function createSecurityMiddleware(config?: {
  rateLimitConfig?: any;
  requireAuth?: boolean;
  validateInput?: boolean;
  logActivity?: boolean;
}) {
  return async (request: NextRequest) => {
    const ip = request.headers.get('x-forwarded-for') || 
              request.headers.get('x-real-ip') || 
              'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    // Check IP blocklist
    if (ipSecurity.isBlocked(ip)) {
      await securityLogger.logSecurityEvent({
        type: 'ACCESS_DENIED',
        severity: 'HIGH',
        ip,
        userAgent,
        details: { reason: 'IP blocked' }
      });

      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    // Check IP allowlist if configured
    if (!ipSecurity.isAllowed(ip)) {
      await securityLogger.logSecurityEvent({
        type: 'ACCESS_DENIED',
        severity: 'MEDIUM',
        ip,
        userAgent,
        details: { reason: 'IP not in allowlist' }
      });

      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    // Rate limiting
    if (config?.rateLimitConfig) {
      const rateLimitResult = checkRateLimit(request, config.rateLimitConfig);
      
      if (!rateLimitResult.allowed) {
        await securityLogger.logSecurityEvent({
          type: 'RATE_LIMIT_EXCEEDED',
          severity: 'MEDIUM',
          ip,
          userAgent,
          details: { endpoint: request.nextUrl.pathname }
        });

        const response = NextResponse.json(
          { success: false, message: 'Rate limit exceeded' },
          { status: 429 }
        );

        response.headers.set('X-RateLimit-Limit', config.rateLimitConfig.max.toString());
        response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
        response.headers.set('X-RateLimit-Reset', rateLimitResult.resetTime.toString());

        return response;
      }
    }

    // Session validation
    if (config?.requireAuth) {
      const sessionResult = await sessionSecurity.validateSession(request);
      
      if (!sessionResult.valid) {
        await securityLogger.logSecurityEvent({
          type: 'AUTH_FAILURE',
          severity: 'MEDIUM',
          ip,
          userAgent,
          details: { reason: sessionResult.error, endpoint: request.nextUrl.pathname }
        });

        return NextResponse.json(
          { success: false, message: 'Authentication required' },
          { status: 401 }
        );
      }

      // Log successful authentication
      if (config?.logActivity) {
        await securityLogger.logUserActivity({
          userId: sessionResult.user.id,
          action: 'api_access',
          resource: request.nextUrl.pathname,
          ip,
          userAgent,
          success: true
        });
      }
    }

    return null; // Continue to next middleware/handler
  };
}

// Alert system for critical security events
async function alertSecurityTeam(event: any): Promise<void> {
  try {
    // In production, this would send alerts via email, Slack, PagerDuty, etc.
    console.error('CRITICAL SECURITY EVENT:', event);
    
    // Store alert in database
    await prisma.securityAlert.create({
      data: {
        type: event.type,
        severity: event.severity,
        message: `Critical security event: ${event.type}`,
        details: event,
        status: 'active',
        createdAt: new Date()
      }
    });

    // TODO: Implement actual alerting mechanisms
    // - Send email to security team
    // - Send Slack notification
    // - Create PagerDuty incident
    // - Send SMS to on-call engineer
  } catch (error) {
    console.error('Failed to send security alert:', error);
  }
}

// Advanced threat detection patterns
export const threatDetection = {
  detectDDoSPatterns: (requests: Array<{ timestamp: number; ip: string }>): boolean => {
    const now = Date.now();
    const recentRequests = requests.filter(r => now - r.timestamp < 60000); // Last minute
    
    // Check for rapid fire from single IP
    const ipCounts = new Map<string, number>();
    recentRequests.forEach(r => {
      ipCounts.set(r.ip, (ipCounts.get(r.ip) || 0) + 1);
    });
    
    return Array.from(ipCounts.values()).some(count => count > 100); // 100+ requests/minute
  },

  detectBotTraffic: (userAgent: string, headers: Headers): { isBot: boolean; confidence: number } => {
    const botIndicators = [
      /bot|crawler|spider|scraper|scanner/i,
      /curl|wget|python|java|php/i,
      /automated|headless|phantom/i
    ];
    
    let confidence = 0;
    
    // Check user agent
    if (botIndicators.some(pattern => pattern.test(userAgent))) {
      confidence += 0.7;
    }
    
    // Check for missing common headers
    const commonHeaders = ['accept', 'accept-language', 'accept-encoding'];
    const missingHeaders = commonHeaders.filter(h => !headers.get(h));
    confidence += missingHeaders.length * 0.2;
    
    // Check for suspicious header values
    const accept = headers.get('accept') || '';
    if (accept === '*/*' || accept === '') {
      confidence += 0.3;
    }
    
    return {
      isBot: confidence > 0.6,
      confidence: Math.min(confidence, 1.0)
    };
  },

  detectSQLInjection: (input: string): { detected: boolean; patterns: string[] } => {
    const sqlPatterns = [
      { name: 'UNION attack', pattern: /\bunion\s+(all\s+)?select/gi },
      { name: 'Comment injection', pattern: /(--|#|\/\*|\*\/)/g },
      { name: 'Boolean blind', pattern: /\b(and|or)\s+\d+\s*=\s*\d+/gi },
      { name: 'String injection', pattern: /['"](\s*(or|and)\s*['"]*\w+['"]*\s*=\s*['"]*\w+['"]*|\s*or\s*['"]*1['"]*\s*=\s*['"]*1['"]*)/gi },
      { name: 'Sleep function', pattern: /\b(sleep|waitfor|delay)\s*\(/gi },
      { name: 'Version disclosure', pattern: /\b(version|@@version|user\(\)|database\(\))/gi }
    ];
    
    const detectedPatterns: string[] = [];
    
    sqlPatterns.forEach(({ name, pattern }) => {
      if (pattern.test(input)) {
        detectedPatterns.push(name);
      }
    });
    
    return {
      detected: detectedPatterns.length > 0,
      patterns: detectedPatterns
    };
  },

  detectXSS: (input: string): { detected: boolean; patterns: string[] } => {
    const xssPatterns = [
      { name: 'Script tag', pattern: /<script[^>]*>.*?<\/script>/gi },
      { name: 'Javascript URL', pattern: /javascript:\s*[^\s]+/gi },
      { name: 'Event handler', pattern: /on\w+\s*=\s*['"]?[^'"\s>]+/gi },
      { name: 'Iframe injection', pattern: /<iframe[^>]*>/gi },
      { name: 'Object/embed tag', pattern: /<(object|embed)[^>]*>/gi },
      { name: 'Expression', pattern: /expression\s*\([^)]*\)/gi },
      { name: 'Data URL', pattern: /data:\s*[^\s;,]+[;,]/gi }
    ];
    
    const detectedPatterns: string[] = [];
    
    xssPatterns.forEach(({ name, pattern }) => {
      if (pattern.test(input)) {
        detectedPatterns.push(name);
      }
    });
    
    return {
      detected: detectedPatterns.length > 0,
      patterns: detectedPatterns
    };
  },

  calculateThreatScore: (factors: {
    sqlInjection?: boolean;
    xss?: boolean;
    botTraffic?: number;
    rateLimitViolations?: number;
    suspiciousHeaders?: number;
    pathTraversal?: boolean;
  }): number => {
    let score = 0;
    
    if (factors.sqlInjection) score += 0.8;
    if (factors.xss) score += 0.7;
    if (factors.botTraffic) score += factors.botTraffic * 0.5;
    if (factors.rateLimitViolations) score += factors.rateLimitViolations * 0.3;
    if (factors.suspiciousHeaders) score += factors.suspiciousHeaders * 0.2;
    if (factors.pathTraversal) score += 0.6;
    
    return Math.min(score, 1.0);
  }
};

// Enhanced audit logging with integrity verification
export const auditLogger = {
  hashLog: (logData: string): string => {
    return crypto.createHash('sha256').update(logData).digest('hex');
  },

  createIntegrityChain: (() => {
    let previousHash = 'genesis';
    
    return (logEntry: any): { hash: string; previousHash: string } => {
      const logString = JSON.stringify({ ...logEntry, previousHash });
      const currentHash = crypto.createHash('sha256').update(logString).digest('hex');
      
      const result = { hash: currentHash, previousHash };
      previousHash = currentHash;
      
      return result;
    };
  })(),

  logThreatEvent: async (event: {
    threatType: 'SQL_INJECTION' | 'XSS' | 'DDOS' | 'BOT_TRAFFIC' | 'RATE_LIMIT' | 'MALWARE' | 'PATH_TRAVERSAL';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    ip: string;
    userAgent: string;
    endpoint: string;
    payload?: any;
    threatScore: number;
    patterns?: string[];
    blocked: boolean;
  }) => {
    const integrity = auditLogger.createIntegrityChain(event);
    
    try {
      await prisma.threatDetectionLog.create({
        data: {
          threatType: event.threatType,
          severity: event.severity,
          ipAddress: event.ip,
          userAgent: event.userAgent,
          endpoint: event.endpoint,
          payload: event.payload || {},
          threatScore: event.threatScore,
          patterns: event.patterns || [],
          blocked: event.blocked,
          hash: integrity.hash,
          previousHash: integrity.previousHash,
          timestamp: new Date()
        }
      });
      
      // Auto-escalate critical threats
      if (event.severity === 'CRITICAL') {
        await escalateCriticalThreat(event);
      }
    } catch (error) {
      console.error('Failed to log threat event:', error);
      // Fallback logging to file system or external service
    }
  },

  verifyLogIntegrity: async (logId: string): Promise<boolean> => {
    try {
      const log = await prisma.threatDetectionLog.findUnique({
        where: { id: logId }
      });
      
      if (!log) return false;
      
      // Verify hash integrity
      const recreatedData = {
        threatType: log.threatType,
        severity: log.severity,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        endpoint: log.endpoint,
        payload: log.payload,
        threatScore: log.threatScore,
        patterns: log.patterns,
        blocked: log.blocked,
        timestamp: log.timestamp,
        previousHash: log.previousHash
      };
      
      const expectedHash = crypto.createHash('sha256')
        .update(JSON.stringify(recreatedData))
        .digest('hex');
      
      return expectedHash === log.hash;
    } catch (error) {
      console.error('Failed to verify log integrity:', error);
      return false;
    }
  }
};

// Real-time monitoring and alerting
export const securityMonitoring = {
  thresholds: {
    ddosAttackThreshold: 1000, // requests per minute
    sqlInjectionThreshold: 10, // attempts per hour
    xssAttackThreshold: 20, // attempts per hour
    rateLimitViolationsThreshold: 100, // violations per hour
    botTrafficThreshold: 0.8, // confidence level
    criticalThreatScore: 0.8
  },

  monitoringWindows: {
    realtime: 5 * 60 * 1000, // 5 minutes
    shortTerm: 60 * 60 * 1000, // 1 hour
    longTerm: 24 * 60 * 60 * 1000 // 24 hours
  },

  checkSecurityMetrics: async (): Promise<{
    alerts: Array<{ type: string; message: string; severity: string }>;
    metrics: Record<string, number>;
  }> => {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const alerts: Array<{ type: string; message: string; severity: string }> = [];
    
    try {
      // Get recent threat statistics
      const recentThreats = await prisma.threatDetectionLog.groupBy({
        by: ['threatType'],
        where: {
          timestamp: { gte: oneHourAgo }
        },
        _count: { id: true },
        _avg: { threatScore: true }
      });
      
      const metrics: Record<string, number> = {};
      
      recentThreats.forEach(threat => {
        metrics[threat.threatType] = threat._count.id;
        
        // Check thresholds and generate alerts
        switch (threat.threatType) {
          case 'SQL_INJECTION':
            if (threat._count.id > securityMonitoring.thresholds.sqlInjectionThreshold) {
              alerts.push({
                type: 'SQL_INJECTION_SPIKE',
                message: `Detected ${threat._count.id} SQL injection attempts in the last hour`,
                severity: 'HIGH'
              });
            }
            break;
          case 'XSS':
            if (threat._count.id > securityMonitoring.thresholds.xssAttackThreshold) {
              alerts.push({
                type: 'XSS_ATTACK_SPIKE',
                message: `Detected ${threat._count.id} XSS attempts in the last hour`,
                severity: 'HIGH'
              });
            }
            break;
          case 'DDOS':
            alerts.push({
              type: 'DDOS_ATTACK',
              message: 'DDoS attack detected and mitigated',
              severity: 'CRITICAL'
            });
            break;
        }
      });
      
      return { alerts, metrics };
    } catch (error) {
      console.error('Failed to check security metrics:', error);
      return { alerts: [], metrics: {} };
    }
  },

  generateSecurityReport: async (timeRange: 'hour' | 'day' | 'week' = 'day'): Promise<any> => {
    const now = new Date();
    const timeRanges = {
      hour: 60 * 60 * 1000,
      day: 24 * 60 * 60 * 1000,
      week: 7 * 24 * 60 * 60 * 1000
    };
    
    const startTime = new Date(now.getTime() - timeRanges[timeRange]);
    
    try {
      const [threats, blockedIPs, criticalEvents] = await Promise.all([
        // Threat statistics
        prisma.threatDetectionLog.groupBy({
          by: ['threatType', 'severity'],
          where: { timestamp: { gte: startTime } },
          _count: { id: true },
          _avg: { threatScore: true }
        }),
        
        // Blocked IP analysis
        prisma.threatDetectionLog.groupBy({
          by: ['ipAddress'],
          where: {
            timestamp: { gte: startTime },
            blocked: true
          },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 10
        }),
        
        // Critical events
        prisma.threatDetectionLog.findMany({
          where: {
            timestamp: { gte: startTime },
            severity: 'CRITICAL'
          },
          orderBy: { timestamp: 'desc' },
          take: 20
        })
      ]);
      
      return {
        timeRange,
        summary: {
          totalThreats: threats.reduce((sum, t) => sum + t._count.id, 0),
          averageThreatScore: threats.reduce((sum, t) => sum + (t._avg.threatScore || 0), 0) / threats.length,
          topThreatTypes: threats.sort((a, b) => b._count.id - a._count.id).slice(0, 5),
          criticalEvents: criticalEvents.length,
          topBlockedIPs: blockedIPs.slice(0, 5)
        },
        details: {
          threatsByType: threats,
          blockedIPs,
          criticalEvents
        },
        generatedAt: now
      };
    } catch (error) {
      console.error('Failed to generate security report:', error);
      throw error;
    }
  }
};

// Critical threat escalation
async function escalateCriticalThreat(threat: any): Promise<void> {
  try {
    // Create security alert
    await prisma.securityAlert.create({
      data: {
        type: `CRITICAL_${threat.threatType}`,
        severity: 'CRITICAL',
        message: `Critical security threat detected: ${threat.threatType}`,
        details: threat,
        status: 'active'
      }
    });
    
    // Implement immediate response measures
    if (threat.ip) {
      await ipSecurity.blockIP(threat.ip, `Critical threat: ${threat.threatType}`, 24 * 60 * 60 * 1000); // 24 hours
    }
    
    // Send immediate alerts (implement based on your infrastructure)
    await sendCriticalAlert(threat);
    
  } catch (error) {
    console.error('Failed to escalate critical threat:', error);
  }
}

async function sendCriticalAlert(threat: any): Promise<void> {
  // Implement your alerting mechanism here
  // Examples: Email, Slack, PagerDuty, SMS, etc.
  console.error('🚨 CRITICAL SECURITY ALERT:', {
    type: threat.threatType,
    ip: threat.ip,
    endpoint: threat.endpoint,
    score: threat.threatScore,
    timestamp: new Date().toISOString()
  });
}

// Middleware for applying security headers
export function securityHeaders(response: NextResponse): NextResponse {
  Object.entries(securityConfig.headers).forEach(([header, value]) => {
    response.headers.set(header, value);
  });
  return response;
}

// Export rate limit configurations for reuse
export const rateLimitConfigs = securityConfig.rateLimits;

// Request sanitization middleware
export function sanitizeRequest(request: NextRequest): NextRequest {
  // This would sanitize headers, query parameters, etc.
  // For now, just return the request as-is
  return request;
}

// CSRF protection
export const csrfProtection = {
  generateToken: (): string => {
    return crypto.randomBytes(32).toString('hex');
  },

  validateToken: (token: string, sessionToken: string): boolean => {
    // Simple CSRF token validation
    // In production, use more sophisticated CSRF protection
    return token === sessionToken;
  }
};

// Export main security middleware
export default createSecurityMiddleware;
