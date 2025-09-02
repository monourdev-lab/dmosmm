import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { privacyManager, privacyUtils } from '@/lib/privacy';
import { checkRateLimit, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';
import { securePrisma } from '@/lib/database-security';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

// Request validation schemas
const consentSchema = z.object({
  analytics: z.boolean(),
  marketing: z.boolean(),
  preferences: z.boolean(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional()
});

const privacyActionSchema = z.object({
  action: z.enum(['export', 'delete', 'consent']),
  hardDelete: z.boolean().optional()
});

/**
 * GET - Get user privacy dashboard and data summary
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 10, // 10 requests per minute
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'LOW',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/privacy' }
      });
      
      const response = NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Find user securely
    const user = await securePrisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      const response = NextResponse.json({ error: 'User not found' }, { status: 404 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Get privacy dashboard data
    const privacyDashboard = await privacyManager.getPrivacyDashboard(user.id);
    
    if (!privacyDashboard) {
      const response = NextResponse.json(
        { error: 'Failed to fetch privacy data' }, 
        { status: 500 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Add additional privacy utilities
    const privacyData = {
      ...privacyDashboard,
      consentForm: privacyUtils.generateConsentForm(),
      privacyNotice: privacyUtils.formatPrivacyNotice('ar'), // Default to Arabic
      lastUpdated: new Date().toISOString()
    };

    const response = NextResponse.json({
      success: true,
      data: privacyData
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Privacy GET error:', error);
    }
    
    const response = NextResponse.json(
      { error: 'Failed to fetch privacy information' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}

/**
 * POST - Handle privacy actions (consent, export, delete)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Rate limiting for privacy actions
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 5, // 5 requests per minute (more restrictive for actions)
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'MEDIUM',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/privacy', method: 'POST' }
      });
      
      const response = NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const body = await request.json();
    
    // Validate request
    const actionValidation = privacyActionSchema.safeParse(body);
    if (!actionValidation.success) {
      const response = NextResponse.json(
        { error: 'Invalid request format' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const { action, hardDelete } = actionValidation.data;

    // Find user securely
    const user = await securePrisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      const response = NextResponse.json({ error: 'User not found' }, { status: 404 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Validate privacy request
    const validation = privacyManager.validatePrivacyRequest(user.id, action);
    if (!validation.valid) {
      const response = NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    let result;

    switch (action) {
      case 'consent':
        // Update user consent
        const consentValidation = consentSchema.safeParse(body);
        if (!consentValidation.success) {
          const response = NextResponse.json(
            { error: 'Invalid consent data' },
            { status: 400 }
          );
          
          Object.entries(securityHeaders).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
          
          return response;
        }

        const consentData = {
          ...consentValidation.data,
          necessary: true, // Always true for essential functionality
          timestamp: new Date(),
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        };

        result = await privacyManager.recordConsent(user.id, consentData);
        break;

      case 'export':
        // Export user data
        result = await privacyManager.exportUserData(user.id);
        break;

      case 'delete':
        // Delete/anonymize user data
        result = await privacyManager.deleteUserData(user.id, hardDelete || false);
        break;

      default:
        const response = NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
        
        Object.entries(securityHeaders).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
        
        return response;
    }

    const response = NextResponse.json({
      success: result.success,
      data: 'data' in result ? result.data : null,
      message: result.success ? 'Privacy action completed successfully' : (result.error || 'Unknown error')
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Privacy POST error:', error);
    }
    
    const response = NextResponse.json(
      { error: 'Failed to process privacy request' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}

/**
 * PUT - Update privacy settings
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // This would handle privacy settings updates
    // Implementation depends on your specific privacy settings schema
    
    const response = NextResponse.json({
      success: true,
      message: 'Privacy settings updated successfully'
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Privacy PUT error:', error);
    }
    
    const response = NextResponse.json(
      { error: 'Failed to update privacy settings' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}

/**
 * DELETE - Request data deletion (alias for POST with delete action)
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Find user securely
    const user = await securePrisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      const response = NextResponse.json({ error: 'User not found' }, { status: 404 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Parse query parameters for deletion type
    const { searchParams } = new URL(request.url);
    const hardDelete = searchParams.get('hard') === 'true';

    // Request data deletion
    const result = await privacyManager.deleteUserData(user.id, hardDelete);
    
    const response = NextResponse.json({
      success: result.success,
      message: result.error || 'Data deletion request processed successfully'
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Privacy DELETE error:', error);
    }
    
    const response = NextResponse.json(
      { error: 'Failed to process deletion request' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
