'use client';

import React, { useState, useEffect } from 'react';
import { 
  Grid3X3, 
  List, 
  LayoutList,
  Columns,
  Table,
  Settings,
  Eye,
  EyeOff,
  ChevronDown,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';

export type ViewMode = 'grid' | 'list' | 'compact' | 'card' | 'table';
export type GridSize = 'small' | 'medium' | 'large' | 'xlarge';
export type SortOption = 'name' | 'date' | 'size' | 'type' | 'status' | 'priority';
export type SortDirection = 'asc' | 'desc';

interface ViewModeToggleProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  availableViews?: ViewMode[];
  gridSize?: GridSize;
  onGridSizeChange?: (size: GridSize) => void;
  showPreferences?: boolean;
  sortBy?: SortOption;
  sortDirection?: SortDirection;
  onSortChange?: (sortBy: SortOption, direction: SortDirection) => void;
  className?: string;
}

interface ViewConfig {
  mode: ViewMode;
  icon: React.ElementType;
  label: string;
  description: string;
  bestFor: string[];
}

const viewConfigs: Record<ViewMode, ViewConfig> = {
  grid: {
    mode: 'grid',
    icon: Grid3X3,
    label: 'شبكة',
    description: 'عرض العناصر في شكل شبكة مع صور مصغرة كبيرة',
    bestFor: ['الصور', 'المعاينات المرئية', 'التصفح السريع']
  },
  list: {
    mode: 'list',
    icon: List,
    label: 'قائمة',
    description: 'عرض العناصر في قائمة مع تفاصيل شاملة',
    bestFor: ['التفاصيل الكاملة', 'الفرز المتقدم', 'البيانات الوصفية']
  },
  compact: {
    mode: 'compact',
    icon: LayoutList,
    label: 'مضغوط',
    description: 'عرض مضغوط يعرض أكبر عدد من العناصر',
    bestFor: ['الكميات الكبيرة', 'النظرة العامة', 'توفير المساحة']
  },
  card: {
    mode: 'card',
    icon: Columns,
    label: 'بطاقات',
    description: 'عرض العناصر كبطاقات منظمة مع معلومات متوازنة',
    bestFor: ['التوازن', 'المعلومات المتوسطة', 'التصفح المريح']
  },
  table: {
    mode: 'table',
    icon: Table,
    label: 'جدول',
    description: 'عرض العناصر في جدول منظم مع أعمدة قابلة للفرز',
    bestFor: ['البيانات الجدولية', 'المقارنة', 'التحليل']
  }
};

const gridSizes: Record<GridSize, { label: string; cols: string; description: string }> = {
  small: { label: 'صغير', cols: 'grid-cols-6 xl:grid-cols-8', description: 'عناصر صغيرة - أكثر عدد' },
  medium: { label: 'متوسط', cols: 'grid-cols-4 xl:grid-cols-6', description: 'حجم متوازن' },
  large: { label: 'كبير', cols: 'grid-cols-3 xl:grid-cols-4', description: 'عناصر كبيرة - تفاصيل أكثر' },
  xlarge: { label: 'كبير جداً', cols: 'grid-cols-2 xl:grid-cols-3', description: 'معاينات كبيرة جداً' }
};

const sortOptions: Record<SortOption, { label: string; icon?: React.ElementType }> = {
  name: { label: 'الاسم' },
  date: { label: 'التاريخ' },
  size: { label: 'الحجم' },
  type: { label: 'النوع' },
  status: { label: 'الحالة' },
  priority: { label: 'الأولوية' }
};

export default function ViewModeToggle({
  currentView,
  onViewChange,
  availableViews = ['grid', 'list', 'compact', 'card', 'table'],
  gridSize = 'medium',
  onGridSizeChange,
  showPreferences = true,
  sortBy = 'date',
  sortDirection = 'desc',
  onSortChange,
  className = ''
}: ViewModeToggleProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewMode, setPreviewMode] = useState(currentView);

  // Auto-hide advanced options after 5 seconds of inactivity
  useEffect(() => {
    if (showAdvanced) {
      const timer = setTimeout(() => setShowAdvanced(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showAdvanced]);

  // Device-specific view recommendations
  const getDeviceRecommendations = () => {
    const width = window.innerWidth;
    if (width < 768) {
      return ['compact', 'list'];
    } else if (width < 1024) {
      return ['card', 'grid', 'list'];
    }
    return availableViews;
  };

  const handleSortToggle = (option: SortOption) => {
    if (onSortChange) {
      const newDirection = sortBy === option && sortDirection === 'asc' ? 'desc' : 'asc';
      onSortChange(option, newDirection);
    }
  };

  return (
    <div className={`flex items-center space-x-2 space-x-reverse ${className}`}>
      {/* Main View Toggle Buttons */}
      <div className="flex rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 p-1 shadow-sm">
        {availableViews.map((view) => {
          const config = viewConfigs[view];
          const IconComponent = config.icon;
          const isActive = currentView === view;
          
          return (
            <button
              key={view}
              onClick={() => onViewChange(view)}
              onMouseEnter={() => setPreviewMode(view)}
              onMouseLeave={() => setPreviewMode(currentView)}
              title={config.description}
              className={`flex items-center space-x-1.5 space-x-reverse rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-blue-500 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <IconComponent size={16} />
              <span className="hidden sm:inline">{config.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid Size Controls (only for grid view) */}
      {(currentView === 'grid' || currentView === 'card') && onGridSizeChange && (
        <div className="flex rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 p-1 shadow-sm">
          {Object.entries(gridSizes).map(([size, config]) => (
            <button
              key={size}
              onClick={() => onGridSizeChange(size as GridSize)}
              title={config.description}
              className={`rounded-md px-2 py-1 text-xs font-medium transition-all duration-200 ${
                gridSize === size
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {config.label}
            </button>
          ))}
        </div>
      )}

      {/* Sort Controls */}
      {onSortChange && (
        <div className="relative">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center space-x-1 space-x-reverse rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <span>ترتيب: {sortOptions[sortBy].label}</span>
            <span className="text-xs">
              {sortDirection === 'asc' ? '↑' : '↓'}
            </span>
            <ChevronDown size={14} className={`transform transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {showAdvanced && (
            <div className="absolute left-0 top-full mt-2 w-48 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 shadow-lg z-10">
              <div className="p-2">
                <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  ترتيب حسب:
                </div>
                {Object.entries(sortOptions).map(([option, config]) => (
                  <button
                    key={option}
                    onClick={() => handleSortToggle(option as SortOption)}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                      sortBy === option
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    <span>{config.label}</span>
                    {sortBy === option && (
                      <span className="text-xs">
                        {sortDirection === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Advanced Preferences */}
      {showPreferences && (
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 p-2 text-gray-600 dark:text-gray-400 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-200"
          title="إعدادات العرض"
        >
          <Settings size={16} />
        </button>
      )}

      {/* View Preview/Info */}
      <div className="hidden lg:flex items-center space-x-2 space-x-reverse rounded-lg bg-gray-50 dark:bg-gray-800/50 px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
        <span>{viewConfigs[previewMode].description}</span>
      </div>
    </div>
  );
}

// View Preview Component
export function ViewPreview({ 
  mode, 
  gridSize, 
  className = '' 
}: { 
  mode: ViewMode; 
  gridSize?: GridSize; 
  className?: string; 
}) {
  const renderPreview = () => {
    const itemClass = "bg-gray-200 dark:bg-gray-600 rounded";
    
    switch (mode) {
      case 'grid':
        const cols = gridSize ? gridSizes[gridSize].cols : 'grid-cols-4';
        return (
          <div className={`grid ${cols} gap-1`}>
            {[...Array(12)].map((_, i) => (
              <div key={i} className={`${itemClass} aspect-square`} />
            ))}
          </div>
        );
      
      case 'list':
        return (
          <div className="space-y-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`${itemClass} h-8 flex items-center space-x-2 space-x-reverse px-2`}>
                <div className="w-4 h-4 bg-gray-300 dark:bg-gray-500 rounded" />
                <div className="flex-1 h-2 bg-gray-300 dark:bg-gray-500 rounded" />
              </div>
            ))}
          </div>
        );
      
      case 'compact':
        return (
          <div className="grid grid-cols-2 gap-0.5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className={`${itemClass} h-4 flex items-center space-x-1 space-x-reverse px-1`}>
                <div className="w-2 h-2 bg-gray-300 dark:bg-gray-500 rounded-full" />
                <div className="flex-1 h-1 bg-gray-300 dark:bg-gray-500 rounded" />
              </div>
            ))}
          </div>
        );
      
      case 'card':
        return (
          <div className="grid grid-cols-3 gap-1">
            {[...Array(6)].map((_, i) => (
              <div key={i} className={`${itemClass} aspect-[3/4] p-1`}>
                <div className="w-full h-3/4 bg-gray-300 dark:bg-gray-500 rounded mb-1" />
                <div className="h-1 bg-gray-300 dark:bg-gray-500 rounded" />
              </div>
            ))}
          </div>
        );
      
      case 'table':
        return (
          <div className="space-y-0.5">
            {/* Header */}
            <div className={`${itemClass} h-4 flex space-x-1 space-x-reverse px-1`}>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex-1 h-2 bg-gray-400 dark:bg-gray-500 rounded" />
              ))}
            </div>
            {/* Rows */}
            {[...Array(4)].map((_, i) => (
              <div key={i} className={`${itemClass} h-6 flex space-x-1 space-x-reverse px-1`}>
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="flex-1 h-2 bg-gray-300 dark:bg-gray-500 rounded" />
                ))}
              </div>
            ))}
          </div>
        );
      
      default:
        return <div className={`${itemClass} h-16`} />;
    }
  };

  return (
    <div className={`w-16 h-12 p-1 ${className}`}>
      {renderPreview()}
    </div>
  );
}

// Smart View Recommendations Hook
export function useViewRecommendations(
  itemCount: number,
  screenSize: 'mobile' | 'tablet' | 'desktop' = 'desktop'
) {
  const getRecommendations = () => {
    // Based on item count
    if (itemCount === 0) return ['grid'];
    if (itemCount < 10) return ['grid', 'card'];
    if (itemCount < 50) return ['grid', 'card', 'list'];
    if (itemCount < 200) return ['list', 'compact', 'table'];
    
    // For very large datasets
    return ['compact', 'table'];
  };

  const getScreenRecommendations = () => {
    switch (screenSize) {
      case 'mobile':
        return ['list', 'compact'];
      case 'tablet':
        return ['grid', 'card', 'list'];
      default:
        return ['grid', 'list', 'card', 'compact', 'table'];
    }
  };

  return {
    byCount: getRecommendations(),
    byScreen: getScreenRecommendations(),
    optimal: getRecommendations().filter(view => 
      getScreenRecommendations().includes(view)
    )[0] || 'grid'
  };
}
