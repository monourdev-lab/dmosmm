import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

// CORS headers for browser extension
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const prisma = new PrismaClient();

// POST: Validate API token or JWT token
// OPTIONS: Handle preflight requests
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { 
    status: 200, 
    headers: corsHeaders 
  });
}

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();
    
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Token is required' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Try to validate as JWT token first (for extension tokens)
    if (token.startsWith('dmosmm_ext_')) {
      // This is an extension token from the database
      const extensionToken = await prisma.extensionToken.findFirst({
        where: {
          token: token,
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
              status: true
            }
          }
        }
      });

      if (!extensionToken) {
        return NextResponse.json(
          { success: false, message: 'Invalid or expired token' },
          { status: 401, headers: corsHeaders }
        );
      }

      // Update last used timestamp
      await prisma.extensionToken.update({
        where: { id: extensionToken.id },
        data: { lastUsed: new Date() }
      });

      return NextResponse.json({
        success: true,
        message: 'Token is valid',
        user: extensionToken.user,
        tokenType: 'extension'
      }, { headers: corsHeaders });
    }

    // Try to validate as JWT token
    if (process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET) as any;
        
        // Verify the user still exists and is active
        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true
          }
        });

        if (!user || user.status !== 'ACTIVE') {
          return NextResponse.json(
            { success: false, message: 'User not found or inactive' },
            { status: 401, headers: corsHeaders }
          );
        }

        return NextResponse.json({
          success: true,
          message: 'JWT token is valid',
          user: user,
          tokenType: 'jwt'
        }, { headers: corsHeaders });
        
      } catch (jwtError) {
        // JWT validation failed, continue to check as API key
      }
    }

    // Finally, try to validate as regular API key
    const user = await prisma.user.findFirst({
      where: {
        apiKey: token,
        status: 'ACTIVE'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401, headers: corsHeaders }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'API key is valid',
      user: user,
      tokenType: 'api_key'
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('Token validation error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

// GET: Health check
export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: 'Token validation endpoint is working'
  }, { headers: corsHeaders });
}
