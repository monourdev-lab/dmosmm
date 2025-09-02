import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    // Path to the extension zip file
    const extensionPath = path.join(process.cwd(), 'public', 'dmosmm-chrome-extension.zip');
    
    // Check if file exists
    try {
      await fs.access(extensionPath);
    } catch (error) {
      return NextResponse.json(
        { error: 'Extension file not found' },
        { status: 404 }
      );
    }
    
    // Read the file
    const fileBuffer = await fs.readFile(extensionPath);
    
    // Create response with proper headers for download
    const response = new NextResponse(fileBuffer as any);
    
    response.headers.set('Content-Type', 'application/zip');
    response.headers.set('Content-Disposition', 'attachment; filename="dmosmm-chrome-extension.zip"');
    response.headers.set('Content-Length', fileBuffer.length.toString());
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    
    return response;
  } catch (error) {
    console.error('Error serving extension file:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Optional: Add POST method for tracking downloads
export async function POST(request: NextRequest) {
  try {
    const { userAgent, userId } = await request.json();
    
    // Here you could log the download for analytics
    console.log('Extension downloaded:', {
      userAgent,
      userId,
      timestamp: new Date().toISOString(),
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error tracking download:', error);
    return NextResponse.json({ success: false });
  }
}
