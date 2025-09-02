import { NextRequest, NextResponse } from 'next/server';
import { verifyCaptcha, clearThreatData } from '@/lib/security/captcha';
import { sanitizePlainText } from '@/lib/security';
import { logEvent, SecurityEventType, SecuritySeverity } from '@/lib/security/monitoring';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, action = 'download', provider = 'recaptcha' } = body;

    // Validate input
    if (!token || typeof token !== 'string') {
      await logEvent(
        SecurityEventType.MALICIOUS_REQUEST,
        SecuritySeverity.MEDIUM,
        { reason: 'Invalid CAPTCHA token format', provider },
        request
      );

      return NextResponse.json(
        { success: false, error: 'Invalid CAPTCHA token' },
        { status: 400 }
      );
    }

    // Get client information
    const clientIP = getClientIP(request);
    const userAgent = request.headers.get('user-agent') || 'unknown';

    // Sanitize inputs
    const sanitizedToken = sanitizePlainText(token);
    const sanitizedAction = sanitizePlainText(action);
    const sanitizedProvider = sanitizePlainText(provider);

    if (!sanitizedToken) {
      await logEvent(
        SecurityEventType.XSS_ATTEMPT,
        SecuritySeverity.HIGH,
        { reason: 'CAPTCHA token sanitization failed', originalToken: token.substring(0, 20) },
        request
      );

      return NextResponse.json(
        { success: false, error: 'Invalid CAPTCHA token format' },
        { status: 400 }
      );
    }

    // Log verification attempt  
    await logEvent(
      SecurityEventType.API_ABUSE, // Use existing enum value
      SecuritySeverity.LOW,
      { 
        type: 'captcha_verification',
        provider: sanitizedProvider,
        action: sanitizedAction,
        userAgent
      },
      request
    );

    try {
      // Verify CAPTCHA with the provider
      const verificationResult = await verifyCaptcha(sanitizedToken, sanitizedAction, clientIP);

      if (verificationResult.success) {
        // Log successful verification
        await logEvent(
          SecurityEventType.LOGIN_SUCCESS,
          SecuritySeverity.LOW,
          { 
            type: 'captcha_verified',
            provider: sanitizedProvider,
            action: sanitizedAction,
            score: verificationResult.score,
            userAgent
          },
          request
        );

        // Clear any existing threat data for this IP
        clearThreatData(clientIP);

        // Add verification header for subsequent requests
        const response = NextResponse.json({
          success: true,
          score: verificationResult.score,
          action: verificationResult.action,
          timestamp: new Date().toISOString()
        });

        // Set verification cookie/header
        response.headers.set('X-Captcha-Verified', 'true');
        response.headers.set('X-Captcha-Score', verificationResult.score?.toString() || '0');
        response.headers.set('X-Captcha-Provider', sanitizedProvider);

        return response;
      } else {
        // Log failed verification
        await logEvent(
          SecurityEventType.LOGIN_FAILED,
          SecuritySeverity.MEDIUM,
          { 
            type: 'captcha_failed',
            provider: sanitizedProvider,
            action: sanitizedAction,
            errors: verificationResult.errors,
            score: verificationResult.score,
            userAgent
          },
          request
        );

        return NextResponse.json(
          { 
            success: false, 
            error: 'CAPTCHA verification failed',
            errors: verificationResult.errors,
            score: verificationResult.score
          },
          { status: 400 }
        );
      }
    } catch (verificationError) {
      // Log verification service error
      await logEvent(
        SecurityEventType.API_ABUSE,
        SecuritySeverity.HIGH,
        { 
          type: 'captcha_service_error',
          provider: sanitizedProvider,
          error: verificationError instanceof Error ? verificationError.message : 'Unknown error'
        },
        request
      );

      console.error('CAPTCHA verification service error:', verificationError);

      return NextResponse.json(
        { 
          success: false, 
          error: 'Verification service temporarily unavailable' 
        },
        { status: 503 }
      );
    }

  } catch (error) {
    // Log general API error
    await logEvent(
      SecurityEventType.API_ABUSE,
      SecuritySeverity.HIGH,
      { 
        endpoint: '/api/security/verify-captcha',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      request
    );

    console.error('CAPTCHA verification API error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Get client IP with proxy support
 */
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfIP = request.headers.get('cf-connecting-ip');
  
  if (cfIP) return sanitizePlainText(cfIP);
  if (realIP) return sanitizePlainText(realIP);
  if (forwarded) {
    const ips = forwarded.split(',');
    return sanitizePlainText(ips[0].trim());
  }
  
  return 'unknown';
}

// Only allow POST requests
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
