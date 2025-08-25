import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redownloadFile } from '@/services/stockApi';
import { checkRateLimit, validate, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    // Get current user session
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Rate limiting for redownloads
    const rateLimitResult = checkRateLimit(request, {
      ...rateLimitConfigs.redownload,
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      // Log security event
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'MEDIUM',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/redownload' }
      });
      
      const response = NextResponse.json(
        { success: false, message: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      const response = NextResponse.json(
        { success: false, message: 'Invalid JSON data' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Validate input using comprehensive security validation
    const redownloadValidation = validate.redownloadRequest(body);
    if (!redownloadValidation.success) {
      // Log security event for invalid input
      securityLogger.logSecurityEvent({
        type: 'INVALID_INPUT',
        severity: 'LOW',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/redownload', error: redownloadValidation.error }
      });
      
      const response = NextResponse.json(
        { success: false, message: redownloadValidation.error },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    const { source, imageId } = redownloadValidation.data;

    // Log only in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 API: Starting redownload for user:', session.user.email);
    }

    // Find user in database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Find the original download record to get the URL
    const originalDownload = await prisma.download.findFirst({
      where: {
        userId: user.id,
        source: source,
        imageId: imageId
      },
      orderBy: { createdAt: 'desc' }, // Get the most recent download
      select: {
        url: true,
        source: true,
        imageId: true
      }
    });

    if (!originalDownload) {
      return NextResponse.json(
        { success: false, message: 'Original download not found' },
        { status: 404 }
      );
    }

    // Only log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('📁 Found original download:', {
        source: originalDownload.source,
        imageId: originalDownload.imageId,
        hasUrl: !!originalDownload.url
      });
    }

    // Call the redownload service function (server-side) with original URL if available
    const result = await redownloadFile(source, imageId, originalDownload.url);

    return NextResponse.json(result);
  } catch (error) {
    console.error('❌ API: Redownload error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: error instanceof Error ? error.message : 'Redownload failed' 
      },
      { status: 500 }
    );
  }
}
