import crypto from 'crypto';
import { z } from 'zod';
import { sanitizePlainText, sanitizeUrl } from '../security';
import { logEvent, SecurityEventType, SecuritySeverity } from './monitoring';
import { NextRequest } from 'next/server';

/**
 * Advanced URL Security System
 * Provides URL encryption, sanitization, validation, and secure token generation
 */

export interface SecureUrlOptions {
  expiresIn?: number; // Expiration time in milliseconds
  maxUses?: number; // Maximum number of uses
  ipRestriction?: string; // Restrict to specific IP
  userRestriction?: string; // Restrict to specific user ID
  domainRestriction?: string[]; // Allowed domains
  requireAuth?: boolean; // Require authentication
  encryptionKey?: string; // Custom encryption key
}

export interface EncryptedUrlData {
  originalUrl: string;
  encryptedUrl: string;
  token: string;
  expiresAt?: Date;
  maxUses?: number;
  remainingUses: number;
  restrictions: UrlRestrictions;
  signature: string;
}

export interface UrlRestrictions {
  ip?: string;
  userId?: string;
  domains?: string[];
  requireAuth: boolean;
}

export interface UrlValidationResult {
  isValid: boolean;
  originalUrl?: string;
  restrictions?: UrlRestrictions;
  remainingUses?: number;
  errors: string[];
  securityScore: number;
  threats: UrlThreat[];
}

export interface UrlThreat {
  type: 'MALICIOUS_DOMAIN' | 'PHISHING' | 'MALWARE' | 'XSS' | 'INJECTION' | 'REDIRECT' | 'SUSPICIOUS_PARAMS';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  confidence: number;
}

// Security configuration
const URL_SECURITY_CONFIG = {
  encryption: {
    algorithm: 'aes-256-gcm' as const,
    keyLength: 32,
    ivLength: 16,
    tagLength: 16,
    saltLength: 32,
  },
  validation: {
    maxUrlLength: 2000,
    maxParamCount: 50,
    maxParamLength: 500,
    allowedProtocols: ['http:', 'https:'],
    blockedDomains: [
      // Add known malicious domains
      'malicious-site.com',
      'phishing-site.net',
    ],
    suspiciousDomains: [
      // Domains that require additional validation
      'suspicious-site.com',
    ],
    trustedDomains: [
      // Add trusted domains for downloads
      'shutterstock.com',
      'stock.adobe.com',
      'istockphoto.com',
      'freepik.com',
      'depositphotos.com',
    ],
  },
  tokens: {
    defaultExpiration: 24 * 60 * 60 * 1000, // 24 hours
    maxExpiration: 7 * 24 * 60 * 60 * 1000, // 7 days
    defaultMaxUses: 5,
    maxMaxUses: 100,
  },
};

// URL validation schemas
const urlValidationSchema = z.object({
  url: z.string()
    .max(URL_SECURITY_CONFIG.validation.maxUrlLength)
    .regex(/^https?:\/\//, 'URL must start with http:// or https://'),
  options: z.object({
    expiresIn: z.number().max(URL_SECURITY_CONFIG.tokens.maxExpiration).optional(),
    maxUses: z.number().max(URL_SECURITY_CONFIG.tokens.maxMaxUses).optional(),
    ipRestriction: z.string().regex(/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, 'Invalid IP address').optional(),
    userRestriction: z.string().uuid().optional(),
    domainRestriction: z.array(z.string()).optional(),
    requireAuth: z.boolean().default(false),
  }).optional(),
});

// In-memory store (use Redis in production)
const encryptedUrlStore = new Map<string, EncryptedUrlData>();
const urlUsageStats = new Map<string, { uses: number; lastUsed: Date; userAgents: Set<string> }>();

/**
 * Generate a secure encryption key
 */
function generateEncryptionKey(): string {
  return crypto.randomBytes(URL_SECURITY_CONFIG.encryption.keyLength).toString('hex');
}

/**
 * Get or generate master encryption key
 */
function getMasterKey(): string {
  return process.env.URL_ENCRYPTION_KEY || generateEncryptionKey();
}

/**
 * Create secure token for URL
 */
export function createSecureToken(data: string): string {
  const timestamp = Date.now().toString();
  const randomBytes = crypto.randomBytes(16).toString('hex');
  const payload = `${data}:${timestamp}:${randomBytes}`;
  
  const hash = crypto.createHmac('sha256', getMasterKey())
    .update(payload)
    .digest('hex');
    
  return `${Buffer.from(payload).toString('base64')}.${hash}`;
}

/**
 * Verify secure token
 */
function verifySecureToken(token: string, originalData: string): boolean {
  try {
    const [payloadBase64, expectedHash] = token.split('.');
    const payload = Buffer.from(payloadBase64, 'base64').toString();
    
    const actualHash = crypto.createHmac('sha256', getMasterKey())
      .update(payload)
      .digest('hex');
      
    if (actualHash !== expectedHash) {
      return false;
    }
    
    const [data, timestamp] = payload.split(':');
    return data === originalData;
  } catch {
    return false;
  }
}

/**
 * Encrypt URL with advanced security features
 */
export async function encryptUrl(
  url: string, 
  options: SecureUrlOptions = {},
  request?: NextRequest
): Promise<EncryptedUrlData> {
  try {
    // Validate input
    const validation = urlValidationSchema.safeParse({ url, options });
    if (!validation.success) {
      throw new Error(`Invalid input: ${validation.error.message}`);
    }

    // Sanitize the URL
    const sanitizedUrl = sanitizeUrl(url);
    if (!sanitizedUrl) {
      throw new Error('URL sanitization failed');
    }

    // Security validation
    const urlValidation = await validateUrlSecurity(sanitizedUrl, request);
    if (!urlValidation.isValid) {
      throw new Error(`URL security validation failed: ${urlValidation.errors.join(', ')}`);
    }

    // Generate encryption components
    const masterKey = getMasterKey();
    const salt = crypto.randomBytes(URL_SECURITY_CONFIG.encryption.saltLength);
    const key = crypto.pbkdf2Sync(masterKey, salt, 100000, URL_SECURITY_CONFIG.encryption.keyLength, 'sha256');
    const iv = crypto.randomBytes(URL_SECURITY_CONFIG.encryption.ivLength);

    // Encrypt the URL
    const cipher = crypto.createCipherGCM(URL_SECURITY_CONFIG.encryption.algorithm, key, iv);
    let encrypted = cipher.update(sanitizedUrl, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag();

    // Combine encrypted data
    const encryptedData = Buffer.concat([salt, iv, tag, Buffer.from(encrypted, 'hex')]);
    const encryptedUrl = encryptedData.toString('base64');

    // Create restrictions object
    const restrictions: UrlRestrictions = {
      ip: options.ipRestriction,
      userId: options.userRestriction,
      domains: options.domainRestriction,
      requireAuth: options.requireAuth || false,
    };

    // Generate secure token
    const tokenData = `${sanitizedUrl}:${JSON.stringify(restrictions)}`;
    const token = createSecureToken(tokenData);

    // Calculate expiration
    const expiresIn = options.expiresIn || URL_SECURITY_CONFIG.tokens.defaultExpiration;
    const expiresAt = new Date(Date.now() + expiresIn);
    const maxUses = options.maxUses || URL_SECURITY_CONFIG.tokens.defaultMaxUses;

    // Create signature for integrity
    const signatureData = `${sanitizedUrl}:${encryptedUrl}:${token}:${expiresAt.getTime()}`;
    const signature = crypto.createHmac('sha256', masterKey)
      .update(signatureData)
      .digest('hex');

    const encryptedUrlData: EncryptedUrlData = {
      originalUrl: sanitizedUrl,
      encryptedUrl,
      token,
      expiresAt,
      maxUses,
      remainingUses: maxUses,
      restrictions,
      signature,
    };

    // Store encrypted URL data
    encryptedUrlStore.set(token, encryptedUrlData);

    // Log security event
    if (request) {
      await logEvent(
        SecurityEventType.SENSITIVE_DATA_ACCESS,
        SecuritySeverity.INFO,
        {
          action: 'url_encrypted',
          domain: new URL(sanitizedUrl).hostname,
          expiresIn: expiresIn / 1000 / 60, // minutes
          maxUses,
          restrictions: Object.keys(restrictions).filter(k => restrictions[k as keyof UrlRestrictions])
        },
        request
      );
    }

    return encryptedUrlData;

  } catch (error) {
    // Log encryption error
    if (request) {
      await logEvent(
        SecurityEventType.VULNERABILITY_DETECTED,
        SecuritySeverity.HIGH,
        {
          action: 'url_encryption_failed',
          error: error instanceof Error ? error.message : 'Unknown error',
          url: url.substring(0, 50) // Log partial URL for debugging
        },
        request
      );
    }

    throw error;
  }
}

/**
 * Decrypt and validate URL
 */
export async function decryptUrl(
  encryptedUrl: string, 
  token: string,
  request?: NextRequest
): Promise<UrlValidationResult> {
  const result: UrlValidationResult = {
    isValid: false,
    errors: [],
    securityScore: 0,
    threats: []
  };

  try {
    // Get stored data
    const storedData = encryptedUrlStore.get(token);
    if (!storedData) {
      result.errors.push('Invalid or expired token');
      return result;
    }

    // Verify signature
    const masterKey = getMasterKey();
    const signatureData = `${storedData.originalUrl}:${storedData.encryptedUrl}:${token}:${storedData.expiresAt?.getTime()}`;
    const expectedSignature = crypto.createHmac('sha256', masterKey)
      .update(signatureData)
      .digest('hex');

    if (expectedSignature !== storedData.signature) {
      result.errors.push('Invalid signature - data may have been tampered with');
      
      if (request) {
        await logEvent(
          SecurityEventType.INJECTION_ATTEMPT,
          SecuritySeverity.CRITICAL,
          {
            action: 'url_signature_mismatch',
            token: token.substring(0, 20),
            expectedSignature: expectedSignature.substring(0, 20),
            actualSignature: storedData.signature.substring(0, 20)
          },
          request
        );
      }
      
      return result;
    }

    // Check expiration
    if (storedData.expiresAt && new Date() > storedData.expiresAt) {
      result.errors.push('Token has expired');
      encryptedUrlStore.delete(token);
      return result;
    }

    // Check usage limits
    if (storedData.remainingUses <= 0) {
      result.errors.push('Token usage limit exceeded');
      encryptedUrlStore.delete(token);
      return result;
    }

    // Validate restrictions
    const restrictionCheck = await validateRestrictions(storedData.restrictions, request);
    if (!restrictionCheck.isValid) {
      result.errors.push(...restrictionCheck.errors);
      return result;
    }

    // Decrypt the URL
    try {
      const encryptedData = Buffer.from(encryptedUrl, 'base64');
      
      const saltLength = URL_SECURITY_CONFIG.encryption.saltLength;
      const ivLength = URL_SECURITY_CONFIG.encryption.ivLength;
      const tagLength = URL_SECURITY_CONFIG.encryption.tagLength;
      
      const salt = encryptedData.subarray(0, saltLength);
      const iv = encryptedData.subarray(saltLength, saltLength + ivLength);
      const tag = encryptedData.subarray(saltLength + ivLength, saltLength + ivLength + tagLength);
      const encrypted = encryptedData.subarray(saltLength + ivLength + tagLength);

      // Derive key
      const key = crypto.pbkdf2Sync(masterKey, salt, 100000, URL_SECURITY_CONFIG.encryption.keyLength, 'sha256');

      // Decrypt
      const decipher = crypto.createDecipherGCM(URL_SECURITY_CONFIG.encryption.algorithm, key, iv);
      decipher.setAuthTag(tag);
      
      let decrypted = decipher.update(encrypted, undefined, 'utf8');
      decrypted += decipher.final('utf8');

      // Verify the decrypted URL matches stored original
      if (decrypted !== storedData.originalUrl) {
        result.errors.push('Decryption validation failed');
        return result;
      }

      // Update usage count
      storedData.remainingUses--;
      encryptedUrlStore.set(token, storedData);

      // Track usage statistics
      updateUsageStats(token, request);

      // Final security validation
      const finalValidation = await validateUrlSecurity(decrypted, request);
      
      result.isValid = finalValidation.isValid;
      result.originalUrl = decrypted;
      result.restrictions = storedData.restrictions;
      result.remainingUses = storedData.remainingUses;
      result.securityScore = finalValidation.securityScore;
      result.threats = finalValidation.threats;
      
      if (!finalValidation.isValid) {
        result.errors.push(...finalValidation.errors);
      }

      // Log successful decryption
      if (request && result.isValid) {
        await logEvent(
          SecurityEventType.SENSITIVE_DATA_ACCESS,
          SecuritySeverity.INFO,
          {
            action: 'url_decrypted',
            domain: new URL(decrypted).hostname,
            remainingUses: storedData.remainingUses,
            securityScore: result.securityScore
          },
          request
        );
      }

      return result;

    } catch (decryptionError) {
      result.errors.push('Decryption failed');
      
      if (request) {
        await logEvent(
          SecurityEventType.INJECTION_ATTEMPT,
          SecuritySeverity.HIGH,
          {
            action: 'url_decryption_failed',
            error: decryptionError instanceof Error ? decryptionError.message : 'Unknown error'
          },
          request
        );
      }
      
      return result;
    }

  } catch (error) {
    result.errors.push('URL validation failed');
    
    if (request) {
      await logEvent(
        SecurityEventType.VULNERABILITY_DETECTED,
        SecuritySeverity.MEDIUM,
        {
          action: 'url_validation_error',
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        request
      );
    }
    
    return result;
  }
}

/**
 * Validate URL security and detect threats
 */
export async function validateUrlSecurity(
  url: string,
  request?: NextRequest
): Promise<UrlValidationResult> {
  const result: UrlValidationResult = {
    isValid: true,
    errors: [],
    securityScore: 100,
    threats: []
  };

  try {
    const parsedUrl = new URL(url);
    
    // Protocol validation
    if (!URL_SECURITY_CONFIG.validation.allowedProtocols.includes(parsedUrl.protocol)) {
      result.isValid = false;
      result.errors.push('Invalid protocol');
      result.securityScore -= 50;
      result.threats.push({
        type: 'SUSPICIOUS_PARAMS',
        severity: 'HIGH',
        description: `Unsupported protocol: ${parsedUrl.protocol}`,
        confidence: 100
      });
    }

    // Domain validation
    const hostname = parsedUrl.hostname.toLowerCase();
    
    // Check blocked domains
    if (URL_SECURITY_CONFIG.validation.blockedDomains.some(domain => 
      hostname.includes(domain.toLowerCase())
    )) {
      result.isValid = false;
      result.errors.push('Domain is blocked');
      result.securityScore = 0;
      result.threats.push({
        type: 'MALICIOUS_DOMAIN',
        severity: 'CRITICAL',
        description: 'Domain is on the blocklist',
        confidence: 100
      });
    }

    // Check suspicious domains
    if (URL_SECURITY_CONFIG.validation.suspiciousDomains.some(domain => 
      hostname.includes(domain.toLowerCase())
    )) {
      result.securityScore -= 30;
      result.threats.push({
        type: 'MALICIOUS_DOMAIN',
        severity: 'MEDIUM',
        description: 'Domain requires additional verification',
        confidence: 70
      });
    }

    // Check trusted domains (bonus points)
    if (URL_SECURITY_CONFIG.validation.trustedDomains.some(domain => 
      hostname.includes(domain.toLowerCase())
    )) {
      result.securityScore = Math.min(100, result.securityScore + 20);
    }

    // Parameter validation
    const params = Array.from(parsedUrl.searchParams.entries());
    if (params.length > URL_SECURITY_CONFIG.validation.maxParamCount) {
      result.securityScore -= 20;
      result.threats.push({
        type: 'SUSPICIOUS_PARAMS',
        severity: 'MEDIUM',
        description: 'Too many URL parameters',
        confidence: 80
      });
    }

    // Check for suspicious patterns in URL
    const suspiciousPatterns = [
      { pattern: /javascript:/i, threat: 'XSS', severity: 'CRITICAL' as const },
      { pattern: /vbscript:/i, threat: 'XSS', severity: 'CRITICAL' as const },
      { pattern: /data:/i, threat: 'XSS', severity: 'HIGH' as const },
      { pattern: /<script/i, threat: 'XSS', severity: 'CRITICAL' as const },
      { pattern: /union.*select/i, threat: 'INJECTION', severity: 'CRITICAL' as const },
      { pattern: /drop.*table/i, threat: 'INJECTION', severity: 'CRITICAL' as const },
      { pattern: /\.\.\//g, threat: 'REDIRECT', severity: 'HIGH' as const },
      { pattern: /%2e%2e%2f/gi, threat: 'REDIRECT', severity: 'HIGH' as const },
    ];

    for (const { pattern, threat, severity } of suspiciousPatterns) {
      if (pattern.test(url)) {
        if (severity === 'CRITICAL') {
          result.isValid = false;
          result.securityScore = 0;
        } else {
          result.securityScore -= severity === 'HIGH' ? 40 : 20;
        }
        
        result.threats.push({
          type: threat as UrlThreat['type'],
          severity,
          description: `Suspicious pattern detected: ${pattern.source}`,
          confidence: 95
        });
      }
    }

    // Check parameter values for threats
    for (const [key, value] of params) {
      if (value.length > URL_SECURITY_CONFIG.validation.maxParamLength) {
        result.securityScore -= 10;
        result.threats.push({
          type: 'SUSPICIOUS_PARAMS',
          severity: 'MEDIUM',
          description: `Parameter ${key} is too long`,
          confidence: 70
        });
      }

      // Check for encoded malicious content
      try {
        const decodedValue = decodeURIComponent(value);
        for (const { pattern, threat, severity } of suspiciousPatterns) {
          if (pattern.test(decodedValue)) {
            result.securityScore -= severity === 'CRITICAL' ? 50 : severity === 'HIGH' ? 30 : 20;
            result.threats.push({
              type: threat as UrlThreat['type'],
              severity: severity,
              description: `Malicious content in parameter ${key}`,
              confidence: 90
            });
          }
        }
      } catch {
        // Ignore URL decoding errors
      }
    }

    // Ensure minimum score
    result.securityScore = Math.max(0, result.securityScore);

    // Log threats if found
    if (result.threats.length > 0 && request) {
      await logEvent(
        result.threats.some(t => t.severity === 'CRITICAL') 
          ? SecurityEventType.INJECTION_ATTEMPT 
          : SecurityEventType.SUSPICIOUS_ACTIVITY,
        result.threats.some(t => t.severity === 'CRITICAL') 
          ? SecuritySeverity.CRITICAL 
          : SecuritySeverity.MEDIUM,
        {
          action: 'url_threats_detected',
          url: url.substring(0, 100),
          threatCount: result.threats.length,
          threats: result.threats.map(t => ({ type: t.type, severity: t.severity })),
          securityScore: result.securityScore
        },
        request
      );
    }

    return result;

  } catch (error) {
    result.isValid = false;
    result.errors.push('URL parsing failed');
    result.securityScore = 0;
    return result;
  }
}

/**
 * Validate access restrictions
 */
async function validateRestrictions(
  restrictions: UrlRestrictions,
  request?: NextRequest
): Promise<{ isValid: boolean; errors: string[] }> {
  const errors: string[] = [];

  if (!request) {
    if (restrictions.requireAuth || restrictions.ip || restrictions.userId) {
      errors.push('Request context required for restriction validation');
    }
    return { isValid: errors.length === 0, errors };
  }

  // IP restriction
  if (restrictions.ip) {
    const clientIP = getClientIP(request);
    if (clientIP !== restrictions.ip) {
      errors.push('IP address restriction failed');
    }
  }

  // User restriction (would need session/auth integration)
  if (restrictions.userId) {
    // This would check against session data
    // For now, we'll assume it's valid
  }

  // Domain restriction
  if (restrictions.domains && restrictions.domains.length > 0) {
    const referer = request.headers.get('referer');
    if (referer) {
      try {
        const refererUrl = new URL(referer);
        const refererDomain = refererUrl.hostname.toLowerCase();
        
        if (!restrictions.domains.some(domain => 
          refererDomain.includes(domain.toLowerCase())
        )) {
          errors.push('Domain restriction failed');
        }
      } catch {
        errors.push('Invalid referer for domain restriction');
      }
    } else if (restrictions.requireAuth) {
      errors.push('No referer header for domain restriction');
    }
  }

  // Auth requirement (would integrate with your auth system)
  if (restrictions.requireAuth) {
    // This would check authentication status
    // For now, we'll assume it's valid if other checks pass
  }

  return { isValid: errors.length === 0, errors };
}

/**
 * Update usage statistics
 */
function updateUsageStats(token: string, request?: NextRequest): void {
  const stats = urlUsageStats.get(token) || {
    uses: 0,
    lastUsed: new Date(),
    userAgents: new Set()
  };

  stats.uses++;
  stats.lastUsed = new Date();
  
  if (request) {
    const userAgent = request.headers.get('user-agent');
    if (userAgent) {
      stats.userAgents.add(userAgent);
    }
  }

  urlUsageStats.set(token, stats);
}

/**
 * Get client IP from request
 */
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfIP = request.headers.get('cf-connecting-ip');
  
  if (cfIP) return cfIP;
  if (realIP) return realIP;
  if (forwarded) {
    const ips = forwarded.split(',');
    return ips[0].trim();
  }
  
  return 'unknown';
}

/**
 * Clean up expired URLs and statistics
 */
export function cleanupExpiredUrls(): number {
  let cleaned = 0;
  const now = Date.now();

  for (const [token, data] of encryptedUrlStore.entries()) {
    if (data.expiresAt && data.expiresAt.getTime() < now) {
      encryptedUrlStore.delete(token);
      urlUsageStats.delete(token);
      cleaned++;
    }
  }

  return cleaned;
}

/**
 * Get URL security statistics
 */
export function getUrlSecurityStats(): {
  totalEncrypted: number;
  activeUrls: number;
  expiredUrls: number;
  totalUsage: number;
  threatCount: number;
  averageSecurityScore: number;
} {
  const now = Date.now();
  let activeUrls = 0;
  let expiredUrls = 0;
  let totalUsage = 0;
  let threatCount = 0;
  let totalSecurityScore = 0;

  for (const [token, data] of encryptedUrlStore.entries()) {
    if (data.expiresAt && data.expiresAt.getTime() < now) {
      expiredUrls++;
    } else {
      activeUrls++;
    }

    const stats = urlUsageStats.get(token);
    if (stats) {
      totalUsage += stats.uses;
    }
  }

  return {
    totalEncrypted: encryptedUrlStore.size,
    activeUrls,
    expiredUrls,
    totalUsage,
    threatCount,
    averageSecurityScore: encryptedUrlStore.size > 0 ? totalSecurityScore / encryptedUrlStore.size : 0
  };
}

export default {
  encryptUrl,
  decryptUrl,
  validateUrlSecurity,
  createSecureToken,
  cleanupExpiredUrls,
  getUrlSecurityStats
};
