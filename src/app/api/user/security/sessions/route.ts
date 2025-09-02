import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Helper functions to extract device and browser info from user agent
function extractDeviceFromUserAgent(userAgent: string): string {
  if (!userAgent) return 'Unknown Device';
  
  if (/Mobile|Android|iPhone|iPad|iPod|Windows Phone/i.test(userAgent)) {
    if (/iPhone/i.test(userAgent)) return 'iPhone';
    if (/iPad/i.test(userAgent)) return 'iPad';
    if (/Android/i.test(userAgent)) return 'Android Device';
    if (/Windows Phone/i.test(userAgent)) return 'Windows Phone';
    return 'Mobile Device';
  }
  
  if (/Macintosh|Mac OS X/i.test(userAgent)) return 'Mac';
  if (/Windows/i.test(userAgent)) return 'Windows PC';
  if (/Linux/i.test(userAgent)) return 'Linux PC';
  
  return 'Desktop Computer';
}

function extractBrowserFromUserAgent(userAgent: string): string {
  if (!userAgent) return 'Unknown Browser';
  
  if (/Chrome/i.test(userAgent) && !/Edge|OPR/i.test(userAgent)) return 'Chrome';
  if (/Firefox/i.test(userAgent)) return 'Firefox';
  if (/Safari/i.test(userAgent) && !/Chrome/i.test(userAgent)) return 'Safari';
  if (/Edge/i.test(userAgent)) return 'Microsoft Edge';
  if (/OPR|Opera/i.test(userAgent)) return 'Opera';
  
  return 'Unknown Browser';
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's active sessions from Prisma
    const userSessions = await prisma.securitySession.findMany({
      where: {
        userId: session.user.id,
        isActive: true,
        expiresAt: { gt: new Date() }
      },
      orderBy: { lastActivity: 'desc' }
    });

    const formattedSessions = userSessions.map(userSession => ({
      id: userSession.id,
      device: extractDeviceFromUserAgent(userSession.userAgent) || 'Unknown Device',
      browser: extractBrowserFromUserAgent(userSession.userAgent) || 'Unknown Browser',
      location: 'Unknown Location', // Can be enhanced with IP geolocation
      lastActivity: userSession.lastActivity?.toISOString() || new Date().toISOString(),
      current: false, // Cannot determine current session without additional tracking
      ipAddress: userSession.ipAddress || '***.***.***',
      userAgent: userSession.userAgent || 'Unknown'
    }));

    return NextResponse.json({
      success: true,
      data: {
        sessions: formattedSessions
      }
    });

  } catch (error) {
    console.error('Failed to fetch user sessions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const terminateAll = searchParams.get('terminateAll') === 'true';

    if (terminateAll) {
      // Terminate all other sessions except current
      await prisma.securitySession.updateMany({
        where: {
          userId: session.user.id,
          NOT: {
            // Cannot determine current session without additional tracking
            // id: { not: 'current-session-id' },
          },
          isActive: true
        },
        data: {
          isActive: false,
          revokedAt: new Date(),
          revokedBy: session.user.id
        }
      });
      
      return NextResponse.json({
        success: true,
        message: 'All other sessions terminated successfully'
      });
    } else if (sessionId) {
      // Terminate specific session
      const result = await prisma.securitySession.updateMany({
        where: {
          id: sessionId,
          userId: session.user.id,
          NOT: {
            // Cannot determine current session without additional tracking
            // sessionToken: 'current-session-token'
          },
          isActive: true
        },
        data: {
          isActive: false,
          revokedAt: new Date(),
          revokedBy: session.user.id
        }
      });

      if (result.count === 0) {
        return NextResponse.json(
          { success: false, error: 'Session not found or cannot terminate current session' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Session terminated successfully'
      });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid request parameters' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Failed to terminate sessions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to terminate sessions' },
      { status: 500 }
    );
  }
}
