import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { sanitizeText } from './validation';

const CSRF_TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hour
const CSRF_SECRET = process.env.CSRF_SECRET || process.env.JWT_SECRET || 'your-csrf-secret';

export interface CSRFToken {
  token: string;
  expires: number;
  sessionId?: string;
}

// In-memory CSRF token store (use Redis in production)
const csrfTokens = new Map<string, CSRFToken>();

/**
 * Generate a secure CSRF token
 */
export function generateCSRFToken(sessionId?: string): string {
  const payload = {
    sessionId: sessionId || 'anonymous',
    timestamp: Date.now(),
    random: crypto.randomBytes(16).toString('hex')
  };
  
  const token = jwt.sign(payload, CSRF_SECRET, { expiresIn: '1h' });
  
  // Store token for validation
  csrfTokens.set(token, {
    token,
    expires: Date.now() + CSRF_TOKEN_EXPIRY,
    sessionId
  });
  
  return token;
}

/**
 * Validate CSRF token
 */
export function validateCSRFToken(token: string, sessionId?: string): boolean {
  try {
    if (!token || typeof token !== 'string') {
      return false;
    }
    
    // Clean the token
    const cleanToken = sanitizeText(token);
    
    // Verify JWT signature and expiry
    const decoded = jwt.verify(cleanToken, CSRF_SECRET) as any;
    
    // Check if token exists in our store
    const storedToken = csrfTokens.get(cleanToken);
    if (!storedToken) {
      return false;
    }
    
    // Check if token is expired
    if (Date.now() > storedToken.expires) {
      csrfTokens.delete(cleanToken);
      return false;
    }
    
    // Check session match if provided
    if (sessionId && storedToken.sessionId !== sessionId) {
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('CSRF token validation error:', error);
    return false;
  }
}

/**
 * Consume CSRF token (one-time use)
 */
export function consumeCSRFToken(token: string, sessionId?: string): boolean {
  const isValid = validateCSRFToken(token, sessionId);
  
  if (isValid) {
    // Remove token after successful use
    csrfTokens.delete(sanitizeText(token));
  }
  
  return isValid;
}

/**
 * CSRF protection middleware for API routes
 */
export function withCSRFProtection(
  options: {
    methods?: string[]; // Methods to protect (default: ['POST', 'PUT', 'DELETE', 'PATCH'])
    skipRoutes?: string[]; // Routes to skip CSRF protection
    extractSessionId?: (request: NextRequest) => string | undefined;
  } = {}
) {
  const {
    methods = ['POST', 'PUT', 'DELETE', 'PATCH'],
    skipRoutes = [],
    extractSessionId
  } = options;
  
  return function (handler: Function) {
    return async function (request: NextRequest, ...args: any[]) {
      const method = request.method;
      const pathname = request.nextUrl.pathname;
      
      // Skip CSRF protection for certain methods or routes
      if (!methods.includes(method) || skipRoutes.some(route => pathname.includes(route))) {
        return handler(request, ...args);
      }
      
      // Extract CSRF token from headers or body
      const token = extractCSRFToken(request);
      
      if (!token) {
        return NextResponse.json(
          { 
            error: 'CSRF token required',
            code: 'CSRF_TOKEN_MISSING'
          },
          { status: 403 }
        );
      }
      
      // Extract session ID if provided
      const sessionId = extractSessionId ? extractSessionId(request) : undefined;
      
      // Validate CSRF token
      const isValid = consumeCSRFToken(token, sessionId);
      
      if (!isValid) {
        await logCSRFViolation(request, token, sessionId);
        
        return NextResponse.json(
          { 
            error: 'Invalid or expired CSRF token',
            code: 'CSRF_TOKEN_INVALID'
          },
          { status: 403 }
        );
      }
      
      // Continue with original handler
      return handler(request, ...args);
    };
  };
}

/**
 * Extract CSRF token from request
 */
function extractCSRFToken(request: NextRequest): string | null {
  // Try to get token from various sources
  const headerToken = request.headers.get('X-CSRF-Token') || 
                     request.headers.get('X-XSRF-Token');
  
  if (headerToken) {
    return headerToken;
  }
  
  // Try to get from form data (for form submissions)
  const contentType = request.headers.get('content-type');
  if (contentType?.includes('application/x-www-form-urlencoded')) {
    // This would require parsing the body, which is more complex in Next.js API routes
    // In practice, prefer header-based CSRF tokens
  }
  
  return null;
}

/**
 * Log CSRF violation for security monitoring
 */
async function logCSRFViolation(
  request: NextRequest, 
  invalidToken: string, 
  sessionId?: string
): Promise<void> {
  const ip = request.headers.get('x-forwarded-for') || 
            request.headers.get('x-real-ip') || 
            'unknown';
  
  const userAgent = request.headers.get('user-agent') || 'unknown';
  const referer = request.headers.get('referer') || 'none';
  
  const logEntry = {
    timestamp: new Date().toISOString(),
    ip: sanitizeText(ip),
    userAgent: sanitizeText(userAgent),
    referer: sanitizeText(referer),
    endpoint: request.nextUrl.pathname,
    method: request.method,
    invalidToken: sanitizeText(invalidToken).substring(0, 20) + '...', // Log partial token
    sessionId,
    eventType: 'CSRF_VIOLATION',
    severity: 'high'
  };
  
  console.warn('[SECURITY] CSRF violation detected:', logEntry);
  
  // TODO: Store in database for security monitoring
  // await prisma.securityEvent.create({ data: logEntry });
}

/**
 * Generate CSRF token endpoint handler
 */
export async function handleCSRFTokenGeneration(request: NextRequest): Promise<NextResponse> {
  try {
    // Extract session ID from request (customize based on your auth system)
    const authHeader = request.headers.get('authorization');
    let sessionId: string | undefined;
    
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        sessionId = decoded.userId || decoded.sessionId;
      } catch {
        // Anonymous user - no session ID
      }
    }
    
    const csrfToken = generateCSRFToken(sessionId);
    
    return NextResponse.json({ 
      csrfToken,
      expires: Date.now() + CSRF_TOKEN_EXPIRY 
    });
    
  } catch (error) {
    console.error('Error generating CSRF token:', error);
    return NextResponse.json(
      { error: 'Failed to generate CSRF token' },
      { status: 500 }
    );
  }
}

/**
 * Middleware for adding CSRF token to responses
 */
export function addCSRFTokenToResponse(
  response: NextResponse, 
  sessionId?: string
): NextResponse {
  const csrfToken = generateCSRFToken(sessionId);
  
  // Add CSRF token as a custom header
  response.headers.set('X-CSRF-Token', csrfToken);
  
  return response;
}

/**
 * Validate origin for additional CSRF protection
 */
export function validateOrigin(request: NextRequest, allowedOrigins: string[]): boolean {
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  
  if (!origin && !referer) {
    // No origin/referer headers - potentially suspicious
    return false;
  }
  
  const requestOrigin = origin || (referer ? new URL(referer).origin : null);
  
  if (!requestOrigin) {
    return false;
  }
  
  return allowedOrigins.some(allowed => {
    if (allowed === '*') return true;
    if (allowed.startsWith('*.')) {
      // Wildcard subdomain matching
      const domain = allowed.substring(2);
      return requestOrigin.endsWith('.' + domain) || requestOrigin === 'https://' + domain;
    }
    return requestOrigin === allowed;
  });
}

/**
 * Enhanced CSRF protection with origin validation
 */
export function withEnhancedCSRFProtection(
  options: {
    methods?: string[];
    skipRoutes?: string[];
    allowedOrigins?: string[];
    extractSessionId?: (request: NextRequest) => string | undefined;
    requireOriginCheck?: boolean;
  } = {}
) {
  const {
    allowedOrigins = [
      process.env.NEXTAUTH_URL || 'http://localhost:3000',
      'https://yourdomain.com' // Add your production domain
    ],
    requireOriginCheck = true,
    ...csrfOptions
  } = options;
  
  return function (handler: Function) {
    return async function (request: NextRequest, ...args: any[]) {
      // First apply origin validation if required
      if (requireOriginCheck && !validateOrigin(request, allowedOrigins)) {
        await logCSRFViolation(request, 'origin_mismatch', undefined);
        
        return NextResponse.json(
          { 
            error: 'Request origin not allowed',
            code: 'ORIGIN_NOT_ALLOWED'
          },
          { status: 403 }
        );
      }
      
      // Then apply CSRF protection
      const csrfHandler = withCSRFProtection(csrfOptions)(handler);
      return csrfHandler(request, ...args);
    };
  };
}

/**
 * Clean up expired CSRF tokens (call periodically)
 */
export function cleanupExpiredTokens(): void {
  const now = Date.now();
  let cleanedCount = 0;
  
  for (const [token, data] of Array.from(csrfTokens.entries())) {
    if (now > data.expires) {
      csrfTokens.delete(token);
      cleanedCount++;
    }
  }
  
  if (cleanedCount > 0) {
    console.log(`Cleaned up ${cleanedCount} expired CSRF tokens`);
  }
}

/**
 * Get CSRF protection status for monitoring
 */
export function getCSRFStatus(): {
  activeTokens: number;
  expiredTokens: number;
} {
  const now = Date.now();
  let active = 0;
  let expired = 0;
  
  for (const [, data] of Array.from(csrfTokens.entries())) {
    if (now <= data.expires) {
      active++;
    } else {
      expired++;
    }
  }
  
  return { activeTokens: active, expiredTokens: expired };
}

/**
 * Client-side utilities for CSRF token management
 */
export const clientCSRF = {
  /**
   * Get CSRF token from meta tag (add to your HTML head)
   */
  getTokenFromMeta(): string | null {
    if (typeof document === 'undefined') return null;
    
    const metaTag = document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement;
    return metaTag?.content || null;
  },
  
  /**
   * Add CSRF token to fetch headers
   */
  addTokenToHeaders(headers: HeadersInit = {}, token?: string): HeadersInit {
    const csrfToken = token || this.getTokenFromMeta();
    
    if (csrfToken) {
      return {
        ...headers,
        'X-CSRF-Token': csrfToken
      };
    }
    
    return headers;
  },
  
  /**
   * Enhanced fetch with automatic CSRF token
   */
  fetch(url: string, options: RequestInit = {}): Promise<Response> {
    const enhancedOptions = {
      ...options,
      headers: this.addTokenToHeaders(options.headers)
    };
    
    return fetch(url, enhancedOptions);
  }
};

// Auto-cleanup expired tokens every 10 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupExpiredTokens, 10 * 60 * 1000);
}
