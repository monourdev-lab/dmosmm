/**
 * Two Factor Authentication Service for Admin Users
 * خدمة المصادقة الثنائية للحسابات الإدارية
 */

import { prisma } from '@/lib/prisma'
import * as speakeasy from 'speakeasy'
import * as QRCode from 'qrcode'
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

// خوارزمية التشفير المستخدمة
const ENCRYPTION_ALGORITHM = 'aes-256-gcm'
const ENCRYPTION_KEY_BASE64 = process.env.ENCRYPTION_KEY || 'default-key-change-me-in-production'
// Convert base64 key to buffer for crypto operations
const ENCRYPTION_KEY = Buffer.from(ENCRYPTION_KEY_BASE64, 'base64')
const IV_LENGTH = 16
const TAG_LENGTH = 16

// إعدادات النظام
const APP_NAME = 'DMOSMM Admin'
const BACKUP_CODES_COUNT = 10
const MAX_FAILED_ATTEMPTS = 5
const LOCK_DURATION = 30 * 60 * 1000 // 30 دقيقة

/**
 * تشفير البيانات الحساسة
 */
function encrypt(text: string): { encrypted: string; iv: string; tag: string } {
  try {
    const iv = randomBytes(IV_LENGTH)
    const cipher = createCipheriv(ENCRYPTION_ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv)
    
    let encrypted = cipher.update(text, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    
    const tag = cipher.getAuthTag()
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex')
    }
  } catch (error) {
    throw new Error('فشل في تشفير البيانات')
  }
}

/**
 * فك تشفير البيانات
 */
function decrypt(encryptedData: { encrypted: string; iv: string; tag: string }): string {
  try {
    const { encrypted, iv, tag } = encryptedData
    const decipher = createDecipheriv(ENCRYPTION_ALGORITHM, Buffer.from(ENCRYPTION_KEY), Buffer.from(iv, 'hex'))
    
    decipher.setAuthTag(Buffer.from(tag, 'hex'))
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (error) {
    throw new Error('فشل في فك تشفير البيانات')
  }
}

/**
 * تشفير مصفوفة من البيانات (للـ backup codes)
 */
function encryptArray(data: string[]): string {
  const jsonString = JSON.stringify(data)
  const encryptedData = encrypt(jsonString)
  return JSON.stringify(encryptedData)
}

/**
 * فك تشفير مصفوفة البيانات
 */
function decryptArray(encryptedString: string): string[] {
  try {
    const encryptedData = JSON.parse(encryptedString)
    const decryptedString = decrypt(encryptedData)
    return JSON.parse(decryptedString)
  } catch (error) {
    throw new Error('فشل في فك تشفير رموز النسخ الاحتياطي')
  }
}

/**
 * إنشاء رموز النسخ الاحتياطي
 */
function generateBackupCodes(): string[] {
  const codes: string[] = []
  for (let i = 0; i < BACKUP_CODES_COUNT; i++) {
    // إنشاء رمز من 8 أرقام
    const code = Math.random().toString().slice(2, 10)
    codes.push(code)
  }
  return codes
}

export class TwoFactorService {
  /**
   * تحقق من أن المستخدم إداري
   */
  private static async validateAdminUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true }
    })

    if (!user) {
      throw new Error('المستخدم غير موجود')
    }

    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      throw new Error('هذه الخدمة متاحة للإداريين فقط')
    }

    if (user.status !== 'ACTIVE') {
      throw new Error('الحساب غير نشط')
    }

    return user
  }

  /**
   * إعداد 2FA لمستخدم إداري
   */
  static async setupTwoFactor(userId: string, userEmail: string) {
    // التحقق من صلاحيات المستخدم
    await this.validateAdminUser(userId)

    // التحقق من وجود 2FA مسبقاً
    const existingTwoFactor = await prisma.adminTwoFactor.findUnique({
      where: { userId }
    })

    if (existingTwoFactor?.enabled) {
      throw new Error('المصادقة الثنائية مفعلة بالفعل')
    }

    // إنشاء السر الخاص بـ TOTP
    const secret = speakeasy.generateSecret({
      name: `${APP_NAME} (${userEmail})`,
      issuer: APP_NAME,
      length: 32
    })

    if (!secret.base32) {
      throw new Error('فشل في إنشاء مفتاح التشفير')
    }

    // تشفير السر
    const encryptedSecret = encrypt(secret.base32)

    // إنشاء رموز النسخ الاحتياطي
    const backupCodes = generateBackupCodes()
    const encryptedBackupCodes = encryptArray(backupCodes)

    // حفظ البيانات في قاعدة البيانات
    await prisma.adminTwoFactor.upsert({
      where: { userId },
      update: {
        secret: JSON.stringify(encryptedSecret),
        backupCodes: [encryptedBackupCodes],
        enabled: false, // لا يتم التفعيل حتى التحقق الأول
        failedAttempts: 0,
        lockedUntil: null
      },
      create: {
        userId,
        secret: JSON.stringify(encryptedSecret),
        backupCodes: [encryptedBackupCodes],
        enabled: false,
        failedAttempts: 0
      }
    })

    // إنشاء QR Code للإعداد
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!)

    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      backupCodes,
      manualEntryKey: secret.base32
    }
  }

  /**
   * تنظيف وتعقيم الرمز المدخل
   */
  private static sanitizeToken(token: string): string {
    // إزالة المسافات والرموز غير المرغوبة
    return token.replace(/\s+/g, '').replace(/[^0-9]/g, '').trim()
  }

  /**
   * تفعيل 2FA بعد التحقق من الرمز الأول
   */
  static async enableTwoFactor(userId: string, token: string) {
    await this.validateAdminUser(userId)

    const twoFactor = await prisma.adminTwoFactor.findUnique({
      where: { userId }
    })

    if (!twoFactor) {
      throw new Error('لم يتم إعداد المصادقة الثنائية')
    }

    if (twoFactor.enabled) {
      throw new Error('المصادقة الثنائية مفعلة بالفعل')
    }

    // تنظيف الرمز المدخل
    const sanitizedToken = this.sanitizeToken(token)

    // فك تشفير السر للتحقق من الرمز
    const encryptedSecret = JSON.parse(twoFactor.secret)
    const secret = decrypt(encryptedSecret)

    // التحقق من الرمز مع إعدادات محسنة
    console.log('🔍 [DEBUG] Enabling 2FA with token:', {
      originalToken: token,
      sanitizedToken: sanitizedToken,
      tokenLength: sanitizedToken.length,
      hasSecret: !!secret,
      secretLength: secret?.length || 0
    })
    
    const isValid = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: sanitizedToken, // استخدام الرمز المنظف
      window: 6, // زيادة النافذة الزمنية للتسامح مع اختلاف التوقيت
      step: 30 // 30 ثانية لكل رمز
    })
    
    console.log('🔍 [DEBUG] Enable 2FA verification result:', isValid)

    if (!isValid) {
      throw new Error('الرمز غير صحيح')
    }

    // تفعيل 2FA
    await prisma.adminTwoFactor.update({
      where: { userId },
      data: {
        enabled: true,
        lastUsed: new Date()
      }
    })

    // تسجيل حدث أمني
    await prisma.securityEvent.create({
      data: {
        eventType: 'ADMIN_ACTION',
        severity: 'MEDIUM',
        userId,
        ipAddress: 'system',
        userAgent: 'TwoFactorService',
        action: '2FA_ENABLED',
        allowed: true,
        metadata: {
          action: 'تفعيل المصادقة الثنائية',
          timestamp: new Date().toISOString()
        }
      }
    })

    return { success: true }
  }

  /**
   * التحقق من رمز 2FA
   */
  static async verifyTwoFactor(userId: string, token: string, ipAddress?: string) {
    await this.validateAdminUser(userId)

    const twoFactor = await prisma.adminTwoFactor.findUnique({
      where: { userId }
    })

    if (!twoFactor || !twoFactor.enabled) {
      throw new Error('المصادقة الثنائية غير مفعلة')
    }

    // التحقق من القفل المؤقت
    if (twoFactor.lockedUntil && twoFactor.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil((twoFactor.lockedUntil.getTime() - Date.now()) / (60 * 1000))
      throw new Error(`الحساب مقفل لمدة ${remainingMinutes} دقيقة بسبب المحاولات الفاشلة`)
    }

    // تنظيف الرمز المدخل
    const sanitizedToken = this.sanitizeToken(token)

    // فك تشفير السر
    const encryptedSecret = JSON.parse(twoFactor.secret)
    const secret = decrypt(encryptedSecret)

    let isValid = false
    let usedBackupCode = false

    // التحقق من رمز TOTP أولاً مع إعدادات محسنة
    console.log('🔍 [DEBUG] Verifying TOTP token:', {
      originalToken: token,
      sanitizedToken: sanitizedToken,
      tokenLength: sanitizedToken.length,
      hasSecret: !!secret,
      secretLength: secret?.length || 0
    })
    
    isValid = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: sanitizedToken, // استخدام الرمز المنظف
      window: 6, // زيادة النافزة الزمنية للتسامح مع اختلاف التوقيت (±3 دقائق)
      step: 30 // 30 ثانية لكل رمز (المعيار الافتراضي)
    })
    
    console.log('🔍 [DEBUG] TOTP verification result:', isValid)

    // إذا فشل TOTP، تحقق من backup codes
    if (!isValid && twoFactor.backupCodes.length > 0) {
      try {
        const backupCodes = decryptArray(twoFactor.backupCodes[0])
        if (backupCodes.includes(token)) {
          isValid = true
          usedBackupCode = true

          // إزالة الرمز المستخدم
          const remainingCodes = backupCodes.filter(code => code !== token)
          const encryptedRemainingCodes = encryptArray(remainingCodes)

          await prisma.adminTwoFactor.update({
            where: { userId },
            data: {
              backupCodes: [encryptedRemainingCodes]
            }
          })
        }
      } catch (error) {
        // تجاهل أخطاء backup codes وتسجيلها
        console.error('خطأ في فك تشفير backup codes:', error)
      }
    }

    if (isValid) {
      // نجح التحقق - إعادة تعيين العداد
      await prisma.adminTwoFactor.update({
        where: { userId },
        data: {
          lastUsed: new Date(),
          failedAttempts: 0,
          lockedUntil: null
        }
      })

      // تسجيل حدث أمني ناجح
      await prisma.securityEvent.create({
        data: {
          eventType: 'LOGIN_SUCCESS',
          severity: 'LOW',
          userId,
          ipAddress: ipAddress || 'unknown',
          userAgent: 'TwoFactorService',
          action: '2FA_SUCCESS',
          allowed: true,
          metadata: {
            method: usedBackupCode ? 'backup_code' : 'totp',
            timestamp: new Date().toISOString()
          }
        }
      })

      return { success: true, usedBackupCode }
    } else {
      // فشل التحقق - زيادة العداد
      const newFailedAttempts = twoFactor.failedAttempts + 1
      let lockedUntil: Date | null = null

      if (newFailedAttempts >= MAX_FAILED_ATTEMPTS) {
        lockedUntil = new Date(Date.now() + LOCK_DURATION)
      }

      await prisma.adminTwoFactor.update({
        where: { userId },
        data: {
          failedAttempts: newFailedAttempts,
          lockedUntil
        }
      })

      // تسجيل حدث أمني فاشل
      await prisma.securityEvent.create({
        data: {
          eventType: 'LOGIN_FAILED',
          severity: newFailedAttempts >= MAX_FAILED_ATTEMPTS ? 'HIGH' : 'MEDIUM',
          userId,
          ipAddress: ipAddress || 'unknown',
          userAgent: 'TwoFactorService',
          action: '2FA_FAILED',
          allowed: false,
          reason: `محاولة فاشلة رقم ${newFailedAttempts}`,
          metadata: {
            failedAttempts: newFailedAttempts,
            locked: lockedUntil !== null,
            timestamp: new Date().toISOString()
          }
        }
      })

      if (lockedUntil) {
        throw new Error(`تم قفل الحساب لمدة ${LOCK_DURATION / 1000 / 60} دقيقة بسبب المحاولات الفاشلة المتعددة`)
      }

      throw new Error('الرمز غير صحيح')
    }
  }

  /**
   * إلغاء تفعيل 2FA
   */
  static async disableTwoFactor(userId: string, currentToken: string) {
    await this.validateAdminUser(userId)

    // التحقق من الرمز الحالي أولاً
    const verification = await this.verifyTwoFactor(userId, currentToken)
    if (!verification.success) {
      throw new Error('يجب إدخال رمز صحيح لإلغاء المصادقة الثنائية')
    }

    // إلغاء التفعيل
    await prisma.adminTwoFactor.update({
      where: { userId },
      data: {
        enabled: false,
        failedAttempts: 0,
        lockedUntil: null
      }
    })

    // تسجيل حدث أمني
    await prisma.securityEvent.create({
      data: {
        eventType: 'ADMIN_ACTION',
        severity: 'HIGH',
        userId,
        ipAddress: 'system',
        userAgent: 'TwoFactorService',
        action: '2FA_DISABLED',
        allowed: true,
        metadata: {
          action: 'إلغاء تفعيل المصادقة الثنائية',
          timestamp: new Date().toISOString()
        }
      }
    })

    return { success: true }
  }

  /**
   * إنشاء رموز نسخ احتياطي جديدة
   */
  static async regenerateBackupCodes(userId: string, currentToken: string) {
    await this.validateAdminUser(userId)

    // التحقق من الرمز الحالي أولاً
    const verification = await this.verifyTwoFactor(userId, currentToken)
    if (!verification.success) {
      throw new Error('يجب إدخال رمز صحيح لإنشاء رموز نسخ احتياطي جديدة')
    }

    // إنشاء رموز جديدة
    const newBackupCodes = generateBackupCodes()
    const encryptedBackupCodes = encryptArray(newBackupCodes)

    await prisma.adminTwoFactor.update({
      where: { userId },
      data: {
        backupCodes: [encryptedBackupCodes]
      }
    })

    // تسجيل حدث أمني
    await prisma.securityEvent.create({
      data: {
        eventType: 'ADMIN_ACTION',
        severity: 'MEDIUM',
        userId,
        ipAddress: 'system',
        userAgent: 'TwoFactorService',
        action: '2FA_BACKUP_CODES_REGENERATED',
        allowed: true,
        metadata: {
          action: 'إنشاء رموز نسخ احتياطي جديدة',
          timestamp: new Date().toISOString()
        }
      }
    })

    return { backupCodes: newBackupCodes }
  }

  /**
   * فحص حالة 2FA للمستخدم
   */
  static async getTwoFactorStatus(userId: string) {
    await this.validateAdminUser(userId)

    const twoFactor = await prisma.adminTwoFactor.findUnique({
      where: { userId },
      select: {
        enabled: true,
        lastUsed: true,
        failedAttempts: true,
        lockedUntil: true,
        backupCodes: true,
        createdAt: true
      }
    })

    if (!twoFactor) {
      return {
        configured: false,
        enabled: false
      }
    }

    // فحص عدد backup codes المتبقية
    let remainingBackupCodes = 0
    if (twoFactor.backupCodes.length > 0) {
      try {
        const codes = decryptArray(twoFactor.backupCodes[0])
        remainingBackupCodes = codes.length
      } catch (error) {
        console.error('خطأ في فك تشفير backup codes:', error)
      }
    }

    return {
      configured: true,
      enabled: twoFactor.enabled,
      lastUsed: twoFactor.lastUsed,
      failedAttempts: twoFactor.failedAttempts,
      isLocked: twoFactor.lockedUntil ? twoFactor.lockedUntil > new Date() : false,
      lockedUntil: twoFactor.lockedUntil,
      remainingBackupCodes,
      setupDate: twoFactor.createdAt
    }
  }

  /**
   * فحص ما إذا كان المستخدم بحاجة إلى 2FA
   */
  static async requiresTwoFactor(userId: string): Promise<boolean> {
    try {
      const user = await this.validateAdminUser(userId)
      
      const twoFactor = await prisma.adminTwoFactor.findUnique({
        where: { userId },
        select: { enabled: true }
      })

      return twoFactor?.enabled === true
    } catch (error) {
      return false
    }
  }

  /**
   * إعادة تعيين 2FA بواسطة Super Admin (للحالات الطارئة)
   */
  static async resetTwoFactor(targetUserId: string, adminUserId: string) {
    // التحقق من أن المنفذ هو Super Admin
    const admin = await prisma.user.findUnique({
      where: { id: adminUserId },
      select: { role: true }
    })

    if (admin?.role !== 'SUPER_ADMIN') {
      throw new Error('هذه العملية تتطلب صلاحيات Super Admin')
    }

    // التحقق من وجود المستخدم المستهدف
    await this.validateAdminUser(targetUserId)

    // إعادة تعيين 2FA
    await prisma.adminTwoFactor.deleteMany({
      where: { userId: targetUserId }
    })

    // تسجيل حدث أمني حرج
    await prisma.securityEvent.create({
      data: {
        eventType: 'ADMIN_ACTION',
        severity: 'CRITICAL',
        userId: adminUserId,
        ipAddress: 'system',
        userAgent: 'TwoFactorService',
        action: '2FA_RESET',
        allowed: true,
        metadata: {
          action: 'إعادة تعيين المصادقة الثنائية',
          targetUserId,
          timestamp: new Date().toISOString()
        }
      }
    })

    return { success: true }
  }
}

export default TwoFactorService
