/**
 * Network and Infrastructure Security Configuration
 * Handles CORS, security headers, HTTPS enforcement, and network-level protections
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * Comprehensive security headers configuration
 */
export const NetworkSecurityHeaders = {
  // Enhanced Content Security Policy - Stronger XSS protection
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://checkout.stripe.com https://www.googletagmanager.com https://www.google-analytics.com https://www.recaptcha.net https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
    "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com data:",
    "img-src 'self' data: https: blob: https://www.google-analytics.com https://www.googletagmanager.com",
    "connect-src 'self' https://api.stripe.com https://www.google-analytics.com https://vitals.vercel-insights.com https://www.recaptcha.net",
    "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://www.recaptcha.net https://recaptcha.net",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "block-all-mixed-content",
    "upgrade-insecure-requests",
    "require-trusted-types-for 'script'"
  ].join('; '),

  // Prevent content type sniffing
  'X-Content-Type-Options': 'nosniff',

  // Prevent clickjacking
  'X-Frame-Options': 'DENY',

  // XSS Protection
  'X-XSS-Protection': '1; mode=block',

  // Referrer Policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',

  // Permissions Policy (Feature Policy)
  'Permissions-Policy': [
    'camera=()',
    'microphone=()',
    'geolocation=()',
    'interest-cohort=()',
    'payment=(self)',
    'usb=()',
    'bluetooth=()',
    'accelerometer=()',
    'gyroscope=()',
    'magnetometer=()'
  ].join(', '),

  // Strict Transport Security - Force HTTPS
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',

  // Cache Control for sensitive pages
  'Cache-Control': 'no-cache, no-store, must-revalidate, private',
  'Pragma': 'no-cache',
  'Expires': '0',

  // Additional security headers
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',

  // Remove server information
  'Server': 'secure-server',
  'X-Powered-By': '', // Remove this header entirely
};

/**
 * CORS configuration type
 */
type CORSConfigType = {
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders: string[];
  credentials: boolean;
  maxAge: number;
};

/**
 * CORS configuration for different environments
 */
export const CORSConfig: Record<'development' | 'production' | 'restrictive', CORSConfigType> = {
  development: {
    allowedOrigins: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:3002'
    ],
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Origin',
      'Cache-Control',
      'X-CSRF-Token',
      'X-Extension-ID'
    ],
    credentials: true,
    maxAge: 86400 // 24 hours
  },

  production: {
    allowedOrigins: [
      'https://dmosmm.com',
      'https://www.dmosmm.com',
      // Add your production domains here
    ],
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Origin',
      'X-CSRF-Token',
      'X-Extension-ID'
    ],
    credentials: true,
    maxAge: 3600 // 1 hour
  },

  // Restrictive CORS for sensitive APIs
  restrictive: {
    allowedOrigins: [], // Same-origin only
    allowedMethods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 0
  }
};

/**
 * Apply CORS headers to response
 */
export function applyCORS(
  request: NextRequest, 
  response: NextResponse, 
  config: 'development' | 'production' | 'restrictive' = 'production'
): NextResponse {
  const corsConfig = CORSConfig[config];
  const origin = request.headers.get('origin');
  const userAgent = request.headers.get('user-agent') || '';
  const isExtension = userAgent.includes('Chrome-Extension') || request.headers.has('x-extension-id');
  
  // Check if origin is allowed
  if (origin && corsConfig.allowedOrigins.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  } else if (corsConfig.allowedOrigins.length === 0) {
    // Same-origin only
    response.headers.set('Access-Control-Allow-Origin', 'null');
  } else if (isExtension || origin === 'null') {
    // Allow browser extensions (they often have null origin)
    // Only allow in development or for specific extension endpoints
    if (config === 'development' || request.nextUrl.pathname.includes('/browser-extension/')) {
      response.headers.set('Access-Control-Allow-Origin', '*');
    }
  }
  
  response.headers.set('Access-Control-Allow-Methods', corsConfig.allowedMethods.join(', '));
  response.headers.set('Access-Control-Allow-Headers', corsConfig.allowedHeaders.join(', '));
  response.headers.set('Access-Control-Max-Age', corsConfig.maxAge.toString());
  
  if (corsConfig.credentials && !isExtension) {
    response.headers.set('Access-Control-Allow-Credentials', 'true');
  }
  
  return response;
}

/**
 * Apply security headers to response
 */
export function applySecurityHeaders(
  response: NextResponse,
  options: {
    csp?: 'strict' | 'relaxed' | 'api';
    cache?: 'no-cache' | 'public' | 'private';
    hsts?: boolean;
  } = {}
): NextResponse {
  const { csp = 'strict', cache = 'no-cache', hsts = true } = options;
  
  // Apply base security headers
  Object.entries(NetworkSecurityHeaders).forEach(([key, value]) => {
    if (value) response.headers.set(key, value);
  });
  
  // Customize CSP based on context
  if (csp === 'api') {
    response.headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  } else if (csp === 'relaxed') {
    // Less strict CSP for development
    response.headers.set('Content-Security-Policy', 
      "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: https:; frame-ancestors 'none'"
    );
  }
  
  // Customize cache control
  switch (cache) {
    case 'public':
      response.headers.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      break;
    case 'private':
      response.headers.set('Cache-Control', 'private, max-age=300');
      break;
    default:
      // Keep no-cache default
      break;
  }
  
  // HSTS only in production with HTTPS
  if (!hsts || process.env.NODE_ENV !== 'production') {
    response.headers.delete('Strict-Transport-Security');
  }
  
  return response;
}

/**
 * HTTPS enforcement and security redirect
 */
export function enforceHTTPS(request: NextRequest): NextResponse | null {
  // Skip HTTPS enforcement in development
  if (process.env.NODE_ENV === 'development') {
    return null;
  }
  
  const proto = request.headers.get('x-forwarded-proto');
  const host = request.headers.get('host');
  
  // Redirect HTTP to HTTPS
  if (proto === 'http' && host) {
    const httpsUrl = `https://${host}${request.nextUrl.pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(httpsUrl, 301);
  }
  
  // Check for secure connection indicators
  const isSecure = proto === 'https' || 
                   request.headers.get('x-forwarded-ssl') === 'on' ||
                   request.nextUrl.protocol === 'https:';
  
  if (!isSecure && process.env.NODE_ENV === 'production') {
    // In production, we should always have HTTPS
    const httpsUrl = `https://${host || 'localhost'}${request.nextUrl.pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(httpsUrl, 301);
  }
  
  return null;
}

/**
 * API versioning support
 */
export const APIVersion = {
  current: 'v1',
  supported: ['v1'],
  
  /**
   * Extract API version from request
   */
  getVersion(request: NextRequest): string {
    // Check Accept header: Accept: application/vnd.dmosmm.v1+json
    const accept = request.headers.get('accept');
    if (accept) {
      const versionMatch = accept.match(/vnd\.dmosmm\.v(\d+)/);
      if (versionMatch && this.supported.includes(`v${versionMatch[1]}`)) {
        return `v${versionMatch[1]}`;
      }
    }
    
    // Check custom header: X-API-Version
    const versionHeader = request.headers.get('x-api-version');
    if (versionHeader && this.supported.includes(versionHeader)) {
      return versionHeader;
    }
    
    // Check URL path: /api/v1/...
    const pathVersion = request.nextUrl.pathname.match(/\/api\/(v\d+)\//)?.[1];
    if (pathVersion && this.supported.includes(pathVersion)) {
      return pathVersion;
    }
    
    return this.current;
  },
  
  /**
   * Add version headers to response
   */
  addVersionHeaders(response: NextResponse, version: string): NextResponse {
    response.headers.set('X-API-Version', version);
    response.headers.set('X-API-Supported-Versions', this.supported.join(', '));
    return response;
  },
  
  /**
   * Check if version is supported
   */
  isSupported(version: string): boolean {
    return this.supported.includes(version);
  }
};

/**
 * Rate limiting by IP with different tiers
 */
export const NetworkRateLimits = {
  // Strict limits for suspicious IPs
  suspicious: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    blockDuration: 24 * 60 * 60 * 1000 // 24 hours
  },
  
  // Standard limits for regular users
  standard: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
    blockDuration: 60 * 60 * 1000 // 1 hour
  },
  
  // Generous limits for authenticated users
  authenticated: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 200,
    blockDuration: 30 * 60 * 1000 // 30 minutes
  }
};

/**
 * IP geolocation and threat detection
 */
export class IPSecurityManager {
  private static blockedIPs = new Set<string>();
  private static suspiciousIPs = new Map<string, number>();
  
  /**
   * Check if IP is blocked or suspicious
   */
  static checkIP(ip: string): {
    blocked: boolean;
    suspicious: boolean;
    trustLevel: 'high' | 'medium' | 'low';
  } {
    const blocked = this.blockedIPs.has(ip);
    const suspiciousCount = this.suspiciousIPs.get(ip) || 0;
    const suspicious = suspiciousCount > 3;
    
    let trustLevel: 'high' | 'medium' | 'low' = 'high';
    if (suspicious) trustLevel = 'low';
    else if (suspiciousCount > 0) trustLevel = 'medium';
    
    return { blocked, suspicious, trustLevel };
  }
  
  /**
   * Report suspicious activity from IP
   */
  static reportSuspiciousActivity(ip: string, reason: string): void {
    const current = this.suspiciousIPs.get(ip) || 0;
    this.suspiciousIPs.set(ip, current + 1);
    
    // Auto-block after too many reports
    if (current + 1 > 5) {
      this.blockIP(ip, `Auto-blocked: ${reason}`);
    }
    
    // Log in development
    if (process.env.NODE_ENV === 'development') {
      console.warn(`🚨 Suspicious activity from ${ip}: ${reason} (count: ${current + 1})`);
    }
  }
  
  /**
   * Block an IP address
   */
  static blockIP(ip: string, reason: string): void {
    this.blockedIPs.add(ip);
    
    if (process.env.NODE_ENV === 'development') {
      console.warn(`🚫 IP blocked: ${ip} - ${reason}`);
    }
  }
  
  /**
   * Unblock an IP address
   */
  static unblockIP(ip: string): void {
    this.blockedIPs.delete(ip);
    this.suspiciousIPs.delete(ip);
  }
  
  /**
   * Get client IP from request
   */
  static getClientIP(request: NextRequest): string {
    return (
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      request.headers.get('x-client-ip') ||
      request.headers.get('cf-connecting-ip') || // Cloudflare
      request.headers.get('x-cluster-client-ip') ||
      'unknown'
    );
  }
}

/**
 * Security middleware composer
 */
export function createSecurityMiddleware(options: {
  cors?: 'development' | 'production' | 'restrictive';
  csp?: 'strict' | 'relaxed' | 'api';
  enforceHTTPS?: boolean;
  rateLimit?: boolean;
  ipBlocking?: boolean;
} = {}) {
  const {
    cors = process.env.NODE_ENV === 'development' ? 'development' : 'production',
    csp = 'strict',
    enforceHTTPS: shouldEnforceHTTPS = process.env.NODE_ENV === 'production',
    rateLimit = true,
    ipBlocking = true
  } = options;
  
  return (request: NextRequest): NextResponse | null => {
    // HTTPS enforcement
    if (shouldEnforceHTTPS) {
      const httpsRedirect = enforceHTTPS(request);
      if (httpsRedirect) return httpsRedirect;
    }
    
    // IP blocking check
    if (ipBlocking) {
      const clientIP = IPSecurityManager.getClientIP(request);
      const ipCheck = IPSecurityManager.checkIP(clientIP);
      
      if (ipCheck.blocked) {
        const response = new NextResponse('Access Denied', { status: 403 });
        return applySecurityHeaders(response, { csp: 'api' });
      }
    }
    
    // Create base response
    const response = NextResponse.next();
    
    // Apply CORS
    applyCORS(request, response, cors);
    
    // Apply security headers
    applySecurityHeaders(response, { csp });
    
    // Add API versioning
    const version = APIVersion.getVersion(request);
    APIVersion.addVersionHeaders(response, version);
    
    return response;
  };
}

/**
 * Content Security Policy report handler
 */
export async function handleCSPReport(request: NextRequest): Promise<NextResponse> {
  try {
    const report = await request.json();
    
    // Log CSP violations in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('🔒 CSP Violation:', report);
    }
    
    // In production, you might want to send this to a monitoring service
    if (process.env.NODE_ENV === 'production') {
      // Example: Send to monitoring service
      // await sendToMonitoringService('csp_violation', report);
    }
    
    return new NextResponse('OK', { status: 200 });
  } catch (error) {
    return new NextResponse('Bad Request', { status: 400 });
  }
}

export default {
  NetworkSecurityHeaders,
  CORSConfig,
  applyCORS,
  applySecurityHeaders,
  enforceHTTPS,
  APIVersion,
  IPSecurityManager,
  createSecurityMiddleware,
  handleCSPReport
};
