import { NextRequest, NextResponse } from 'next/server';
import { sanitizeText } from './validation';
import { prisma } from '@/lib/prisma';
import { logEvent, SecurityEventType, SecuritySeverity } from './monitoring';
import crypto from 'crypto';

export class SecurityError extends Error {
  public code?: string;
  public statusCode?: number;
  public details?: any;
  public severity?: 'low' | 'medium' | 'high' | 'critical';
  public shouldLog?: boolean;
  public userMessage?: string;

  constructor(message: string, options: {
    code?: string;
    statusCode?: number;
    details?: any;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    shouldLog?: boolean;
    userMessage?: string;
  } = {}) {
    super(message);
    this.name = 'SecurityError';
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.details = options.details;
    this.severity = options.severity;
    this.shouldLog = options.shouldLog;
    this.userMessage = options.userMessage;
  }
}

export interface ErrorLogEntry {
  id: string;
  timestamp: Date;
  level: 'error' | 'warn' | 'info' | 'debug';
  message: string;
  code?: string;
  statusCode?: number;
  userId?: string;
  ip: string;
  userAgent: string;
  endpoint: string;
  method: string;
  stack?: string;
  details?: any;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

// Predefined safe error messages for users
const SAFE_ERROR_MESSAGES: Record<string, string> = {
  // Authentication & Authorization
  'AUTH_REQUIRED': 'Authentication required to access this resource.',
  'ACCESS_DENIED': 'You do not have permission to access this resource.',
  'TOKEN_INVALID': 'Invalid or expired authentication token.',
  'SESSION_EXPIRED': 'Your session has expired. Please log in again.',
  'ACCOUNT_SUSPENDED': 'Your account has been suspended. Please contact support.',
  
  // Input Validation
  'INVALID_INPUT': 'The provided input is invalid. Please check your data and try again.',
  'MISSING_REQUIRED_FIELD': 'Required field is missing. Please provide all necessary information.',
  'VALIDATION_FAILED': 'Input validation failed. Please check your data format.',
  'FILE_TOO_LARGE': 'The uploaded file is too large. Please use a smaller file.',
  'INVALID_FILE_TYPE': 'The file type is not supported. Please use an allowed file format.',
  
  // Rate Limiting
  'RATE_LIMIT_EXCEEDED': 'Too many requests. Please slow down and try again later.',
  'ACCOUNT_LOCKED': 'Account temporarily locked due to multiple failed attempts.',
  'IP_BLOCKED': 'Your IP address has been temporarily blocked.',
  
  // Resource Management
  'RESOURCE_NOT_FOUND': 'The requested resource could not be found.',
  'RESOURCE_UNAVAILABLE': 'The requested resource is temporarily unavailable.',
  'INSUFFICIENT_CREDITS': 'Insufficient credits to complete this action.',
  'QUOTA_EXCEEDED': 'Your usage quota has been exceeded.',
  
  // System Errors
  'INTERNAL_ERROR': 'An internal error occurred. Please try again later.',
  'SERVICE_UNAVAILABLE': 'The service is temporarily unavailable. Please try again later.',
  'DATABASE_ERROR': 'A database error occurred. Please try again later.',
  'EXTERNAL_SERVICE_ERROR': 'An external service is unavailable. Please try again later.',
  
  // CSRF & Security
  'CSRF_TOKEN_MISSING': 'Security token is missing. Please refresh the page and try again.',
  'CSRF_TOKEN_INVALID': 'Invalid security token. Please refresh the page and try again.',
  'SUSPICIOUS_ACTIVITY': 'Suspicious activity detected. Your request has been blocked.',
  
  // Default
  'UNKNOWN_ERROR': 'An unexpected error occurred. Please try again later.',
  
  // Security-specific errors
  'SECURITY_VIOLATION': 'Security policy violation detected.',
  'MALICIOUS_REQUEST': 'Malicious request detected and blocked.',
  'ENCRYPTION_FAILED': 'Encryption operation failed.',
  'SIGNATURE_INVALID': 'Invalid signature detected.',
  'TOKEN_EXPIRED': 'Security token has expired.',
  'CAPTCHA_REQUIRED': 'CAPTCHA verification required.',
  'IP_REPUTATION_FAILED': 'IP reputation check failed.',
  'THREAT_DETECTED': 'Security threat detected and blocked.'
};

/**
 * Create a standardized error response
 */
export function createErrorResponse(
  error: SecurityError | Error | string,
  request?: NextRequest
): NextResponse {
  let errorCode: string;
  let statusCode: number;
  let userMessage: string;
  let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
  let shouldLog = true;
  
  if (typeof error === 'string') {
    errorCode = 'UNKNOWN_ERROR';
    statusCode = 500;
    userMessage = (SAFE_ERROR_MESSAGES as any)[errorCode] || error;
  } else if (error instanceof SecurityError) {
    errorCode = error.code || 'UNKNOWN_ERROR';
    statusCode = error.statusCode || 500;
    userMessage = error.userMessage || (SAFE_ERROR_MESSAGES as any)[errorCode] || SAFE_ERROR_MESSAGES.UNKNOWN_ERROR;
    severity = error.severity || 'medium';
    shouldLog = error.shouldLog !== false;
  } else {
    errorCode = 'INTERNAL_ERROR';
    statusCode = 500;
    userMessage = SAFE_ERROR_MESSAGES.INTERNAL_ERROR;
    severity = 'high';
  }
  
  // Log error if required
  if (shouldLog && request) {
    logError(request, error, {
      code: errorCode,
      statusCode,
      severity
    }).catch(console.error);
  }
  
  // Create response with sanitized error information
  const response = {
    success: false,
    error: errorCode,
    message: sanitizeText(userMessage),
    timestamp: new Date().toISOString()
  };
  
  // Add request ID for tracking if available
  const requestId = request?.headers.get('x-request-id');
  if (requestId) {
    (response as any).requestId = requestId;
  }
  
  return NextResponse.json(response, { 
    status: statusCode,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

/**
 * Log error securely without exposing sensitive information
 */
// Enhanced error pattern detection
const SECURITY_THREAT_PATTERNS = [
  /sql.*injection/i,
  /cross.*site.*scripting/i,
  /xss/i,
  /csrf/i,
  /path.*traversal/i,
  /directory.*traversal/i,
  /command.*injection/i,
  /code.*injection/i,
  /eval/i,
  /malicious/i,
  /exploit/i,
  /attack/i,
  /unauthorized.*access/i,
  /privilege.*escalation/i,
  /buffer.*overflow/i,
  /denial.*of.*service/i,
  /dos.*attack/i,
  /brute.*force/i,
];

// Enhanced error sanitization patterns
const SENSITIVE_PATTERNS = [
  /password/i,
  /secret/i,
  /token/i,
  /key/i,
  /credential/i,
  /auth/i,
  /session/i,
  /cookie/i,
  /api[_-]key/i,
  /access[_-]token/i,
  /refresh[_-]token/i,
  /jwt/i,
  /bearer/i,
  /basic/i,
  /hash/i,
  /salt/i,
  /email/i,
  /phone/i,
  /ssn/i,
  /credit[_-]card/i,
  /card[_-]number/i,
  /cvv/i,
  /expiry/i,
];

/**
 * Generate secure error ID
 */
function generateErrorId(): string {
  const timestamp = Date.now().toString(36);
  const random = crypto.randomBytes(8).toString('hex');
  return `err_${timestamp}_${random}`;
}

/**
 * Detect if error indicates security threat
 */
function detectSecurityThreat(message: string, contextData?: any): boolean {
  // Check message for threat patterns
  for (const pattern of SECURITY_THREAT_PATTERNS) {
    if (pattern.test(message)) {
      return true;
    }
  }
  
  // Check context data for threats
  if (contextData) {
    const contextString = JSON.stringify(contextData).toLowerCase();
    for (const pattern of SECURITY_THREAT_PATTERNS) {
      if (pattern.test(contextString)) {
        return true;
      }
    }
  }
  
  return false;
}

/**
 * Enhanced error message sanitization
 */
function sanitizeErrorMessage(message: string): string {
  let sanitized = message;
  
  // Remove file system paths
  sanitized = sanitized.replace(/([A-Z]:\\|\/)([^\s]+)/g, '[PATH_REDACTED]');
  
  // Remove IP addresses
  sanitized = sanitized.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[IP_REDACTED]');
  
  // Remove email addresses
  sanitized = sanitized.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_REDACTED]');
  
  // Remove URLs
  sanitized = sanitized.replace(/https?:\/\/[^\s]+/g, '[URL_REDACTED]');
  
  // Remove sensitive field patterns
  for (const pattern of SENSITIVE_PATTERNS) {
    const regex = new RegExp(`(${pattern.source})\\s*[:=]\\s*['"]?([^'"\s,}]+)['"]?`, 'gi');
    sanitized = sanitized.replace(regex, '$1: [REDACTED]');
  }
  
  // Remove long hex strings (tokens/keys)
  sanitized = sanitized.replace(/\b[a-fA-F0-9]{32,}\b/g, '[HEX_REDACTED]');
  
  // Remove SQL injection patterns
  sanitized = sanitized.replace(/(union|select|insert|update|delete|drop)\s+[^;]*;?/gi, '[SQL_REDACTED]');
  
  return sanitized;
}

export async function logError(
  request: NextRequest,
  error: Error | SecurityError | string,
  options: {
    code?: string;
    statusCode?: number;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    userId?: string;
    additionalContext?: any;
  } = {}
): Promise<void> {
  try {
    const ip = request.headers.get('x-forwarded-for') ||
              request.headers.get('x-real-ip') ||
              'unknown';
    
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const endpoint = request.nextUrl.pathname;
    const method = request.method;
    
    // Generate unique error ID
    const errorId = generateErrorId();
    
    // Extract and sanitize error message
    let errorMessage: string;
    if (typeof error === 'string') {
      errorMessage = error;
    } else {
      errorMessage = error.message || 'Unknown error';
    }
    
    const sanitizedMessage = sanitizeErrorMessage(errorMessage);
    
    // Detect security threats
    const isSecurityThreat = detectSecurityThreat(errorMessage, options.additionalContext);
    const adjustedSeverity = isSecurityThreat ? 'critical' : (options.severity || 'medium');
    
    const logEntry: Partial<ErrorLogEntry> = {
      id: errorId,
      timestamp: new Date(),
      level: options.statusCode && options.statusCode < 500 ? 'warn' : 'error',
      message: sanitizedMessage,
      code: options.code,
      statusCode: options.statusCode || 500,
      userId: options.userId,
      ip: sanitizeText(ip),
      userAgent: sanitizeText(userAgent),
      endpoint: sanitizeText(endpoint),
      method: sanitizeText(method),
      severity: adjustedSeverity
    };
    
    // Handle stack trace for internal errors
    if (typeof error !== 'string') {
      if (options.statusCode && options.statusCode >= 500) {
        logEntry.stack = sanitizeStackTrace(error.stack);
      }
      
      // Add details for SecurityError
      if (error instanceof SecurityError && error.details) {
        logEntry.details = sanitizeObject(error.details);
      }
    }
    
    // Add additional context
    if (options.additionalContext) {
      logEntry.details = {
        ...logEntry.details,
        ...sanitizeObject(options.additionalContext)
      };
    }
    
    // Log to console with appropriate level
    const consoleMessage = `[${logEntry.level?.toUpperCase()}] ${logEntry.code || 'ERROR'}: ${logEntry.message}`;
    const contextInfo = {
      ip: logEntry.ip,
      endpoint: logEntry.endpoint,
      method: logEntry.method,
      userId: logEntry.userId,
      statusCode: logEntry.statusCode
    };
    
    switch (logEntry.level) {
      case 'error':
        console.error(consoleMessage, contextInfo);
        break;
      case 'warn':
        console.warn(consoleMessage, contextInfo);
        break;
      default:
        console.log(consoleMessage, contextInfo);
    }
    
    // Log to security monitoring system
    if (isSecurityThreat) {
      await logEvent(
        SecurityEventType.VULNERABILITY_DETECTED,
        SecuritySeverity.CRITICAL,
        {
          errorId: errorId,
          errorCode: options.code,
          errorMessage: sanitizedMessage,
          endpoint: endpoint,
          statusCode: options.statusCode,
          threatDetected: true
        },
        request
      );
    } else {
      await logEvent(
        SecurityEventType.API_ABUSE,
        adjustedSeverity === 'critical' ? SecuritySeverity.CRITICAL :
        adjustedSeverity === 'high' ? SecuritySeverity.HIGH :
        adjustedSeverity === 'medium' ? SecuritySeverity.MEDIUM :
        SecuritySeverity.LOW,
        {
          errorId: errorId,
          errorCode: options.code,
          errorMessage: sanitizedMessage,
          endpoint: endpoint,
          statusCode: options.statusCode
        },
        request
      );
    }
    
    // TODO: Implement database logging
    // await prisma.errorLog.create({
    //   data: logEntry as ErrorLogEntry
    // });
    
    // For critical errors or security threats, trigger alerting
    if (logEntry.severity === 'critical' || isSecurityThreat) {
      await triggerSecurityAlert(logEntry as ErrorLogEntry, isSecurityThreat);
    }
    
  } catch (logError) {
    console.error('Error logging failed:', logError);
  }
}

/**
 * Sanitize stack trace
 */
function sanitizeStackTrace(stackTrace?: string): string | undefined {
  if (!stackTrace) return undefined;
  
  const lines = stackTrace.split('\n');
  const sanitizedLines = lines
    .slice(0, 10) // Limit stack depth
    .map(line => {
      // Remove file system paths
      return line.replace(/([A-Z]:\\|\/)([^\s)]+)/g, '[PATH_REDACTED]');
    });
  
  return sanitizedLines.join('\n');
}

/**
 * Sanitize object to prevent logging sensitive information
 */
function sanitizeObject(obj: any, depth: number = 0): any {
  if (depth > 5) return '[Max Depth Reached]';
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeErrorMessage(obj);
  }
  
  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item, depth + 1));
  }
  
  if (typeof obj === 'object') {
    const sanitized: any = {};
    const sensitiveKeys = [
      'password', 'token', 'secret', 'key', 'auth', 'credential',
      'ssn', 'social', 'credit', 'card', 'account', 'bank',
      'private', 'confidential', 'sensitive', 'hash', 'salt',
      'api_key', 'access_token', 'refresh_token', 'jwt', 'bearer',
      'session', 'cookie', 'csrf', 'captcha'
    ];
    
    for (const [key, value] of Object.entries(obj)) {
      const lowerKey = key.toLowerCase();
      
      // Check against sensitive patterns
      const isSensitive = SENSITIVE_PATTERNS.some(pattern => pattern.test(lowerKey)) ||
                         sensitiveKeys.some(sensitive => lowerKey.includes(sensitive));
      
      if (isSensitive) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = sanitizeObject(value, depth + 1);
      }
    }
    
    return sanitized;
  }
  
  return '[Unknown Type]';
}

/**
 * Trigger security alert for critical errors
 */
async function triggerSecurityAlert(logEntry: ErrorLogEntry, isSecurityThreat: boolean = false): Promise<void> {
  try {
    const alertType = isSecurityThreat ? 'SECURITY THREAT' : 'CRITICAL ERROR';
    const alertIcon = isSecurityThreat ? '🚨🛡️' : '🚨';
    
    // Enhanced alert logging
    console.error(`${alertIcon} ${alertType} DETECTED ${alertIcon}`, {
      errorId: logEntry.id,
      code: logEntry.code,
      message: logEntry.message,
      endpoint: logEntry.endpoint,
      ip: logEntry.ip,
      userAgent: logEntry.userAgent,
      severity: logEntry.severity,
      timestamp: logEntry.timestamp,
      threatType: isSecurityThreat ? 'SECURITY_VIOLATION' : 'SYSTEM_ERROR'
    });
    
    // Count consecutive alerts for escalation
    const alertKey = `${logEntry.ip}:${logEntry.endpoint}`;
    const alertCount = incrementAlertCount(alertKey);
    
    if (alertCount >= 3) {
      console.error('🔥 ESCALATED ALERT - Multiple incidents from same source', {
        alertKey,
        count: alertCount,
        shouldBlock: true
      });
    }
    
    // TODO: Implement actual alerting system
    // - Email notifications for critical errors
    // - Slack/Discord webhooks for security threats
    // - SMS alerts for repeated violations
    // - Integration with PagerDuty/OpsGenie
    // - Auto-escalation based on frequency
    
  } catch (error) {
    console.error('Failed to trigger security alert:', error);
  }
}

// Alert frequency tracking
const alertCounts = new Map<string, { count: number; lastAlert: Date }>();

function incrementAlertCount(key: string): number {
  const now = new Date();
  const existing = alertCounts.get(key);
  
  if (!existing || (now.getTime() - existing.lastAlert.getTime()) > 60000) { // Reset after 1 minute
    alertCounts.set(key, { count: 1, lastAlert: now });
    return 1;
  }
  
  existing.count++;
  existing.lastAlert = now;
  return existing.count;
}

/**
 * Error handling middleware wrapper
 */
export function withErrorHandling(handler: Function) {
  return async function (request: NextRequest, ...args: any[]) {
    try {
      return await handler(request, ...args);
    } catch (error) {
      console.error('Unhandled error in API route:', error);
      
      // Create security error with appropriate classification
      const securityError = classifyError(error);
      
      return createErrorResponse(securityError, request);
    }
  };
}

/**
 * Classify errors to determine appropriate response
 */
function classifyError(error: any): SecurityError {
  if (error instanceof SecurityError) {
    return error;
  }
  
  // Database/Prisma errors
  if (error.code === 'P2002') {
    return new SecurityError('DUPLICATE_ENTRY', {
      statusCode: 409,
      userMessage: 'A record with this information already exists.',
      severity: 'low',
      shouldLog: false
    });
  }
  
  if (error.code?.startsWith('P')) {
    return new SecurityError('DATABASE_ERROR', {
      statusCode: 500,
      severity: 'high'
    });
  }
  
  // Validation errors
  if (error.name === 'ValidationError' || error.message?.includes('validation')) {
    return new SecurityError('VALIDATION_FAILED', {
      statusCode: 400,
      severity: 'low',
      shouldLog: false
    });
  }
  
  // Authentication errors
  if (error.message?.includes('unauthorized') || error.message?.includes('authentication')) {
    return new SecurityError('AUTH_REQUIRED', {
      statusCode: 401,
      severity: 'medium'
    });
  }
  
  // Permission errors
  if (error.message?.includes('forbidden') || error.message?.includes('permission')) {
    return new SecurityError('ACCESS_DENIED', {
      statusCode: 403,
      severity: 'medium'
    });
  }
  
  // Not found errors
  if (error.message?.includes('not found') || error.status === 404) {
    return new SecurityError('RESOURCE_NOT_FOUND', {
      statusCode: 404,
      severity: 'low',
      shouldLog: false
    });
  }
  
  // Rate limiting errors
  if (error.message?.includes('rate limit') || error.message?.includes('too many')) {
    return new SecurityError('RATE_LIMIT_EXCEEDED', {
      statusCode: 429,
      severity: 'medium'
    });
  }
  
  // Default to internal error
  return new SecurityError('INTERNAL_ERROR', {
    statusCode: 500,
    severity: 'high',
    details: { originalError: error.message }
  });
}

/**
 * Create custom security error
 */
export function createSecurityError(
  code: keyof typeof SAFE_ERROR_MESSAGES,
  options: {
    statusCode?: number;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    details?: any;
    userMessage?: string;
    shouldLog?: boolean;
  } = {}
): SecurityError {
  const error = new Error(SAFE_ERROR_MESSAGES[code]) as SecurityError;
  error.name = 'SecurityError';
  error.code = code;
  error.statusCode = options.statusCode || 500;
  error.severity = options.severity || 'medium';
  error.details = options.details;
  error.userMessage = options.userMessage || SAFE_ERROR_MESSAGES[code];
  error.shouldLog = options.shouldLog !== false;
  
  return error;
}

/**
 * Input validation error
 */
export function createValidationError(
  field: string,
  message: string,
  value?: any
): SecurityError {
  return createSecurityError('INVALID_INPUT', {
    statusCode: 400,
    severity: 'low',
    shouldLog: false,
    userMessage: `${field}: ${message}`,
    details: { field, value: sanitizeText(String(value || '')) }
  });
}

/**
 * Authentication error
 */
export function createAuthError(reason: string = 'Authentication required'): SecurityError {
  return createSecurityError('AUTH_REQUIRED', {
    statusCode: 401,
    severity: 'medium',
    userMessage: reason
  });
}

/**
 * Authorization error
 */
export function createAuthzError(reason: string = 'Access denied'): SecurityError {
  return createSecurityError('ACCESS_DENIED', {
    statusCode: 403,
    severity: 'medium',
    userMessage: reason
  });
}

/**
 * Rate limiting error
 */
export function createRateLimitError(retryAfter?: number): SecurityError {
  return createSecurityError('RATE_LIMIT_EXCEEDED', {
    statusCode: 429,
    severity: 'medium',
    details: { retryAfter }
  });
}

/**
 * Get error statistics for monitoring
 */
export async function getErrorStats(timeframe: 'hour' | 'day' | 'week' = 'day'): Promise<{
  totalErrors: number;
  errorsByCode: Record<string, number>;
  errorsBySeverity: Record<string, number>;
  errorsByEndpoint: Array<{ endpoint: string; count: number }>;
  criticalErrors: number;
  topErrorIPs: Array<{ ip: string; count: number }>;
}> {
  // This would query your error logs
  // For now, return mock data structure
  return {
    totalErrors: 0,
    errorsByCode: {},
    errorsBySeverity: {},
    errorsByEndpoint: [],
    criticalErrors: 0,
    topErrorIPs: []
  };
}
