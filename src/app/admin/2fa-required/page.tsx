'use client'

/**
 * Two Factor Authentication Verification Page
 * صفحة التحقق من المصادقة الثنائية للإداريين
 */

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'

export default function TwoFactorRequiredPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // States
  const [verificationToken, setVerificationToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showBackupCodes, setShowBackupCodes] = useState(false)
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null)

  // Get redirect URL from query params
  const redirectTo = searchParams?.get('redirectTo') || '/admin'

  // Check authentication
  useEffect(() => {
    if (status === 'loading') return

    if (!session?.user) {
      router.push('/auth/signin')
      return
    }

    // Check if user is admin
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      router.push('/dashboard')
      return
    }

    // Check if user needs 2FA
    checkTwoFactorRequirement()
  }, [session, status, router])

  // Check if user needs 2FA verification
  const checkTwoFactorRequirement = async () => {
    try {
      const response = await fetch('/api/admin/2fa/verify')
      const result = await response.json()

      if (result.success) {
        if (!result.data.requiresTwoFactor) {
          // User doesn't need 2FA, redirect to intended destination
          router.push(redirectTo)
        }
      } else {
        setError('فشل في التحقق من متطلبات المصادقة الثنائية')
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    }
  }

  // Handle 2FA verification
  const handleVerification = async () => {
    if (!verificationToken) {
      setError('يرجى إدخال رمز التحقق')
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')

      const response = await fetch('/api/admin/2fa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: verificationToken })
      })

      const result = await response.json()

      if (result.success) {
        setSuccess(result.message)
        
        // Redirect after short delay to show success message
        // The server has already set the appropriate cookies
        setTimeout(() => {
          window.location.href = redirectTo // Use window.location for full refresh to ensure cookies are processed
        }, 1500)
      } else {
        setError(result.error || 'فشل في التحقق من المصادقة الثنائية')
        
        // Extract remaining attempts info if available
        if (result.error.includes('محاولة فاشلة رقم')) {
          const match = result.error.match(/محاولة فاشلة رقم (\d+)/)
          if (match) {
            const failedAttempts = parseInt(match[1])
            setRemainingAttempts(5 - failedAttempts)
          }
        }
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    } finally {
      setLoading(false)
    }
  }

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleVerification()
  }

  // Handle input change (auto-submit when 6 digits entered)
  const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '') // Only digits
    setVerificationToken(value)
    
    // Auto-submit when 6 digits are entered
    if (value.length === 6) {
      setTimeout(() => {
        handleVerification()
      }, 100)
    }
  }

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Header */}
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            المصادقة الثنائية مطلوبة
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            يرجى إدخال رمز التحقق من تطبيق المصادقة
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {/* Messages */}
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-red-800">{error}</p>
                  {remainingAttempts !== null && remainingAttempts > 0 && (
                    <p className="text-xs text-red-600 mt-1">
                      المحاولات المتبقية: {remainingAttempts}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {success && (
            <div className="mb-4 bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-green-800">{success}</p>
                  <p className="text-xs text-green-600 mt-1">
                    جاري إعادة التوجيه...
                  </p>
                </div>
              </div>
            </div>
          )}

          {!showBackupCodes ? (
            /* Normal 2FA Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="token" className="block text-sm font-medium text-gray-700">
                  رمز التحقق
                </label>
                <div className="mt-1">
                  <input
                    id="token"
                    name="token"
                    type="text"
                    value={verificationToken}
                    onChange={handleTokenChange}
                    maxLength={6}
                    placeholder="000000"
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-center text-xl font-mono"
                    style={{ letterSpacing: '0.5em' }}
                    autoComplete="one-time-code"
                    autoFocus
                    disabled={loading}
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة
                </p>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading || verificationToken.length !== 6}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      جاري التحقق...
                    </div>
                  ) : (
                    'تحقق'
                  )}
                </button>
              </div>

              {/* Backup codes link */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setShowBackupCodes(true)}
                  className="text-sm text-blue-600 hover:text-blue-500"
                >
                  استخدم رمز النسخ الاحتياطي
                </button>
              </div>
            </form>
          ) : (
            /* Backup Codes Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="backup-code" className="block text-sm font-medium text-gray-700">
                  رمز النسخ الاحتياطي
                </label>
                <div className="mt-1">
                  <input
                    id="backup-code"
                    name="backup-code"
                    type="text"
                    value={verificationToken}
                    onChange={(e) => setVerificationToken(e.target.value)}
                    placeholder="أدخل رمز النسخ الاحتياطي"
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-center font-mono"
                    autoComplete="one-time-code"
                    autoFocus
                    disabled={loading}
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  أدخل أحد رموز النسخ الاحتياطي التي حفظتها عند إعداد المصادقة الثنائية
                </p>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading || !verificationToken.trim()}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      جاري التحقق...
                    </div>
                  ) : (
                    'تحقق من الرمز الاحتياطي'
                  )}
                </button>
              </div>

              {/* Back to normal 2FA */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowBackupCodes(false)
                    setVerificationToken('')
                    setError('')
                  }}
                  className="text-sm text-blue-600 hover:text-blue-500"
                >
                  العودة إلى رمز التطبيق
                </button>
              </div>
            </form>
          )}

          {/* Help and Links */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">
                  بحاجة إلى مساعدة؟
                </span>
              </div>
            </div>

            <div className="mt-6 text-center space-y-2">
              <Link
                href="/admin/2fa-setup"
                className="text-sm text-blue-600 hover:text-blue-500 block"
              >
                إعداد المصادقة الثنائية
              </Link>
              
              {session?.user?.role === 'SUPER_ADMIN' && (
                <Link
                  href="/admin/2fa-management"
                  className="text-sm text-gray-600 hover:text-gray-500 block"
                >
                  إدارة المصادقة الثنائية للمستخدمين
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <h3 className="font-semibold text-blue-900 mb-2 text-sm">
            تعليمات:
          </h3>
          <ul className="text-xs text-blue-800 space-y-1">
            <li>• افتح تطبيق المصادقة على هاتفك</li>
            <li>• ابحث عن رمز DMOSMM Admin</li>
            <li>• أدخل الرمز المكون من 6 أرقام</li>
            <li>• إذا لم يعمل، استخدم رمز النسخ الاحتياطي</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
