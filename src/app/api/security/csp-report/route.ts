import { NextRequest, NextResponse } from 'next/server';
import { handleCSPReport } from '@/lib/network-security';
import { logSecurityEvent } from '@/lib/security/logging';

export async function POST(request: NextRequest) {
  try {
    // Parse CSP violation report
    const cspReport = await request.json();
    
    // Validate that this is actually a CSP report
    if (!cspReport['csp-report']) {
      return NextResponse.json({ error: 'Invalid CSP report format' }, { status: 400 });
    }
    
    // Handle the CSP report using our network security utility
    await handleCSPReport(cspReport);
    
    // Log security event for monitoring
    await logSecurityEvent({
      eventType: 'CSP_VIOLATION',
      severity: 'MEDIUM',
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      resource: cspReport['csp-report']['document-uri'],
      action: 'CSP_VIOLATION',
      allowed: false,
      reason: cspReport['csp-report']['violated-directive'],
      metadata: {
        documentUri: cspReport['csp-report']['document-uri'],
        violatedDirective: cspReport['csp-report']['violated-directive'],
        blockedUri: cspReport['csp-report']['blocked-uri'],
        referrer: cspReport['csp-report'].referrer,
        timestamp: new Date().toISOString()
      }
    });
    
    // Return 204 No Content as per CSP reporting spec
    return new NextResponse(null, { status: 204 });
    
  } catch (error) {
    console.error('Error processing CSP report:', error);
    
    // Log the error but don't expose details to client
    await logSecurityEvent({
      eventType: 'CSP_REPORT_ERROR',
      severity: 'LOW',
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      resource: '/api/security/csp-report',
      action: 'CSP_REPORT',
      allowed: false,
      reason: 'CSP report processing error',
      metadata: {
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      }
    });
    
    return new NextResponse(null, { status: 204 });
  }
}

// Only allow POST requests
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function PUT() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function DELETE() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
