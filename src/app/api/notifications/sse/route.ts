import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createSSEConnection } from '@/lib/notifications';
import { checkRateLimit } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting for SSE connections
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 5 // Only 5 SSE connections per minute per IP
    });
    
    if (!rateLimitResult.allowed) {
      return new Response(JSON.stringify({ error: 'Too many connection attempts' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Create SSE connection
    const sseResponse = createSSEConnection(session.user.id);
    
    return sseResponse;
  } catch (error) {
    console.error('Error creating SSE connection:', error);
    
    return new Response(JSON.stringify({ error: 'Failed to create connection' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
