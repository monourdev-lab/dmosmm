'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';

export default function AuthStatus() {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return (
      <div className="flex items-center space-x-2 space-x-reverse">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
        <span className="text-sm text-accent-600 dark:text-gray-400">جاري التحميل...</span>
      </div>
    );
  }

  if (session) {
    return (
      <div className="flex items-center space-x-4 space-x-reverse">
        <div className="text-sm">
          <p className="text-accent-900 dark:text-gray-100 font-medium">
            مرحباً، {session.user?.name || session.user?.email}
          </p>
        </div>
        <Link
          href="/dashboard"
          className="text-sm bg-primary-500 hover:bg-primary-600 text-white px-3 py-1 rounded-lg transition-colors"
        >
          لوحة التحكم
        </Link>
        <button
          onClick={() => signOut()}
          className="text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg transition-colors"
        >
          تسجيل الخروج
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 space-x-reverse">
      <Link
        href="/login"
        className="text-sm bg-primary-500 hover:bg-primary-600 text-white px-3 py-1 rounded-lg transition-colors"
      >
        تسجيل الدخول
      </Link>
      <Link
        href="/signup"
        className="text-sm border border-primary-500 text-primary-500 hover:bg-primary-50 dark:border-primary-400 dark:text-primary-400 dark:hover:bg-primary-900/20 px-3 py-1 rounded-lg transition-colors"
      >
        إنشاء حساب
      </Link>
    </div>
  );
}
