'use client';

import { useState, useEffect, Suspense } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Key, Eye, EyeOff } from 'lucide-react';

// Component that uses useSearchParams
function LoginContent() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password'>('password');
  const [isEmailSent, setIsEmailSent] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') || '/';
  const errorParam = searchParams?.get('error');
  const message = searchParams?.get('message');

  useEffect(() => {
    if (errorParam) {
      setError('حدث خطأ في تسجيل الدخول، يرجى المحاولة مرة أخرى');
    }
    if (message === 'account-created') {
      setError('');
      // Show success message for new account
    }
  }, [errorParam, message]);

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      setError('يرجى إدخال البريد الإلكتروني وكلمة المرور');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('credentials', {
        email: formData.email,
        password: formData.password,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      } else if (result?.ok) {
        router.push(callbackUrl);
      }
    } catch (error) {
      setError('حدث خطأ في تسجيل الدخول');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email) {
      setError('يرجى إدخال بريدك الإلكتروني');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('email', {
        email: formData.email,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setError('حدث خطأ في إرسال رابط تسجيل الدخول');
      } else {
        setIsEmailSent(true);
      }
    } catch (error) {
      setError('حدث خطأ في تسجيل الدخول');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await signIn('google', { callbackUrl });
    } catch (error) {
      setError('حدث خطأ في تسجيل الدخول بحساب Google');
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  if (isEmailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-accent-100 dark:border-gray-700">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-500 rounded-full mx-auto mb-6 flex items-center justify-center">
                <Mail className="text-white" size={32} />
              </div>
              
              <h2 className="text-2xl font-bold text-accent-900 mb-4">
                تحقق من بريدك الإلكتروني
              </h2>
              
              <p className="text-accent-600 mb-6">
                تم إرسال رابط تسجيل الدخول إلى بريدك الإلكتروني. يرجى النقر على الرابط للدخول.
              </p>
              
              <div className="text-sm text-accent-500 mb-6">
                تم إرسال الرسالة إلى: <br />
                <span className="font-medium text-accent-700">{formData.email}</span>
              </div>
              
              <button
                onClick={() => {
                  setIsEmailSent(false);
                  setFormData({ email: '', password: '' });
                }}
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                محاولة بريد إلكتروني آخر
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center space-x-3 space-x-reverse mb-6">
            <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">د</span>
            </div>
            <span className="text-2xl font-bold text-accent-900 dark:text-gray-100">دكان مصمم</span>
          </Link>
          
          <h2 className="text-3xl font-bold text-accent-900 dark:text-gray-100 mb-2">
            {message === 'account-created' ? 'مرحباً بك!' : 'أهلاً بعودتك'}
          </h2>
          <p className="text-accent-600 dark:text-gray-300">
            {message === 'account-created' 
              ? 'تم إنشاء حسابك بنجاح، يمكنك الآن تسجيل الدخول' 
              : 'سجل دخولك للوصول إلى حسابك'
            }
          </p>
        </div>

        {/* Success Message for New Account */}
        {message === 'account-created' && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-400 px-4 py-3 rounded-xl text-center text-sm">
            🎉 تم إنشاء حسابك بنجاح! يمكنك الآن تسجيل الدخول
          </div>
        )}

        {/* Login Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-accent-100 dark:border-gray-700">

          <form onSubmit={handlePasswordSignIn} className="space-y-6">
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 pr-12 border border-accent-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-right bg-white dark:bg-gray-700 text-accent-900 dark:text-gray-100 placeholder-accent-400 dark:placeholder-gray-400"
                  placeholder="your@example.com"
                  dir="ltr"
                />
                <Mail className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400" size={20} />
              </div>
            </div>

            {/* Password Input */}
            {true && (
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                  كلمة المرور
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 pr-12 pl-12 border border-accent-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-accent-900 dark:text-gray-100 placeholder-accent-400 dark:placeholder-gray-400"
                    placeholder="أدخل كلمة المرور"
                  />
                  <Key className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400" size={20} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400 hover:text-accent-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
            )}

            {/* Forgot Password Link */}
            <div className="text-left">
              <span className="text-sm text-accent-500 dark:text-gray-400">
                نسيت كلمة المرور؟ اتصل بالدعم الفني
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'جاري التحقق...' : 'تسجيل الدخول'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-accent-300 dark:border-gray-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white dark:bg-gray-800 text-accent-500 dark:text-gray-400">أو</span>
              </div>
            </div>
          </div>

          {/* Google Sign In */}
          <button
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full bg-white dark:bg-gray-700 border border-accent-300 dark:border-gray-600 text-accent-700 dark:text-gray-300 py-3 px-4 rounded-xl font-semibold hover:bg-accent-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 space-x-reverse"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>تسجيل الدخول بحساب Google</span>
          </button>

          {/* Sign Up Link */}
          <div className="mt-6 text-center text-sm text-accent-600 dark:text-gray-400">
            ليس لديك حساب؟{' '}
            <Link href="/signup" className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300">
              إنشاء حساب جديد
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-primary-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
