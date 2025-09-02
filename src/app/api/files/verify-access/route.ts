import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { 
  logFileAccess, 
  verifyFileOwnership, 
  detectSuspiciousActivity, 
  checkFileAccessRateLimit,
  getClientInfo 
} from '@/lib/security/file-access';
import { securityHeaders } from '@/lib/security';

export const dynamic = 'force-dynamic';

/**
 * POST /api/files/verify-access
 * Verifies user access to specific files with comprehensive security logging
 */
export async function POST(request: NextRequest) {
  const { ip, userAgent } = getClientInfo(request);
  
  try {
    // Get current user session
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Authentication required',
          code: 'AUTH_REQUIRED'
        },
        { status: 401 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Find user in database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        email: true,
        role: true,
        status: true
      }
    });

    if (!user) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'User not found',
          code: 'USER_NOT_FOUND'
        },
        { status: 404 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    if (user.status !== 'ACTIVE') {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Account not active',
          code: 'ACCOUNT_INACTIVE'
        },
        { status: 403 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Rate limiting for file access verification
    const rateLimit = await checkFileAccessRateLimit(
      user.id,
      'verify-access',
      {
        windowMs: 60 * 1000, // 1 minute window
        maxRequests: 100 // 100 verifications per minute
      }
    );

    if (!rateLimit.allowed) {
      await logFileAccess({
        userId: user.id,
        action: 'LIST',
        ipAddress: ip,
        userAgent: userAgent,
        success: false,
        metadata: { reason: 'Rate limit exceeded' }
      });

      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Rate limit exceeded',
          code: 'RATE_LIMIT_EXCEEDED',
          resetTime: rateLimit.resetTime
        },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Invalid JSON data',
          code: 'INVALID_JSON'
        },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const { files } = body;

    if (!Array.isArray(files)) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Files array required',
          code: 'INVALID_INPUT'
        },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Limit batch size to prevent abuse
    if (files.length > 50) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Too many files in batch (max 50)',
          code: 'BATCH_TOO_LARGE'
        },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Verify access for each file
    const verificationResults = await Promise.all(
      files.map(async (file: { source: string; imageId: string }) => {
        if (!file.source || !file.imageId) {
          return {
            source: file.source,
            imageId: file.imageId,
            hasAccess: false,
            reason: 'Missing source or imageId'
          };
        }

        // Verify file ownership
        const ownership = await verifyFileOwnership(user.id, file.source, file.imageId);
        
        return {
          source: file.source,
          imageId: file.imageId,
          hasAccess: ownership.hasAccess,
          reason: ownership.hasAccess ? 'Access granted' : 'File not owned by user',
          fileData: ownership.fileData
        };
      })
    );

    // Check for suspicious activity
    const suspiciousActivity = await detectSuspiciousActivity(user.id, ip);
    
    if (suspiciousActivity.suspicious) {
      await logFileAccess({
        userId: user.id,
        action: 'LIST',
        ipAddress: ip,
        userAgent: userAgent,
        success: false,
        metadata: { 
          suspiciousReasons: suspiciousActivity.reasons,
          filesRequested: files.length
        }
      });
      
      console.warn(`[SECURITY] Suspicious file access detected for user ${user.id}:`, suspiciousActivity.reasons);
    }

    // Log successful verification
    await logFileAccess({
      userId: user.id,
      action: 'LIST',
      ipAddress: ip,
      userAgent: userAgent,
      success: true,
      metadata: { 
        filesVerified: files.length,
        accessibleFiles: verificationResults.filter(r => r.hasAccess).length
      }
    });

    const response = NextResponse.json({
      success: true,
      data: {
        verifications: verificationResults,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        },
        security: {
          suspicious: suspiciousActivity.suspicious,
          reasons: suspiciousActivity.suspicious ? suspiciousActivity.reasons : undefined
        }
      }
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    console.error('File access verification error:', error);
    
    const response = NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}

/**
 * GET /api/files/verify-access
 * Get CSRF token for file operations
 */
export async function GET(request: NextRequest) {
  const { ip, userAgent } = getClientInfo(request);
  
  try {
    // Get current user session
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Authentication required' 
        },
        { status: 401 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Find user in database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, email: true }
    });

    if (!user) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'User not found' 
        },
        { status: 404 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Generate CSRF token (imported from updated file-access.ts)
    const { generateCSRFToken } = await import('@/lib/security/file-access');
    const csrfToken = await generateCSRFToken(user.id);

    const response = NextResponse.json({
      success: true,
      data: {
        csrfToken,
        userId: user.id,
        expiresIn: 30 * 60 * 1000 // 30 minutes
      }
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    console.error('CSRF token generation error:', error);
    
    const response = NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate security token' 
      },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
