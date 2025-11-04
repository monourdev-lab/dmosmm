import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CONNECTIONS } from '@/lib/notification-stream';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response('Unauthorized', { status: 401 });
  }

  const userId = session.user.id;

  const stream = new ReadableStream({
    start(controller) {
      // Register controller
      let set = CONNECTIONS.get(userId);
      if (!set) {
        set = new Set();
        CONNECTIONS.set(userId, set);
      }
      set.add(controller as any);

      // Send connected event
      const initial = JSON.stringify({ type: 'connected', userId, timestamp: new Date().toISOString() });
      controller.enqueue(new TextEncoder().encode(`data: ${initial}\n\n`));

      // Keep-alive ping
      const pingInterval = setInterval(() => {
        try {
          const ping = JSON.stringify({ type: 'ping', timestamp: new Date().toISOString() });
          controller.enqueue(new TextEncoder().encode(`data: ${ping}\n\n`));
        } catch {
          clearInterval(pingInterval);
        }
      }, 30000);

      // Cleanup
      const cleanup = () => {
        clearInterval(pingInterval);
        const controllers = CONNECTIONS.get(userId);
        if (controllers) {
          controllers.delete(controller as any);
          if (controllers.size === 0) CONNECTIONS.delete(userId);
        }
      };

      (controller as any).onclose = cleanup;
      (controller as any).onerror = cleanup;
      (controller as any).oncancel = cleanup;
    },
    cancel() {
      // No-op; handled in start cleanup
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
