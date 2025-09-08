'use client';

import { useState } from 'react';
import { debugAdminToken, getAdminToken, isAdminTokenValid, adminFetchJSON } from '@/lib/adminAuth';

export default function AdminDebug() {
  const [testResult, setTestResult] = useState<string>('');
  const [isVisible, setIsVisible] = useState(false);

  const testApiCall = async () => {
    try {
      setTestResult('Testing API call...');
      const data = await adminFetchJSON('/api/admin/system/stats');
      setTestResult('✅ API call successful! ' + JSON.stringify(data, null, 2));
    } catch (error) {
      setTestResult('❌ API call failed: ' + (error as Error).message);
    }
  };

  const testRawFetch = async () => {
    try {
      setTestResult('Testing raw fetch...');
      const token = getAdminToken();
      
      const response = await fetch('/api/admin/system/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setTestResult('✅ Raw fetch successful! ' + JSON.stringify(data, null, 2));
      } else {
        setTestResult(`❌ Raw fetch failed: ${response.status} ${response.statusText} - ${JSON.stringify(data)}`);
      }
    } catch (error) {
      setTestResult('❌ Raw fetch error: ' + (error as Error).message);
    }
  };

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
      >
        🐛 Debug
      </button>
      
      {isVisible && (
        <div className="absolute bottom-12 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4 w-96 max-h-96 overflow-y-auto">
          <h3 className="text-lg font-semibold mb-3">Admin Debug Panel</h3>
          
          <div className="space-y-2">
            <button
              onClick={debugAdminToken}
              className="w-full text-left bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 px-3 py-2 rounded text-sm transition-colors"
            >
              📋 Debug Token Info
            </button>
            
            <button
              onClick={testApiCall}
              className="w-full text-left bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/30 px-3 py-2 rounded text-sm transition-colors"
            >
              🧪 Test API Call (adminFetch)
            </button>
            
            <button
              onClick={testRawFetch}
              className="w-full text-left bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/30 px-3 py-2 rounded text-sm transition-colors"
            >
              🔧 Test Raw Fetch
            </button>
            
            <div className="pt-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Token exists: <span className={getAdminToken() ? 'text-green-600' : 'text-red-600'}>
                  {getAdminToken() ? '✅ Yes' : '❌ No'}
                </span>
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Token valid: <span className={isAdminTokenValid() ? 'text-green-600' : 'text-red-600'}>
                  {isAdminTokenValid() ? '✅ Valid' : '❌ Invalid'}
                </span>
              </p>
            </div>
            
            {testResult && (
              <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700 rounded text-xs">
                <pre className="whitespace-pre-wrap">{testResult}</pre>
              </div>
            )}
          </div>
          
          <button
            onClick={() => setIsVisible(false)}
            className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-lg"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
