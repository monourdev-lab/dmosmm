import { NextRequest, NextResponse } from 'next/server';
import { parseFileUrl } from '@/lib/fileParser';
import { validateSecureUrl } from '@/lib/secureUrlValidator';
import { previewRateLimiter, getClientIdentifier } from '@/lib/rateLimiter';
import type { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request);
    if (!previewRateLimiter.isAllowed(clientId)) {
      const remainingTime = Math.ceil(previewRateLimiter.getRemainingTime(clientId) / 1000);
      return NextResponse.json({
        success: false,
        error: 'Rate limit exceeded',
        message: `تم تجاوز الحد المسموح. حاول مرة أخرى خلال ${remainingTime} ثانية`
      } as ApiResponse<null>, { status: 429 });
    }

    // Parse and validate request body
    let body: any;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json({
        success: false,
        error: 'Invalid JSON',
        message: 'بيانات غير صحيحة'
      } as ApiResponse<null>, { status: 400 });
    }

    const { url } = body;

    // Input validation
    if (!url || typeof url !== 'string') {
      return NextResponse.json({
        success: false,
        error: 'URL is required',
        message: 'يرجى تقديم رابط صحيح'
      } as ApiResponse<null>, { status: 400 });
    }

    // Secure URL validation
    const validation = validateSecureUrl(url);
    if (!validation.isValid) {
      return NextResponse.json({
        success: false,
        error: validation.error || 'Invalid URL',
        message: 'الرابط المدخل غير مدعوم أو غير آمن'
      } as ApiResponse<null>, { status: 400 });
    }

    // Parse the file URL with sanitized URL
    const filePreview = await parseFileUrl(validation.sanitizedUrl!);

    if (!filePreview) {
      return NextResponse.json({
        success: false,
        error: 'Unable to parse URL',
        message: 'لم نتمكن من العثور على معلومات هذا الملف'
      } as ApiResponse<null>, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: filePreview,
      message: 'تم العثور على الملف بنجاح'
    } as ApiResponse<typeof filePreview>);

  } catch (error) {
    console.error('Preview API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: 'حدث خطأ في الخادم'
    } as ApiResponse<null>, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    success: false,
    error: 'Method not allowed',
    message: 'هذه الطريقة غير مدعومة'
  } as ApiResponse<null>, { status: 405 });
}
