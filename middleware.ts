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
import { getToken } from 'next-auth/jwt';
import { TwoFactorService } from '@/lib/two-factor-service';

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
  
  // 2. Early IP security check (disabled in development)
  if (process.env.NODE_ENV === 'production') {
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
  }
  
  // Apply rate limiting to API routes (relaxed in development)
  if (pathname.startsWith('/api/') && process.env.NODE_ENV === 'production') {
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
      
      // Additional 2FA checks for admin API routes (except 2FA setup/verification)
      if (!pathname.includes('/api/admin/2fa/') && !pathname.includes('/api/admin/login')) {
        try {
          const token = await getToken({ 
            req: request, 
            secret: process.env.NEXTAUTH_SECRET 
          });
          
          if (token && (token.role === 'ADMIN' || token.role === 'SUPER_ADMIN')) {
            const requires2FA = await TwoFactorService.requiresTwoFactor(token.userId as string);
            
            if (requires2FA) {
              // Check 2FA verification from cookies or session
              const twoFactorVerified = request.cookies.get('2fa-verified')?.value;
              const verificationTime = request.cookies.get('2fa-verified-at')?.value;
              
              const isVerificationValid = twoFactorVerified === 'true' && 
                                         verificationTime && 
                                         (Date.now() - new Date(verificationTime).getTime()) < (8 * 60 * 60 * 1000);
              
              if (!isVerificationValid) {
                return NextResponse.json(
                  { 
                    success: false, 
                    error: 'المصادقة الثنائية مطلوبة',
                    requiresTwoFactor: true 
                  },
                  { status: 401 }
                );
              }
            }
          }
        } catch (error) {
          console.error('Error checking 2FA for admin API:', error);
          // Continue with rate limiting if 2FA check fails
        }
      }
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
  const isSysAdminRoute = pathname.startsWith('/sys-adm-x7k9m2p3q8z5');
  const isApiRoute = pathname.startsWith('/api');
  const isStaticFile = pathname.includes('.');
  
  // Always allow access to:
  // - Maintenance page and its API
  // - Static files (CSS, JS, images, etc.)
  if (isMaintenanceRoute || isStaticFile) {
    return NextResponse.next();
  }
  
  // Special handling for admin routes - check 2FA requirement
  if (isAdminRoute) {
    // Allow 2FA setup and verification pages
    if (pathname.startsWith('/admin/2fa-setup') || 
        pathname.startsWith('/admin/2fa-required') ||
        pathname === '/admin/login' ||
        pathname === '/admin/login-sys') {
      return NextResponse.next();
    }
    
    try {
      // Get the JWT token from the request
      const token = await getToken({ 
        req: request, 
        secret: process.env.NEXTAUTH_SECRET 
      });
      
      // If no token or expired token, redirect to login
      if (!token || !token.userId || token.expired) {
        const loginUrl = new URL('/admin/login-sys', request.url);
        loginUrl.searchParams.set('redirectTo', pathname);
        return NextResponse.redirect(loginUrl);
      }
      
      // Check if user is admin
      if (token.role !== 'ADMIN' && token.role !== 'SUPER_ADMIN') {
        const loginUrl = new URL('/admin/login', request.url);
        loginUrl.searchParams.set('error', 'insufficient_permissions');
        return NextResponse.redirect(loginUrl);
      }
      
      // Check if 2FA is required and verified
      const requires2FA = await TwoFactorService.requiresTwoFactor(token.userId as string);
      
      if (requires2FA) {
        // Check if 2FA is verified for this session
        const twoFactorVerified = request.cookies.get('2fa-verified')?.value;
        const verificationTime = request.cookies.get('2fa-verified-at')?.value;
        
        // Check if verification is still valid (8 hours for admin sessions)
        const isVerificationValid = twoFactorVerified === 'true' && 
                                   verificationTime && 
                                   (Date.now() - new Date(verificationTime).getTime()) < (8 * 60 * 60 * 1000);
        
        if (!isVerificationValid) {
          // Redirect to 2FA verification page
          const twoFactorUrl = new URL('/admin/2fa-required', request.url);
          twoFactorUrl.searchParams.set('redirectTo', pathname);
          return NextResponse.redirect(twoFactorUrl);
        }
      }
    } catch (error) {
      console.error('Error checking 2FA requirement in middleware:', error);
      // If we can't check 2FA, redirect to login for safety
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('error', 'system_error');
      return NextResponse.redirect(loginUrl);
    }
    
    return NextResponse.next();
  }
  
  // Special handling for sys-admin routes (legacy admin system)
  if (isSysAdminRoute) {
    // Allow login page
    if (pathname === '/sys-adm-x7k9m2p3q8z5/login' || pathname === '/sys-adm-x7k9m2p3q8z5') {
      return NextResponse.next();
    }
    
    // For other sys-admin routes, we need to check admin token
    // This system uses a different authentication method (adminAuth)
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
  } else if (pathname.startsWith('/admin') || pathname.startsWith('/sys-adm-x7k9m2p3q8z5')) {
    // Admin routes get maximum security (relaxed CSP in development)
    const cspMode = process.env.NODE_ENV === 'development' ? 'relaxed' : 'strict';
    applySecurityHeaders(response, { csp: cspMode, cache: 'no-cache' });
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
