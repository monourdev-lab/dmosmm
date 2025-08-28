import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { nanoid } from 'nanoid';

const prisma = new PrismaClient();

// Generate Extension Token
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const { name } = await request.json();

    // Generate a secure token
    const token = `dmosmm_ext_${nanoid(32)}`;
    
    // Create extension token record
    const extensionToken = await prisma.extensionToken.create({
      data: {
        token,
        name: name || `Extension Token ${new Date().toLocaleDateString()}`,
        userId: user.id,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      }
    });

    return NextResponse.json({
      success: true,
      token: {
        id: extensionToken.id,
        token: extensionToken.token,
        name: extensionToken.name,
        createdAt: extensionToken.createdAt,
        expiresAt: extensionToken.expiresAt,
        lastUsed: extensionToken.lastUsed
      }
    });

  } catch (error) {
    console.error('Error generating extension token:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Get User's Extension Tokens
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Get user's extension tokens
    const tokens = await prisma.extensionToken.findMany({
      where: {
        userId: user.id,
        revokedAt: null
      },
      select: {
        id: true,
        name: true,
        token: true, // We'll mask this in the response
        createdAt: true,
        expiresAt: true,
        lastUsed: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Mask tokens for security (show only last 8 characters)
    const maskedTokens = tokens.map(token => ({
      ...token,
      token: `••••••••${token.token.slice(-8)}`
    }));

    return NextResponse.json({
      success: true,
      tokens: maskedTokens
    });

  } catch (error) {
    console.error('Error fetching extension tokens:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Revoke Extension Token
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const { tokenId } = await request.json();

    // Revoke the token
    const revokedToken = await prisma.extensionToken.update({
      where: {
        id: tokenId,
        userId: user.id
      },
      data: {
        revokedAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Token revoked successfully'
    });

  } catch (error) {
    console.error('Error revoking extension token:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
