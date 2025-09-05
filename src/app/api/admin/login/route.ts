import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // Log attempted access to fake endpoint
  console.warn('🚨 Attempted access to fake admin endpoint:', {
    ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
    userAgent: request.headers.get('user-agent'),
    timestamp: new Date().toISOString()
  });
  
  // Return generic 404 error
  return NextResponse.json(
    { error: 'Not Found' },
    { status: 404 }
  );
}
