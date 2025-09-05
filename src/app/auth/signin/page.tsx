'use client';

import { useState, useEffect, Suspense } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Key, Eye, EyeOff } from 'lucide-react';

// Component that uses useSearchParams
function SignInContent() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isEmailSent, setIsEmailSent] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') || '/';
  const errorParam = searchParams?.get('error');

  useEffect(() => {
    if (errorParam) {
      setError('حدث خطأ في تسجيل الدخول، يرجى المحاولة مرة أخرى');
    }
  }, [errorParam]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      setError('يرجى إدخال بريدك الإلكتروني');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('email', {
        email,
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

  if (isEmailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-accent-100">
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
                <span className="font-medium text-accent-700">{email}</span>
              </div>
              
              <button
                onClick={() => {
                  setIsEmailSent(false);
                  setEmail('');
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
    <div className="min-h-screen flex items-center justify-center bg-primary-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center space-x-3 space-x-reverse mb-6">
            <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">د</span>
            </div>
            <span className="text-2xl font-bold text-accent-900">دكان مصمم</span>
          </Link>
          
          <h2 className="text-3xl font-bold text-accent-900 mb-2">
            أهلاً بعودتك
          </h2>
          <p className="text-accent-600">
            سجل دخولك للوصول إلى حسابك
          </p>
        </div>

        {/* Sign In Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-accent-100">
          <form onSubmit={handleEmailSignIn} className="space-y-6">
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-accent-700 mb-2">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 pr-12 border border-accent-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-right"
                  placeholder="your@example.com"
                  dir="ltr"
                />
                <Mail className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400" size={20} />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-200">
                {error}
              </div>
            )}

            {/* Email Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'جاري الإرسال...' : 'تسجيل الدخول بالبريد الإلكتروني'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-accent-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-accent-500">أو</span>
              </div>
            </div>
          </div>

          {/* Google Sign In */}
          <button
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full bg-white border border-accent-300 text-accent-700 py-3 px-4 rounded-xl font-semibold hover:bg-accent-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 space-x-reverse"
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
          <div className="mt-6 text-center text-sm text-accent-600">
            ليس لديك حساب؟{' '}
            <Link href="/auth/signup" className="font-medium text-primary-600 hover:text-primary-500">
              إنشاء حساب جديد
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function SignInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-primary-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    }>
      <SignInContent />
    </Suspense>
  );
}
