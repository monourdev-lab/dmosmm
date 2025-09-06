import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redownloadFile } from '@/services/stockApi';
import { checkRateLimit, validate, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';
import { 
  logFileAccess, 
  verifyFileOwnership, 
  detectSuspiciousActivity, 
  validateCSRFToken,
  getClientInfo 
} from '@/lib/security/file-access';
import { isSiteEnabledForUser } from '@/lib/userSitePermissions';

export async function POST(request: NextRequest) {
  const { ip, userAgent } = getClientInfo(request);
  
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

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, email: true, role: true, status: true }
    });

    if (!user) {
      const response = NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    if (user.status !== 'ACTIVE') {
      const response = NextResponse.json(
        { success: false, message: 'Account not active' },
        { status: 403 }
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
    
    const { source, imageId } = redownloadValidation.data || {};

    if (!source || !imageId) {
      const response = NextResponse.json(
        { success: false, message: 'Missing source or imageId' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // CSRF Token Validation for state-changing operations
    const csrfToken = request.headers.get('x-csrf-token');
    if (!csrfToken) {
      await logFileAccess({
        userId: user.id,
        imageId: imageId,
        source: source,
        action: 'REDOWNLOAD',
        ipAddress: ip,
        userAgent: userAgent,
        success: false,
        metadata: { reason: 'Missing CSRF token' }
      });
      
      return NextResponse.json(
        { success: false, message: 'Security token required' },
        { status: 403 }
      );
    }

    const isValidCSRF = await validateCSRFToken(user.id, csrfToken);
    if (!isValidCSRF) {
      await logFileAccess({
        userId: user.id,
        imageId: imageId,
        source: source,
        action: 'REDOWNLOAD',
        ipAddress: ip,
        userAgent: userAgent,
        success: false,
        metadata: { reason: 'Invalid CSRF token' }
      });
      
      return NextResponse.json(
        { success: false, message: 'Invalid security token' },
        { status: 403 }
      );
    }

    // Check if user has permission to access this site
    try {
      const siteEnabled = await isSiteEnabledForUser(user.id, source);
      if (!siteEnabled) {
        // Log security event for unauthorized site access attempt
        securityLogger.logSecurityEvent({
          type: 'UNAUTHORIZED_ACCESS',
          severity: 'MEDIUM',
          user: session.user.email,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          details: { 
            endpoint: '/api/redownload', 
            site: source, 
            reason: 'Site access disabled for user' 
          }
        });
        
        await logFileAccess({
          userId: user.id,
          imageId: imageId,
          source: source,
          action: 'REDOWNLOAD',
          ipAddress: ip,
          userAgent: userAgent,
          success: false,
          metadata: { reason: `Site access denied: ${source}` }
        });
        
        return NextResponse.json(
          { success: false, message: `ليس لديك صلاحية للوصول إلى موقع ${source}. يرجى التواصل مع المشرف لتفعيل الوصول.` },
          { status: 403 }
        );
      }
    } catch (error) {
      console.error('Error checking site permission for redownload:', error);
      // On error, allow access as fallback (to avoid breaking existing functionality)
      console.warn('Site permission check failed for redownload, allowing access as fallback');
    }

    // Verify file ownership before allowing redownload
    const fileOwnership = await verifyFileOwnership(user.id, source, imageId);
    if (!fileOwnership.hasAccess) {
      await logFileAccess({
        userId: user.id,
        imageId: imageId,
        source: source,
        action: 'REDOWNLOAD',
        ipAddress: ip,
        userAgent: userAgent,
        success: false,
        metadata: { reason: 'File not owned by user' }
      });
      
      return NextResponse.json(
        { success: false, message: 'File not found or access denied' },
        { status: 404 }
      );
    }

    // Check for suspicious activity
    const suspiciousActivity = await detectSuspiciousActivity(user.id, ip);
    if (suspiciousActivity.suspicious) {
      await logFileAccess({
        userId: user.id,
        imageId: imageId,
        source: source,
        action: 'REDOWNLOAD',
        ipAddress: ip,
        userAgent: userAgent,
        success: false,
        metadata: { 
          reason: 'Suspicious activity detected',
          suspiciousReasons: suspiciousActivity.reasons
        }
      });
      
      return NextResponse.json(
        { success: false, message: 'Access temporarily restricted due to suspicious activity' },
        { status: 429 }
      );
    }

    // Log only in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 API: Starting redownload for user:', session.user.email);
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

    // Log the redownload attempt
    await logFileAccess({
      userId: user.id,
      imageId: imageId,
      source: source,
      action: 'REDOWNLOAD',
      ipAddress: ip,
      userAgent: userAgent,
      success: result.success,
      metadata: { 
        originalUrl: originalDownload.url,
        resultMessage: result.message
      }
    });

    const response = NextResponse.json(result);
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (error) {
    console.error('❌ API: Redownload error:', error);
    
    // Log the error
    try {
      const session = await getServerSession(authOptions);
      if (session?.user?.email) {
        const user = await prisma.user.findUnique({
          where: { email: session.user.email },
          select: { id: true }
        });
        
        if (user) {
          await logFileAccess({
            userId: user.id,
            action: 'REDOWNLOAD',
            ipAddress: ip,
            userAgent: userAgent,
            success: false,
            metadata: { 
              error: error instanceof Error ? error.message : 'Unknown error',
              errorType: 'system_error'
            }
          });
        }
      }
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
    
    const response = NextResponse.json(
      { 
        success: false, 
        message: error instanceof Error ? error.message : 'Redownload failed' 
      },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
