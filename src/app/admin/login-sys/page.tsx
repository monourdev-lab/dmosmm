'use client';

/**
 * Modern Admin Login Page with 2FA Support
 * صفحة تسجيل الدخول الإداري الحديثة مع دعم المصادقة الثنائية
 */

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, getSession } from 'next-auth/react';
import { Eye, EyeOff, Shield, AlertCircle, CheckCircle } from 'lucide-react';

export default function AdminLoginSysPage() {
  const [step, setStep] = useState<'login' | '2fa'>('login');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    token: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams?.get('redirectTo') || '/sys-adm-x7k9m2p3q8z5/dashboard';

  // Handle login form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Use NextAuth for authentication
      const result = await signIn('credentials', {
        email: formData.email,
        password: formData.password,
        redirect: false,
      });

      if (result?.error) {
        setError('خطأ في البريد الإلكتروني أو كلمة المرور');
        return;
      }

      // Get the session to check user role
      const session = await getSession();
      
      if (!session?.user) {
        setError('فشل في تسجيل الدخول');
        return;
      }

      // Check if user is admin
      if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
        setError('هذه الصفحة للمديرين فقط');
        return;
      }

      // Check if 2FA is required
      const twoFactorResponse = await fetch('/api/admin/2fa/verify');
      const twoFactorData = await twoFactorResponse.json();

      if (twoFactorData.success && twoFactorData.data.requiresTwoFactor) {
        // User needs 2FA
        setStep('2fa');
        setSuccess('تم تسجيل الدخول. يرجى إدخال رمز المصادقة الثنائية');
      } else {
        // No 2FA required, redirect directly
        setSuccess('تم تسجيل الدخول بنجاح');
        setTimeout(() => {
          router.push(redirectTo);
        }, 1000);
      }

    } catch (error) {
      setError('حدث خطأ في النظام. حاول مرة أخرى.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle 2FA verification
  const handle2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/2fa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: formData.token })
      });

      const result = await response.json();

      if (result.success) {
        setSuccess('تم التحقق بنجاح من المصادقة الثنائية');
        
        // Set 2FA verification cookies
        const expirationTime = new Date(Date.now() + 8 * 60 * 60 * 1000);
        document.cookie = `2fa-verified=true; expires=${expirationTime.toUTCString()}; path=/; secure; samesite=strict`;
        document.cookie = `2fa-verified-at=${new Date().toISOString()}; expires=${expirationTime.toUTCString()}; path=/; secure; samesite=strict`;
        
        // Redirect after short delay
        setTimeout(() => {
          router.push(redirectTo);
        }, 1500);
      } else {
        setError(result.error || 'فشل في التحقق من المصادقة الثنائية');
      }
    } catch (error) {
      setError('حدث خطأ في النظام');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Auto-submit when 6 digits entered for 2FA
  const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Only digits
    setFormData(prev => ({
      ...prev,
      token: value
    }));
    
    // Auto-submit when 6 digits are entered (for TOTP)
    if (value.length === 6 && !showBackupCodes) {
      setTimeout(() => {
        handle2FA(e as any);
      }, 100);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
              <Shield className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              {step === 'login' ? 'تسجيل دخول المديرين' : 'المصادقة الثنائية'}
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              {step === 'login' 
                ? 'نظام إداري محمي بالمصادقة الثنائية'
                : 'أدخل رمز التحقق من تطبيق المصادقة'
              }
            </p>
          </div>

          {/* Messages */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
              <p className="text-green-700 text-sm">{success}</p>
            </div>
          )}

          {/* Login Form */}
          {step === 'login' && (
            <form onSubmit={handleLogin} className="space-y-6">
              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="admin@example.com"
                  disabled={isLoading}
                />
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  كلمة المرور
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none pr-12"
                    placeholder="••••••••"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    disabled={isLoading}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    جاري تسجيل الدخول...
                  </div>
                ) : (
                  'تسجيل الدخول'
                )}
              </button>
            </form>
          )}

          {/* 2FA Form */}
          {step === '2fa' && (
            <form onSubmit={handle2FA} className="space-y-6">
              {!showBackupCodes ? (
                /* Normal 2FA Token */
                <div>
                  <label htmlFor="token" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    رمز التحقق
                  </label>
                  <input
                    type="text"
                    id="token"
                    name="token"
                    value={formData.token}
                    onChange={handleTokenChange}
                    maxLength={6}
                    placeholder="000000"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-center text-xl font-mono"
                    style={{ letterSpacing: '0.5em' }}
                    autoComplete="one-time-code"
                    autoFocus
                    disabled={isLoading}
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة
                  </p>
                </div>
              ) : (
                /* Backup Code */
                <div>
                  <label htmlFor="token" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    رمز النسخ الاحتياطي
                  </label>
                  <input
                    type="text"
                    id="token"
                    name="token"
                    value={formData.token}
                    onChange={(e) => setFormData(prev => ({ ...prev, token: e.target.value }))}
                    placeholder="أدخل رمز النسخ الاحتياطي"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-center font-mono"
                    autoComplete="one-time-code"
                    autoFocus
                    disabled={isLoading}
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    أدخل أحد رموز النسخ الاحتياطي التي حفظتها
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading || !formData.token.trim()}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    جاري التحقق...
                  </div>
                ) : (
                  'تحقق من الرمز'
                )}
              </button>

              {/* Toggle between TOTP and backup codes */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowBackupCodes(!showBackupCodes);
                    setFormData(prev => ({ ...prev, token: '' }));
                    setError('');
                  }}
                  className="text-sm text-blue-600 hover:text-blue-500"
                >
                  {showBackupCodes 
                    ? 'العودة إلى رمز التطبيق' 
                    : 'استخدم رمز النسخ الاحتياطي'
                  }
                </button>
              </div>

              {/* Back to login */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStep('login');
                    setFormData({ email: formData.email, password: '', token: '' });
                    setError('');
                    setSuccess('');
                  }}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  العودة لتسجيل الدخول
                </button>
              </div>
            </form>
          )}

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              نظام إداري آمن • DMOSMM
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
