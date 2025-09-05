import { NextRequest, NextResponse } from 'next/server';
import { isMaintenanceModeEnabled } from '@/lib/maintenance';
import { securityHeaders } from '@/lib/security/validation';
import { createRateLimit, RATE_LIMITS } from '@/lib/security/rate-limiting';
import { logRateLimitEvent, logSuspiciousActivity, shouldBlockIP, extractClientInfo } from '@/lib/security/logging';
import { 
  applySecurityHeaders, 
  applyCORS, 
  enforceHTTPS, 
  APIVersion, 
  IPSecurityManager,
  NetworkSecurityHeaders 
} from '@/lib/network-security';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Handle ngrok browser warning bypass
  const hostname = request.nextUrl.hostname;
  if (hostname.includes('ngrok-free.app') && 
      !request.nextUrl.searchParams.has('ngrok-skip-browser-warning')) {
    const url = request.nextUrl.clone();
    url.searchParams.set('ngrok-skip-browser-warning', 'true');
    return NextResponse.redirect(url);
  }
  
  // Debug logging for development
  if (process.env.NODE_ENV === 'development') {
    console.log(`🔍 Middleware called for: ${pathname}`);
  }
  
  // 1. HTTPS enforcement (in production)
  if (process.env.NODE_ENV === 'production') {
    const httpsResponse = enforceHTTPS(request);
    if (httpsResponse) {
      return httpsResponse;
    }
  }
  
  // 2. Early IP security check
  try {
    const clientIP = IPSecurityManager.getClientIP(request);
    
    const ipStatus = IPSecurityManager.checkIP(clientIP);
    if (ipStatus.blocked) {
      const response = NextResponse.json(
        {
          error: 'Access denied',
          blocked: true,
        },
        { status: 403 }
      );
      
      // Apply security headers even to blocked responses
      applySecurityHeaders(response, { csp: 'strict' });
      return response;
    }
    
    // Check for suspicious activity patterns in request patterns or headers
    // This is a placeholder that would need your implementation
    const isSuspicious = false;
    if (isSuspicious) {
      IPSecurityManager.reportSuspiciousActivity(clientIP, 'Suspicious request pattern');
    }
  } catch (error) {
    console.error('Error in IP security check:', error);
    // Continue processing if IP check fails
  }
  
  // Apply rate limiting to API routes
  if (pathname.startsWith('/api/')) {
    let rateLimitResult = null;
    
    // Apply specific rate limits based on endpoint
    if (pathname.includes('/auth/login') || pathname.includes('/admin/login')) {
      rateLimitResult = await createRateLimit(RATE_LIMITS.LOGIN)(request);
    } else if (pathname.includes('/auth/signup')) {
      rateLimitResult = await createRateLimit(RATE_LIMITS.SIGNUP)(request);
    } else if (pathname.includes('/user/password') || pathname.includes('/auth/reset')) {
      rateLimitResult = await createRateLimit(RATE_LIMITS.PASSWORD_RESET)(request);
    } else if (pathname.startsWith('/api/admin/')) {
      rateLimitResult = await createRateLimit(RATE_LIMITS.API_SENSITIVE)(request);
    } else if (pathname.includes('/upload') || pathname.includes('/download')) {
      rateLimitResult = pathname.includes('/upload') 
        ? await createRateLimit(RATE_LIMITS.FILE_UPLOAD)(request)
        : await createRateLimit(RATE_LIMITS.FILE_DOWNLOAD)(request);
    } else {
      rateLimitResult = await createRateLimit(RATE_LIMITS.API_GENERAL)(request);
    }
    
    if (rateLimitResult) {
      return rateLimitResult;
    }
  }
  
  // Skip middleware completely for upload files
  if (pathname.startsWith('/uploads/')) {
    return NextResponse.next();
  }
  
  // Allow access to maintenance-related routes and admin routes
  const isMaintenanceRoute = pathname.startsWith('/maintenance');
  const isAdminRoute = pathname.startsWith('/admin');
  const isApiRoute = pathname.startsWith('/api');
  const isStaticFile = pathname.includes('.');
  
  // Always allow access to:
  // - Maintenance page and its API
  // - Admin routes (so admins can disable maintenance)
  // - API routes (needed for functionality)
  // - Static files (CSS, JS, images, etc.)
  if (isMaintenanceRoute || isAdminRoute || isStaticFile) {
    return NextResponse.next();
  }
  
  // Special handling for maintenance status API - always allow
  if (pathname === '/api/maintenance/status') {
    return NextResponse.next();
  }
  
  // For all other API routes, check maintenance mode
  if (isApiRoute) {
    try {
      const isMaintenanceEnabled = await isMaintenanceModeEnabled();
      if (isMaintenanceEnabled) {
        // Allow admin API routes during maintenance
        if (pathname.startsWith('/api/admin')) {
          return NextResponse.next();
        }
        
        // Block other API routes during maintenance
        return NextResponse.json(
          { 
            error: 'Service temporarily unavailable due to maintenance',
            maintenance: true
          },
          { status: 503 }
        );
      }
    } catch (error) {
      console.error('Error checking maintenance mode in middleware:', error);
      // If we can't check maintenance status, allow the request
      return NextResponse.next();
    }
  }
  
  // For regular page routes, check maintenance mode
  try {
    const isMaintenanceEnabled = await isMaintenanceModeEnabled();
    
    if (isMaintenanceEnabled) {
      // Redirect to maintenance page
      const maintenanceUrl = new URL('/maintenance', request.url);
      return NextResponse.redirect(maintenanceUrl);
    }
  } catch (error) {
    console.error('Error checking maintenance mode in middleware:', error);
    // If we can't check maintenance status, allow the request
  }
  
  // 3. Create response and apply comprehensive security measures
  const response = NextResponse.next();
  
  // 4. Apply CORS headers
  const corsMode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
  applyCORS(request, response, corsMode);
  
  // 5. Apply security headers based on route type
  if (pathname.startsWith('/api/')) {
    // API routes get strict security headers
    applySecurityHeaders(response, { csp: 'api' });
    
    // Add API versioning headers
    const apiVersion = APIVersion.getVersion(request);
    response.headers.set('X-API-Version', apiVersion);
    response.headers.set('X-API-Supported-Versions', APIVersion.supported.join(', '));
    
    // Additional API-specific headers
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
  } else if (pathname.startsWith('/admin')) {
    // Admin routes get maximum security
    applySecurityHeaders(response, { csp: 'strict', cache: 'no-cache' });
    response.headers.set('X-Admin-Route', 'true');
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  } else {
    // Regular pages get standard security headers
    applySecurityHeaders(response, { csp: 'strict' });
  }
  
  // 6. Add request tracking headers for monitoring
  const requestId = crypto.randomUUID();
  response.headers.set('X-Request-ID', requestId);
  response.headers.set('X-Timestamp', Date.now().toString());
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|uploads/).*)',
  ],
};
