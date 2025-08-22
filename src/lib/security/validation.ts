import { body, param, query, ValidationChain } from 'express-validator';
import sanitizeHtmlLib from 'sanitize-html';
import DOMPurify from 'isomorphic-dompurify';

// XSS Protection Configuration
const SANITIZE_CONFIG = {
  allowedTags: [],
  allowedAttributes: {},
  disallowedTagsMode: 'escape' as const
};

// Advanced HTML sanitization with DOMPurify
const ALLOWED_HTML_CONFIG = {
  allowedTags: ['b', 'strong', 'i', 'em', 'u', 'p', 'br'],
  allowedAttributes: {},
  disallowedTagsMode: 'escape'
};

/**
 * Sanitize text input to prevent XSS attacks
 */
export function sanitizeText(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  // Remove all HTML tags and potential XSS vectors
  return sanitizeHtmlLib(input, SANITIZE_CONFIG).trim();
}

/**
 * Sanitize HTML content (for rich text fields)
 */
export function sanitizeHtml(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  // Use DOMPurify for more advanced HTML sanitization
  return DOMPurify.sanitize(input).trim();
}

/**
 * Validate and sanitize email
 */
export function validateEmail(email: string): { isValid: boolean; sanitized: string } {
  const sanitized = sanitizeText(email).toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  return {
    isValid: emailRegex.test(sanitized) && sanitized.length <= 254,
    sanitized
  };
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): { 
  isValid: boolean; 
  errors: string[];
  score: number;
} {
  const errors: string[] = [];
  let score = 0;
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  } else {
    score += 1;
  }
  
  if (password.length >= 12) score += 1;
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  } else {
    score += 1;
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  } else {
    score += 1;
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  } else {
    score += 1;
  }
  
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character');
  } else {
    score += 1;
  }
  
  // Check for common patterns
  if (/(.)\1{2,}/.test(password)) {
    errors.push('Password should not contain repeated characters');
    score -= 1;
  }
  
  if (/^[0-9]+$/.test(password) || /^[a-zA-Z]+$/.test(password)) {
    errors.push('Password should contain a mix of letters, numbers, and symbols');
    score -= 1;
  }
  
  return {
    isValid: errors.length === 0 && score >= 4,
    errors,
    score: Math.max(0, Math.min(6, score))
  };
}

/**
 * Sanitize object inputs recursively
 */
export function sanitizeObject(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeText(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const sanitizedKey = sanitizeText(key);
      sanitized[sanitizedKey] = sanitizeObject(value);
    }
    return sanitized;
  }
  
  return obj;
}

/**
 * Express-validator middleware for common validations
 */
export const validators = {
  // User input validators
  email: () => body('email')
    .isEmail()
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage('Valid email is required'),
    
  password: () => body('password')
    .isLength({ min: 8, max: 128 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/)
    .withMessage('Password must contain at least 8 characters with uppercase, lowercase, number and special character'),
    
  name: () => body('name')
    .isString()
    .isLength({ min: 1, max: 100 })
    .matches(/^[a-zA-Z\s\u0600-\u06FF]+$/)
    .withMessage('Name must contain only letters and spaces'),
    
  // Admin input validators
  userId: () => param('userId')
    .isUUID()
    .withMessage('Valid user ID required'),
    
  productId: () => param('productId')
    .isUUID()
    .withMessage('Valid product ID required'),
    
  categoryId: () => param('categoryId')
    .isUUID()
    .withMessage('Valid category ID required'),
    
  // Query parameter validators
  page: () => query('page')
    .optional()
    .isInt({ min: 1, max: 10000 })
    .toInt()
    .withMessage('Page must be a positive integer'),
    
  limit: () => query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .toInt()
    .withMessage('Limit must be between 1 and 100'),
    
  search: () => query('search')
    .optional()
    .isString()
    .isLength({ max: 200 })
    .customSanitizer((value) => sanitizeText(value))
    .withMessage('Search query too long'),
    
  // File upload validators
  fileType: (allowedTypes: string[]) => body('fileType')
    .isIn(allowedTypes)
    .withMessage(`File type must be one of: ${allowedTypes.join(', ')}`),
    
  fileSize: (maxSize: number) => body('fileSize')
    .isInt({ min: 1, max: maxSize })
    .withMessage(`File size must not exceed ${maxSize} bytes`),
    
  // Price validators
  price: () => body('price')
    .isFloat({ min: 0.01, max: 999999.99 })
    .withMessage('Price must be a valid amount'),
    
  // JSON field validators
  jsonField: (fieldName: string) => body(fieldName)
    .optional()
    .custom((value) => {
      try {
        JSON.parse(value);
        return true;
      } catch {
        throw new Error(`${fieldName} must be valid JSON`);
      }
    }),
};

/**
 * SQL Injection protection for raw queries
 */
export function escapeSqlIdentifier(identifier: string): string {
  return identifier.replace(/[^a-zA-Z0-9_]/g, '');
}

/**
 * Path traversal protection
 */
export function sanitizeFilePath(path: string): string {
  return path
    .replace(/\.\./g, '') // Remove path traversal attempts
    .replace(/[^a-zA-Z0-9\-_.]/g, '') // Allow only safe characters
    .substring(0, 255); // Limit length
}

/**
 * Rate limiting key generator
 */
export function generateRateLimitKey(
  ip: string, 
  endpoint: string, 
  userId?: string
): string {
  const sanitizedIp = ip.replace(/[^0-9.:]/g, '');
  const sanitizedEndpoint = endpoint.replace(/[^a-zA-Z0-9\/]/g, '');
  const sanitizedUserId = userId ? sanitizeText(userId) : '';
  
  return `${sanitizedIp}:${sanitizedEndpoint}:${sanitizedUserId}`;
}

/**
 * Content Security Policy generator
 */
export function generateCSP(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://js.stripe.com https://checkout.stripe.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https://api.stripe.com",
    "frame-src https://js.stripe.com https://hooks.stripe.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ');
}

/**
 * Security headers configuration
 */
export const securityHeaders = {
  'Content-Security-Policy': generateCSP(),
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'X-XSS-Protection': '1; mode=block',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload'
};
