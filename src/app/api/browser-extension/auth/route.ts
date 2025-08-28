import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import jwt from 'jsonwebtoken';
import { securityHeaders } from '@/lib/security';

/**
 * Browser Extension Authentication API
 * Converts NextAuth sessions to JWT tokens for extension use
 */

// POST: Generate extension token from active session
export async function POST(request: NextRequest) {
  try {
    // Add security headers
    const headers = { ...securityHeaders };
    
    // Check authentication via NextAuth session
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Authentication required',
          redirectUrl: '/login?extension=true'
        },
        { status: 401, headers }
      );
    }

    // Check if JWT secret is configured
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET not configured for extension auth');
      return NextResponse.json(
        { success: false, error: 'Server configuration error' },
        { status: 500, headers }
      );
    }

    // Create JWT token for browser extension
    const extensionToken = jwt.sign(
      {
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role,
        source: 'browser-extension'
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Return extension-compatible token and user info
    return NextResponse.json(
      {
        success: true,
        message: 'Extension token generated successfully',
        authToken: extensionToken,
        userInfo: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: session.user.role,
          status: session.user.status
        },
        expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
      },
      { status: 200, headers }
    );
    
  } catch (error) {
    console.error('Extension auth token generation error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500, headers: securityHeaders }
    );
  }
}

// GET: Check if user has active session (for extension auth flow)
export async function GET(request: NextRequest) {
  try {
    // Add security headers
    const headers = { ...securityHeaders };
    
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { 
          success: false, 
          authenticated: false,
          redirectUrl: '/login?extension=true'
        },
        { status: 401, headers }
      );
    }

    // User is authenticated via NextAuth
    return NextResponse.json(
      {
        success: true,
        authenticated: true,
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: session.user.role,
          status: session.user.status
        }
      },
      { status: 200, headers }
    );
    
  } catch (error) {
    console.error('Extension auth check error:', error);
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
