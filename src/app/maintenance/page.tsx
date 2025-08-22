'use client';

import { useState, useEffect } from 'react';
import { Wrench, Clock, RefreshCw, AlertTriangle, Home } from 'lucide-react';
import Link from 'next/link';

interface MaintenanceStatus {
  enabled: boolean;
  enabledAt?: string;
  enabledBy?: string;
  reason?: string;
  estimatedDuration?: string;
}

export default function MaintenancePage() {
  const [maintenanceData, setMaintenanceData] = useState<MaintenanceStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMaintenanceStatus();
    // Check status every 30 seconds
    const interval = setInterval(fetchMaintenanceStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchMaintenanceStatus = async () => {
    try {
      const response = await fetch('/api/maintenance/status');
      if (response.ok) {
        const data = await response.json();
        setMaintenanceData(data);
        
        // If maintenance is disabled, redirect to home
        if (!data.enabled) {
          window.location.href = '/';
        }
      }
    } catch (error) {
      console.error('Error fetching maintenance status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-4" />
          <p className="text-gray-600">جاري التحقق من حالة الصيانة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          {/* Icon */}
          <div className="mb-6">
            <div className="bg-yellow-100 rounded-full p-4 w-20 h-20 mx-auto flex items-center justify-center">
              <Wrench className="w-10 h-10 text-yellow-600" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            الموقع قيد الصيانة
          </h1>

          {/* Description */}
          <p className="text-gray-600 mb-6">
            نعتذر عن الإزعاج. نقوم حالياً بأعمال صيانة لتحسين الموقع وتقديم خدمة أفضل لك.
          </p>

          {/* Maintenance Details */}
          {maintenanceData && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm">
              {maintenanceData.reason && (
                <div className="flex items-center mb-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-500 ml-2" />
                  <span className="font-medium">السبب:</span>
                  <span className="mr-2 text-gray-600">{maintenanceData.reason}</span>
                </div>
              )}
              
              {maintenanceData.enabledAt && (
                <div className="flex items-center mb-2">
                  <Clock className="w-4 h-4 text-blue-500 ml-2" />
                  <span className="font-medium">بدأت الصيانة:</span>
                  <span className="mr-2 text-gray-600">
                    {new Date(maintenanceData.enabledAt).toLocaleString('ar-SA')}
                  </span>
                </div>
              )}

              {maintenanceData.estimatedDuration && (
                <div className="flex items-center">
                  <Clock className="w-4 h-4 text-green-500 ml-2" />
                  <span className="font-medium">المدة المتوقعة:</span>
                  <span className="mr-2 text-gray-600">{maintenanceData.estimatedDuration}</span>
                </div>
              )}
            </div>
          )}

          {/* Status Check */}
          <div className="flex flex-col items-center space-y-4">
            <button
              onClick={fetchMaintenanceStatus}
              className="flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4 ml-2" />
              تحديث الحالة
            </button>

            <p className="text-xs text-gray-500">
              سيتم تحديث الصفحة تلقائياً كل 30 ثانية
            </p>
          </div>

          {/* Admin Access */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <Link
              href="/admin/login"
              className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
            >
              <Home className="w-4 h-4 ml-1" />
              دخول الإداريين
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-gray-400 text-sm">
            شكراً لصبرك، سنعود قريباً بخدمة محسّنة
          </p>
        </div>
      </div>
    </div>
  );
}
