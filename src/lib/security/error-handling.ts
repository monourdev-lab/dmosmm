import { NextRequest, NextResponse } from 'next/server';
import { sanitizeText } from './validation';
import { prisma } from '@/lib/prisma';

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
  'UNKNOWN_ERROR': 'An unexpected error occurred. Please try again later.'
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
    
    const logEntry: Partial<ErrorLogEntry> = {
      timestamp: new Date(),
      level: options.statusCode && options.statusCode < 500 ? 'warn' : 'error',
      code: options.code,
      statusCode: options.statusCode || 500,
      userId: options.userId,
      ip: sanitizeText(ip),
      userAgent: sanitizeText(userAgent),
      endpoint: sanitizeText(endpoint),
      method: sanitizeText(method),
      severity: options.severity || 'medium'
    };
    
    if (typeof error === 'string') {
      logEntry.message = sanitizeText(error);
    } else {
      logEntry.message = sanitizeText(error.message || 'Unknown error');
      
      // Only log stack trace for internal errors (not client errors)
      if (options.statusCode && options.statusCode >= 500) {
        logEntry.stack = sanitizeText(error.stack || '');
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
    
    // TODO: Implement database logging
    // await prisma.errorLog.create({
    //   data: {
    //     ...logEntry,
    //     id: crypto.randomUUID()
    //   }
    // });
    
    // For critical errors, also trigger alerting
    if (logEntry.severity === 'critical') {
      await triggerSecurityAlert(logEntry as ErrorLogEntry);
    }
    
  } catch (logError) {
    console.error('Error logging failed:', logError);
  }
}

/**
 * Sanitize object to prevent logging sensitive information
 */
function sanitizeObject(obj: any, depth: number = 0): any {
  if (depth > 5) return '[Max Depth Reached]';
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeText(obj);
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
      'private', 'confidential', 'sensitive'
    ];
    
    for (const [key, value] of Object.entries(obj)) {
      const lowerKey = key.toLowerCase();
      
      // Hide sensitive fields
      if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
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
async function triggerSecurityAlert(logEntry: ErrorLogEntry): Promise<void> {
  try {
    // This would integrate with your alerting system
    // For now, just log a critical alert
    console.error('🚨 CRITICAL SECURITY ALERT 🚨', {
      code: logEntry.code,
      message: logEntry.message,
      endpoint: logEntry.endpoint,
      ip: logEntry.ip,
      timestamp: logEntry.timestamp
    });
    
    // TODO: Implement actual alerting (email, Slack, PagerDuty, etc.)
    // await sendSecurityAlert({
    //   level: 'critical',
    //   title: `Critical Security Error: ${logEntry.code}`,
    //   message: logEntry.message,
    //   context: {
    //     endpoint: logEntry.endpoint,
    //     ip: logEntry.ip,
    //     userAgent: logEntry.userAgent,
    //     timestamp: logEntry.timestamp
    //   }
    // });
    
  } catch (error) {
    console.error('Failed to trigger security alert:', error);
  }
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
