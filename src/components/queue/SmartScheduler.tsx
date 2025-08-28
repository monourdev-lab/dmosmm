'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Zap,
  TrendingDown,
  Settings,
  AlertCircle,
  ChevronDown,
  Target
} from 'lucide-react';

interface SmartSchedulerProps {
  queueItems: Array<{
    id: string;
    priority: 'high' | 'medium' | 'low';
    estimatedTime: number;
    source: string;
  }>;
  onSchedule: (mode: SchedulingMode, settings: ScheduleSettings) => void;
  currentLoad: {
    active: number;
    pending: number;
    failed: number;
  };
  className?: string;
}

type SchedulingMode = 'immediate' | 'optimal' | 'custom';

interface ScheduleSettings {
  mode: SchedulingMode;
  startTime?: Date;
  maxConcurrent: number;
  priorityOrder: boolean;
  bandwidth: {
    maxConcurrentDuringPeak: number;
    maxConcurrentDuringOffPeak: number;
    preferLowUsage: boolean;
  };
  peakHours: { start: string; end: string };
  maxDelayHours: number;
  weekendScheduling: boolean;
  holidayScheduling: boolean;
  timezone: string;
}

const defaultSettings: ScheduleSettings = {
  mode: 'optimal',
  maxConcurrent: 3,
  priorityOrder: true,
  bandwidth: {
    maxConcurrentDuringPeak: 2,
    maxConcurrentDuringOffPeak: 5,
    preferLowUsage: true
  },
  peakHours: { start: '09:00', end: '18:00' },
  maxDelayHours: 24,
  weekendScheduling: false,
  holidayScheduling: false,
  timezone: 'Asia/Riyadh'
};

export default function SmartScheduler({ 
  queueItems, 
  onSchedule, 
  currentLoad, 
  className = '' 
}: SmartSchedulerProps) {
  const [schedulingMode, setSchedulingMode] = useState<SchedulingMode>('optimal');
  const [localSettings, setLocalSettings] = useState<ScheduleSettings>(defaultSettings);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    setSelectedDate(tomorrow.toISOString().split('T')[0]);
    setSelectedTime('09:00');
  }, []);

  const timezones = [
    { value: 'Asia/Riyadh', label: 'الرياض (UTC+3)' },
    { value: 'Asia/Dubai', label: 'دبي (UTC+4)' },
    { value: 'Asia/Kuwait', label: 'الكويت (UTC+3)' },
    { value: 'Europe/London', label: 'لندن (UTC+0)' },
    { value: 'America/New_York', label: 'نيويورك (UTC-5)' }
  ];

  const getNextOptimalTime = (): Date => {
    const now = new Date();
    const peakStart = parseInt(localSettings.peakHours.start.split(':')[0]);
    const peakEnd = parseInt(localSettings.peakHours.end.split(':')[0]);
    
    let optimalTime = new Date(now);
    
    if (now.getHours() >= peakEnd || now.getHours() < peakStart) {
      optimalTime.setHours(peakEnd + 1, 0, 0, 0);
    } else {
      optimalTime.setDate(optimalTime.getDate() + 1);
      optimalTime.setHours(peakEnd + 1, 0, 0, 0);
    }

    if (!localSettings.weekendScheduling) {
      while (optimalTime.getDay() === 5 || optimalTime.getDay() === 6) {
        optimalTime.setDate(optimalTime.getDate() + 1);
      }
    }

    return optimalTime;
  };

  const getCostSavings = (): number => {
    if (schedulingMode === 'immediate') return 0;
    
    const now = new Date();
    const isCurrentlyPeak = now.getHours() >= parseInt(localSettings.peakHours.start.split(':')[0]) && 
                           now.getHours() < parseInt(localSettings.peakHours.end.split(':')[0]);
    
    return isCurrentlyPeak ? 25 : 10;
  };

  const handleScheduleNow = () => {
    const settings: ScheduleSettings = {
      ...localSettings,
      mode: schedulingMode
    };

    if (schedulingMode === 'custom' && selectedDate && selectedTime) {
      const customDate = new Date(`${selectedDate}T${selectedTime}`);
      settings.startTime = customDate;
    } else if (schedulingMode === 'optimal') {
      settings.startTime = getNextOptimalTime();
    }

    onSchedule(schedulingMode, settings);
  };

  const totalEstimatedTime = queueItems.reduce((sum, item) => sum + item.estimatedTime, 0);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2">
            <Target className="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              الجدولة الذكية
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              تحسين أوقات التحميل لتوفير الموارد والتكاليف
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center space-x-2 space-x-reverse text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
        >
          <Settings size={16} />
          <span>الإعدادات المتقدمة</span>
          <ChevronDown 
            size={16} 
            className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} 
          />
        </button>
      </div>

      {/* Current Queue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {queueItems.length}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">عناصر في الطابور</div>
        </div>

        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {Math.ceil(totalEstimatedTime / 60)}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">دقيقة متوقعة</div>
        </div>

        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
            {currentLoad.active}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">قيد المعالجة</div>
        </div>

        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {getCostSavings()}%
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">توفير متوقع</div>
        </div>
      </div>

      {/* Scheduling Mode Selection */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          وضع الجدولة
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {[
            {
              mode: 'immediate' as SchedulingMode,
              icon: Zap,
              title: 'فوري',
              description: 'ابدأ التحميل الآن',
              color: 'blue'
            },
            {
              mode: 'optimal' as SchedulingMode,
              icon: TrendingDown,
              title: 'مثالي',
              description: 'جدولة تلقائية للوقت الأمثل',
              color: 'green'
            },
            {
              mode: 'custom' as SchedulingMode,
              icon: Calendar,
              title: 'مخصص',
              description: 'اختر التاريخ والوقت بنفسك',
              color: 'purple'
            }
          ].map((option) => {
            const IconComponent = option.icon;
            const isSelected = schedulingMode === option.mode;
            
            return (
              <div
                key={option.mode}
                className={`relative rounded-lg border-2 p-4 cursor-pointer transition-all ${
                  isSelected
                    ? `border-${option.color}-500 bg-${option.color}-50 dark:bg-${option.color}-900/20`
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                }`}
                onClick={() => setSchedulingMode(option.mode)}
              >
                <div className="flex items-center space-x-3 space-x-reverse">
                  <div className={`p-2 rounded-lg bg-${option.color}-100 dark:bg-${option.color}-900/30`}>
                    <IconComponent className={`h-5 w-5 text-${option.color}-500`} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">
                      {option.title}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {option.description}
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <div className={`absolute top-2 left-2 w-3 h-3 rounded-full bg-${option.color}-500`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Custom Scheduling Options */}
        {schedulingMode === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                التاريخ
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                الوقت
              </label>
              <input
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
              />
            </div>
          </div>
        )}

        {/* Basic Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              الحد الأقصى للتحميل المتزامن
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={localSettings.maxConcurrent}
              onChange={(e) => setLocalSettings(prev => ({ 
                ...prev, 
                maxConcurrent: parseInt(e.target.value) 
              }))}
              className="w-full"
            />
            <div className="text-sm text-gray-600 dark:text-gray-400 text-center">
              {localSettings.maxConcurrent} تحميل
            </div>
          </div>

          <div className="flex items-center">
            <label className="flex items-center space-x-3 space-x-reverse">
              <input
                type="checkbox"
                checked={localSettings.priorityOrder}
                onChange={(e) => setLocalSettings(prev => ({ 
                  ...prev, 
                  priorityOrder: e.target.checked 
                }))}
                className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  ترتيب الأولوية
                </span>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  تحميل العناصر عالية الأولوية أولاً
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Advanced Settings */}
        {showAdvanced && (
          <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-600">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  أقصى تأخير (ساعات)
                </label>
                <input
                  type="number"
                  min="1"
                  max="72"
                  value={localSettings.maxDelayHours}
                  onChange={(e) => setLocalSettings(prev => ({ 
                    ...prev, 
                    maxDelayHours: parseInt(e.target.value) || 24 
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  المنطقة الزمنية
                </label>
                <select
                  value={localSettings.timezone}
                  onChange={(e) => setLocalSettings(prev => ({ ...prev, timezone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
                >
                  {timezones.map(tz => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Weekend and Holiday Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex items-center space-x-3 space-x-reverse">
                <input
                  type="checkbox"
                  checked={localSettings.weekendScheduling}
                  onChange={(e) => setLocalSettings(prev => ({ ...prev, weekendScheduling: e.target.checked }))}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    جدولة نهاية الأسبوع
                  </span>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    السماح بالجدولة أيام الجمعة والسبت
                  </p>
                </div>
              </label>

              <label className="flex items-center space-x-3 space-x-reverse">
                <input
                  type="checkbox"
                  checked={localSettings.holidayScheduling}
                  onChange={(e) => setLocalSettings(prev => ({ ...prev, holidayScheduling: e.target.checked }))}
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    جدولة العطل
                  </span>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    السماح بالجدولة في العطل الرسمية
                  </p>
                </div>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Schedule Action */}
      <div className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className={`p-2 rounded-lg ${
            schedulingMode === 'immediate' ? 'bg-blue-100 dark:bg-blue-900/30' :
            schedulingMode === 'optimal' ? 'bg-green-100 dark:bg-green-900/30' :
            'bg-purple-100 dark:bg-purple-900/30'
          }`}>
            {schedulingMode === 'immediate' ? (
              <Zap className="h-5 w-5 text-blue-500" />
            ) : schedulingMode === 'optimal' ? (
              <TrendingDown className="h-5 w-5 text-green-500" />
            ) : (
              <Calendar className="h-5 w-5 text-purple-500" />
            )}
          </div>
          
          <div>
            <div className="font-medium text-gray-900 dark:text-gray-100">
              {schedulingMode === 'immediate' ? 'تحميل فوري' :
               schedulingMode === 'optimal' ? 'جدولة مثالية' :
               'جدولة مخصصة'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {schedulingMode === 'immediate' ? 'ابدأ الآن' :
               schedulingMode === 'optimal' ? `البدء في ${getNextOptimalTime().toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}` :
               `البدء في ${selectedDate} ${selectedTime}`}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 space-x-reverse">
          {schedulingMode !== 'immediate' && getCostSavings() > 0 && (
            <div className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm font-medium">
              وفر {getCostSavings()}%
            </div>
          )}
          
          <button
            onClick={handleScheduleNow}
            className="inline-flex items-center space-x-2 space-x-reverse bg-purple-500 hover:bg-purple-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            <Calendar size={16} />
            <span>
              {schedulingMode === 'immediate' ? 'ابدأ الآن' : 'جدولة'}
            </span>
          </button>
        </div>
      </div>

      {/* Scheduling Tips */}
      <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-4">
        <div className="flex items-start space-x-2 space-x-reverse">
          <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">نصائح للجدولة الذكية</h4>
            <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
              <li>• اختر الجدولة المثالية لتوفير حتى 25% من التكاليف</li>
              <li>• تجنب أوقات الذروة (9 صباحاً - 6 مساءً) للحصول على أداء أفضل</li>
              <li>• استخدم الجدولة المخصصة للتحكم الكامل في الأوقات</li>
              <li>• تفعيل ترتيب الأولوية يضمن تحميل المحتوى المهم أولاً</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
