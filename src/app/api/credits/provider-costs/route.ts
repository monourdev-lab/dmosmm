import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAllProviders, getProviderInfo } from '@/config/providerCredits';
import type { ApiResponse } from '@/types';

export async function GET() {
  try {
    // Optional authentication check
    const session = await getServerSession(authOptions);
    
    // Get all provider cost information
    const providers = getAllProviders();
    
    return NextResponse.json({
      success: true,
      data: providers,
      message: 'Provider credit costs retrieved successfully'
    } as ApiResponse<typeof providers>);

  } catch (error) {
    console.error('Provider costs API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: 'حدث خطأ في الخادم'
    } as ApiResponse<null>, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required',
        message: 'يجب تسجيل الدخول لرؤية تكلفة التحميل'
      } as ApiResponse<null>, { status: 401 });
    }

    const body = await request.json();
    const { provider } = body;

    if (!provider) {
      return NextResponse.json({
        success: false,
        error: 'Provider is required',
        message: 'يرجى تحديد مصدر الملف'
      } as ApiResponse<null>, { status: 400 });
    }

    const providerInfo = getProviderInfo(provider);
    
    return NextResponse.json({
      success: true,
      data: providerInfo,
      message: 'Provider cost information retrieved successfully'
    } as ApiResponse<typeof providerInfo>);

  } catch (error) {
    console.error('Provider cost API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: 'حدث خطأ في الخادم'
    } as ApiResponse<null>, { status: 500 });
  }
}
