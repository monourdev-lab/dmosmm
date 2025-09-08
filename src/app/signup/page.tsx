'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Key, Eye, EyeOff, User, Phone } from 'lucide-react';

export default function SignUpPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const router = useRouter();

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError('يرجى إدخال اسمك الكامل');
      return false;
    }
    if (!formData.email.trim()) {
      setError('يرجى إدخال بريدك الإلكتروني');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError('يرجى إدخال بريد إلكتروني صحيح');
      return false;
    }
    if (formData.password.length < 8) {
      setError('يجب أن تكون كلمة المرور 8 أحرف على الأقل');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('كلمة المرور وتأكيد كلمة المرور غير متطابقتان');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'حدث خطأ في إنشاء الحساب');
      }

      setSuccess(true);
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login?message=account-created');
      }, 2000);

    } catch (error: any) {
      setError(error.message || 'حدث خطأ في إنشاء الحساب');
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
    // Clear error when user starts typing
    if (error) setError('');
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-accent-100">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-500 rounded-full mx-auto mb-6 flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h2 className="text-2xl font-bold text-accent-900 mb-4">
                تم إنشاء حسابك بنجاح!
              </h2>
              
              <p className="text-accent-600 mb-6">
                مرحباً بك في دكان مصمم. يمكنك الآن تسجيل الدخول والبدء في استخدام المنصة.
              </p>
              
              <div className="text-sm text-accent-500">
                جاري توجيهك لصفحة تسجيل الدخول...
              </div>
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
            إنشاء حساب جديد
          </h2>
          <p className="text-accent-600 dark:text-gray-300">
            انضم إلى أفضل منصة عربية للملفات التصميمية
          </p>
        </div>

        {/* Sign Up Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-accent-100 dark:border-gray-700">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Input */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                الاسم الكامل
              </label>
              <div className="relative">
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 pr-12 border border-accent-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-right bg-white dark:bg-gray-700 text-accent-900 dark:text-gray-100 placeholder-accent-400 dark:placeholder-gray-400"
                  placeholder="أدخل اسمك الكامل"
                />
                <User className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400" size={20} />
              </div>
            </div>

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

            {/* Phone Input (Optional) */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                رقم الهاتف (اختياري)
              </label>
              <div className="relative">
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 pr-12 border border-accent-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-right bg-white dark:bg-gray-700 text-accent-900 dark:text-gray-100 placeholder-accent-400 dark:placeholder-gray-400"
                  placeholder="+966 50 123 4567"
                  dir="ltr"
                />
                <Phone className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400" size={20} />
              </div>
            </div>

            {/* Password Input */}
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
                  placeholder="أدخل كلمة المرور (8 أحرف على الأقل)"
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

            {/* Confirm Password Input */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                تأكيد كلمة المرور
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 pr-12 pl-12 border border-accent-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-accent-900 dark:text-gray-100 placeholder-accent-400 dark:placeholder-gray-400"
                  placeholder="أعد إدخال كلمة المرور"
                />
                <Key className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400" size={20} />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400 hover:text-accent-600 dark:hover:text-gray-300"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}

            {/* Terms and Privacy */}
            <div className="text-sm text-accent-600 dark:text-gray-400 text-center">
              بإنشاء حساب، أنت توافق على{' '}
              <Link href="/terms" className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium">
                شروط الاستخدام
              </Link>
              {' '}و{' '}
              <Link href="/privacy" className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium">
                سياسة الخصوصية
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب'}
            </button>
          </form>

          {/* Sign In Link */}
          <div className="mt-6 text-center text-sm text-accent-600 dark:text-gray-400">
            لديك حساب بالفعل؟{' '}
            <Link href="/login" className="font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300">
              تسجيل الدخول
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
