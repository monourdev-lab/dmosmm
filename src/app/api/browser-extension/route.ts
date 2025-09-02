import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { parseStockUrlAdvanced } from '@/lib/urlUtils';
import { checkRateLimit, rateLimitConfigs, securityHeaders } from '@/lib/security';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

/**
 * Browser Extension Integration API
 * Provides endpoints for browser extension to add URLs to user's download queue
 */

// Helper function to verify extension token
async function verifyExtensionToken(authHeader: string | null) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  try {
    const token = authHeader.substring(7);
    
    // Check if token exists and is valid
    const extensionToken = await prisma.extensionToken.findFirst({
      where: {
        token,
        revokedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
            credits: true
          }
        }
      }
    });

    if (!extensionToken || !extensionToken.user || extensionToken.user.status !== 'ACTIVE') {
      return null;
    }

    // Update last used timestamp
    await prisma.extensionToken.update({
      where: { id: extensionToken.id },
      data: { lastUsed: new Date() }
    });

    return extensionToken.user;
  } catch (error) {
    console.error('Extension token verification error:', error);
    return null;
  }
}

// GET: Extension authentication check and user info
export async function GET(request: NextRequest) {
  try {
    // Add security headers
    const headers = { ...securityHeaders };
    
    // Try JWT authentication first (for extension)
    const authHeader = request.headers.get('Authorization');
    const jwtUser = await verifyExtensionToken(authHeader);
    
    if (jwtUser) {
      // Return user info for extension
      return NextResponse.json(
        {
          success: true,
          user: {
            email: jwtUser.email,
            name: jwtUser.name,
            id: jwtUser.id,
            role: jwtUser.role,
            credits: jwtUser.credits
          },
          endpoints: {
            addUrl: '/api/browser-extension',
            getQueue: '/api/browser-extension/queue',
            getSites: '/api/stock/sites'
          }
        },
        { status: 200, headers }
      );
    }
    
    // Fallback to NextAuth session check
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401, headers }
      );
    }

    // Return user info for extension
    return NextResponse.json(
      {
        success: true,
        user: {
          email: session.user.email,
          name: session.user.name,
          id: session.user.id
        },
        endpoints: {
          addUrl: '/api/browser-extension/add-url',
          getQueue: '/api/browser-extension/queue',
          getSites: '/api/stock/sites'
        }
      },
      { status: 200, headers }
    );
  } catch (error) {
    console.error('Browser extension auth check error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: securityHeaders }
    );
  }
}

// POST: Add URL to user's queue via extension
export async function POST(request: NextRequest) {
  try {
    // Add security headers
    const headers = { ...securityHeaders };
    
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, rateLimitConfigs.download);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Rate limit exceeded',
          resetTime: rateLimitResult.resetTime 
        },
        { status: 429, headers }
      );
    }

    // Try JWT authentication first (for extension)
    const authHeader = request.headers.get('Authorization');
    const jwtUser = await verifyExtensionToken(authHeader);
    
    let authenticatedUser: {
      id: string;
      email: string;
      name: string;
    };

    if (!jwtUser) {
      // Fallback to NextAuth session check
      const session = await getServerSession(authOptions);
      if (!session?.user?.email) {
        return NextResponse.json(
          { success: false, error: 'Authentication required' },
          { status: 401, headers }
        );
      }
      
      // Use session user for authenticated request
      authenticatedUser = {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name || ''
      };
    } else {
      // Use JWT user for authenticated request  
      authenticatedUser = {
        id: jwtUser.id,
        email: jwtUser.email,
        name: jwtUser.name
      };
    }

    // Parse request body
    const body = await request.json();
    const { url, metadata = {} } = body;
    
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { success: false, error: 'URL is required' },
        { status: 400, headers }
      );
    }

    // Parse and validate URL
    const parsedUrl = parseStockUrlAdvanced(url);
    
    if (!parsedUrl.site || !parsedUrl.id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unsupported URL or unable to extract media ID',
          details: {
            url,
            confidence: parsedUrl.confidence || 0,
            detectedSite: parsedUrl.site,
            detectedId: parsedUrl.id
          }
        },
        { status: 400, headers }
      );
    }

    // Store URL in user's session or temporary storage
    // For now, we'll return the parsed URL info for the frontend to handle
    const result = {
      success: true,
      data: {
        ...parsedUrl,
        metadata: {
          ...parsedUrl.metadata,
          ...metadata,
          addedVia: 'browser-extension',
          addedAt: new Date().toISOString()
        }
      }
    };

    return NextResponse.json(result, { status: 200, headers });
    
  } catch (error) {
    console.error('Browser extension add URL error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: securityHeaders }
    );
  }
}

// OPTIONS: Handle CORS preflight for extension
export async function OPTIONS(request: NextRequest) {
  const headers = {
    ...securityHeaders,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Extension-ID',
    'Access-Control-Max-Age': '86400',
  };
  
  return new NextResponse(null, { status: 200, headers });
}
