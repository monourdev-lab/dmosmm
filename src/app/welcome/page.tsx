'use client';

import { useEffect } from 'react';

export default function WelcomePage() {
  useEffect(() => {
    // Set a custom user agent header and redirect
    const bypassNgrok = async () => {
      try {
        // Create a form that submits with custom headers
        const form = document.createElement('form');
        form.method = 'GET';
        form.action = '/dashboard';
        form.style.display = 'none';
        
        // Add hidden input for ngrok bypass
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'ngrok-skip-browser-warning';
        input.value = 'true';
        form.appendChild(input);
        
        document.body.appendChild(form);
        
        // Delay to ensure page loads, then redirect
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 2000);
        
      } catch (error) {
        // Fallback redirect
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 3000);
      }
    };
    
    bypassNgrok();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center max-w-md mx-auto p-8">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-6"></div>
        
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          مرحباً بك في دكان مصمم
        </h1>
        
        <p className="text-gray-600 mb-6">
          جاري تحميل منصة تحميل الملفات التصميمية...
        </p>
        
        <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
        </div>
        
        <p className="text-sm text-gray-500 mt-6">
          إذا لم يتم التحميل تلقائياً، 
          <a href="/dashboard" className="text-blue-500 hover:underline ml-1">
            انقر هنا
          </a>
        </p>
      </div>
    </div>
  );
}
