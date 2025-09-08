/**
 * API Endpoint: Setup Two-Factor Authentication
 * مسار إعداد المصادقة الثنائية للإداريين
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import TwoFactorService from '@/lib/two-factor-service'
import { z } from 'zod'

// Schema validation for setup request
const setupSchema = z.object({
  action: z.enum(['setup', 'enable', 'disable', 'regenerate-backup']),
  token: z.string().optional(), // Required for enable, disable, regenerate-backup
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
    const validation = setupSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'بيانات غير صحيحة', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { action, token } = validation.data
    const userId = session.user.id
    const userEmail = session.user.email || 'admin@dmosmm.com'

    switch (action) {
      case 'setup': {
        // إعداد 2FA - إنشاء QR code وbackup codes
        const setupData = await TwoFactorService.setupTwoFactor(userId, userEmail)
        
        return NextResponse.json({
          success: true,
          data: {
            qrCode: setupData.qrCode,
            backupCodes: setupData.backupCodes,
            manualEntryKey: setupData.manualEntryKey
          },
          message: 'تم إعداد المصادقة الثنائية. يرجى مسح QR Code بتطبيق المصادقة ثم إدخال الرمز لتأكيد التفعيل.'
        })
      }

      case 'enable': {
        if (!token) {
          return NextResponse.json(
            { error: 'مطلوب إدخال رمز التحقق' },
            { status: 400 }
          )
        }

        await TwoFactorService.enableTwoFactor(userId, token)
        
        return NextResponse.json({
          success: true,
          message: 'تم تفعيل المصادقة الثنائية بنجاح'
        })
      }

      case 'disable': {
        if (!token) {
          return NextResponse.json(
            { error: 'مطلوب إدخال رمز التحقق لإلغاء المصادقة الثنائية' },
            { status: 400 }
          )
        }

        await TwoFactorService.disableTwoFactor(userId, token)
        
        return NextResponse.json({
          success: true,
          message: 'تم إلغاء تفعيل المصادقة الثنائية'
        })
      }

      case 'regenerate-backup': {
        if (!token) {
          return NextResponse.json(
            { error: 'مطلوب إدخال رمز التحقق لإنشاء رموز نسخ احتياطي جديدة' },
            { status: 400 }
          )
        }

        const result = await TwoFactorService.regenerateBackupCodes(userId, token)
        
        return NextResponse.json({
          success: true,
          data: {
            backupCodes: result.backupCodes
          },
          message: 'تم إنشاء رموز نسخ احتياطي جديدة'
        })
      }

      default:
        return NextResponse.json(
          { error: 'إجراء غير مدعوم' },
          { status: 400 }
        )
    }

  } catch (error: any) {
    console.error('خطأ في إعداد 2FA:', error)

    // Return user-friendly error messages
    let errorMessage = 'حدث خطأ في النظام'
    let statusCode = 500

    if (error.message.includes('المصادقة الثنائية مفعلة بالفعل')) {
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

    // Get 2FA status
    const status = await TwoFactorService.getTwoFactorStatus(session.user.id)

    return NextResponse.json({
      success: true,
      data: status
    })

  } catch (error: any) {
    console.error('خطأ في استعلام حالة 2FA:', error)

    return NextResponse.json(
      { error: 'حدث خطأ في استعلام حالة المصادقة الثنائية' },
      { status: 500 }
    )
  }
}
