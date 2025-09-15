'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

export default function TestDownloadsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) router.push('/login');
  }, [session, status, router]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-accent-900 dark:text-gray-100">
              تحميل الملفات الأصلية
            </h1>
            <p className="mt-1 text-accent-600 dark:text-gray-400">
              أدخل روابط الملفات المراد تحميلها من المواقع المدعومة
            </p>
          </div>
        </div>
        
        <div className="rounded-xl border border-accent-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <p className="text-center text-gray-500">صفحة تحت التطوير...</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
