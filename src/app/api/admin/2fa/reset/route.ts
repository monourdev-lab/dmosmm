/**
 * API Endpoint: Reset Two-Factor Authentication (Super Admin Only)
 * مسار إعادة تعيين المصادقة الثنائية للحالات الطارئة - Super Admin فقط
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import TwoFactorService from '@/lib/two-factor-service'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

// Schema validation for reset request
const resetSchema = z.object({
  targetUserId: z.string().min(1, 'معرف المستخدم مطلوب'),
  reason: z.string().min(10, 'يجب إدخال سبب إعادة التعيين (10 أحرف على الأقل)'),
  confirmationCode: z.string().min(6, 'رمز التأكيد مطلوب')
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

    // Check if user is SUPER_ADMIN
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مسموح - هذه العملية تتطلب صلاحيات Super Admin' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validation = resetSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'بيانات غير صحيحة', details: validation.error.errors },
        { status: 400 }
      )
    }

    const { targetUserId, reason, confirmationCode } = validation.data

    // Verify confirmation code (could be a TOTP from super admin's device)
    // For security, super admin should verify their own 2FA before resetting others
    try {
      await TwoFactorService.verifyTwoFactor(session.user.id, confirmationCode)
    } catch (error) {
      return NextResponse.json(
        { error: 'رمز التأكيد غير صحيح. يجب التحقق من المصادقة الثنائية الخاصة بك أولاً' },
        { status: 400 }
      )
    }

    // Verify that target user exists and is admin
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { 
        id: true, 
        name: true, 
        email: true, 
        role: true,
        status: true
      }
    })

    if (!targetUser) {
      return NextResponse.json(
        { error: 'المستخدم المستهدف غير موجود' },
        { status: 404 }
      )
    }

    if (targetUser.role !== 'ADMIN' && targetUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'يمكن إعادة تعيين 2FA للحسابات الإدارية فقط' },
        { status: 400 }
      )
    }

    if (targetUser.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'لا يمكن إعادة تعيين 2FA للحسابات غير النشطة' },
        { status: 400 }
      )
    }

    // Prevent super admin from resetting their own 2FA through this endpoint
    if (targetUserId === session.user.id) {
      return NextResponse.json(
        { error: 'لا يمكن إعادة تعيين المصادقة الثنائية الخاصة بك من خلال هذا المسار. استخدم إعدادات الحساب' },
        { status: 400 }
      )
    }

    // Get client IP address for security logging
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
                    request.headers.get('x-real-ip') ||
                    'unknown'

    // Check current 2FA status before reset
    const currentStatus = await TwoFactorService.getTwoFactorStatus(targetUserId).catch(() => ({
      configured: false,
      enabled: false
    }))

    // Reset 2FA
    await TwoFactorService.resetTwoFactor(targetUserId, session.user.id)

    // Log the reset action with detailed information
    await prisma.adminLog.create({
      data: {
        adminId: session.user.id,
        targetUserId: targetUserId,
        action: '2FA_EMERGENCY_RESET',
        details: `إعادة تعيين المصادقة الثنائية للطوارئ. السبب: ${reason}. الحالة السابقة: ${JSON.stringify({
          configured: currentStatus.configured,
          enabled: currentStatus.enabled
        })}`,
        ipAddress: clientIP
      }
    })

    // Create additional security event for audit trail
    await prisma.securityEvent.create({
      data: {
        eventType: 'ADMIN_ACTION',
        severity: 'CRITICAL',
        userId: session.user.id,
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent') || 'unknown',
        action: '2FA_EMERGENCY_RESET',
        allowed: true,
        metadata: {
          action: 'إعادة تعيين المصادقة الثنائية للطوارئ',
          targetUserId: targetUserId,
          targetUserEmail: targetUser.email,
          targetUserName: targetUser.name,
          reason: reason,
          previousStatus: currentStatus,
          timestamp: new Date().toISOString(),
          adminId: session.user.id,
          adminEmail: session.user.email
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        resetUserId: targetUserId,
        resetUserName: targetUser.name,
        resetUserEmail: targetUser.email
      },
      message: `تم إعادة تعيين المصادقة الثنائية بنجاح للمستخدم ${targetUser.name}. يجب على المستخدم إعداد المصادقة الثنائية مرة أخرى عند الدخول القادم.`
    })

  } catch (error: any) {
    console.error('خطأ في إعادة تعيين 2FA:', error)

    // Return user-friendly error messages
    let errorMessage = 'حدث خطأ في إعادة تعيين المصادقة الثنائية'
    let statusCode = 500

    if (error.message.includes('هذه العملية تتطلب صلاحيات Super Admin')) {
      errorMessage = error.message
      statusCode = 403
    } else if (error.message.includes('المستخدم غير موجود')) {
      errorMessage = 'المستخدم المستهدف غير موجود'
      statusCode = 404
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    )
  }
}

// Get list of users with 2FA status for Super Admin management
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

    // Check if user is SUPER_ADMIN
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مسموح - هذه العملية تتطلب صلاحيات Super Admin' },
        { status: 403 }
      )
    }

    // Get all admin users with their 2FA status
    const adminUsers = await prisma.user.findMany({
      where: {
        role: {
          in: ['ADMIN', 'SUPER_ADMIN']
        },
        status: 'ACTIVE'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        lastLogin: true,
        createdAt: true,
        adminTwoFactor: {
          select: {
            enabled: true,
            lastUsed: true,
            failedAttempts: true,
            lockedUntil: true,
            createdAt: true
          }
        }
      },
      orderBy: [
        { role: 'desc' }, // SUPER_ADMIN first
        { name: 'asc' }
      ]
    })

    const usersWithTwoFactorStatus = adminUsers.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      twoFactor: {
        configured: !!user.adminTwoFactor,
        enabled: user.adminTwoFactor?.enabled || false,
        lastUsed: user.adminTwoFactor?.lastUsed || null,
        failedAttempts: user.adminTwoFactor?.failedAttempts || 0,
        isLocked: user.adminTwoFactor?.lockedUntil ? user.adminTwoFactor.lockedUntil > new Date() : false,
        lockedUntil: user.adminTwoFactor?.lockedUntil || null,
        setupDate: user.adminTwoFactor?.createdAt || null
      }
    }))

    return NextResponse.json({
      success: true,
      data: {
        users: usersWithTwoFactorStatus,
        totalUsers: usersWithTwoFactorStatus.length,
        usersWithTwoFactor: usersWithTwoFactorStatus.filter(u => u.twoFactor.enabled).length,
        usersWithoutTwoFactor: usersWithTwoFactorStatus.filter(u => !u.twoFactor.enabled).length
      }
    })

  } catch (error: any) {
    console.error('خطأ في استعلام بيانات المستخدمين:', error)

    return NextResponse.json(
      { error: 'حدث خطأ في استعلام بيانات المستخدمين' },
      { status: 500 }
    )
  }
}
