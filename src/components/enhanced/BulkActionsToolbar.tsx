'use client';

import React, { useState } from 'react';
import { 
  Download,
  Trash2,
  Archive,
  Share2,
  Tag,
  Star,
  RefreshCw,
  FolderPlus,
  Check,
  X,
  MoreHorizontal,
  ChevronDown,
  AlertCircle
} from 'lucide-react';

export type BulkAction = 
  | 'download'
  | 'delete' 
  | 'archive'
  | 'share'
  | 'add_to_collection'
  | 'remove_from_collection'
  | 'add_tags'
  | 'remove_tags'
  | 'set_priority'
  | 'retry'
  | 'export';

interface BulkActionsToolbarProps {
  selectedItems: Set<string>;
  totalItems: number;
  availableActions: BulkAction[];
  onBulkAction: (action: BulkAction, options?: any) => Promise<void>;
  onSelectAll: () => void;
  onSelectNone: () => void;
  isProcessing?: boolean;
  className?: string;
}

export default function BulkActionsToolbar({
  selectedItems,
  totalItems,
  availableActions,
  onBulkAction,
  onSelectAll,
  onSelectNone,
  isProcessing = false,
  className = ''
}: BulkActionsToolbarProps) {
  const [showOptions, setShowOptions] = useState<BulkAction | 'more' | null>(null);
  const [actionOptions, setActionOptions] = useState<Record<string, any>>({});

  const actionConfigs: Record<BulkAction, {
    action: BulkAction;
    icon: React.ComponentType<{ size: number }>;
    label: string;
    description: string;
    color: string;
    requiresOptions?: boolean;
    confirmationRequired?: boolean;
  }> = {
    download: {
      action: 'download',
      icon: Download,
      label: 'تحميل',
      description: 'تحميل العناصر المحددة',
      color: 'bg-green-500 hover:bg-green-600 text-white'
    },
    delete: {
      action: 'delete',
      icon: Trash2,
      label: 'حذف',
      description: 'حذف العناصر المحددة نهائياً',
      color: 'bg-red-500 hover:bg-red-600 text-white',
      confirmationRequired: true
    },
    add_to_collection: {
      action: 'add_to_collection',
      icon: FolderPlus,
      label: 'إضافة لمجموعة',
      description: 'إضافة العناصر لمجموعة موجودة أو جديدة',
      color: 'bg-blue-500 hover:bg-blue-600 text-white',
      requiresOptions: true
    },
    remove_from_collection: {
      action: 'remove_from_collection',
      icon: FolderPlus,
      label: 'إزالة من المجموعة',
      description: 'إزالة العناصر من المجموعة الحالية',
      color: 'bg-orange-500 hover:bg-orange-600 text-white'
    },
    add_tags: {
      action: 'add_tags',
      icon: Tag,
      label: 'إضافة علامات',
      description: 'إضافة علامات للعناصر المحددة',
      color: 'bg-purple-500 hover:bg-purple-600 text-white',
      requiresOptions: true
    },
    remove_tags: {
      action: 'remove_tags',
      icon: Tag,
      label: 'إزالة علامات',
      description: 'إزالة علامات من العناصر المحددة',
      color: 'bg-gray-500 hover:bg-gray-600 text-white',
      requiresOptions: true
    },
    set_priority: {
      action: 'set_priority',
      icon: Star,
      label: 'تحديد الأولوية',
      description: 'تغيير أولوية العناصر في الطابور',
      color: 'bg-yellow-500 hover:bg-yellow-600 text-white',
      requiresOptions: true
    },
    retry: {
      action: 'retry',
      icon: RefreshCw,
      label: 'إعادة المحاولة',
      description: 'إعادة محاولة تحميل العناصر الفاشلة',
      color: 'bg-indigo-500 hover:bg-indigo-600 text-white'
    },
    export: {
      action: 'export',
      icon: Archive,
      label: 'تصدير',
      description: 'تصدير بيانات العناصر المحددة',
      color: 'bg-teal-500 hover:bg-teal-600 text-white',
      requiresOptions: true
    },
    archive: {
      action: 'archive',
      icon: Archive,
      label: 'أرشفة',
      description: 'نقل العناصر إلى الأرشيف',
      color: 'bg-gray-600 hover:bg-gray-700 text-white'
    },
    share: {
      action: 'share',
      icon: Share2,
      label: 'مشاركة',
      description: 'إنشاء رابط مشاركة للعناصر المحددة',
      color: 'bg-pink-500 hover:bg-pink-600 text-white'
    }
  };

  const handleActionClick = async (action: BulkAction) => {
    const config = actionConfigs[action];
    
    if (config.confirmationRequired) {
      const confirmed = window.confirm(`هل أنت متأكد من ${config.label} ${selectedItems.size} عنصر؟`);
      if (!confirmed) return;
    }

    if (config.requiresOptions) {
      setShowOptions(action);
      return;
    }

    await onBulkAction(action);
  };

  const handleOptionsSubmit = async (action: BulkAction) => {
    await onBulkAction(action, actionOptions[action]);
    setShowOptions(null);
    setActionOptions({});
  };

  if (selectedItems.size === 0) return null;

  return (
    <div className={`sticky top-4 z-10 rounded-xl border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/30 p-4 shadow-lg backdrop-blur-sm ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 space-x-reverse">
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="rounded-full bg-blue-500 p-2">
              <Check className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-medium text-blue-900 dark:text-blue-100">
                {selectedItems.size} عنصر محدد
              </div>
              <div className="text-xs text-blue-600 dark:text-blue-300">
                من أصل {totalItems} عنصر
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 space-x-reverse">
            <button
              onClick={onSelectAll}
              className="rounded-lg bg-blue-100 dark:bg-blue-800 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-700 transition-colors"
            >
              تحديد الكل
            </button>
            <button
              onClick={onSelectNone}
              className="rounded-lg bg-gray-100 dark:bg-gray-700 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              إلغاء التحديد
            </button>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 space-x-reverse">
          {availableActions.slice(0, 4).map((action) => {
            const config = actionConfigs[action];
            const IconComponent = config.icon;
            
            return (
              <button
                key={action}
                onClick={() => handleActionClick(action)}
                disabled={isProcessing}
                title={config.description}
                className={`inline-flex items-center space-x-1.5 space-x-reverse rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${config.color}`}
              >
                <IconComponent size={16} />
                <span>{config.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      
      {isProcessing && (
        <div className="mt-3 flex items-center space-x-2 space-x-reverse">
          <RefreshCw className="animate-spin h-4 w-4 text-blue-500" />
          <span className="text-sm text-blue-600 dark:text-blue-400">
            جاري معالجة العناصر المحددة...
          </span>
        </div>
      )}
    </div>
  );
}
