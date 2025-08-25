import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getRecentSecurityEvents } from '@/lib/audit';
import { securityHeaders, checkRateLimit } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting for admin endpoints
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 30 // Lower limit for admin endpoints
    });
    
    if (!rateLimitResult.allowed) {
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Check authentication and admin authorization
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Check if user is admin
    // Note: Adjust this based on your user role system
    const userRole = session.user.role || 'USER';
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      const response = NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 500);
    const severity = searchParams.get('severity') as 'low' | 'medium' | 'high' | 'critical' | null;
    
    // Get security events
    const securityEvents = await getRecentSecurityEvents(limit, severity || undefined);
    
    // Generate statistics
    const stats = {
      totalEvents: securityEvents.length,
      severityBreakdown: {
        critical: securityEvents.filter(e => e.metadata?.severity === 'critical').length,
        high: securityEvents.filter(e => e.metadata?.severity === 'high').length,
        medium: securityEvents.filter(e => e.metadata?.severity === 'medium').length,
        low: securityEvents.filter(e => e.metadata?.severity === 'low').length,
      },
      eventTypes: securityEvents.reduce((acc, event) => {
        const type = event.metadata?.eventType || 'unknown';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      timeRange: {
        from: securityEvents.length > 0 
          ? securityEvents[securityEvents.length - 1].createdAt 
          : null,
        to: securityEvents.length > 0 
          ? securityEvents[0].createdAt 
          : null,
      },
    };
    
    const response = NextResponse.json({
      events: securityEvents.map(event => ({
        id: event.id,
        eventType: event.metadata?.eventType,
        severity: event.metadata?.severity,
        timestamp: event.createdAt,
        userId: event.userId,
        userEmail: event.user?.email ? 
          event.user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : // Mask email
          null,
        ipAddress: event.ipAddress,
        description: event.description,
        details: event.metadata?.details,
      })),
      statistics: stats,
      meta: {
        limit,
        severity: severity || 'all',
        generatedAt: new Date().toISOString(),
      },
    });
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (error) {
    console.error('Error fetching security events:', error);
    
    const response = NextResponse.json(
      { error: 'Failed to fetch security events' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
