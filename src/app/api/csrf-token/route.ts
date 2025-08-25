import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCsrfTokenForClient } from '@/lib/csrf';
import { securityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Use session ID or create anonymous session identifier
    const sessionId = session?.user?.id || 
                     request.headers.get('x-session-id') || 
                     `anonymous_${Date.now()}`;
    
    const csrfToken = getCsrfTokenForClient(sessionId);
    
    if (!csrfToken) {
      const response = NextResponse.json(
        { error: 'Failed to generate CSRF token' },
        { status: 500 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    const response = NextResponse.json({
      csrfToken,
      sessionId,
      expiresIn: 30 * 60 * 1000, // 30 minutes in milliseconds
    });
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    // Set cache headers to prevent caching of CSRF tokens
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    
    return response;
  } catch (error) {
    console.error('Error generating CSRF token:', error);
    
    const response = NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
