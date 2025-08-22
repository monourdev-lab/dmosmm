import { NextRequest, NextResponse } from 'next/server';
import { isMaintenanceModeEnabled } from '@/lib/maintenance';
import { securityHeaders } from '@/lib/security/validation';
import { createRateLimit, RATE_LIMITS } from '@/lib/security/rate-limiting';
import { logRateLimitEvent, logSuspiciousActivity, shouldBlockIP, extractClientInfo } from '@/lib/security/logging';

// Fixed static file serving for uploads directory

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Check if IP should be blocked (early security check)
  try {
    const { ipAddress } = extractClientInfo(request);
    const blockStatus = await shouldBlockIP(ipAddress);
    
    if (blockStatus.shouldBlock) {
      console.warn(`🚫 Blocked request from ${ipAddress}: ${blockStatus.reason}`);
      
      const response = NextResponse.json(
        {
          error: 'Access denied',
          blocked: true,
        },
        { status: 403 }
      );
      
      // Add security headers even to blocked responses
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
  } catch (error) {
    console.error('Error checking IP block status:', error);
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
  
  // Apply security headers to all responses
  const response = NextResponse.next();
  
  // Add comprehensive security headers
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  // Add additional security headers based on request type
  if (pathname.startsWith('/admin')) {
    response.headers.set('X-Admin-Route', 'true');
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  }
  
  if (pathname.startsWith('/api/')) {
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
  }
  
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
