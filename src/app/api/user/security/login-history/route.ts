import { NextResponse } from 'next/server';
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

    // Get user's login history from SecurityEvent (last 50 attempts)
    const loginHistory = await prisma.securityEvent.findMany({
      where: {
        userId: session.user.id,
        eventType: {
          in: ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGIN_BLOCKED']
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    const formattedHistory = loginHistory.map(entry => ({
      id: entry.id,
      device: extractDeviceFromUserAgent(entry.userAgent) || 'Unknown Device',
      location: 'Unknown Location', // Can enhance with IP geolocation
      browser: extractBrowserFromUserAgent(entry.userAgent) || 'Unknown Browser',
      timestamp: entry.createdAt?.toISOString() || new Date().toISOString(),
      ipAddress: entry.ipAddress ? entry.ipAddress.replace(/\d+\.\d+\.\d+\./, '***.***.***.' ) : '***.***.***',
      status: entry.eventType === 'LOGIN_SUCCESS' ? 'success' : 
              entry.eventType === 'LOGIN_FAILED' ? 'failed' : 'suspicious',
      userAgent: entry.userAgent || 'Unknown',
      failureReason: entry.reason || null,
      riskScore: entry.severity === 'HIGH' ? 80 : entry.severity === 'MEDIUM' ? 50 : 20
    }));

    return NextResponse.json({
      success: true,
      data: {
        history: formattedHistory,
        totalAttempts: loginHistory.length,
        suspiciousAttempts: formattedHistory.filter(h => h.status === 'suspicious').length,
        failedAttempts: formattedHistory.filter(h => h.status === 'failed').length
      }
    });

  } catch (error) {
    console.error('Failed to fetch login history:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch login history' },
      { status: 500 }
    );
  }
}
