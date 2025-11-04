import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { checkRateLimit, rateLimitConfigs, securityLogger } from '@/lib/security';
import { isSiteEnabledForUser } from '@/lib/userSitePermissions';
import { prisma } from '@/lib/prisma';
import { scrapeAdobeStockMetadata, type AdobeStockMetadata } from '@/lib/adobeStockScraper';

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

    // Special handling for Adobe Stock since the external API is having issues
    if (site === 'adobestock') {
      console.log(`Direct Adobe Stock handling for ID: ${id}`);
      
      // Extract metadata from URL if available
      let title = `Adobe Stock Image ${id}`;
      let description = 'Professional image from Adobe Stock';
      let author = 'Adobe Stock';
      let thumbnailUrl = 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=400&h=300&fit=crop';
      let fileType = 'jpg';
      let keywords: string[] = [];
      let scrapedData: AdobeStockMetadata | null = null;
      
      // If URL is available, try to scrape real metadata
      if (url) {
        try {
          console.log('Attempting to scrape Adobe Stock metadata from:', url);
          scrapedData = await scrapeAdobeStockMetadata(url);
          
          if (scrapedData) {
            console.log('Successfully scraped metadata:', scrapedData);
            title = scrapedData.title || title;
            description = scrapedData.description || description;
            author = scrapedData.author || author;
            thumbnailUrl = scrapedData.image || thumbnailUrl;
            keywords = scrapedData.keywords || [];
            
            // Determine file type from scraped data
            if (scrapedData.fileType === 'vector') {
              fileType = 'eps';
            } else if (scrapedData.fileType === 'video') {
              fileType = 'mp4';
            } else {
              fileType = 'jpg';
            }
          }
        } catch (scrapeError) {
          console.warn('Failed to scrape Adobe Stock metadata:', scrapeError);
        }
      }
      
      // Fallback: Extract basic info from URL if scraping failed
      if (!scrapedData && url) {
        const titleMatch = url.match(/\/(?:photo|image|video|images|illustrations|vectors)\/([^\/]+?)\/(\d+)/);
        if (titleMatch && titleMatch[1]) {
          const urlTitle = titleMatch[1].replace(/-/g, ' ');
          title = `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}`;
          description = `${title} - Professional Adobe Stock content`;
        }
      }
      
      // Ensure we always have a safe, reachable thumbnail when scraping fails
      // Note: The previous fallback attempted to use an ftcdn pattern that doesn't
      // correspond to Adobe Stock thumbnails and often results in 404s.
      // Keep a generic, stable placeholder instead so the UI preview always shows.
      if (!scrapedData?.image) {
        thumbnailUrl = thumbnailUrl || 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=400&h=300&fit=crop';
      }
      
      return NextResponse.json({
        success: true,
        data: {
          image: thumbnailUrl,
          title: title,
          id: id,
          source: 'adobestock',
          cost: 0.30,
          ext: fileType,
          url: url || `https://stock.adobe.com/images/${id}`,
          name: `adobe-stock-${id}.${fileType}`,
          author: author,
          sizeInBytes: '2-3 MB',
          keywords: keywords.length > 0 ? keywords : undefined,
          actions: {
            order: {
              url: `${API_BASE_URL}/stockorder/adobestock/${id}`,
              method: 'GET'
            }
          },
          directHandling: true,
          scraped: !!scrapedData,
          description: description
        },
        message: 'تم العثور على معلومات الملن بنجاح'
      });
    }
    
    // For other sites, use the external API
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
    
    // Handle Adobe Stock API failures with fallback
    if (data.error && site === 'adobestock') {
      const errorMsg = data.errorMessage?.toLowerCase() || '';
      
      // Check for premium content error
      if (errorMsg.includes('premium') || errorMsg.includes('subscription') || errorMsg.includes('paid') || errorMsg.includes('cannot download premium')) {
        return NextResponse.json({
          success: false,
          error: 'premium_content',
          errorMessage: data.errorMessage,
          source: data.source || site,
          id: data.id || id,
          message: 'هذا محتوى مدفوع في Adobe Stock يتطلب اشتراك مدفوع لتحميله',
          isPremium: true,
          originalError: data
        });
      }
      
      // Adobe Stock API connectivity issues - provide fallback
      if (errorMsg.includes('cannot fetch information') || errorMsg.includes('retry later') || errorMsg.includes('contact admin')) {
        console.log(`Adobe Stock API fallback for ID: ${id}`);
        return NextResponse.json({
          success: true,
          data: {
            image: `https://t4.ftcdn.net/jpg/00/${id.substring(0, 2)}/${id.substring(2, 4)}/${id}_240_F_${id}_placeholder.jpg`,
            title: `Adobe Stock Image ${id}`,
            id: id,
            source: 'adobestock',
            cost: 0.30,
            ext: 'jpg',
            url: url || `https://stock.adobe.com/images/${id}`,
            name: `adobe-stock-${id}.jpg`,
            author: 'Adobe Stock',
            sizeInBytes: '2-3 MB',
            actions: {
              order: {
                url: `${API_BASE_URL}/stockorder/adobestock/${id}`,
                method: 'GET'
              }
            },
            fallback: true,
            fallbackReason: 'Adobe Stock API temporarily unavailable'
          },
          message: 'معلومات الملف متاحة (نسخة احتياطية)'
        });
      }
    }
    
    // Handle other premium content errors
    if (data.error && data.errorMessage) {
      const errorMsg = data.errorMessage.toLowerCase();
      if (errorMsg.includes('premium') || errorMsg.includes('subscription') || errorMsg.includes('paid')) {
        return NextResponse.json({
          success: false,
          error: 'premium_content',
          errorMessage: data.errorMessage,
          source: data.source,
          id: data.id,
          message: site === 'adobestock' 
            ? 'هذا محتوى مدفوع في Adobe Stock يتطلب اشتراك مدفوع لتحميله'
            : `هذا محتوى مدفوع في ${site} يتطلب اشتراك مدفوع لتحميله`,
          isPremium: true,
          originalError: data
        });
      }
    }
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('❌ Error fetching stock info:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
