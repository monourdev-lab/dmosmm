# Security Implementation Design - Enhanced Downloads System

## Overview
This document outlines a comprehensive security implementation strategy for the enhanced downloads system, covering authentication, authorization, input validation, rate limiting, secure file handling, access controls, audit logging, and data protection.

## 1. Authentication & Authorization

### 1.1 Multi-Factor Authentication (MFA)
```typescript
// src/lib/auth/mfa.ts
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { z } from 'zod';

interface MFASetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export class MFAService {
  private readonly issuer = 'DMOSMM Downloads';

  async setupMFA(userId: string, email: string): Promise<MFASetup> {
    const secret = authenticator.generateSecret();
    const service = `${this.issuer} (${email})`;
    const otpauth = authenticator.keyuri(email, this.issuer, secret);
    
    const qrCode = await QRCode.toDataURL(otpauth);
    const backupCodes = this.generateBackupCodes();
    
    // Store encrypted secret and backup codes in database
    await this.storeMFASecret(userId, secret, backupCodes);
    
    return { secret, qrCode, backupCodes };
  }

  async verifyMFA(userId: string, token: string): Promise<boolean> {
    const secret = await this.getMFASecret(userId);
    if (!secret) return false;

    // Check TOTP token
    const isValidTOTP = authenticator.verify({ token, secret });
    
    // Check backup codes if TOTP fails
    if (!isValidTOTP) {
      return await this.verifyBackupCode(userId, token);
    }
    
    return isValidTOTP;
  }

  private generateBackupCodes(): string[] {
    return Array.from({ length: 8 }, () => 
      Math.random().toString(36).substr(2, 8).toUpperCase()
    );
  }

  private async storeMFASecret(userId: string, secret: string, backupCodes: string[]): Promise<void> {
    const encryptedSecret = await this.encrypt(secret);
    const encryptedBackupCodes = await Promise.all(
      backupCodes.map(code => this.encrypt(code))
    );

    // Store in database with proper encryption
    await database.query(`
      INSERT INTO user_mfa_settings (user_id, secret, backup_codes, created_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (user_id) DO UPDATE SET
        secret = $2, backup_codes = $3, updated_at = CURRENT_TIMESTAMP
    `, [userId, encryptedSecret, JSON.stringify(encryptedBackupCodes)]);
  }
}
```

### 1.2 JWT Token Management with Refresh Tokens
```typescript
// src/lib/auth/jwt.ts
import jwt from 'jsonwebtoken';
import { Redis } from 'ioredis';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  permissions: string[];
  sessionId: string;
}

export class JWTService {
  private readonly redis = new Redis(process.env.REDIS_URL);
  private readonly accessTokenSecret = process.env.JWT_ACCESS_SECRET!;
  private readonly refreshTokenSecret = process.env.JWT_REFRESH_SECRET!;
  
  async generateTokenPair(payload: Omit<JWTPayload, 'sessionId'>): Promise<TokenPair> {
    const sessionId = this.generateSessionId();
    const fullPayload: JWTPayload = { ...payload, sessionId };
    
    const accessToken = jwt.sign(fullPayload, this.accessTokenSecret, {
      expiresIn: '15m',
      issuer: 'dmosmm-downloads',
      audience: 'dmosmm-app'
    });
    
    const refreshToken = jwt.sign(
      { userId: payload.userId, sessionId },
      this.refreshTokenSecret,
      { expiresIn: '7d' }
    );
    
    // Store refresh token in Redis with expiration
    await this.redis.setex(`refresh:${sessionId}`, 7 * 24 * 3600, refreshToken);
    
    // Store active session
    await this.redis.setex(`session:${sessionId}`, 7 * 24 * 3600, JSON.stringify({
      userId: payload.userId,
      email: payload.email,
      lastActivity: Date.now()
    }));
    
    return { accessToken, refreshToken };
  }

  async verifyAccessToken(token: string): Promise<JWTPayload | null> {
    try {
      const payload = jwt.verify(token, this.accessTokenSecret) as JWTPayload;
      
      // Check if session is still active
      const sessionExists = await this.redis.exists(`session:${payload.sessionId}`);
      if (!sessionExists) {
        throw new Error('Session expired');
      }
      
      // Update last activity
      await this.updateSessionActivity(payload.sessionId);
      
      return payload;
    } catch (error) {
      return null;
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<string | null> {
    try {
      const payload = jwt.verify(refreshToken, this.refreshTokenSecret) as any;
      const storedToken = await this.redis.get(`refresh:${payload.sessionId}`);
      
      if (storedToken !== refreshToken) {
        // Token rotation - invalidate all sessions for this user
        await this.invalidateUserSessions(payload.userId);
        throw new Error('Invalid refresh token');
      }
      
      // Get user data and generate new access token
      const user = await this.getUserData(payload.userId);
      if (!user) throw new Error('User not found');
      
      const newAccessToken = jwt.sign({
        userId: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
        sessionId: payload.sessionId
      }, this.accessTokenSecret, { expiresIn: '15m' });
      
      return newAccessToken;
    } catch (error) {
      return null;
    }
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.redis.del(`refresh:${sessionId}`, `session:${sessionId}`);
  }

  private generateSessionId(): string {
    return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async updateSessionActivity(sessionId: string): Promise<void> {
    const session = await this.redis.get(`session:${sessionId}`);
    if (session) {
      const sessionData = JSON.parse(session);
      sessionData.lastActivity = Date.now();
      await this.redis.setex(`session:${sessionId}`, 7 * 24 * 3600, JSON.stringify(sessionData));
    }
  }
}
```

### 1.3 Role-Based Access Control (RBAC)
```typescript
// src/lib/auth/rbac.ts
interface Permission {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

interface Role {
  name: string;
  permissions: Permission[];
  inherits?: string[];
}

export class RBACService {
  private roles: Map<string, Role> = new Map();

  constructor() {
    this.initializeRoles();
  }

  private initializeRoles(): void {
    const roles: Role[] = [
      {
        name: 'guest',
        permissions: [
          { resource: 'downloads', action: 'read', conditions: { limit: 5 } }
        ]
      },
      {
        name: 'user',
        permissions: [
          { resource: 'downloads', action: '*' },
          { resource: 'queues', action: '*', conditions: { owner: true } },
          { resource: 'collections', action: '*', conditions: { owner: true } },
          { resource: 'ai-analysis', action: 'read' }
        ],
        inherits: ['guest']
      },
      {
        name: 'premium',
        permissions: [
          { resource: 'downloads', action: '*', conditions: { limit: 50 } },
          { resource: 'ai-analysis', action: '*' },
          { resource: 'export', action: '*' },
          { resource: 'api', action: '*' }
        ],
        inherits: ['user']
      },
      {
        name: 'admin',
        permissions: [
          { resource: '*', action: '*' }
        ],
        inherits: ['premium']
      }
    ];

    roles.forEach(role => this.roles.set(role.name, role));
  }

  hasPermission(userRole: string, resource: string, action: string, context?: any): boolean {
    const permissions = this.getUserPermissions(userRole);
    
    return permissions.some(permission => {
      // Check resource match
      const resourceMatch = permission.resource === '*' || permission.resource === resource;
      if (!resourceMatch) return false;
      
      // Check action match
      const actionMatch = permission.action === '*' || permission.action === action;
      if (!actionMatch) return false;
      
      // Check conditions
      if (permission.conditions) {
        return this.evaluateConditions(permission.conditions, context);
      }
      
      return true;
    });
  }

  private getUserPermissions(roleName: string): Permission[] {
    const role = this.roles.get(roleName);
    if (!role) return [];
    
    let permissions = [...role.permissions];
    
    // Add inherited permissions
    if (role.inherits) {
      for (const inheritedRole of role.inherits) {
        permissions = [...permissions, ...this.getUserPermissions(inheritedRole)];
      }
    }
    
    return permissions;
  }

  private evaluateConditions(conditions: Record<string, any>, context: any): boolean {
    for (const [key, value] of Object.entries(conditions)) {
      switch (key) {
        case 'owner':
          if (value && context?.userId !== context?.resourceOwnerId) return false;
          break;
        case 'limit':
          if (context?.count && context.count > value) return false;
          break;
        default:
          if (context?.[key] !== value) return false;
      }
    }
    return true;
  }
}
```

## 2. Input Validation & Sanitization

### 2.1 Comprehensive Validation Schema
```typescript
// src/lib/validation/schemas.ts
import { z } from 'zod';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const purify = DOMPurify(window);

// URL validation with security checks
const urlSchema = z.string()
  .url()
  .refine((url) => {
    const parsed = new URL(url);
    
    // Block local/private IPs
    const blockedHosts = [
      'localhost', '127.0.0.1', '0.0.0.0',
      '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16',
      '169.254.0.0/16', 'fc00::/7'
    ];
    
    if (blockedHosts.some(blocked => parsed.hostname.includes(blocked))) {
      return false;
    }
    
    // Allow only HTTP/HTTPS
    return ['http:', 'https:'].includes(parsed.protocol);
  }, 'Invalid or blocked URL');

// File validation
const fileSchema = z.object({
  filename: z.string()
    .min(1)
    .max(255)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid filename characters'),
  
  type: z.enum(['image', 'video', 'audio', 'document']),
  
  size: z.number()
    .min(1)
    .max(100 * 1024 * 1024), // 100MB max
    
  url: urlSchema
});

// Queue validation
const queueSchema = z.object({
  name: z.string()
    .min(1)
    .max(100)
    .transform(val => purify.sanitize(val)),
    
  description: z.string()
    .max(500)
    .optional()
    .transform(val => val ? purify.sanitize(val) : undefined),
    
  urls: z.array(urlSchema)
    .min(1)
    .max(50),
    
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal')
});

// Collection validation
const collectionSchema = z.object({
  name: z.string()
    .min(1)
    .max(100)
    .transform(val => purify.sanitize(val)),
    
  description: z.string()
    .max(1000)
    .optional()
    .transform(val => val ? purify.sanitize(val) : undefined),
    
  visibility: z.enum(['private', 'public', 'shared', 'unlisted']).default('private'),
  
  tags: z.array(z.string().min(1).max(50)).max(20)
});

// User preferences validation
const userPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']).default('light'),
  language: z.string().regex(/^[a-z]{2}$/),
  maxConcurrentDownloads: z.number().min(1).max(10),
  autoRetryFailed: z.boolean(),
  enableAIAnalysis: z.boolean(),
  qualityThreshold: z.number().min(0).max(100)
});

export const schemas = {
  url: urlSchema,
  file: fileSchema,
  queue: queueSchema,
  collection: collectionSchema,
  userPreferences: userPreferencesSchema
};
```

### 2.2 Advanced Input Sanitization
```typescript
// src/lib/validation/sanitizer.ts
import { escape } from 'html-escaper';
import validator from 'validator';

export class InputSanitizer {
  static sanitizeString(input: string, options: {
    maxLength?: number;
    allowHtml?: boolean;
    removeSpecialChars?: boolean;
  } = {}): string {
    let sanitized = input.trim();
    
    // Length check
    if (options.maxLength) {
      sanitized = sanitized.substring(0, options.maxLength);
    }
    
    // HTML handling
    if (!options.allowHtml) {
      sanitized = escape(sanitized);
    } else {
      // Use DOMPurify for HTML content
      sanitized = purify.sanitize(sanitized, {
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'],
        ALLOWED_ATTR: []
      });
    }
    
    // Remove special characters if needed
    if (options.removeSpecialChars) {
      sanitized = sanitized.replace(/[<>\"'%;&()+]/g, '');
    }
    
    return sanitized;
  }

  static sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace invalid chars
      .replace(/_{2,}/g, '_') // Remove multiple underscores
      .replace(/^[._]|[._]$/g, '') // Remove leading/trailing dots/underscores
      .substring(0, 255); // Limit length
  }

  static validateAndSanitizeUrl(url: string): string | null {
    try {
      // Basic validation
      if (!validator.isURL(url, {
        protocols: ['http', 'https'],
        require_protocol: true
      })) {
        return null;
      }

      const parsed = new URL(url);
      
      // Security checks
      if (this.isPrivateIP(parsed.hostname)) {
        return null;
      }
      
      // Normalize URL
      parsed.hash = ''; // Remove fragment
      return parsed.toString();
    } catch {
      return null;
    }
  }

  private static isPrivateIP(hostname: string): boolean {
    const privateRanges = [
      /^127\./, // 127.x.x.x
      /^10\./, // 10.x.x.x
      /^192\.168\./, // 192.168.x.x
      /^172\.(1[6-9]|2[0-9]|3[01])\./, // 172.16.x.x - 172.31.x.x
      /^::1$/, // IPv6 localhost
      /^fc00::/i, // IPv6 private
    ];
    
    return privateRanges.some(range => range.test(hostname)) || 
           hostname === 'localhost';
  }
}
```

## 3. Rate Limiting & DDoS Protection

### 3.1 Multi-tier Rate Limiting
```typescript
// src/lib/security/rateLimiter.ts
import { Redis } from 'ioredis';

interface RateLimitRule {
  window: number; // seconds
  limit: number;
  action: 'block' | 'delay' | 'captcha';
}

interface RateLimitConfig {
  global: RateLimitRule;
  perUser: RateLimitRule;
  perIP: RateLimitRule;
  perEndpoint: Record<string, RateLimitRule>;
}

export class RateLimiter {
  private redis: Redis;
  private config: RateLimitConfig;

  constructor(redis: Redis) {
    this.redis = redis;
    this.config = {
      global: { window: 60, limit: 10000, action: 'block' },
      perUser: { window: 60, limit: 100, action: 'delay' },
      perIP: { window: 60, limit: 50, action: 'captcha' },
      perEndpoint: {
        '/api/download': { window: 60, limit: 10, action: 'block' },
        '/api/upload': { window: 300, limit: 5, action: 'block' },
        '/api/auth/login': { window: 300, limit: 5, action: 'captcha' }
      }
    };
  }

  async checkRateLimit(
    identifier: string,
    type: 'global' | 'user' | 'ip' | 'endpoint',
    endpoint?: string
  ): Promise<{ allowed: boolean; action?: string; resetTime?: number }> {
    const rule = this.getRule(type, endpoint);
    const key = `ratelimit:${type}:${identifier}`;
    
    const current = await this.redis.incr(key);
    
    if (current === 1) {
      await this.redis.expire(key, rule.window);
    }
    
    const ttl = await this.redis.ttl(key);
    
    if (current > rule.limit) {
      return {
        allowed: false,
        action: rule.action,
        resetTime: Date.now() + (ttl * 1000)
      };
    }
    
    return { allowed: true };
  }

  async applyRateLimitHeaders(
    response: any,
    identifier: string,
    type: 'global' | 'user' | 'ip' | 'endpoint',
    endpoint?: string
  ): Promise<void> {
    const rule = this.getRule(type, endpoint);
    const key = `ratelimit:${type}:${identifier}`;
    
    const [current, ttl] = await Promise.all([
      this.redis.get(key),
      this.redis.ttl(key)
    ]);
    
    const remaining = Math.max(0, rule.limit - parseInt(current || '0'));
    const resetTime = Date.now() + (ttl * 1000);
    
    response.setHeader('X-RateLimit-Limit', rule.limit);
    response.setHeader('X-RateLimit-Remaining', remaining);
    response.setHeader('X-RateLimit-Reset', resetTime);
  }

  private getRule(type: string, endpoint?: string): RateLimitRule {
    if (type === 'endpoint' && endpoint && this.config.perEndpoint[endpoint]) {
      return this.config.perEndpoint[endpoint];
    }
    
    return this.config[type as keyof RateLimitConfig] as RateLimitRule;
  }

  // Sliding window rate limiter for more precise control
  async slidingWindowRateLimit(
    identifier: string,
    windowSize: number,
    limit: number
  ): Promise<boolean> {
    const key = `sliding:${identifier}`;
    const now = Date.now();
    const pipeline = this.redis.pipeline();
    
    // Remove old entries
    pipeline.zremrangebyscore(key, 0, now - windowSize * 1000);
    
    // Count current entries
    pipeline.zcard(key);
    
    // Add current request
    pipeline.zadd(key, now, `${now}-${Math.random()}`);
    
    // Set expiration
    pipeline.expire(key, Math.ceil(windowSize));
    
    const results = await pipeline.exec();
    const currentCount = results?.[1]?.[1] as number;
    
    return currentCount < limit;
  }
}
```

### 3.2 DDoS Protection Middleware
```typescript
// src/lib/security/ddosProtection.ts
import { Request, Response, NextFunction } from 'express';

interface DDoSConfig {
  maxConcurrentRequests: number;
  maxRequestsPerWindow: number;
  windowSizeMs: number;
  suspiciousThreshold: number;
}

export class DDoSProtection {
  private activeConnections = new Map<string, number>();
  private requestHistory = new Map<string, number[]>();
  private blockedIPs = new Set<string>();
  
  constructor(private config: DDoSConfig) {}

  middleware() {
    return async (req: Request, res: Response, next: NextFunction) => {
      const clientIP = this.getClientIP(req);
      
      // Check if IP is blocked
      if (this.blockedIPs.has(clientIP)) {
        return res.status(429).json({ error: 'IP temporarily blocked' });
      }
      
      // Check concurrent connections
      const concurrent = this.activeConnections.get(clientIP) || 0;
      if (concurrent >= this.config.maxConcurrentRequests) {
        this.blockIP(clientIP, 300); // Block for 5 minutes
        return res.status(429).json({ error: 'Too many concurrent requests' });
      }
      
      // Update connection count
      this.activeConnections.set(clientIP, concurrent + 1);
      
      // Check request frequency
      if (this.isRequestFrequencyExceeded(clientIP)) {
        this.blockIP(clientIP, 600); // Block for 10 minutes
        return res.status(429).json({ error: 'Request frequency exceeded' });
      }
      
      // Clean up on response finish
      res.on('finish', () => {
        const currentConnections = this.activeConnections.get(clientIP) || 0;
        if (currentConnections > 0) {
          this.activeConnections.set(clientIP, currentConnections - 1);
        }
      });
      
      next();
    };
  }

  private getClientIP(req: Request): string {
    return req.headers['x-forwarded-for'] as string ||
           req.headers['x-real-ip'] as string ||
           req.connection.remoteAddress ||
           req.socket.remoteAddress ||
           req.ip ||
           '0.0.0.0';
  }

  private isRequestFrequencyExceeded(ip: string): boolean {
    const now = Date.now();
    const history = this.requestHistory.get(ip) || [];
    
    // Remove old entries
    const filtered = history.filter(time => 
      now - time < this.config.windowSizeMs
    );
    
    // Add current request
    filtered.push(now);
    this.requestHistory.set(ip, filtered);
    
    return filtered.length > this.config.maxRequestsPerWindow;
  }

  private blockIP(ip: string, durationSeconds: number): void {
    this.blockedIPs.add(ip);
    setTimeout(() => {
      this.blockedIPs.delete(ip);
    }, durationSeconds * 1000);
  }

  // Advanced pattern detection
  detectMaliciousPatterns(req: Request): boolean {
    const suspiciousPatterns = [
      /union.*select/i,
      /script.*src/i,
      /<script[^>]*>/i,
      /javascript:/i,
      /\.\.\/.*\.\.\/.*\.\.\//,
      /\/proc\/self\/environ/i,
      /\/etc\/passwd/i
    ];
    
    const checkStrings = [
      req.url,
      JSON.stringify(req.query),
      JSON.stringify(req.body),
      req.headers['user-agent'] || ''
    ];
    
    return suspiciousPatterns.some(pattern =>
      checkStrings.some(str => pattern.test(str))
    );
  }
}
```

## 4. Secure File Handling

### 4.1 File Upload Security
```typescript
// src/lib/security/fileHandler.ts
import crypto from 'crypto';
import path from 'path';
import sharp from 'sharp';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';

interface FileValidationResult {
  isValid: boolean;
  errors: string[];
  metadata?: {
    mimeType: string;
    size: number;
    dimensions?: { width: number; height: number };
  };
}

export class SecureFileHandler {
  private readonly maxFileSize = 100 * 1024 * 1024; // 100MB
  private readonly allowedMimeTypes = new Set([
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg',
    'application/pdf', 'text/plain'
  ]);

  async validateFile(filePath: string): Promise<FileValidationResult> {
    const errors: string[] = [];
    
    try {
      const stats = await fs.stat(filePath);
      
      // Size check
      if (stats.size > this.maxFileSize) {
        errors.push(`File size exceeds limit (${this.maxFileSize} bytes)`);
      }
      
      // MIME type detection using file content
      const mimeType = await this.detectMimeType(filePath);
      if (!this.allowedMimeTypes.has(mimeType)) {
        errors.push(`File type not allowed: ${mimeType}`);
      }
      
      // Additional validation based on file type
      const additionalChecks = await this.performAdditionalChecks(filePath, mimeType);
      errors.push(...additionalChecks.errors);
      
      return {
        isValid: errors.length === 0,
        errors,
        metadata: {
          mimeType,
          size: stats.size,
          ...additionalChecks.metadata
        }
      };
    } catch (error) {
      return {
        isValid: false,
        errors: [`File validation failed: ${error.message}`]
      };
    }
  }

  private async detectMimeType(filePath: string): Promise<string> {
    const { fileTypeFromFile } = await import('file-type');
    const type = await fileTypeFromFile(filePath);
    return type?.mime || 'application/octet-stream';
  }

  private async performAdditionalChecks(
    filePath: string, 
    mimeType: string
  ): Promise<{ errors: string[], metadata?: any }> {
    const errors: string[] = [];
    let metadata: any = {};
    
    if (mimeType.startsWith('image/')) {
      try {
        // Validate image and extract metadata
        const imageInfo = await sharp(filePath).metadata();
        metadata.dimensions = {
          width: imageInfo.width,
          height: imageInfo.height
        };
        
        // Check for malicious content in EXIF data
        if (imageInfo.exif) {
          const suspiciousPatterns = /<script|javascript:/i;
          if (suspiciousPatterns.test(imageInfo.exif.toString())) {
            errors.push('Suspicious content detected in image metadata');
          }
        }
      } catch (error) {
        errors.push('Invalid image file');
      }
    }
    
    // Scan file content for malicious patterns
    const contentCheck = await this.scanFileContent(filePath);
    if (!contentCheck.safe) {
      errors.push('Malicious content detected');
    }
    
    return { errors, metadata };
  }

  private async scanFileContent(filePath: string): Promise<{ safe: boolean }> {
    const maliciousPatterns = [
      /<script[^>]*>/i,
      /javascript:/i,
      /vbscript:/i,
      /onload\s*=/i,
      /onerror\s*=/i,
      /<iframe[^>]*>/i,
      /<object[^>]*>/i,
      /<embed[^>]*>/i
    ];
    
    try {
      const content = await fs.readFile(filePath, 'utf8');
      const isMalicious = maliciousPatterns.some(pattern => 
        pattern.test(content)
      );
      return { safe: !isMalicious };
    } catch {
      // Binary files can't be read as text, assume safe for now
      return { safe: true };
    }
  }

  async sanitizeFileName(originalName: string): Promise<string> {
    // Remove directory traversal attempts
    const basename = path.basename(originalName);
    
    // Replace dangerous characters
    const sanitized = basename
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^[._]|[._]$/g, '');
    
    // Ensure file has safe extension
    const ext = path.extname(sanitized).toLowerCase();
    const allowedExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.webp',
      '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg',
      '.pdf', '.txt'
    ];
    
    if (!allowedExtensions.includes(ext)) {
      return `${sanitized}.txt`; // Force safe extension
    }
    
    return sanitized;
  }

  async secureFileMove(sourcePath: string, destPath: string): Promise<void> {
    // Ensure destination is within allowed directory
    const resolvedDest = path.resolve(destPath);
    const allowedDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
    
    if (!resolvedDest.startsWith(allowedDir)) {
      throw new Error('Invalid destination path');
    }
    
    // Use streaming copy to avoid loading entire file into memory
    await pipeline(
      createReadStream(sourcePath),
      createWriteStream(destPath)
    );
    
    // Verify file integrity
    const [sourceHash, destHash] = await Promise.all([
      this.calculateFileHash(sourcePath),
      this.calculateFileHash(destPath)
    ]);
    
    if (sourceHash !== destHash) {
      await fs.unlink(destPath);
      throw new Error('File integrity check failed');
    }
    
    await fs.unlink(sourcePath);
  }

  private async calculateFileHash(filePath: string): Promise<string> {
    const hash = crypto.createHash('sha256');
    const stream = createReadStream(filePath);
    
    for await (const chunk of stream) {
      hash.update(chunk);
    }
    
    return hash.digest('hex');
  }
}
```

### 4.2 Download Security
```typescript
// src/lib/security/downloadSecurity.ts
import { URL } from 'url';
import axios, { AxiosResponse } from 'axios';

interface DownloadValidation {
  isAllowed: boolean;
  reason?: string;
  contentType?: string;
  contentLength?: number;
}

export class DownloadSecurity {
  private readonly blockedDomains = new Set([
    'localhost',
    '127.0.0.1',
    '10.0.0.0/8',
    '172.16.0.0/12',
    '192.168.0.0/16'
  ]);

  private readonly maxFileSize = 100 * 1024 * 1024; // 100MB
  private readonly allowedContentTypes = new Set([
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav',
    'application/pdf', 'text/plain'
  ]);

  async validateDownloadUrl(url: string): Promise<DownloadValidation> {
    try {
      const parsedUrl = new URL(url);
      
      // Check protocol
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return { isAllowed: false, reason: 'Invalid protocol' };
      }
      
      // Check for blocked domains/IPs
      if (this.isBlockedHost(parsedUrl.hostname)) {
        return { isAllowed: false, reason: 'Blocked host' };
      }
      
      // Perform HEAD request to check content
      const headResponse = await this.performHeadRequest(url);
      
      // Check content type
      const contentType = headResponse.headers['content-type']?.split(';')[0];
      if (!this.allowedContentTypes.has(contentType)) {
        return { 
          isAllowed: false, 
          reason: `Content type not allowed: ${contentType}` 
        };
      }
      
      // Check file size
      const contentLength = parseInt(headResponse.headers['content-length'] || '0');
      if (contentLength > this.maxFileSize) {
        return { 
          isAllowed: false, 
          reason: 'File too large',
          contentLength 
        };
      }
      
      return {
        isAllowed: true,
        contentType,
        contentLength
      };
    } catch (error) {
      return { 
        isAllowed: false, 
        reason: `Validation failed: ${error.message}` 
      };
    }
  }

  private async performHeadRequest(url: string): Promise<AxiosResponse> {
    return axios.head(url, {
      timeout: 10000,
      maxRedirects: 3,
      headers: {
        'User-Agent': 'DMOSMM-Downloads/1.0',
        'Accept': '*/*'
      },
      validateStatus: (status) => status < 400
    });
  }

  private isBlockedHost(hostname: string): boolean {
    // Check exact matches
    if (this.blockedDomains.has(hostname)) return true;
    
    // Check IP ranges (simplified check)
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (ipRegex.test(hostname)) {
      const parts = hostname.split('.').map(Number);
      
      // Private IP ranges
      if (parts[0] === 10) return true;
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
      if (parts[0] === 192 && parts[1] === 168) return true;
      if (parts[0] === 127) return true;
    }
    
    return false;
  }

  async createSecureDownloadHeaders(): Promise<Record<string, string>> {
    return {
      'User-Agent': 'DMOSMM-Downloads/1.0',
      'Accept': 'image/*,video/*,audio/*,application/pdf,text/plain',
      'Accept-Language': 'en-US,en;q=0.9',
      'Cache-Control': 'no-cache',
      'Connection': 'close',
      'X-Forwarded-For': '' // Don't forward user IP
    };
  }
}
```

## 5. Audit Logging & Monitoring

### 5.1 Comprehensive Audit System
```typescript
// src/lib/security/auditLogger.ts
import { createHash } from 'crypto';

interface AuditEvent {
  id: string;
  timestamp: Date;
  userId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  action: string;
  resource: string;
  resourceId?: string;
  success: boolean;
  details?: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  checksum: string;
}

export class AuditLogger {
  private readonly secretKey = process.env.AUDIT_SECRET_KEY!;

  async log(event: Omit<AuditEvent, 'id' | 'timestamp' | 'checksum'>): Promise<void> {
    const auditEvent: AuditEvent = {
      id: this.generateEventId(),
      timestamp: new Date(),
      checksum: '',
      ...event
    };
    
    // Generate checksum for integrity
    auditEvent.checksum = this.generateChecksum(auditEvent);
    
    // Store in database
    await this.storeAuditEvent(auditEvent);
    
    // Send to external logging service for critical events
    if (auditEvent.severity === 'critical') {
      await this.sendToExternalLogger(auditEvent);
    }
    
    // Trigger alerts for security events
    if (this.isSecurityEvent(auditEvent)) {
      await this.triggerSecurityAlert(auditEvent);
    }
  }

  private generateEventId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateChecksum(event: Omit<AuditEvent, 'checksum'>): string {
    const dataToHash = JSON.stringify(event);
    return createHash('sha256')
      .update(dataToHash + this.secretKey)
      .digest('hex');
  }

  private async storeAuditEvent(event: AuditEvent): Promise<void> {
    await database.query(`
      INSERT INTO audit_logs (
        id, timestamp, user_id, session_id, ip_address, user_agent,
        action, resource, resource_id, success, details, severity, checksum
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    `, [
      event.id, event.timestamp, event.userId, event.sessionId,
      event.ipAddress, event.userAgent, event.action, event.resource,
      event.resourceId, event.success, JSON.stringify(event.details),
      event.severity, event.checksum
    ]);
  }

  private isSecurityEvent(event: AuditEvent): boolean {
    const securityActions = [
      'login_failed', 'access_denied', 'privilege_escalation',
      'suspicious_download', 'rate_limit_exceeded', 'malicious_content_detected'
    ];
    
    return securityActions.includes(event.action) || 
           event.severity === 'critical' ||
           !event.success;
  }

  private async triggerSecurityAlert(event: AuditEvent): Promise<void> {
    // Implementation would send alerts via email, Slack, etc.
    console.warn('Security Alert:', event);
  }

  // Audit event integrity verification
  async verifyAuditIntegrity(eventId: string): Promise<boolean> {
    const event = await this.getAuditEvent(eventId);
    if (!event) return false;
    
    const { checksum, ...eventData } = event;
    const calculatedChecksum = this.generateChecksum(eventData);
    
    return checksum === calculatedChecksum;
  }
}
```

### 5.2 Security Monitoring Dashboard
```typescript
// src/lib/security/securityMonitor.ts
import { Redis } from 'ioredis';

interface SecurityMetric {
  name: string;
  value: number;
  threshold: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export class SecurityMonitor {
  private redis: Redis;
  private metrics: Map<string, SecurityMetric> = new Map();

  constructor(redis: Redis) {
    this.redis = redis;
    this.initializeMetrics();
  }

  private initializeMetrics(): void {
    const defaultMetrics: SecurityMetric[] = [
      { name: 'failed_logins', value: 0, threshold: 10, severity: 'medium' },
      { name: 'blocked_ips', value: 0, threshold: 50, severity: 'high' },
      { name: 'malicious_uploads', value: 0, threshold: 5, severity: 'critical' },
      { name: 'rate_limit_hits', value: 0, threshold: 100, severity: 'low' },
      { name: 'suspicious_downloads', value: 0, threshold: 20, severity: 'medium' }
    ];
    
    defaultMetrics.forEach(metric => this.metrics.set(metric.name, metric));
  }

  async incrementMetric(name: string, amount: number = 1): Promise<void> {
    const key = `security_metric:${name}`;
    const newValue = await this.redis.incrby(key, amount);
    
    const metric = this.metrics.get(name);
    if (metric) {
      metric.value = newValue;
      
      if (newValue >= metric.threshold) {
        await this.handleThresholdExceeded(metric);
      }
    }
  }

  async getSecurityDashboard(): Promise<{
    metrics: SecurityMetric[];
    alerts: any[];
    recentEvents: any[];
  }> {
    const metrics = Array.from(this.metrics.values());
    
    const alerts = await this.getActiveAlerts();
    const recentEvents = await this.getRecentSecurityEvents();
    
    return { metrics, alerts, recentEvents };
  }

  private async handleThresholdExceeded(metric: SecurityMetric): Promise<void> {
    const alert = {
      id: `alert_${Date.now()}`,
      metric: metric.name,
      value: metric.value,
      threshold: metric.threshold,
      severity: metric.severity,
      timestamp: new Date(),
      resolved: false
    };
    
    await this.redis.lpush('security_alerts', JSON.stringify(alert));
    
    // Send notification based on severity
    if (metric.severity === 'critical') {
      await this.sendCriticalAlert(alert);
    }
  }

  private async sendCriticalAlert(alert: any): Promise<void> {
    // Implementation would send immediate notifications
    console.error('CRITICAL SECURITY ALERT:', alert);
  }

  async generateSecurityReport(): Promise<{
    summary: any;
    recommendations: string[];
    trends: any[];
  }> {
    const summary = await this.getSecuritySummary();
    const recommendations = this.generateRecommendations(summary);
    const trends = await this.getSecurityTrends();
    
    return { summary, recommendations, trends };
  }

  private generateRecommendations(summary: any): string[] {
    const recommendations: string[] = [];
    
    if (summary.failed_logins > 50) {
      recommendations.push('Consider implementing stricter password policies');
    }
    
    if (summary.blocked_ips > 20) {
      recommendations.push('Review and update IP blocking rules');
    }
    
    if (summary.malicious_uploads > 0) {
      recommendations.push('Enhance file scanning capabilities');
    }
    
    return recommendations;
  }
}
```

## 6. Content Security Policy (CSP)

### 6.1 Strict CSP Implementation
```typescript
// src/lib/security/csp.ts
export class CSPBuilder {
  static buildCSPHeader(): string {
    const directives = {
      'default-src': ["'self'"],
      'script-src': [
        "'self'",
        "'nonce-{{NONCE}}'",
        'https://cdn.jsdelivr.net',
        // Remove 'unsafe-inline' and 'unsafe-eval' in production
      ],
      'style-src': [
        "'self'",
        "'nonce-{{NONCE}}'",
        'https://fonts.googleapis.com'
      ],
      'img-src': [
        "'self'",
        'data:',
        'blob:',
        'https:'
      ],
      'font-src': [
        "'self'",
        'https://fonts.gstatic.com'
      ],
      'connect-src': [
        "'self'",
        'https://api.dmosmm.com',
        'wss://api.dmosmm.com'
      ],
      'media-src': ["'self'", 'blob:', 'data:'],
      'object-src': ["'none'"],
      'frame-src': ["'none'"],
      'worker-src': ["'self'"],
      'frame-ancestors': ["'none'"],
      'form-action': ["'self'"],
      'base-uri': ["'self'"],
      'manifest-src': ["'self'"]
    };

    return Object.entries(directives)
      .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
      .join('; ');
  }

  static generateNonce(): string {
    return Buffer.from(crypto.randomBytes(16)).toString('base64');
  }
}
```

## 7. Security Headers Middleware

```typescript
// src/lib/security/headers.ts
import { Request, Response, NextFunction } from 'express';

export function securityHeaders() {
  return (req: Request, res: Response, next: NextFunction) => {
    // Generate nonce for CSP
    const nonce = CSPBuilder.generateNonce();
    req.nonce = nonce;
    
    // Set security headers
    const csp = CSPBuilder.buildCSPHeader().replace('{{NONCE}}', nonce);
    res.setHeader('Content-Security-Policy', csp);
    
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    
    // HSTS (only on HTTPS)
    if (req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    
    // Remove sensitive headers
    res.removeHeader('X-Powered-By');
    res.removeHeader('Server');
    
    next();
  };
}
```

This comprehensive security implementation provides multiple layers of protection including authentication, authorization, input validation, rate limiting, secure file handling, audit logging, and security monitoring. The system is designed to be both secure and scalable while maintaining good performance.
