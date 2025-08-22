import { NextRequest, NextResponse } from 'next/server';
import { isMaintenanceModeEnabled } from '@/lib/maintenance';

// Fixed static file serving for uploads directory

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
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
  
  return NextResponse.next();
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
