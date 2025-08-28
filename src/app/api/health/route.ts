import { NextRequest, NextResponse } from 'next/server';

// CORS headers for browser extension
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// GET: Health check endpoint
export async function GET(request: NextRequest) {
  try {
    return NextResponse.json({
      success: true,
      message: 'DMOSMM API is healthy',
      timestamp: new Date().toISOString(),
      status: 'operational'
    }, { headers: corsHeaders });
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Health check failed',
        timestamp: new Date().toISOString(),
        status: 'error'
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

// OPTIONS: Handle preflight requests
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { 
    status: 200, 
    headers: corsHeaders 
  });
}

// HEAD: Quick health check for monitoring
export async function HEAD(request: NextRequest) {
  return new NextResponse(null, { 
    status: 200, 
    headers: corsHeaders 
  });
}
