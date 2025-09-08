'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminRootPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to modern admin login with 2FA support
    router.push('/admin/login-sys?redirectTo=/sys-adm-x7k9m2p3q8z5/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">جاري التوجيه إلى لوحة الإدارة...</p>
      </div>
    </div>
  );
}
