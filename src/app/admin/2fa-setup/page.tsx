'use client'

/**
 * Two Factor Authentication Setup Page for Admin Users
 * صفحة إعداد المصادقة الثنائية للمستخدمين الإداريين
 */

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Image from 'next/image'

interface TwoFactorStatus {
  configured: boolean
  enabled: boolean
  lastUsed?: Date
  failedAttempts: number
  isLocked: boolean
  lockedUntil?: Date
  remainingBackupCodes: number
  setupDate?: Date
}

interface TwoFactorSetupData {
  qrCode: string
  backupCodes: string[]
  manualEntryKey: string
}

export default function TwoFactorSetupPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  // States
  const [twoFactorStatus, setTwoFactorStatus] = useState<TwoFactorStatus | null>(null)
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null)
  const [step, setStep] = useState<'status' | 'setup' | 'verify' | 'backup-codes'>('status')
  const [verificationToken, setVerificationToken] = useState('')
  const [newBackupCodes, setNewBackupCodes] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [redirectTo, setRedirectTo] = useState('')

  // Check authentication and admin role
  useEffect(() => {
    if (status === 'loading') return

    if (!session?.user) {
      router.push('/auth/signin')
      return
    }

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
      router.push('/dashboard')
      return
    }

    // Get redirectTo parameter from URL
    const urlParams = new URLSearchParams(window.location.search)
    const redirect = urlParams.get('redirectTo')
    if (redirect) {
      setRedirectTo(redirect)
    }

    fetchTwoFactorStatus()
  }, [session, status, router])

  // Navigate to dashboard or redirect URL
  const handleGoToDashboard = () => {
    const targetUrl = redirectTo || '/sys-adm-x7k9m2p3q8z5'
    router.push(targetUrl)
  }

  // Fetch current 2FA status
  const fetchTwoFactorStatus = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/2fa/setup')
      const result = await response.json()

      if (result.success) {
        setTwoFactorStatus(result.data)
      } else {
        setError(result.error || 'فشل في استعلام حالة المصادقة الثنائية')
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    } finally {
      setLoading(false)
    }
  }

  // Start 2FA setup
  const handleSetup = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/admin/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'setup' })
      })

      const result = await response.json()

      if (result.success) {
        setSetupData(result.data)
        setStep('setup')
        setSuccess(result.message)
      } else {
        setError(result.error || 'فشل في إعداد المصادقة الثنائية')
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    } finally {
      setLoading(false)
    }
  }

  // Enable 2FA with verification
  const handleEnable = async () => {
    if (!verificationToken) {
      setError('يرجى إدخال رمز التحقق')
      return
    }

    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/admin/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'enable',
          token: verificationToken 
        })
      })

      const result = await response.json()

      if (result.success) {
        setSuccess(result.message)
        setStep('backup-codes')
        fetchTwoFactorStatus()
      } else {
        setError(result.error || 'فشل في تفعيل المصادقة الثنائية')
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    } finally {
      setLoading(false)
    }
  }

  // Disable 2FA
  const handleDisable = async () => {
    if (!verificationToken) {
      setError('يرجى إدخال رمز التحقق لإلغاء المصادقة الثنائية')
      return
    }

    if (!confirm('هل أنت متأكد من إلغاء تفعيل المصادقة الثنائية؟ سيؤدي هذا إلى تقليل مستوى أمان حسابك.')) {
      return
    }

    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/admin/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'disable',
          token: verificationToken 
        })
      })

      const result = await response.json()

      if (result.success) {
        setSuccess(result.message)
        setVerificationToken('')
        fetchTwoFactorStatus()
        setStep('status')
      } else {
        setError(result.error || 'فشل في إلغاء المصادقة الثنائية')
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    } finally {
      setLoading(false)
    }
  }

  // Regenerate backup codes
  const handleRegenerateBackupCodes = async () => {
    if (!verificationToken) {
      setError('يرجى إدخال رمز التحقق')
      return
    }

    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/admin/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'regenerate-backup',
          token: verificationToken 
        })
      })

      const result = await response.json()

      if (result.success) {
        setNewBackupCodes(result.data.backupCodes)
        setSuccess(result.message)
        setVerificationToken('')
        fetchTwoFactorStatus()
      } else {
        setError(result.error || 'فشل في إنشاء رموز نسخ احتياطي جديدة')
      }
    } catch (error) {
      setError('حدث خطأ في النظام')
    } finally {
      setLoading(false)
    }
  }

  // Copy backup codes to clipboard
  const copyBackupCodes = (codes: string[]) => {
    const codesText = codes.join('\n')
    navigator.clipboard.writeText(codesText)
    setSuccess('تم نسخ رموز النسخ الاحتياطي إلى الحافظة')
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            إعداد المصادقة الثنائية
          </h1>
          <p className="text-lg text-gray-600">
            تعزيز أمان حسابك الإداري بالمصادقة الثنائية
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 rounded-md p-4">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm text-green-800">{success}</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="bg-white shadow rounded-lg">
          {/* Current Status */}
          {step === 'status' && twoFactorStatus && (
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                الحالة الحالية للمصادقة الثنائية
              </h2>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <span className="ml-3 text-sm text-gray-700">الحالة:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    twoFactorStatus.enabled 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {twoFactorStatus.enabled ? 'مفعلة' : 'غير مفعلة'}
                  </span>
                </div>

                {twoFactorStatus.enabled && (
                  <>
                    <div className="flex items-center">
                      <span className="ml-3 text-sm text-gray-700">آخر استخدام:</span>
                      <span className="text-sm text-gray-900">
                        {twoFactorStatus.lastUsed 
                          ? new Date(twoFactorStatus.lastUsed).toLocaleString('ar-SA')
                          : 'لم يتم الاستخدام بعد'
                        }
                      </span>
                    </div>

                    <div className="flex items-center">
                      <span className="ml-3 text-sm text-gray-700">رموز النسخ الاحتياطي المتبقية:</span>
                      <span className={`px-2 py-1 rounded text-sm ${
                        twoFactorStatus.remainingBackupCodes < 3
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {twoFactorStatus.remainingBackupCodes}
                      </span>
                    </div>

                    {twoFactorStatus.isLocked && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                        <p className="text-sm text-red-800">
                          الحساب مقفل بسبب المحاولات الفاشلة المتعددة حتى{' '}
                          {twoFactorStatus.lockedUntil && new Date(twoFactorStatus.lockedUntil).toLocaleString('ar-SA')}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col space-y-4 pt-4 border-t border-gray-200">
                  {!twoFactorStatus.enabled ? (
                    <button
                      onClick={handleSetup}
                      disabled={loading}
                      className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                    >
                      إعداد المصادقة الثنائية
                    </button>
                  ) : (
                    <>
                      {/* Navigation Button */}
                      <div className="flex justify-center">
                        <button
                          onClick={handleGoToDashboard}
                          className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 text-lg font-semibold shadow-lg"
                        >
                          الانتقال إلى لوحة التحكم
                        </button>
                      </div>
                      
                      {/* 2FA Management Section */}
                      <div className="space-y-4 pt-4 border-t border-gray-100">
                        <h3 className="text-lg font-medium text-gray-900">إدارة المصادقة الثنائية</h3>
                        
                        <div className="flex space-x-4">
                          <input
                            type="text"
                            placeholder="رمز التحقق"
                            value={verificationToken}
                            onChange={(e) => setVerificationToken(e.target.value)}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        
                        <div className="flex space-x-4">
                          <button
                            onClick={handleDisable}
                            disabled={loading || !verificationToken}
                            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50"
                          >
                            إلغاء التفعيل
                          </button>
                          
                          <button
                            onClick={handleRegenerateBackupCodes}
                            disabled={loading || !verificationToken}
                            className="bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700 disabled:opacity-50"
                          >
                            إنشاء رموز احتياطي جديدة
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Setup Step */}
          {step === 'setup' && setupData && (
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                الخطوة 1: مسح رمز QR
              </h2>
              
              <div className="text-center space-y-6">
                <div className="bg-white p-4 inline-block rounded-lg border">
                  <img 
                    src={setupData.qrCode} 
                    alt="QR Code" 
                    className="w-64 h-64 mx-auto"
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-md">
                  <h3 className="font-semibold mb-2">الإدخال اليدوي:</h3>
                  <code className="bg-white px-3 py-1 rounded border text-sm break-all">
                    {setupData.manualEntryKey}
                  </code>
                </div>

                <div className="text-sm text-gray-600">
                  <p>1. افتح تطبيق المصادقة على هاتفك (Google Authenticator، Authy، إلخ)</p>
                  <p>2. امسح رمز QR أو أدخل المفتاح يدوياً</p>
                  <p>3. أدخل الرمز المكون من 6 أرقام لتأكيد الإعداد</p>
                </div>

                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="رمز التحقق (6 أرقام)"
                    value={verificationToken}
                    onChange={(e) => setVerificationToken(e.target.value)}
                    maxLength={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                  
                  <div className="flex space-x-4">
                    <button
                      onClick={handleEnable}
                      disabled={loading || !verificationToken}
                      className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
                    >
                      تفعيل المصادقة الثنائية
                    </button>
                    
                    <button
                      onClick={() => setStep('status')}
                      className="bg-gray-600 text-white px-6 py-2 rounded-md hover:bg-gray-700"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Backup Codes Step */}
          {step === 'backup-codes' && setupData && (
            <div className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                رموز النسخ الاحتياطي
              </h2>
              
              <div className="space-y-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>مهم:</strong> احفظ هذه الرموز في مكان آمن. يمكنك استخدامها للدخول إذا فقدت الوصول لتطبيق المصادقة.
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-md">
                  <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                    {setupData.backupCodes.map((code, index) => (
                      <div key={index} className="bg-white p-2 rounded border text-center">
                        {code}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col space-y-4">
                  <div className="flex space-x-4">
                    <button
                      onClick={() => copyBackupCodes(setupData.backupCodes)}
                      className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
                    >
                      نسخ الرموز
                    </button>
                    
                    <button
                      onClick={() => {
                        setStep('status')
                        setSetupData(null)
                      }}
                      className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700"
                    >
                      إنهاء الإعداد
                    </button>
                  </div>
                  
                  {/* Navigation Button */}
                  <div className="flex justify-center pt-4 border-t border-gray-200">
                    <button
                      onClick={handleGoToDashboard}
                      className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 text-lg font-semibold shadow-lg"
                    >
                      الانتقال إلى لوحة التحكم
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* New Backup Codes Display */}
          {newBackupCodes.length > 0 && (
            <div className="p-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                رموز النسخ الاحتياطي الجديدة
              </h3>
              
              <div className="bg-gray-50 p-4 rounded-md mb-4">
                <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                  {newBackupCodes.map((code, index) => (
                    <div key={index} className="bg-white p-2 rounded border text-center">
                      {code}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => copyBackupCodes(newBackupCodes)}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
              >
                نسخ الرموز الجديدة
              </button>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-md p-6">
          <h3 className="font-semibold text-blue-900 mb-2">تعليمات مهمة:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• احتفظ برموز النسخ الاحتياطي في مكان آمن منفصل عن جهازك</li>
            <li>• كل رمز نسخ احتياطي يمكن استخدامه مرة واحدة فقط</li>
            <li>• إذا فقدت الوصول لتطبيق المصادقة، استخدم رمز نسخ احتياطي</li>
            <li>• أنشئ رموز نسخ احتياطي جديدة إذا نفدت الرموز القديمة</li>
            <li>• لا تشارك هذه الرموز مع أي شخص آخر</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
