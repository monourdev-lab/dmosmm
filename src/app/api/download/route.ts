import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isValidUrl } from '@/lib/utils';
import { prisma } from '@/lib/prisma';
import { getProviderCreditCost, getProviderInfo } from '@/config/providerCredits';
import type { ApiResponse, DownloadRequest } from '@/types';
import { checkRateLimit, validate, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';

// CORS headers for browser extension
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-DMOSMM-Timestamp, X-DMOSMM-Nonce, X-DMOSMM-Version, User-Agent, Origin',
  'Access-Control-Allow-Credentials': 'false',
  'Access-Control-Max-Age': '86400',
};

export async function POST(request: NextRequest) {
  try {
    let userEmail: string | null = null;
    
    // Try session authentication first
    const session = await getServerSession(authOptions);
    if (session?.user?.email) {
      userEmail = session.user.email;
    } else {
      // Try Bearer token authentication for browser extension
      const authHeader = request.headers.get('authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        try {
          // Import PrismaClient
          const { PrismaClient } = await import('@prisma/client');
          const prisma = new PrismaClient();
          
          // Try to validate as extension token
          if (token.startsWith('dmosmm_ext_')) {
            const extensionToken = await prisma.extensionToken.findFirst({
              where: {
                token: token,
                revokedAt: null,
                expiresAt: {
                  gt: new Date()
                }
              },
              include: {
                user: {
                  select: {
                    email: true,
                    status: true
                  }
                }
              }
            });
            
            if (extensionToken && extensionToken.user.status === 'ACTIVE') {
              userEmail = extensionToken.user.email;
              
              // Update last used timestamp
              await prisma.extensionToken.update({
                where: { id: extensionToken.id },
                data: { lastUsed: new Date() }
              });
            }
          }
          // Regular API keys are not supported - only extension tokens
        } catch (error) {
          console.error('Token validation error:', error);
        }
      }
    }
    
    if (!userEmail) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required',
        message: 'يجب تسجيل الدخول لتحميل الملفات'
      } as ApiResponse<null>, { status: 401, headers: corsHeaders });
    }

    // Rate limiting for downloads
    const rateLimitResult = checkRateLimit(request, {
      ...rateLimitConfigs.download,
      identifier: userEmail
    });
    
    if (!rateLimitResult.allowed) {
      // Log security event
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'MEDIUM',
        user: userEmail,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/download' }
      });
      
      const response = NextResponse.json({
        success: false,
        error: 'Rate limit exceeded',
        message: 'تم تجاوز عدد محاولات التحميل. حاول مرة أخرى لاحقاً.'
      } as ApiResponse<null>, { status: 429, headers: corsHeaders });
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    let body;
    try {
      body = await request.json() as DownloadRequest;
    } catch (parseError) {
      const response = NextResponse.json({
        success: false,
        error: 'Invalid JSON',
        message: 'البيانات المرسلة غير صالحة'
      } as ApiResponse<null>, { status: 400, headers: corsHeaders });
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Validate input using comprehensive security validation
    const downloadValidation = validate.downloadRequest(body);
    if (!downloadValidation.success) {
      // Log security event for invalid input
      securityLogger.logSecurityEvent({
        type: 'INVALID_INPUT',
        severity: 'LOW',
        user: userEmail,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/download', error: downloadValidation.error }
      });
      
      const response = NextResponse.json({
        success: false,
        error: downloadValidation.error,
        message: 'بيانات الطلب غير صالحة'
      } as ApiResponse<null>, { status: 400, headers: corsHeaders });
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    const { url, source: provider, imageId, selectedPlan } = downloadValidation.data;
    
    // Log only in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Download request:', { url, provider, imageId, selectedPlan });
    }

    // Get credit cost for this provider
    const creditCost = getProviderCreditCost(provider);
    const providerInfo = getProviderInfo(provider);

    // Check user credits/subscription with plan-specific logic
    const creditCheck = await checkUserCredits(userEmail, creditCost, selectedPlan);
    if (!creditCheck.valid) {
      let message = 'رصيد غير كافي لتحميل هذا الملف';
      let status = 402;
      
      switch (creditCheck.reason) {
        case 'User not found':
          message = 'المستخدم غير موجود';
          status = 404;
          break;
        case 'User account is suspended or banned':
          message = 'حساب المستخدم معلق أو محظور';
          status = 403;
          break;
        case 'Subscription has expired':
          message = 'انتهت صلاحية الاشتراك';
          status = 402;
          break;
        case 'No active subscription plan':
          message = 'لا يوجد اشتراك نشط';
          status = 402;
          break;
        case 'Insufficient credits':
          message = 'رصيد غير كافي لتحميل هذا الملف';
          status = 402;
          break;
      }
      
      return NextResponse.json({
        success: false,
        error: creditCheck.reason || 'Insufficient credits',
        message
      } as ApiResponse<null>, { status, headers: corsHeaders });
    }

    // Process download request first
    const downloadResult = await processDownload(url, provider, imageId);

    if (!downloadResult.success) {
      // Use the detailed error message if available
      const errorMessage = downloadResult.error || 'فشل في تحميل الملف';
      const englishError = downloadResult.error || 'Download failed';
      
      return NextResponse.json({
        success: false,
        error: englishError,
        message: errorMessage
      } as ApiResponse<null>, { status: 500, headers: corsHeaders });
    }

    // Only deduct credits after successful download
    await deductUserCredits(userEmail, creditCost, selectedPlan);

    // Log download activity
    await logDownloadActivity({
      userId: userEmail,
      url,
      provider,
      imageId: imageId,
      timestamp: new Date(),
      success: true,
      creditCost: creditCost,
      stockInfo: downloadResult.stockInfo // Pass stock info which includes thumbnail
    });

    return NextResponse.json({
      success: true,
      data: {
        downloadUrl: downloadResult.downloadUrl,
        expiresAt: downloadResult.expiresAt
      },
      message: 'تم تحميل الملف بنجاح'
    } as ApiResponse<{downloadUrl: string; expiresAt: Date}>, { headers: corsHeaders });

  } catch (error) {
    console.error('Download API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: 'حدث خطأ في الخادم'
    } as ApiResponse<null>, { status: 500, headers: corsHeaders });
  }
}

// OPTIONS: Handle preflight requests
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { 
    status: 200, 
    headers: corsHeaders 
  });
}

// Check if user has valid subscription and sufficient credits
async function checkUserCredits(userIdentifier: string, requiredCredits: number = 1, selectedPlan?: 'credit' | 'monthly'): Promise<{valid: boolean; user?: any; reason?: string}> {
  try {
    // Find user by ID or email
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: userIdentifier },
          { email: userIdentifier }
        ]
      },
      include: {
        plan: true,
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!user) {
      return { valid: false, reason: 'User not found' };
    }

    // Check if user is active
    if (user.status !== 'ACTIVE') {
      return { valid: false, reason: 'User account is suspended or banned' };
    }

    // Determine active subscription and remaining monthly credits
    const activeSubscription = user.userSubscriptions?.[0] || null;
    const subscriptionExpired = activeSubscription?.endDate ? new Date(activeSubscription.endDate) < new Date() : false;
    const monthlyRemaining = activeSubscription ? Math.max(0, (activeSubscription.creditsTotal || 0) - (activeSubscription.creditsUsed || 0)) : 0;

    // Validate based on selected plan (strict separation)
    if (selectedPlan === 'monthly') {
      if (!activeSubscription) {
        return { valid: false, reason: 'No active subscription plan' };
      }
      if (subscriptionExpired) {
        return { valid: false, reason: 'Subscription has expired' };
      }
      if (monthlyRemaining < requiredCredits) {
        return { valid: false, reason: 'Insufficient credits' };
      }
    } else {
      // Default to credit plan when not specified
      if ((user.credits || 0) < requiredCredits) {
        return { valid: false, reason: 'Insufficient credits' };
      }
    }

    return { valid: true, user };
  } catch (error) {
    console.error('Error checking user credits:', error);
    return { valid: false, reason: 'Database error' };
  }
}

async function processDownload(url: string, provider: string, imageId?: string): Promise<{success: boolean; downloadUrl?: string; expiresAt?: Date; taskId?: string; stockInfo?: any; error?: string}> {
  try {
    console.log('Processing download for:', { url, provider, imageId });
    
    // Use the existing stock API functions to process the download
    const { parseStockUrl, orderStock, checkOrderStatus, generateDownloadLink, getStockInfo } = await import('@/services/stockApi');
    
    let site = provider;
    let id = imageId;
    
    // Parse URL if no imageId provided
    if (!id) {
      const parsed = parseStockUrl(url);
      site = parsed.site || provider;
      id = parsed.id || undefined;
      if (!site || !id) {
        return { success: false, error: 'Unable to extract site and ID from URL' };
      }
    }
    
    // Get stock info first to capture thumbnail and other metadata
    let stockInfo = null;
    try {
      const stockInfoResponse = await getStockInfo(site, id, url);
      if (stockInfoResponse.success && stockInfoResponse.data) {
        stockInfo = stockInfoResponse.data;
        console.log('Stock info retrieved:', stockInfo);
      }
    } catch (error) {
      console.warn('Failed to get stock info, continuing with download:', error);
    }
    
    // Step 1: Order the stock download
    const orderResponse = await orderStock(site, id, url);
    if (!orderResponse.success || !orderResponse.task_id) {
      console.error('Order failed:', orderResponse);
      
      // Provide more specific error messages based on the response
      let errorMessage = 'Failed to initiate download';
      
      if (orderResponse.error) {
        errorMessage = orderResponse.message || orderResponse.error;
      } else if (orderResponse.message) {
        errorMessage = orderResponse.message;
      } else if (!orderResponse.success) {
        // Check if this might be an unsupported site
        errorMessage = `${site} may not be supported by the download service at this time`;
      }
      
      return { success: false, error: errorMessage };
    }
    
    // Step 2: Poll for completion
    const maxAttempts = 30; // 5 minutes max
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const statusResponse = await checkOrderStatus(orderResponse.task_id);
      
      if (statusResponse.success) {
        if (statusResponse.status === 'ready') {
          // Step 3: Generate download link
          const downloadResponse = await generateDownloadLink(orderResponse.task_id);
          
          if (downloadResponse.success && downloadResponse.downloadLink) {
            return {
              success: true,
              downloadUrl: downloadResponse.downloadLink,
              expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
              taskId: orderResponse.task_id,
              stockInfo: stockInfo // Include stock info for thumbnail
            };
          }
        } else if (statusResponse.status === 'error') {
          console.error('Download failed:', statusResponse);
          return { success: false };
        }
        // status is 'processing', continue polling
      }
      
      attempts++;
      if (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
      }
    }
    
    // Timeout
    console.error('Download timeout after', maxAttempts, 'attempts');
    return { success: false };
    
  } catch (error) {
    console.error('Download processing error:', error);
    return { success: false };
  }
}

async function deductUserCredits(userIdentifier: string, amount: number, selectedPlan?: 'credit' | 'monthly'): Promise<void> {
  try {
    // Find user and deduct credits according to selected plan
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: userIdentifier },
          { email: userIdentifier }
        ]
      },
      include: {
        userSubscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    console.log('Deducting credits:', { selectedPlan, amount, userCredits: user.credits });

    const isMonthly = selectedPlan === 'monthly';
    const activeSubscription = user.userSubscriptions?.[0] || null;

    if (isMonthly) {
      // Only update subscription usage, do NOT change user.credits
      if (!activeSubscription) {
        throw new Error('No active subscription plan');
      }
      await prisma.userSubscription.update({
        where: { id: activeSubscription.id },
        data: {
          creditsUsed: (activeSubscription.creditsUsed || 0) + amount
        }
      });

      // Optionally track total usage for analytics
      await prisma.user.update({
        where: { id: user.id },
        data: {
          totalCreditsUsed: (user.totalCreditsUsed || 0) + amount
        }
      });
    } else {
      // Credit plan: deduct from user.credits
      await prisma.user.update({
        where: { id: user.id },
        data: {
          credits: (user.credits || 0) - amount,
          totalCreditsUsed: (user.totalCreditsUsed || 0) + amount
        }
      });
    }

    // Create credit transaction record with plan information
    const description = isMonthly 
      ? 'Image download - Monthly Plan' 
      : 'Image download - Credit Plan';
      
    await prisma.creditTransaction.create({
      data: {
        userId: user.id,
        amount: -amount, // Negative amount for deduction
        type: 'SPENT',
        description,
        reference: `download-${selectedPlan || 'general'}-${Date.now()}`
      }
    });

    console.log('Credits deducted successfully:', { plan: selectedPlan, amount });

  } catch (error) {
    console.error('Error deducting user credits:', error);
    throw error;
  }
}

async function logDownloadActivity(activity: {
  userId: string;
  url: string;
  provider: string;
  imageId?: string;
  timestamp: Date;
  success: boolean;
  creditCost?: number;
  stockInfo?: any;
}): Promise<void> {
  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: activity.userId },
          { email: activity.userId }
        ]
      }
    });

    if (!user) {
      console.error('User not found for logging download activity');
      return;
    }

    // Extract clean imageId from URL or use provided imageId
    let cleanImageId = activity.imageId;
    if (!cleanImageId) {
      // Try to extract ID from URL
      const { parseStockUrl } = await import('@/services/stockApi');
      const parsed = parseStockUrl(activity.url);
      cleanImageId = parsed.id || activity.url.split('/').pop() || 'unknown';
    }

    // Use thumbnail URL from stock info if available, otherwise generate based on provider
    let thumbnailUrl = '';
    
    // First try to use the thumbnail from stock info API response
    if (activity.stockInfo && activity.stockInfo.image) {
      console.log('Using thumbnail from stock info:', activity.stockInfo.image);
      thumbnailUrl = activity.stockInfo.image;
    } else if (activity.provider && cleanImageId) {
      // Fallback to generated thumbnail URLs for providers that have predictable patterns
      switch (activity.provider.toLowerCase()) {
        case 'shutterstock':
          thumbnailUrl = `https://image.shutterstock.com/display_pic_with_logo/1/1000/stock-photo-${cleanImageId}.jpg`;
          break;
        case 'adobestock':
        case 'adobe':
          thumbnailUrl = `https://t4.ftcdn.net/jpg/00/${cleanImageId.substring(0, 2)}/${cleanImageId.substring(2, 4)}/${cleanImageId}_240_F_${cleanImageId}_placeholder.jpg`;
          break;
        case 'istockphoto':
        case 'istock':
          thumbnailUrl = `https://media.istockphoto.com/photos/${cleanImageId}-stock-photo.jpg?s=170x170`;
          break;
        default:
          // For Freepik and others with no predictable patterns, use placeholder
          thumbnailUrl = '/placeholder-image.svg';
          break;
      }
    } else {
      // Fallback to placeholder
      thumbnailUrl = '/placeholder-image.svg';
    }

    // Create download record
    await prisma.download.create({
      data: {
        userId: user.id,
        source: activity.provider || 'unknown',
        imageId: cleanImageId || 'unknown',
        url: activity.url,
        thumbnail: thumbnailUrl,
        status: activity.success ? 'COMPLETED' : 'FAILED',
        creditUsed: activity.success ? (activity.creditCost || 1) : 0,
        createdAt: activity.timestamp
      }
    });

    // Update user download count
    if (activity.success) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          downloadCount: { increment: 1 }
        }
      });
    }

  } catch (error) {
    console.error('Error logging download activity:', error);
  }
}


export async function GET() {
  return NextResponse.json({
    success: false,
    error: 'Method not allowed',
    message: 'هذه الطريقة غير مدعومة'
  } as ApiResponse<null>, { status: 405, headers: corsHeaders });
}
