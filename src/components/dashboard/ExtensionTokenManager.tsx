'use client';

import { useState, useEffect } from 'react';
import { Copy, Trash2, Plus, Chrome, Shield, Calendar, Clock } from 'lucide-react';

interface ExtensionToken {
  id: string;
  name: string;
  token: string; // Will be masked from API
  createdAt: string;
  expiresAt: string;
  lastUsed?: string;
}

export default function ExtensionTokenManager() {
  const [tokens, setTokens] = useState<ExtensionToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTokenName, setNewTokenName] = useState('');
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  useEffect(() => {
    loadTokens();
  }, []);

  const loadTokens = async () => {
    try {
      const response = await fetch('/api/browser-extension/tokens');
      const data = await response.json();
      
      if (data.success) {
        setTokens(data.tokens);
      } else {
        showMessage('error', 'فشل في تحميل الرموز');
      }
    } catch (error) {
      showMessage('error', 'خطأ في تحميل الرموز');
    } finally {
      setLoading(false);
    }
  };

  const generateToken = async () => {
    if (!newTokenName.trim()) {
      showMessage('error', 'يرجى إدخال اسم للرمز');
      return;
    }

    setGenerating(true);
    
    try {
      const response = await fetch('/api/browser-extension/tokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newTokenName
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Show the full token only once for copying
        showMessage('success', 'تم إنشاء الرمز بنجاح! احرص على نسخه الآن، لن تتمكن من رؤيته مرة أخرى.');
        
        // Add the new token to the list (will be masked in next load)
        setTokens(prev => [data.token, ...prev]);
        setNewTokenName('');
        setShowCreateForm(false);
        
        // Show full token in a modal for copying
        showTokenModal(data.token);
      } else {
        showMessage('error', data.error || 'فشل في إنشاء الرمز');
      }
    } catch (error) {
      showMessage('error', 'خطأ في إنشاء الرمز');
    } finally {
      setGenerating(false);
    }
  };

  const revokeToken = async (tokenId: string) => {
    if (!confirm('هل أنت متأكد من إلغاء هذا الرمز؟ سيتوقف عمل الإضافة التي تستخدمه.')) {
      return;
    }

    try {
      const response = await fetch('/api/browser-extension/tokens', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tokenId
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setTokens(prev => prev.filter(token => token.id !== tokenId));
        showMessage('success', 'تم إلغاء الرمز بنجاح');
      } else {
        showMessage('error', data.error || 'فشل في إلغاء الرمز');
      }
    } catch (error) {
      showMessage('error', 'خطأ في إلغاء الرمز');
    }
  };

  const showTokenModal = (token: ExtensionToken) => {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    
    // Detect dark mode from document class
    const isDarkMode = document.documentElement.classList.contains('dark');
    
    modal.innerHTML = `
      <div class="${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white'} rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'} mb-4">رمز الإضافة الجديد</h3>
        <p class="text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-4">احرص على نسخ هذا الرمز الآن. لن تتمكن من رؤيته مرة أخرى لأغراض الأمان:</p>
        <div class="${isDarkMode ? 'bg-gray-700 text-gray-200 border-gray-600' : 'bg-gray-100 text-gray-900'} p-3 rounded border font-mono text-sm break-all mb-4">${token.token}</div>
        <div class="flex space-x-3 space-x-reverse">
          <button 
            onclick="navigator.clipboard.writeText('${token.token}').then(() => alert('تم نسخ الرمز')); this.closest('.fixed').remove()"
            class="flex-1 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded transition-colors"
          >
            📋 نسخ الرمز
          </button>
          <button 
            onclick="this.closest('.fixed').remove()"
            class="flex-1 ${isDarkMode ? 'bg-gray-600 hover:bg-gray-500 text-gray-200' : 'bg-gray-300 hover:bg-gray-400 text-gray-700'} px-4 py-2 rounded transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatRelativeTime = (dateString: string | null) => {
    if (!dateString) return 'لم يستخدم بعد';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'اليوم';
    if (diffDays === 1) return 'أمس';
    if (diffDays < 7) return `قبل ${diffDays} أيام`;
    if (diffDays < 30) return `قبل ${Math.floor(diffDays / 7)} أسابيع`;
    return `قبل ${Math.floor(diffDays / 30)} أشهر`;
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
              <Chrome className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">رموز إضافة المتصفح</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">إدارة الرموز لاستخدام إضافة المتصفح</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-primary-600 hover:bg-primary-700 dark:bg-primary-600 dark:hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 space-x-reverse transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>إنشاء رمز جديد</span>
          </button>
        </div>
        
        {message && (
          <div className={`mt-4 p-3 rounded-lg ${
            message.type === 'success' 
              ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' 
              : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
          }`}>
            {message.text}
          </div>
        )}
      </div>

      {/* Create Token Form */}
      {showCreateForm && (
        <div className="p-6 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4">إنشاء رمز جديد</h3>
          <div className="flex space-x-3 space-x-reverse">
            <input
              type="text"
              value={newTokenName}
              onChange={(e) => setNewTokenName(e.target.value)}
              placeholder="اسم الرمز (مثل: جهاز المكتب، جهاز الشخصي)"
              className="flex-1 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
            />
            <button
              onClick={generateToken}
              disabled={generating}
              className="bg-primary-600 hover:bg-primary-700 dark:bg-primary-600 dark:hover:bg-primary-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              {generating ? 'جاري الإنشاء...' : 'إنشاء'}
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className="bg-gray-300 hover:bg-gray-400 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 px-4 py-2 rounded-lg transition-colors"
            >
              إلغاء
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            💡 اختر اسماً وصفياً مثل "جهاز المكتب" أو "المتصفح الشخصي" لسهولة التعرف على الرمز
          </p>
        </div>
      )}

      <div className="p-6">
        {tokens.length === 0 ? (
          <div className="text-center py-8">
            <Chrome className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">لا توجد رموز</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              قم بإنشاء رمز لاستخدام إضافة المتصفح وإضافة الصور بسهولة من المواقع المدعومة
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-primary-600 hover:bg-primary-700 dark:bg-primary-600 dark:hover:bg-primary-700 text-white px-4 py-2 rounded-lg inline-flex items-center space-x-2 space-x-reverse transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>إنشاء أول رمز</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {tokens.map((token) => (
              <div key={token.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 space-x-reverse mb-2">
                      <h3 className="font-medium text-gray-900 dark:text-white">{token.name}</h3>
                      <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs px-2 py-1 rounded-full">
                        نشط
                      </span>
                    </div>
                    
                    <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Shield className="w-4 h-4" />
                        <span>الرمز: {token.token}</span>
                      </div>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Calendar className="w-4 h-4" />
                        <span>تم الإنشاء: {formatDate(token.createdAt)}</span>
                      </div>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Clock className="w-4 h-4" />
                        <span>آخر استخدام: {formatRelativeTime(token.lastUsed || null)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <button
                      onClick={() => {
                        // Since token is masked, show info instead
                        alert('الرمز محجوب لأغراض الأمان. إذا فقدت الرمز، قم بإنشاء رمز جديد.');
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                      title="نسخ الرمز"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => revokeToken(token.id)}
                      className="text-red-400 hover:text-red-600 dark:text-red-500 dark:hover:text-red-400 transition-colors"
                      title="حذف الرمز"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 dark:text-blue-300 mb-2">كيفية استخدام إضافة المتصفح:</h4>
          <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
            <li>قم بتنزيل وتثبيت إضافة دكان مصمم للمتصفح</li>
            <li>انسخ الرمز من هنا والصقه في الإضافة</li>
            <li>ابدأ بحفظ الصور والتصاميم من المواقع المدعومة!</li>
          </ol>
          <div className="mt-3 pt-3 border-t border-blue-200 dark:border-blue-700">
            <p className="text-xs text-blue-600 dark:text-blue-300">
              <strong>المواقع المدعومة:</strong> Shutterstock, Adobe Stock, iStock, Freepik, Vecteezy, Depositphotos وأكثر من 15 موقع آخر
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
