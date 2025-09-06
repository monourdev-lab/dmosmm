import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { checkRateLimit, rateLimitConfigs, securityLogger } from '@/lib/security';
import { isSiteEnabledForUser } from '@/lib/userSitePermissions';
import { prisma } from '@/lib/prisma';

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

export async function GET(request: NextRequest) {
  try {
    // Authentication check - require valid session
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      securityLogger.logSecurityEvent({
        type: 'UNAUTHORIZED_ACCESS',
        severity: 'MEDIUM',
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/stock/info', reason: 'No authentication' }
      });
      
      return NextResponse.json(
        { 
          success: false,
          error: 'Authentication required',
          message: 'يجب تسجيل الدخول للوصول لمعلومات الملفات'
        },
        { status: 401 }
      );
    }

    // Rate limiting per user
    const rateLimitResult = checkRateLimit(request, {
      ...rateLimitConfigs.stockInfo,
      identifier: session.user.email
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'MEDIUM',
        user: session.user.email,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/stock/info' }
      });
      
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded',
          message: 'تم تجاوز عدد محاولات الاستعلام. حاول مرة أخرى لاحقاً.'
        },
        { status: 429 }
      );
    }

    if (!API_KEY) {
      console.error('MAIN_API_KEY environment variable is required');
      return NextResponse.json(
        { 
          success: false,
          error: 'API configuration error',
          message: 'خطأ في إعدادات الخادم'
        },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const site = searchParams.get('site');
    const id = searchParams.get('id');
    const url = searchParams.get('url');

    if (!site || !id) {
      return NextResponse.json(
        { error: 'Missing required parameters: site and id' },
        { status: 400 }
      );
    }

    // Check if user has permission to access this site
    try {
      // Get user ID from email
      const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { id: true }
      });
      
      if (!user) {
        return NextResponse.json(
          {
            success: false,
            error: 'User not found',
            message: 'المستخدم غير موجود'
          },
          { status: 404 }
        );
      }
      
      // Check site permission
      const siteEnabled = await isSiteEnabledForUser(user.id, site);
      if (!siteEnabled) {
        // Log security event for unauthorized site access attempt
        securityLogger.logSecurityEvent({
          type: 'UNAUTHORIZED_ACCESS',
          severity: 'MEDIUM',
          user: session.user.email,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          details: { 
            endpoint: '/api/stock/info', 
            site: site, 
            reason: 'Site access disabled for user' 
          }
        });
        
        return NextResponse.json(
          {
            success: false,
            error: 'Site access denied',
            message: `ليس لديك صلاحية للوصول إلى موقع ${site}. يرجى التواصل مع المشرف لتفعيل الوصول.`
          },
          { status: 403 }
        );
      }
    } catch (error) {
      console.error('Error checking site permission for stock info:', error);
      // On error, allow access as fallback (to avoid breaking existing functionality)
      console.warn('Site permission check failed for stock info, allowing access as fallback');
    }

    let apiUrl = `${API_BASE_URL}/stockinfo/${site}/${id}`;
    if (url) {
      apiUrl += `?url=${encodeURIComponent(url)}`;
    }
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error(`Stock info API error: ${response.status}`);
      return NextResponse.json(
        { error: `API request failed: ${response.status} ${response.statusText}` },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('❌ Error fetching stock info:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
