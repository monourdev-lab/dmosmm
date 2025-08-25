import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { securityHeaders, checkRateLimit } from '@/lib/security';
import { CONNECTIONS } from '@/lib/notification-stream';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 5 // Strict limit for SSE connections
    });
    
    if (!rateLimitResult.allowed) {
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      const response = NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const userId = session.user.id;

    // Create a new SSE stream
    const stream = new ReadableStream({
      start(controller) {
        // Add the connection to the map
        if (!CONNECTIONS.has(userId)) {
          CONNECTIONS.set(userId, new Set());
        }
        CONNECTIONS.get(userId)!.add(controller);

        // Send initial connection confirmation
        const data = JSON.stringify({
          type: 'connected',
          message: 'Connected to notification stream',
          timestamp: new Date().toISOString()
        });
        controller.enqueue(`data: ${data}\n\n`);

        // Ensure connection remains open with periodic keep-alive
        const keepAliveInterval = setInterval(() => {
          try {
            controller.enqueue(`: keep-alive\n\n`);
          } catch (error) {
            // Connection might be closed
            clearInterval(keepAliveInterval);
            if (CONNECTIONS.has(userId)) {
              CONNECTIONS.get(userId)!.delete(controller);
            }
          }
        }, 30000); // Send keep-alive every 30 seconds

        // Clean up on client disconnect
        request.signal.addEventListener('abort', () => {
          clearInterval(keepAliveInterval);
          if (CONNECTIONS.has(userId)) {
            CONNECTIONS.get(userId)!.delete(controller);
          }
        });
      }
    });

    // Create and return the SSE response
    const response = new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        ...securityHeaders
      },
    });

    return response;
  } catch (error) {
    console.error('Error setting up SSE connection:', error);

    const response = NextResponse.json(
      { error: 'Failed to establish notification stream' },
      { status: 500 }
    );

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}

// Note: Helper functions moved to @/lib/notification-stream to avoid export issues
