'use client';

import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ExtensionLoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isGeneratingToken, setIsGeneratingToken] = useState(false);
  const [tokenGenerated, setTokenGenerated] = useState(false);

  // Check if user is already authenticated and generate extension token
  useEffect(() => {
    if (status === 'authenticated' && session?.user && !tokenGenerated && !isGeneratingToken) {
      generateExtensionToken();
    }
  }, [session, status, tokenGenerated, isGeneratingToken]);

  const generateExtensionToken = async () => {
    setIsGeneratingToken(true);
    
    try {
      const response = await fetch('/api/browser-extension/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        // Store token data for extension to access
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('extensionAuthToken', data.authToken);
          window.localStorage.setItem('extensionUserInfo', JSON.stringify(data.userInfo));
          window.localStorage.setItem('extensionAuthExpiry', data.expiresAt.toString());
        }

        setTokenGenerated(true);
        
        // Show success message and auto-close after delay
        setTimeout(() => {
          window.close();
        }, 3000);
      } else {
        console.error('Token generation failed:', data.error);
      }
    } catch (error) {
      console.error('Error generating extension token:', error);
    } finally {
      setIsGeneratingToken(false);
    }
  };

  const handleLogin = () => {
    // Redirect to regular login with return URL
    router.push('/login?callbackUrl=' + encodeURIComponent('/login/extension'));
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white flex items-center justify-center">
        <div className="w-full max-w-md p-8 text-center bg-white rounded-xl shadow-lg border">
          <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">جاري التحقق من حالة تسجيل الدخول...</p>
        </div>
      </div>
    );
  }

  if (status === 'authenticated' && tokenGenerated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center">
        <div className="w-full max-w-md p-8 text-center bg-white rounded-xl shadow-lg border">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            ✅ تم تسجيل الدخول بنجاح
          </h1>
          
          <p className="text-gray-600 mb-6">
            يمكنك الآن استخدام إضافة دكان مصمم لحفظ الصور والتصاميم من المواقع المدعومة.
          </p>
          
          <p className="text-sm text-gray-500">
            سيتم إغلاق هذه النافذة تلقائياً...
          </p>
        </div>
      </div>
    );
  }

  if (status === 'authenticated' && isGeneratingToken) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white flex items-center justify-center">
        <div className="w-full max-w-md p-8 text-center bg-white rounded-xl shadow-lg border">
          <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <h1 className="text-xl font-bold text-gray-900 mb-4">
            جاري تسجيل الدخول للإضافة...
          </h1>
          <p className="text-gray-600">
            يتم الآن ربط حسابك مع إضافة المتصفح
          </p>
        </div>
      </div>
    );
  }

  // User not authenticated - show login prompt
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white flex items-center justify-center">
      <div className="w-full max-w-md p-8 text-center bg-white rounded-xl shadow-lg border">
        <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          دكان مصمم - إضافة المتصفح
        </h1>
        
        <p className="text-gray-600 mb-6">
          سجل الدخول لاستخدام إضافة المتصفح وحفظ التصاميم من المواقع المدعومة
        </p>

        <div className="space-y-4">
          <button 
            onClick={handleLogin}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-4 rounded-lg transition duration-200"
          >
            تسجيل الدخول
          </button>
          
          <p className="text-sm text-gray-500">
            ستحتاج إلى حساب في دكان مصمم لاستخدام الإضافة
          </p>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">
            المواقع المدعومة:
          </h3>
          <div className="text-xs text-gray-500 space-y-1">
            <div>Shutterstock • Adobe Stock • iStock</div>
            <div>Freepik • Vecteezy • Depositphotos</div>
            <div>Envato Elements • وأكثر من 15 موقع آخر</div>
          </div>
        </div>
      </div>
    </div>
  );
}
