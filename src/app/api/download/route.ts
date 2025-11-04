import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isValidUrl } from '@/lib/utils';
import { prisma } from '@/lib/prisma';
import { getProviderCreditCost, getProviderInfo } from '@/config/providerCredits';
import type { ApiResponse, DownloadRequest } from '@/types';
import { checkRateLimit, validate, securityHeaders, securityLogger, rateLimitConfigs } from '@/lib/security';
import { assessThreatLevel, verifyCaptcha } from '@/lib/security/captcha';
import { isSiteEnabledForUser } from '@/lib/userSitePermissions';

// CORS headers for browser extension
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-DMOSMM-Timestamp, X-DMOSMM-Nonce, X-DMOSMM-Version, User-Agent, Origin, X-Captcha-Token',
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

    // Server-side risk assessment and optional CAPTCHA enforcement
    const riskAssessment = assessThreatLevel(request, userEmail, '/api/download');
    
    // Exempt premium users (active subscription or sufficient credits) from CAPTCHA
    try {
      const isPremium = await isPremiumUser(userEmail);
      if (isPremium) {
        riskAssessment.requiresCaptcha = false;
      }
    } catch (e) {
      console.error('Premium check failed, continuing with default risk rules:', e);
    }
    if (riskAssessment.blockRequest) {
      // Log critical security event
      securityLogger.logSecurityEvent({
        type: 'UNAUTHORIZED_ACCESS',
        severity: 'HIGH',
        user: userEmail,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/download', reason: 'Risk assessment blocked request' }
      });

      const response = NextResponse.json({
        success: false,
        error: 'Access denied',
        message: 'تم رفض الطلب لأسباب أمنية'
      } as ApiResponse<null>, { status: 403, headers: corsHeaders });
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      return response;
    }

    if (riskAssessment.requiresCaptcha) {
      const captchaToken = request.headers.get('x-captcha-token') || request.headers.get('X-Captcha-Token');
      if (!captchaToken) {
        // Missing CAPTCHA token
        securityLogger.logSecurityEvent({
          type: 'INVALID_INPUT',
          severity: 'MEDIUM',
          user: userEmail,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          details: { endpoint: '/api/download', error: 'Missing CAPTCHA token' }
        });
        const response = NextResponse.json({
          success: false,
          error: 'Captcha required',
          message: 'يرجى إكمال التحقق الأمني (CAPTCHA)'
        } as ApiResponse<null>, { status: 403, headers: corsHeaders });
        Object.entries(securityHeaders).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
        return response;
      }

      const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                       request.headers.get('x-real-ip') || 'unknown';
      const verification = await verifyCaptcha(captchaToken, 'download', clientIP || undefined);
      if (!verification.success) {
        securityLogger.logSecurityEvent({
          type: 'UNAUTHORIZED_ACCESS',
          severity: 'MEDIUM',
          user: userEmail,
          ip: clientIP,
          userAgent: request.headers.get('user-agent') || 'unknown',
          details: { endpoint: '/api/download', error: 'CAPTCHA verification failed', score: verification.score }
        });
        const response = NextResponse.json({
          success: false,
          error: 'Captcha verification failed',
          message: 'فشل التحقق الأمني، يرجى المحاولة مرة أخرى'
        } as ApiResponse<null>, { status: 403, headers: corsHeaders });
        Object.entries(securityHeaders).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
        return response;
      }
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
    
    const validatedData = downloadValidation.data!;
    const { url, source: provider, imageId, selectedPlan } = validatedData;
    // subscriptionId may not be part of the validation schema in all builds
    const subscriptionId = (validatedData as any)?.subscriptionId as string | undefined;
    
    // Log only in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Download request:', { url, provider, imageId, selectedPlan });
    }

    // Check if user has permission to access this site
    try {
      // Get user ID from email
      const user = await prisma.user.findUnique({
        where: { email: userEmail },
        select: { id: true }
      });
      
      if (!user) {
        return NextResponse.json({
          success: false,
          error: 'User not found',
          message: 'المستخدم غير موجود'
        } as ApiResponse<null>, { status: 404, headers: corsHeaders });
      }
      
      // Check site permission
      const siteEnabled = await isSiteEnabledForUser(user.id, provider);
      if (!siteEnabled) {
        // Log security event for unauthorized site access attempt
        securityLogger.logSecurityEvent({
          type: 'UNAUTHORIZED_ACCESS',
          severity: 'MEDIUM',
          user: userEmail,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
          details: { 
            endpoint: '/api/download', 
            site: provider, 
            reason: 'Site access disabled for user' 
          }
        });
        
        return NextResponse.json({
          success: false,
          error: 'Site access denied',
          message: `ليس لديك صلاحية للوصول إلى موقع ${provider}. يرجى التواصل مع المشرف لتفعيل الوصول.`
        } as ApiResponse<null>, { status: 403, headers: corsHeaders });
      }
    } catch (error) {
      console.error('Error checking site permission:', error);
      // On error, allow access as fallback (to avoid breaking existing functionality)
      console.warn('Site permission check failed, allowing access as fallback');
    }

    // Get credit cost for this provider
    const creditCost = await getProviderCreditCost(provider);
    const providerInfo = getProviderInfo(provider);

    // Check user credits/subscription with plan-specific logic
    // Map 'subscription' to 'monthly' for the credit check function
    const planForCreditCheck = selectedPlan === 'subscription' ? 'monthly' : selectedPlan;
    const creditCheck = await checkUserCredits(userEmail, creditCost, planForCreditCheck, subscriptionId);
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
      // Determine if this is a provider issue (timeout, API error, etc.)
      const isProviderIssue = downloadResult.isProviderIssue || downloadResult.isTimeout;
      const isTimeout = downloadResult.isTimeout;
      
      let arabicMessage = 'فشل في تحميل الملف';
      let englishError = downloadResult.error || 'Download failed';
      let statusCode = 500;
      
      if (isTimeout || (downloadResult.elapsedTime && downloadResult.elapsedTime > 120)) {
        // Timeout or long processing time - this is a provider issue
        arabicMessage = 'عذراً، لم نتمكن من تحميل الملف بسبب مشكلة في خدمة المزود الرئيسي. لم يتم خصم أي رصيد من حسابك. يرجى المحاولة مرة أخرى لاحقاً أو التواصل معنا إذا استمرت المشكلة.';
        englishError = 'Provider service timeout';
        statusCode = 503; // Service Unavailable
      } else if (isProviderIssue) {
        // Other provider issues
        arabicMessage = 'عذراً، حدثت مشكلة في خدمة المزود الرئيسي. لم يتم خصم أي رصيد من حسابك. يرجى المحاولة مرة أخرى لاحقاً.';
        englishError = 'Provider service error';
        statusCode = 503; // Service Unavailable
      } else {
        // Generic error message
        arabicMessage = downloadResult.error || 'فشل في تحميل الملف';
      }
      
      // Log the failed attempt (no credits deducted)
      await logDownloadActivity({
        userId: userEmail,
        url,
        provider,
        imageId: imageId,
        debugId: `${provider}_${Math.floor(Date.now() / 1000)}_${require('crypto').randomBytes(4).toString('hex')}`,
        timestamp: new Date(),
        success: false,
        creditCost: 0, // No credits deducted for failed downloads
        costUsd: 0,
        stockInfo: downloadResult.stockInfo,
        fileName: downloadResult.fileName,
        fileExtension: downloadResult.fileExtension
      });
      
      return NextResponse.json({
        success: false,
        error: englishError,
        message: arabicMessage,
        isProviderIssue: isProviderIssue,
        creditsDeducted: false // Explicitly tell user no credits were taken
      } as ApiResponse<null>, { status: statusCode, headers: corsHeaders });
    }

    // Only deduct credits after successful download
    // Map 'subscription' to 'monthly' for credit deduction as well
    const planForDeduction = selectedPlan === 'subscription' ? 'monthly' : selectedPlan;
    await deductUserCredits(userEmail, creditCost, planForDeduction, subscriptionId);

    // Generate debug ID for tracking
    const timestamp = Math.floor(Date.now() / 1000);
    const crypto = require('crypto');
    const random = crypto.randomBytes(4).toString('hex');
    const debugId = `${provider}_${timestamp}_${random}`;
    
    // Calculate cost in USD based on provider
    let costUsd = 0;
    switch (provider.toLowerCase()) {
      case 'freepik':
        costUsd = 0.10;
        break;
      case 'shutterstock':
        costUsd = 0.25;
        break;
      case 'adobestock':
      case 'adobe':
        costUsd = 0.30;
        break;
      case 'istockphoto':
      case 'istock':
        costUsd = 0.20;
        break;
      case 'depositphotos':
        costUsd = 0.18;
        break;
      case 'dreamstime':
        costUsd = 0.15;
        break;
      default:
        costUsd = 0.15;
    }
    
    // Log download activity with enhanced data
    await logDownloadActivity({
      userId: userEmail,
      url,
      provider,
      imageId: imageId,
      debugId: debugId,
      timestamp: new Date(),
      success: true,
      creditCost: creditCost,
      costUsd: costUsd,
      stockInfo: downloadResult.stockInfo, // Pass stock info which includes thumbnail
      fileName: downloadResult.fileName,
      fileExtension: downloadResult.fileExtension
    });

    return NextResponse.json({
      success: true,
      data: {
        downloadUrl: downloadResult.downloadUrl,
        expiresAt: downloadResult.expiresAt,
        fileName: downloadResult.fileName // Include filename so extension can use it
      },
      message: 'تم تحميل الملف بنجاح'
    } as ApiResponse<{downloadUrl: string; expiresAt: Date; fileName?: string}>, { headers: corsHeaders });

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
async function checkUserCredits(userIdentifier: string, requiredCredits: number = 1, selectedPlan?: 'credit' | 'monthly', subscriptionId?: string): Promise<{valid: boolean; user?: any; reason?: string}> {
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

    // Validate based on selected plan (strict separation)
    if (selectedPlan === 'monthly') {
      // If a specific subscription ID is provided, use that one
      let targetSubscription = null;
      if (subscriptionId) {
        // Find the specific subscription by ID
        const specificSubscription = await prisma.userSubscription.findFirst({
          where: {
            id: subscriptionId,
            userId: user.id,
            status: 'ACTIVE'
          }
        });
        targetSubscription = specificSubscription;
      } else {
        // Use the most recent active subscription (existing behavior)
        targetSubscription = user.userSubscriptions?.[0] || null;
      }

      if (!targetSubscription) {
        return { valid: false, reason: 'No active subscription plan' };
      }
      
      const subscriptionExpired = targetSubscription.endDate ? new Date(targetSubscription.endDate) < new Date() : false;
      if (subscriptionExpired) {
        return { valid: false, reason: 'Subscription has expired' };
      }
      
      const monthlyRemaining = Math.max(0, (targetSubscription.creditsTotal || 0) - (targetSubscription.creditsUsed || 0));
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

// Determine if a user is premium: active subscription or positive credit balance
async function isPremiumUser(userIdentifier: string): Promise<boolean> {
  try {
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

    if (!user) return false;

    const activeSub = user.userSubscriptions?.[0] || null;
    const subNotExpired = activeSub ? (!activeSub.endDate || new Date(activeSub.endDate) > new Date()) : false;
    const hasCredits = (user.credits || 0) > 0;

    return Boolean(subNotExpired || hasCredits);
  } catch (error) {
    console.error('Error checking premium status:', error);
    return false;
  }
}

async function processDownload(url: string, provider: string, imageId?: string): Promise<{success: boolean; downloadUrl?: string; expiresAt?: Date; taskId?: string; stockInfo?: any; fileName?: string; fileExtension?: string; error?: string; isTimeout?: boolean; isProviderIssue?: boolean; elapsedTime?: number}> {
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
    console.log('📤 Ordering stock download for:', { site, id, url });
    const orderResponse = await orderStock(site, id, url);
    console.log('📋 Order response:', orderResponse);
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
    const maxAttempts = 30; // 5 minutes max (150 seconds)
    let attempts = 0;
    const startTime = Date.now();
    
    console.log('🔄 Starting polling process for task:', orderResponse.task_id);
    while (attempts < maxAttempts) {
      console.log(`🔍 Status check attempt ${attempts + 1}/${maxAttempts} for task:`, orderResponse.task_id);
      const statusResponse = await checkOrderStatus(orderResponse.task_id);
      console.log('📊 Status response:', statusResponse);
      
      if (statusResponse.success) {
        if (statusResponse.status === 'ready') {
          console.log('✅ Task ready, generating download link...');
          // Step 3: Generate download link
          const downloadResponse = await generateDownloadLink(orderResponse.task_id);
          console.log('⬇️ Download response:', downloadResponse);
          
          if (downloadResponse.success && downloadResponse.downloadLink) {
            // TRUST THE API - Use exactly what the download API returns
            let actualFileName = downloadResponse.fileName || '';
            let fileExtension = '';
            
            console.log('🔍 API returned filename:', downloadResponse.fileName);
            
            if (downloadResponse.fileName && downloadResponse.fileName.trim()) {
              // TRUST the API completely - extract extension from what IT gives us
              const match = downloadResponse.fileName.match(/\.([^.]+)$/);
              if (match) {
                fileExtension = match[1].toLowerCase();
                console.log('✅ Using API filename AS-IS:', downloadResponse.fileName);
                console.log('✅ Extension from API filename:', fileExtension);
              } else {
                // API filename has no extension - that's fine, use it as-is
                console.log('✅ API filename has no extension, using as-is:', downloadResponse.fileName);
                fileExtension = 'file'; // fallback for database
              }
            } else {
              // No filename from API - fallback logic
              console.log('❌ No filename from API, using fallback logic');
              if (stockInfo?.ext) {
                fileExtension = stockInfo.ext.toLowerCase().replace('.', '');
                console.log('✅ Using stockInfo extension:', fileExtension);
              } else {
                fileExtension = getDefaultExtensionForProvider(site, url);
                console.log('✅ Using provider default extension:', fileExtension);
              }
              
              // Generate filename if API didn't provide one
              if (stockInfo?.title) {
                const cleanTitle = stockInfo.title
                  .replace(/[^a-zA-Z0-9\s\u0600-\u06FF]/g, '')
                  .replace(/\s+/g, '-')
                  .trim();
                actualFileName = `${cleanTitle}.${fileExtension}`;
              } else {
                actualFileName = `${site}-${id}.${fileExtension}`;
              }
              console.log('📝 Generated fallback filename:', actualFileName);
            }
            
            return {
              success: true,
              downloadUrl: downloadResponse.downloadLink,
              expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
              taskId: orderResponse.task_id,
              stockInfo: stockInfo, // Include stock info for thumbnail
              fileName: actualFileName,
              fileExtension: fileExtension
            };
          }
        } else if (statusResponse.status === 'error') {
          console.error('Download failed:', statusResponse);
          return { 
            success: false, 
            error: 'Provider API returned error status',
            isProviderIssue: true
          };
        }
        // status is 'processing', continue polling
      } else {
        // API call failed
        console.warn(`Status check failed for task ${orderResponse.task_id}, attempt ${attempts + 1}`);
      }
      
      attempts++;
      if (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
      }
    }
    
    // Timeout after 5 minutes - this is likely an API provider issue
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    console.error(`Download timeout after ${maxAttempts} attempts (${elapsedTime} seconds)`);
    
    return { 
      success: false, 
      error: 'Download timeout due to provider issues',
      isTimeout: true,
      isProviderIssue: true,
      elapsedTime
    };
    
  } catch (error) {
    console.error('Download processing error:', error);
    return { success: false };
  }
}

// Helper function to determine default file extension based on provider and URL
function getDefaultExtensionForProvider(provider: string, url: string): string {
  const urlLower = url.toLowerCase();
  
  switch (provider.toLowerCase()) {
    case 'freepik':
      // Freepik vectors (always ZIP)
      if (urlLower.includes('premium-vector') || urlLower.includes('/vector/')) {
        console.log('🎯 Freepik VECTOR detected - forcing .zip extension');
        return 'zip';
      }
      // Freepik PSDs
      else if (urlLower.includes('premium-psd') || urlLower.includes('/psd/')) {
        console.log('🎨 Freepik PSD detected - using .psd extension');
        return 'psd';
      }
      // Freepik AI images (JPG)
      else if (urlLower.includes('premium-ai-image') || urlLower.includes('/ai-image/')) {
        console.log('🤖 Freepik AI IMAGE detected - using .jpg extension');
        return 'jpg';
      }
      // Freepik photos (JPG)
      else if (urlLower.includes('premium-photo') || urlLower.includes('/photo/')) {
        console.log('📸 Freepik PHOTO detected - using .jpg extension');
        return 'jpg';
      }
      // Freepik icons (usually PNG or SVG, but API determines)
      else if (urlLower.includes('premium-icon') || urlLower.includes('/icon/')) {
        console.log('🖼️ Freepik ICON detected - using .png extension');
        return 'png';
      }
      // Generic fallback - let the API response determine
      else {
        console.log('❓ Freepik UNKNOWN type - will use API response extension');
        return 'jpg'; // Safe fallback
      }
      
    case 'shutterstock':
      if (urlLower.includes('image-vector') || urlLower.includes('vector')) {
        console.log('🎯 Shutterstock vector detected - using .eps extension');
        return 'eps';
      } else if (urlLower.includes('image-photo') || urlLower.includes('photo')) {
        console.log('📸 Shutterstock photo detected - using .jpg extension');
        return 'jpg';
      }
      console.log('📸 Shutterstock - defaulting to .jpg extension');
      return 'jpg';
      
    case 'adobestock':
    case 'adobe':
      if (urlLower.includes('vector')) {
        console.log('🎯 Adobe Stock vector detected - using .ai extension');
        return 'ai';
      } else if (urlLower.includes('template')) {
        console.log('🎨 Adobe Stock template detected - using .psd extension');
        return 'psd';
      }
      console.log('📸 Adobe Stock - defaulting to .jpg extension');
      return 'jpg';
      
    default:
      console.log('❓ Unknown provider - defaulting to .jpg extension');
      return 'jpg';
  }
}

async function deductUserCredits(userIdentifier: string, amount: number, selectedPlan?: 'credit' | 'monthly', subscriptionId?: string): Promise<void> {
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
    let targetSubscription = null;

    if (isMonthly) {
      // If a specific subscription ID is provided, use that one
      if (subscriptionId) {
        const specificSubscription = await prisma.userSubscription.findFirst({
          where: {
            id: subscriptionId,
            userId: user.id,
            status: 'ACTIVE'
          }
        });
        targetSubscription = specificSubscription;
      } else {
        // Use the most recent active subscription (existing behavior)
        targetSubscription = user.userSubscriptions?.[0] || null;
      }

      // Only update subscription usage, do NOT change user.credits
      if (!targetSubscription) {
        throw new Error('No active subscription plan');
      }
      await prisma.userSubscription.update({
        where: { id: targetSubscription.id },
        data: {
          creditsUsed: (targetSubscription.creditsUsed || 0) + amount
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
  debugId?: string;
  timestamp: Date;
  success: boolean;
  creditCost?: number;
  costUsd?: number;
  stockInfo?: any;
  fileName?: string;
  fileExtension?: string;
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

    // Generate proper filename using the correct extension
    let properFileName = '';
    if (activity.fileName && activity.fileName.trim()) {
      // Use the actual filename from the download response
      properFileName = activity.fileName;
    } else if (activity.stockInfo?.title && activity.fileExtension) {
      // Generate filename from stock info title + correct extension
      const cleanTitle = activity.stockInfo.title
        .replace(/[^a-zA-Z0-9\s\u0600-\u06FF]/g, '') // Remove special chars, keep Arabic
        .replace(/\s+/g, ' ') // Normalize spaces
        .trim();
      properFileName = `${cleanTitle}.${activity.fileExtension}`;
    } else if (cleanImageId && activity.fileExtension) {
      // Fallback to imageId + extension
      properFileName = `${activity.provider}-${cleanImageId}.${activity.fileExtension}`;
    } else {
      // Final fallback
      properFileName = `${activity.provider}-download.${activity.fileExtension || 'file'}`;
    }
    
    console.log('Generated proper filename:', properFileName);
    
    // Estimate file size based on provider and file type
    let estimatedFileSize = '2-3 MB';
    if (activity.fileExtension) {
      const ext = activity.fileExtension.toLowerCase();
      const provider = activity.provider?.toLowerCase() || 'unknown';
      
      switch (ext) {
        case 'zip': // Usually vector files from Freepik
          estimatedFileSize = provider === 'freepik' ? '1-5 MB' : '2-8 MB';
          break;
        case 'jpg':
        case 'jpeg':
          estimatedFileSize = '0.5-3 MB';
          break;
        case 'png':
          estimatedFileSize = '1-4 MB';
          break;
        case 'eps':
          estimatedFileSize = '2-10 MB';
          break;
        case 'ai':
          estimatedFileSize = '1-8 MB';
          break;
        case 'psd':
          estimatedFileSize = '5-25 MB';
          break;
        case 'svg':
          estimatedFileSize = '50-500 KB';
          break;
        case 'tiff':
        case 'tif':
          estimatedFileSize = '3-15 MB';
          break;
        default:
          estimatedFileSize = '1-5 MB';
      }
    }

    // Create download record with enhanced fields
    await prisma.download.create({
      data: {
        userId: user.id,
        source: activity.provider || 'unknown',
        imageId: cleanImageId || 'unknown',
        debugId: activity.debugId, // Add debug ID
        url: activity.url,
        thumbnail: thumbnailUrl,
        status: activity.success ? 'COMPLETED' : 'FAILED',
        creditUsed: activity.success ? (activity.creditCost || 1) : 0,
        costUsd: activity.costUsd, // Add cost in USD
        fileSize: estimatedFileSize, // More accurate file size estimate
        createdAt: activity.timestamp,
        fileName: properFileName // Store the proper filename with correct extension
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
