'use client';

import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  Timer,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Settings,
  TrendingUp,
  Clock,
  Zap,
  Shield,
  Target,
  BarChart3
} from 'lucide-react';

export interface RetrySettings {
  enabled: boolean;
  strategy: 'exponential' | 'linear' | 'fixed' | 'smart';
  maxRetries: number;
  baseDelay: number; // seconds
  maxDelay: number; // seconds
  backoffMultiplier: number;
  jitterEnabled: boolean;
  circuitBreaker: {
    enabled: boolean;
    failureThreshold: number;
    timeoutMs: number;
    resetTimeoutMs: number;
  };
  adaptiveRetry: {
    enabled: boolean;
    learningRate: number;
    successThreshold: number;
  };
  retryConditions: {
    networkErrors: boolean;
    serverErrors: boolean;
    timeoutErrors: boolean;
    rateLimitErrors: boolean;
    authErrors: boolean;
  };
}

export interface RetryAttempt {
  attemptNumber: number;
  timestamp: Date;
  error: string;
  nextRetryIn: number;
  delayUsed: number;
  success: boolean;
}

export interface RetryStats {
  totalAttempts: number;
  successfulRetries: number;
  failedRetries: number;
  avgRetryTime: number;
  successRate: number;
  mostCommonErrors: Array<{
    error: string;
    count: number;
    percentage: number;
  }>;
}

interface AutoRetryManagerProps {
  queueId: string;
  settings: RetrySettings;
  stats: RetryStats;
  recentAttempts: RetryAttempt[];
  onSettingsChange: (settings: RetrySettings) => void;
  onForceRetry: (itemId: string) => void;
  onResetCircuitBreaker: () => void;
  className?: string;
}

export default function AutoRetryManager({
  queueId,
  settings,
  stats,
  recentAttempts,
  onSettingsChange,
  onForceRetry,
  onResetCircuitBreaker,
  className = ''
}: AutoRetryManagerProps) {
  const [localSettings, setLocalSettings] = useState<RetrySettings>(settings);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [simulateStrategy, setSimulateStrategy] = useState(false);

  // Calculate retry delays for different strategies
  const calculateRetryDelays = (strategy: RetrySettings['strategy'], maxRetries: number) => {
    const delays: number[] = [];
    
    for (let i = 0; i < maxRetries; i++) {
      let delay: number;
      
      switch (strategy) {
        case 'exponential':
          delay = Math.min(
            localSettings.baseDelay * Math.pow(localSettings.backoffMultiplier, i),
            localSettings.maxDelay
          );
          break;
        case 'linear':
          delay = Math.min(
            localSettings.baseDelay + (i * localSettings.baseDelay),
            localSettings.maxDelay
          );
          break;
        case 'fixed':
          delay = localSettings.baseDelay;
          break;
        case 'smart':
          // Smart strategy adapts based on error type and historical success
          const baseDelay = localSettings.baseDelay;
          const adaptiveFactor = 1 + (i * 0.5) + (1 - stats.successRate);
          delay = Math.min(baseDelay * adaptiveFactor, localSettings.maxDelay);
          break;
        default:
          delay = localSettings.baseDelay;
      }
      
      // Add jitter if enabled
      if (localSettings.jitterEnabled) {
        const jitter = delay * 0.1 * Math.random();
        delay += jitter;
      }
      
      delays.push(Math.round(delay));
    }
    
    return delays;
  };

  const getStrategyDescription = (strategy: RetrySettings['strategy']) => {
    switch (strategy) {
      case 'exponential':
        return 'تضاعف وقت الانتظار مع كل محاولة (1s → 2s → 4s → 8s)';
      case 'linear':
        return 'زيادة خطية لوقت الانتظار (1s → 2s → 3s → 4s)';
      case 'fixed':
        return 'وقت انتظار ثابت بين المحاولات';
      case 'smart':
        return 'استراتيجية ذكية تتكيف مع نوع الخطأ ومعدل النجاح';
      default:
        return '';
    }
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}ث`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}د ${remainingSeconds}ث`;
  };

  const getErrorTypeColor = (error: string) => {
    if (error.includes('network')) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (error.includes('timeout')) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (error.includes('server')) return 'text-red-600 bg-red-50 border-red-200';
    if (error.includes('auth')) return 'text-purple-600 bg-purple-50 border-purple-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <RefreshCw className="h-6 w-6 text-primary-500" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">إدارة إعادة المحاولة</h2>
          {localSettings.enabled && (
            <span className="px-2 py-1 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">
              مفعل
            </span>
          )}
        </div>
        
        <button
          onClick={() => onSettingsChange(localSettings)}
          className="inline-flex items-center space-x-2 space-x-reverse bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Settings size={16} />
          <span>حفظ الإعدادات</span>
        </button>
      </div>

      {/* Retry Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">إجمالي المحاولات</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalAttempts}</p>
            </div>
            <BarChart3 className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="rounded-lg border border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600 dark:text-green-400">نجحت</p>
              <p className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.successfulRetries}</p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="rounded-lg border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-600 dark:text-red-400">فشلت</p>
              <p className="text-2xl font-bold text-red-900 dark:text-red-100">{stats.failedRetries}</p>
            </div>
            <XCircle className="h-8 w-8 text-red-500" />
          </div>
        </div>

        <div className="rounded-lg border border-purple-200 dark:border-purple-700 bg-purple-50 dark:bg-purple-900/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-600 dark:text-purple-400">معدل النجاح</p>
              <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                {Math.round(stats.successRate * 100)}%
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Retry Strategy Selection */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">استراتيجية إعادة المحاولة</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {(['exponential', 'linear', 'fixed', 'smart'] as const).map((strategy) => (
            <label
              key={strategy}
              className={`flex items-start space-x-3 space-x-reverse p-3 rounded-lg border-2 cursor-pointer transition-all ${
                localSettings.strategy === strategy
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
              }`}
            >
              <input
                type="radio"
                name="retryStrategy"
                value={strategy}
                checked={localSettings.strategy === strategy}
                onChange={(e) => setLocalSettings(prev => ({ ...prev, strategy: e.target.value as any }))}
                className="mt-1 text-primary-600 focus:ring-primary-500"
              />
              <div className="flex-1">
                <div className="font-medium text-gray-900 dark:text-gray-100 capitalize">
                  {strategy === 'exponential' ? 'تصاعدي' :
                   strategy === 'linear' ? 'خطي' :
                   strategy === 'fixed' ? 'ثابت' :
                   'ذكي'}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {getStrategyDescription(strategy)}
                </p>
                
                {/* Strategy Preview */}
                <div className="mt-2 flex items-center space-x-1 space-x-reverse text-xs">
                  <span className="text-gray-500">مثال:</span>
                  {calculateRetryDelays(strategy, 4).slice(0, 4).map((delay, index) => (
                    <span key={index} className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">
                      {formatTime(delay)}
                    </span>
                  ))}
                </div>
              </div>
            </label>
          ))}
        </div>

        {/* Strategy Simulation */}
        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-900 dark:text-gray-100">محاكاة الاستراتيجية</h4>
            <button
              onClick={() => setSimulateStrategy(!simulateStrategy)}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              {simulateStrategy ? 'إخفاء' : 'إظهار'}
            </button>
          </div>
          
          {simulateStrategy && (
            <div className="space-y-2">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                أوقات إعادة المحاولة المتوقعة:
              </div>
              <div className="flex flex-wrap gap-2">
                {calculateRetryDelays(localSettings.strategy, localSettings.maxRetries).map((delay, index) => (
                  <div
                    key={index}
                    className="flex items-center space-x-1 space-x-reverse px-2 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded text-xs"
                  >
                    <span className="text-gray-500">#{index + 1}:</span>
                    <span className="font-medium">{formatTime(delay)}</span>
                  </div>
                ))}
              </div>
              
              <div className="text-xs text-gray-500 mt-2">
                إجمالي الوقت المتوقع: {formatTime(
                  calculateRetryDelays(localSettings.strategy, localSettings.maxRetries)
                    .reduce((sum, delay) => sum + delay, 0)
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Basic Retry Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <label className="flex items-center space-x-2 space-x-reverse mb-3">
            <input
              type="checkbox"
              checked={localSettings.enabled}
              onChange={(e) => setLocalSettings(prev => ({ ...prev, enabled: e.target.checked }))}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="font-medium text-gray-900 dark:text-gray-100">
              تفعيل إعادة المحاولة التلقائية
            </span>
          </label>
          
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                عدد المحاولات القصوى
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={localSettings.maxRetries}
                onChange={(e) => setLocalSettings(prev => ({ 
                  ...prev, 
                  maxRetries: parseInt(e.target.value) || 3 
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                التأخير الأساسي (ثواني)
              </label>
              <input
                type="number"
                min="1"
                max="300"
                value={localSettings.baseDelay}
                onChange={(e) => setLocalSettings(prev => ({ 
                  ...prev, 
                  baseDelay: parseInt(e.target.value) || 1 
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center space-x-1 space-x-reverse">
            <Shield className="h-4 w-4 text-blue-500" />
            <span>قاطع الدائرة</span>
          </h4>
          
          <div className="space-y-3">
            <label className="flex items-center space-x-2 space-x-reverse">
              <input
                type="checkbox"
                checked={localSettings.circuitBreaker.enabled}
                onChange={(e) => setLocalSettings(prev => ({
                  ...prev,
                  circuitBreaker: { ...prev.circuitBreaker, enabled: e.target.checked }
                }))}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm">تفعيل قاطع الدائرة</span>
            </label>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                حد الفشل
              </label>
              <input
                type="number"
                min="3"
                max="20"
                value={localSettings.circuitBreaker.failureThreshold}
                onChange={(e) => setLocalSettings(prev => ({
                  ...prev,
                  circuitBreaker: { 
                    ...prev.circuitBreaker, 
                    failureThreshold: parseInt(e.target.value) || 5 
                  }
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                مهلة إعادة التعيين (دقائق)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={Math.round(localSettings.circuitBreaker.resetTimeoutMs / 60000)}
                onChange={(e) => setLocalSettings(prev => ({
                  ...prev,
                  circuitBreaker: { 
                    ...prev.circuitBreaker, 
                    resetTimeoutMs: (parseInt(e.target.value) || 5) * 60000 
                  }
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center space-x-1 space-x-reverse">
            <Target className="h-4 w-4 text-purple-500" />
            <span>إعادة محاولة ذكية</span>
          </h4>
          
          <div className="space-y-3">
            <label className="flex items-center space-x-2 space-x-reverse">
              <input
                type="checkbox"
                checked={localSettings.adaptiveRetry.enabled}
                onChange={(e) => setLocalSettings(prev => ({
                  ...prev,
                  adaptiveRetry: { ...prev.adaptiveRetry, enabled: e.target.checked }
                }))}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm">تكيف ذكي</span>
            </label>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                معدل التعلم
              </label>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.1"
                value={localSettings.adaptiveRetry.learningRate}
                onChange={(e) => setLocalSettings(prev => ({
                  ...prev,
                  adaptiveRetry: { 
                    ...prev.adaptiveRetry, 
                    learningRate: parseFloat(e.target.value) 
                  }
                }))}
                className="w-full"
              />
              <div className="text-xs text-gray-500 mt-1">
                {localSettings.adaptiveRetry.learningRate} (البطء ← السرعة)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">إعدادات متقدمة</h3>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            {showAdvanced ? 'إخفاء' : 'إظهار'}
          </button>
        </div>

        {showAdvanced && (
          <div className="space-y-4">
            {/* Advanced Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  أقصى تأخير (ثواني)
                </label>
                <input
                  type="number"
                  min="10"
                  max="3600"
                  value={localSettings.maxDelay}
                  onChange={(e) => setLocalSettings(prev => ({ 
                    ...prev, 
                    maxDelay: parseInt(e.target.value) || 300 
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  مضاعف التصاعد
                </label>
                <input
                  type="number"
                  min="1.1"
                  max="5"
                  step="0.1"
                  value={localSettings.backoffMultiplier}
                  onChange={(e) => setLocalSettings(prev => ({ 
                    ...prev, 
                    backoffMultiplier: parseFloat(e.target.value) || 2 
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
                />
              </div>

              <div className="flex items-center">
                <label className="flex items-center space-x-2 space-x-reverse">
                  <input
                    type="checkbox"
                    checked={localSettings.jitterEnabled}
                    onChange={(e) => setLocalSettings(prev => ({ ...prev, jitterEnabled: e.target.checked }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      تشويش الوقت
                    </span>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      إضافة عشوائية لتجنب التحميل المتزامن
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Retry Conditions */}
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">شروط إعادة المحاولة</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.entries(localSettings.retryConditions).map(([condition, enabled]) => (
                  <label key={condition} className="flex items-center space-x-2 space-x-reverse">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => setLocalSettings(prev => ({
                        ...prev,
                        retryConditions: {
                          ...prev.retryConditions,
                          [condition]: e.target.checked
                        }
                      }))}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {condition === 'networkErrors' ? 'أخطاء الشبكة' :
                       condition === 'serverErrors' ? 'أخطاء الخادم' :
                       condition === 'timeoutErrors' ? 'انتهاء المهلة' :
                       condition === 'rateLimitErrors' ? 'تجاوز الحد' :
                       condition === 'authErrors' ? 'أخطاء التوثيق' :
                       condition}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Retry Attempts */}
      {recentAttempts.length > 0 && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">محاولات حديثة</h3>
          
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {recentAttempts.slice(0, 10).map((attempt, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  attempt.success
                    ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
                    : 'border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20'
                }`}
              >
                <div className="flex items-center space-x-3 space-x-reverse">
                  {attempt.success ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      المحاولة #{attempt.attemptNumber}
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {attempt.timestamp.toLocaleTimeString('ar')}
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className={`text-sm font-medium ${
                    attempt.success ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
                  }`}>
                    {attempt.success ? 'نجحت' : 'فشلت'}
                  </div>
                  {!attempt.success && attempt.nextRetryIn > 0 && (
                    <div className="text-xs text-gray-500">
                      المحاولة التالية في {formatTime(attempt.nextRetryIn)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Analysis */}
      {stats.mostCommonErrors.length > 0 && (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">تحليل الأخطاء الشائعة</h3>
          
          <div className="space-y-3">
            {stats.mostCommonErrors.slice(0, 5).map((errorStat, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-2 space-x-reverse flex-1">
                  <div className={`px-2 py-1 rounded text-xs border ${getErrorTypeColor(errorStat.error)}`}>
                    {errorStat.error}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {errorStat.count} حالة
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 space-x-reverse">
                  <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-red-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${errorStat.percentage}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100 w-12 text-right">
                    {errorStat.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="text-sm">
            <div className="font-medium text-gray-900 dark:text-gray-100">
              الاستراتيجية الحالية: {
                localSettings.strategy === 'exponential' ? 'تصاعدي' :
                localSettings.strategy === 'linear' ? 'خطي' :
                localSettings.strategy === 'fixed' ? 'ثابت' :
                'ذكي'
              }
            </div>
            <div className="text-gray-600 dark:text-gray-400">
              {localSettings.maxRetries} محاولات قصوى • {formatTime(localSettings.baseDelay)} تأخير أساسي
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 space-x-reverse">
          <button
            onClick={onResetCircuitBreaker}
            className="inline-flex items-center space-x-1 space-x-reverse bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-lg text-sm transition-colors"
          >
            <Shield size={14} />
            <span>إعادة تعيين القاطع</span>
          </button>
          
          <button
            onClick={() => onSettingsChange(localSettings)}
            className="inline-flex items-center space-x-2 space-x-reverse bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Settings size={16} />
            <span>تطبيق الإعدادات</span>
          </button>
        </div>
      </div>

      {/* Retry Tips */}
      <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-4">
        <div className="flex items-start space-x-2 space-x-reverse">
          <AlertTriangle className="h-5 w-5 text-blue-500 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">نصائح لإعادة المحاولة</h4>
            <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
              <li>• <strong>تصاعدي:</strong> الأفضل لأخطاء الشبكة والخادم المؤقتة</li>
              <li>• <strong>خطي:</strong> مناسب للأخطاء المتوقعة مع أحمال ثابتة</li>
              <li>• <strong>ثابت:</strong> للأخطاء البسيطة مع استجابة سريعة للخادم</li>
              <li>• <strong>ذكي:</strong> يتكيف تلقائياً مع أنواع الأخطاء المختلفة</li>
              <li>• قاطع الدائرة يمنع إهدار الموارد عند فشل مستمر</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
