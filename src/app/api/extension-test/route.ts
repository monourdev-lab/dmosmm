import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: 'Extension API is working',
    timestamp: new Date().toISOString()
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('Extension request received:', body);
    
    // Simple mock response for testing
    return NextResponse.json({
      success: true,
      message: 'Download request received',
      data: {
        download_url: 'https://picsum.photos/1200/800?random=' + Math.floor(Math.random() * 1000),
        filename: `DMOSMM-test-${Date.now()}.jpg`,
        title: body.url ? `Download from ${new URL(body.url).hostname}` : 'Test Download',
        points: 15,
        remaining_points: 985
      }
    });
  } catch (error) {
    console.error('Extension API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Invalid request'
    }, { status: 400 });
  }
}
