/**
 * API Endpoint: Verify Two-Factor Authentication
 * مسار التحقق من المصادقة الثنائية عند تسجيل الدخول الإداري
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import TwoFactorService from '@/lib/two-factor-service'
import { z } from 'zod'

// Schema validation for verification request
const verifySchema = z.object({
  token: z.string().min(6, 'الرمز يجب أن يكون 6 أرقام على الأقل'),
  userId: z.string().optional(), // For super admin to verify other users
})

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'غير مسموح - يجب تسجيل الدخول' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مسموح - هذه الخدمة للإداريين فقط' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = verifySchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'بيانات غير صحيحة', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { token, userId } = validation.data
    
    // Determine which user to verify (current user or specified user for super admin)
    let targetUserId = session.user.id
    if (userId && session.user.role === 'SUPER_ADMIN') {
      targetUserId = userId
    }

    // Get client IP address for security logging
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                    request.headers.get('x-real-ip') ||
                    'unknown'

    // Verify the 2FA token
    const result = await TwoFactorService.verifyTwoFactor(targetUserId, token, clientIP)

    if (result.success) {
      // Create response with 2FA session cookies
      const response = NextResponse.json({
        success: true,
        data: {
          verified: true,
          usedBackupCode: result.usedBackupCode
        },
        message: result.usedBackupCode 
          ? 'تم التحقق بنجاح باستخدام رمز النسخ الاحتياطي'
          : 'تم التحقق بنجاح من المصادقة الثنائية'
      })

      // Set 2FA verification cookies (8 hours expiry for admin sessions)
      const expirationTime = new Date(Date.now() + 8 * 60 * 60 * 1000)
      
      response.cookies.set('2fa-verified', 'true', {
        expires: expirationTime,
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      })
      
      response.cookies.set('2fa-verified-at', new Date().toISOString(), {
        expires: expirationTime,
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      })

      return response
    } else {
      return NextResponse.json(
        { error: 'فشل في التحقق من المصادقة الثنائية' },
        { status: 400 }
      )
    }

  } catch (error: any) {
    console.error('خطأ في التحقق من 2FA:', error)

    // Return user-friendly error messages
    let errorMessage = 'حدث خطأ في التحقق من المصادقة الثنائية'
    let statusCode = 500

    if (error.message.includes('المصادقة الثنائية غير مفعلة')) {
      errorMessage = error.message
      statusCode = 400
    } else if (error.message.includes('الرمز غير صحيح')) {
      errorMessage = error.message
      statusCode = 400
    } else if (error.message.includes('الحساب مقفل')) {
      errorMessage = error.message
      statusCode = 429
    } else if (error.message.includes('هذه الخدمة')) {
      errorMessage = error.message
      statusCode = 403
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    )
  }
}

// Check if user requires 2FA
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'غير مسموح - يجب تسجيل الدخول' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مسموح - هذه الخدمة للإداريين فقط' },
        { status: 403 }
      )
    }

    // Get URL parameters
    const { searchParams } = new URL(request.url)
    const targetUserId = searchParams.get('userId') || session.user.id

    // Super admin can check other users
    if (targetUserId !== session.user.id && session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مسموح - يمكن فقط لـ Super Admin فحص المستخدمين الآخرين' },
        { status: 403 }
      )
    }

    // Check if user requires 2FA
    const requiresTwoFactor = await TwoFactorService.requiresTwoFactor(targetUserId)

    return NextResponse.json({
      success: true,
      data: {
        requiresTwoFactor,
        userId: targetUserId
      }
    })

  } catch (error: any) {
    console.error('خطأ في فحص متطلبات 2FA:', error)

    return NextResponse.json(
      { error: 'حدث خطأ في فحص متطلبات المصادقة الثنائية' },
      { status: 500 }
    )
  }
}
