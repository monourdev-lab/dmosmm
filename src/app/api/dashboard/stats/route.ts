import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { securePrisma } from '@/lib/database-security';
import { checkRateLimit, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      const response = NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Rate limiting for dashboard stats
    const rateLimitResult = checkRateLimit(request, {
      ...rateLimitConfigs.dashboard,
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'LOW',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/dashboard/stats' }
      });
      
      const response = NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Get user data securely
    const user = await securePrisma.findUserSecure(session.user.email, false);

    if (!user) {
      const response = NextResponse.json({ error: 'User not found' }, { status: 404 });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    // Get user statistics using secure queries
    const [
      totalDownloads,
      totalOrders,
      savedFiles,
      creditTransactions
    ] = await Promise.all([
      // Count total downloads
      securePrisma.download.count({
        where: { userId: user.id }
      }),
      
      // Count total marketplace orders  
      securePrisma.marketplaceOrder.count({
        where: { userId: user.id }
      }).catch(() => 0), // Handle if table doesn't exist
      
      // Count saved files - remove this as we don't have a savedFile model
      0,
      
      // Get credit transactions for earning calculation using secure method
      securePrisma.creditTransaction.findMany({
        where: { userId: user.id },
        select: {
          amount: true,
          type: true,
          createdAt: true
        }
      })
    ]);

    // Calculate earned credits (positive transactions)
    const earnedCredits = creditTransactions
      .filter(t => t.type === 'EARNED')
      .reduce((sum, t) => sum + t.amount, 0);

    // Calculate last activity
    const lastActivity = user.updatedAt;
    const timeDiff = Date.now() - new Date(lastActivity).getTime();
    const hours = Math.floor(timeDiff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    let lastActivityText = 'الآن';
    if (hours < 1) {
      lastActivityText = 'منذ دقائق';
    } else if (hours < 24) {
      lastActivityText = `منذ ${hours} ساعة`;
    } else if (days < 7) {
      lastActivityText = `منذ ${days} يوم`;
    } else {
      lastActivityText = 'منذ أكثر من أسبوع';
    }

    const stats = {
      totalDownloads: totalDownloads,
      totalOrders: totalOrders,
      earnedCredits: earnedCredits,
      currentCredits: user.credits,
      savedFiles: savedFiles,
      lastActivity: lastActivityText,
      joinDate: user.createdAt.toISOString()
    };

    const response = NextResponse.json({ success: true, stats });
    
    // Add security headers to successful response
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    // Log only in development mode for security
    if (process.env.NODE_ENV === 'development') {
      console.error('Error fetching dashboard stats:', error);
    }
    
    const response = NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' }, 
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
