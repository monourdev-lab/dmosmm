import sanitizeHtml from 'sanitize-html';
import { NextRequest } from 'next/server';

/**
 * Security utilities for the DMOSMM application
 * Provides input sanitization, XSS prevention, and validation
 */

// Sanitization options for different contexts
const sanitizeOptions = {
  // For plain text fields (names, titles)
  plainText: {
    allowedTags: [],
    allowedAttributes: {},
    disallowedTagsMode: 'discard' as const,
  },
  
  // For rich text content (descriptions)
  richText: {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 'ol', 'ul', 'li', 
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'
    ],
    allowedAttributes: {},
    allowedSchemes: [],
    disallowedTagsMode: 'discard' as const,
  },
  
  // For URLs
  url: {
    allowedTags: [],
    allowedAttributes: {},
    allowedSchemes: ['http', 'https'],
    disallowedTagsMode: 'discard' as const,
  }
};

/**
 * Sanitize plain text input to prevent XSS
 */
export function sanitizePlainText(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  return sanitizeHtml(input.trim(), sanitizeOptions.plainText);
}

/**
 * Sanitize rich text content
 */
export function sanitizeRichText(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  return sanitizeHtml(input.trim(), sanitizeOptions.richText);
}

/**
 * Validate and sanitize URL
 */
export function sanitizeUrl(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  try {
    const url = new URL(input);
    // Only allow http and https
    if (!['http:', 'https:'].includes(url.protocol)) {
      return '';
    }
    return sanitizeHtml(url.toString(), sanitizeOptions.url);
  } catch {
    return '';
  }
}

/**
 * Sanitize email address
 */
export function sanitizeEmail(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const sanitized = sanitizePlainText(input.toLowerCase());
  
  return emailRegex.test(sanitized) ? sanitized : '';
}

/**
 * Sanitize numeric input
 */
export function sanitizeNumber(input: any, options: {
  min?: number;
  max?: number;
  integer?: boolean;
} = {}): number | null {
  const num = parseFloat(input);
  
  if (isNaN(num)) {
    return null;
  }
  
  if (options.min !== undefined && num < options.min) {
    return null;
  }
  
  if (options.max !== undefined && num > options.max) {
    return null;
  }
  
  if (options.integer && !Number.isInteger(num)) {
    return null;
  }
  
  return num;
}

/**
 * Sanitize phone number
 */
export function sanitizePhone(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }
  
  // Remove all non-digit characters except +
  const cleaned = input.replace(/[^\d+]/g, '');
  
  // Basic validation for international phone format
  if (cleaned.length < 7 || cleaned.length > 15) {
    return '';
  }
  
  return cleaned;
}

/**
 * Sanitize JSON string and validate structure
 */
export function sanitizeJson(input: string, schema?: any): string {
  if (typeof input !== 'string') {
    return '[]';
  }
  
  try {
    const parsed = JSON.parse(input);
    
    // Basic validation - must be array or object
    if (typeof parsed !== 'object' || parsed === null) {
      return '[]';
    }
    
    // If array, sanitize each string element
    if (Array.isArray(parsed)) {
      const sanitizedArray = parsed
        .filter(item => typeof item === 'string')
        .map(item => sanitizePlainText(item))
        .filter(item => item.length > 0);
      return JSON.stringify(sanitizedArray);
    }
    
    // For objects, sanitize string values
    const sanitizedObject: any = {};
    Object.keys(parsed).forEach(key => {
      const sanitizedKey = sanitizePlainText(key);
      const value = parsed[key];
      
      if (typeof value === 'string') {
        sanitizedObject[sanitizedKey] = sanitizePlainText(value);
      } else if (typeof value === 'number') {
        sanitizedObject[sanitizedKey] = value;
      } else if (typeof value === 'boolean') {
        sanitizedObject[sanitizedKey] = value;
      }
    });
    
    return JSON.stringify(sanitizedObject);
  } catch {
    return '[]';
  }
}

/**
 * Comprehensive input sanitization for API requests
 */
export function sanitizeApiInput(input: any): any {
  if (input === null || input === undefined) {
    return input;
  }
  
  if (typeof input === 'string') {
    return sanitizePlainText(input);
  }
  
  if (typeof input === 'number') {
    return isNaN(input) ? null : input;
  }
  
  if (typeof input === 'boolean') {
    return input;
  }
  
  if (Array.isArray(input)) {
    return input.map(sanitizeApiInput);
  }
  
  if (typeof input === 'object') {
    const sanitized: any = {};
    Object.keys(input).forEach(key => {
      const sanitizedKey = sanitizePlainText(key);
      sanitized[sanitizedKey] = sanitizeApiInput(input[key]);
    });
    return sanitized;
  }
  
  return null;
}

/**
 * Rate limiting tracker
 */
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

/**
 * Enhanced rate limiting with different limits per endpoint type
 */
export function checkRateLimit(
  request: NextRequest,
  limits: {
    windowMs: number;
    maxRequests: number;
    identifier?: string;
  }
): { allowed: boolean; resetTime: number } {
  const identifier = limits.identifier || 
    request.headers.get('x-forwarded-for') || 
    request.headers.get('x-real-ip') || 
    'unknown';
  
  const now = Date.now();
  const windowStart = now - limits.windowMs;
  
  // Clean up old entries
  const keysToDelete: string[] = [];
  rateLimitMap.forEach((data, key) => {
    if (data.resetTime < now) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => rateLimitMap.delete(key));
  
  const current = rateLimitMap.get(identifier);
  
  if (!current || current.resetTime < now) {
    // First request in window or window expired
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + limits.windowMs
    });
    return { allowed: true, resetTime: now + limits.windowMs };
  }
  
  if (current.count >= limits.maxRequests) {
    return { allowed: false, resetTime: current.resetTime };
  }
  
  current.count++;
  return { allowed: true, resetTime: current.resetTime };
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  // Check for common weak passwords
  const commonPasswords = [
    'password', '123456', 'password123', 'admin', 'qwerty',
    '12345678', 'abc123', 'password1', 'welcome', 'login'
  ];
  
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('Password is too common');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Generate secure random string
 */
export function generateSecureToken(length = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  // Use crypto.getRandomValues for secure randomness
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  
  for (let i = 0; i < length; i++) {
    result += chars[array[i] % chars.length];
  }
  
  return result;
}

/**
 * Security headers for API responses
 */
export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none';",
};
