'use client';

import React, { useState, useEffect } from 'react';
import {
  Save,
  Folder,
  Plus,
  Edit3,
  Trash2,
  Copy,
  Star,
  Clock,
  Users,
  Tag,
  Search,
  Download,
  CheckCircle2,
  AlertCircle,
  Bookmark
} from 'lucide-react';

export interface QueueTemplate {
  id: string;
  name: string;
  description?: string;
  items: Array<{
    url: string;
    site: string;
    priority: 'low' | 'normal' | 'high' | 'urgent';
    tags?: string[];
  }>;
  settings: {
    autoRetry: boolean;
    maxRetries: number;
    retryDelay: number;
    batchSize: number;
    pauseOnError: boolean;
    notifyOnComplete: boolean;
    costOptimization: boolean;
    scheduling?: {
      enabled: boolean;
      preferredHours: number[];
      timezone: string;
    };
  };
  metadata: {
    category: string;
    estimatedCost: number;
    itemCount: number;
    avgCompletionTime?: number;
    popularity: number;
    tags: string[];
  };
  createdAt: Date;
  updatedAt: Date;
  usageCount: number;
  isPublic: boolean;
  isFavorite: boolean;
}

interface QueueTemplatesProps {
  templates: QueueTemplate[];
  onCreateTemplate: (template: Omit<QueueTemplate, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => void;
  onUseTemplate: (templateId: string) => void;
  onEditTemplate: (templateId: string, updates: Partial<QueueTemplate>) => void;
  onDeleteTemplate: (templateId: string) => void;
  onDuplicateTemplate: (templateId: string) => void;
  onToggleFavorite: (templateId: string) => void;
  className?: string;
}

export default function QueueTemplates({
  templates,
  onCreateTemplate,
  onUseTemplate,
  onEditTemplate,
  onDeleteTemplate,
  onDuplicateTemplate,
  onToggleFavorite,
  className = ''
}: QueueTemplatesProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'usage' | 'date' | 'popularity'>('usage');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<QueueTemplate | null>(null);

  // New template form state
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    category: 'general',
    items: [] as any[],
    settings: {
      autoRetry: true,
      maxRetries: 3,
      retryDelay: 30,
      batchSize: 5,
      pauseOnError: false,
      notifyOnComplete: true,
      costOptimization: true,
      scheduling: {
        enabled: false,
        preferredHours: [],
        timezone: 'UTC'
      }
    },
    tags: [] as string[],
    isPublic: false
  });

  const categories = [
    { value: 'all', label: 'جميع الفئات', count: templates.length },
    { value: 'general', label: 'عام', count: templates.filter(t => t.metadata.category === 'general').length },
    { value: 'content', label: 'محتوى', count: templates.filter(t => t.metadata.category === 'content').length },
    { value: 'media', label: 'وسائط', count: templates.filter(t => t.metadata.category === 'media').length },
    { value: 'marketing', label: 'تسويق', count: templates.filter(t => t.metadata.category === 'marketing').length },
    { value: 'design', label: 'تصميم', count: templates.filter(t => t.metadata.category === 'design').length }
  ];

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = searchQuery === '' || 
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.metadata.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = filterCategory === 'all' || template.metadata.category === filterCategory;
    
    return matchesSearch && matchesCategory;
  });

  const sortedTemplates = [...filteredTemplates].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'usage':
        return b.usageCount - a.usageCount;
      case 'date':
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      case 'popularity':
        return b.metadata.popularity - a.metadata.popularity;
      default:
        return 0;
    }
  });

  const handleCreateTemplate = () => {
    if (!newTemplate.name.trim()) return;

    onCreateTemplate({
      name: newTemplate.name,
      description: newTemplate.description,
      items: newTemplate.items,
      settings: newTemplate.settings,
      metadata: {
        category: newTemplate.category,
        estimatedCost: newTemplate.items.reduce((sum, item) => sum + (item.estimatedCost || 1), 0),
        itemCount: newTemplate.items.length,
        popularity: 0,
        tags: newTemplate.tags
      },
      isPublic: newTemplate.isPublic,
      isFavorite: false
    });

    // Reset form
    setNewTemplate({
      name: '',
      description: '',
      category: 'general',
      items: [],
      settings: {
        autoRetry: true,
        maxRetries: 3,
        retryDelay: 30,
        batchSize: 5,
        pauseOnError: false,
        notifyOnComplete: true,
        costOptimization: true,
        scheduling: {
          enabled: false,
          preferredHours: [],
          timezone: 'UTC'
        }
      },
      tags: [],
      isPublic: false
    });
    setShowCreateForm(false);
  };

  const addItemToTemplate = () => {
    setNewTemplate(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          url: '',
          site: 'shutterstock',
          priority: 'normal' as const,
          tags: []
        }
      ]
    }));
  };

  const removeItemFromTemplate = (index: number) => {
    setNewTemplate(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateTemplateItem = (index: number, updates: any) => {
    setNewTemplate(prev => ({
      ...prev,
      items: prev.items.map((item, i) => i === index ? { ...item, ...updates } : item)
    }));
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <Bookmark className="h-6 w-6 text-primary-500" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">قوالب الطوابير</h2>
          <span className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
            {templates.length} قالب
          </span>
        </div>
        
        <button
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center space-x-2 space-x-reverse bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={16} />
          <span>قالب جديد</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4 space-x-reverse">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="البحث في القوالب..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-3 pr-10 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Category Filter */}
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
        >
          {categories.map(category => (
            <option key={category.value} value={category.value}>
              {category.label} ({category.count})
            </option>
          ))}
        </select>

        {/* Sort Options */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
        >
          <option value="usage">الأكثر استخداماً</option>
          <option value="name">الاسم</option>
          <option value="date">الأحدث</option>
          <option value="popularity">الأكثر شعبية</option>
        </select>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sortedTemplates.map((template) => (
          <div
            key={template.id}
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 hover:shadow-lg transition-all duration-200"
          >
            {/* Template Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-2 space-x-reverse mb-1">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{template.name}</h3>
                  {template.isFavorite && (
                    <Star className="h-4 w-4 text-yellow-500 fill-current" />
                  )}
                  {template.isPublic && (
                    <Users className="h-4 w-4 text-green-500" />
                  )}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                  {template.description}
                </p>
              </div>
              
              <button
                onClick={() => onToggleFavorite(template.id)}
                className="text-gray-400 hover:text-yellow-500 transition-colors"
              >
                <Star className={`h-4 w-4 ${template.isFavorite ? 'fill-current text-yellow-500' : ''}`} />
              </button>
            </div>

            {/* Template Stats */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="text-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {template.metadata.itemCount}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">عنصر</div>
              </div>
              <div className="text-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {template.metadata.estimatedCost}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">كريدت</div>
              </div>
            </div>

            {/* Template Tags */}
            {template.metadata.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-4">
                {template.metadata.tags.slice(0, 3).map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full"
                  >
                    <Tag className="h-3 w-3 mr-1" />
                    {tag}
                  </span>
                ))}
                {template.metadata.tags.length > 3 && (
                  <span className="text-xs text-gray-500">+{template.metadata.tags.length - 3}</span>
                )}
              </div>
            )}

            {/* Template Actions */}
            <div className="flex items-center space-x-2 space-x-reverse">
              <button
                onClick={() => onUseTemplate(template.id)}
                className="flex-1 inline-flex items-center justify-center space-x-1 space-x-reverse bg-primary-500 hover:bg-primary-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <Download size={14} />
                <span>استخدام</span>
              </button>
              
              <button
                onClick={() => onDuplicateTemplate(template.id)}
                className="inline-flex items-center justify-center bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 p-2 rounded-lg transition-colors"
                title="نسخ"
              >
                <Copy size={14} />
              </button>
              
              <button
                onClick={() => setEditingTemplate(template)}
                className="inline-flex items-center justify-center bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 p-2 rounded-lg transition-colors"
                title="تعديل"
              >
                <Edit3 size={14} />
              </button>
              
              <button
                onClick={() => onDeleteTemplate(template.id)}
                className="inline-flex items-center justify-center bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 p-2 rounded-lg transition-colors"
                title="حذف"
              >
                <Trash2 size={14} />
              </button>
            </div>

            {/* Usage Stats */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span className="flex items-center space-x-1 space-x-reverse">
                  <Users size={12} />
                  <span>استُخدم {template.usageCount} مرة</span>
                </span>
                <span className="flex items-center space-x-1 space-x-reverse">
                  <Clock size={12} />
                  <span>{new Date(template.updatedAt).toLocaleDateString('ar')}</span>
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {sortedTemplates.length === 0 && (
        <div className="text-center py-12">
          <Folder className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">
            لا توجد قوالب
          </h3>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            ابدأ بإنشاء قالب لحفظ مجموعات التحميل الشائعة
          </p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="mt-4 inline-flex items-center space-x-2 space-x-reverse bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg"
          >
            <Plus size={16} />
            <span>إنشاء قالب جديد</span>
          </button>
        </div>
      )}

      {/* Create Template Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  إنشاء قالب جديد
                </h3>
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <Plus className="h-5 w-5 rotate-45" />
                </button>
              </div>

              {/* Template Form */}
              <div className="space-y-4">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      اسم القالب
                    </label>
                    <input
                      type="text"
                      value={newTemplate.name}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:ring-2 focus:ring-primary-500"
                      placeholder="مثال: حزمة المحتوى الأسبوعية"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      الفئة
                    </label>
                    <select
                      value={newTemplate.category}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg"
                    >
                      <option value="general">عام</option>
                      <option value="content">محتوى</option>
                      <option value="media">وسائط</option>
                      <option value="marketing">تسويق</option>
                      <option value="design">تصميم</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    الوصف
                  </label>
                  <textarea
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="وصف مختصر للقالب..."
                  />
                </div>

                {/* Template Items */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      عناصر القالب
                    </label>
                    <button
                      onClick={addItemToTemplate}
                      className="inline-flex items-center space-x-1 space-x-reverse text-sm text-primary-600 hover:text-primary-700"
                    >
                      <Plus size={14} />
                      <span>إضافة عنصر</span>
                    </button>
                  </div>
                  
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {newTemplate.items.map((item, index) => (
                      <div key={index} className="flex items-center space-x-2 space-x-reverse p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <input
                          type="text"
                          value={item.url}
                          onChange={(e) => updateTemplateItem(index, { url: e.target.value })}
                          placeholder="رابط التحميل..."
                          className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded"
                        />
                        
                        <select
                          value={item.site}
                          onChange={(e) => updateTemplateItem(index, { site: e.target.value })}
                          className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded"
                        >
                          <option value="shutterstock">Shutterstock</option>
                          <option value="freepik">Freepik</option>
                          <option value="adobe">Adobe Stock</option>
                          <option value="istock">iStock</option>
                        </select>
                        
                        <select
                          value={item.priority}
                          onChange={(e) => updateTemplateItem(index, { priority: e.target.value })}
                          className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded"
                        >
                          <option value="low">منخفض</option>
                          <option value="normal">عادي</option>
                          <option value="high">عالي</option>
                          <option value="urgent">عاجل</option>
                        </select>
                        
                        <button
                          onClick={() => removeItemFromTemplate(index)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Template Settings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      إعدادات الطابور
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center space-x-2 space-x-reverse">
                        <input
                          type="checkbox"
                          checked={newTemplate.settings.autoRetry}
                          onChange={(e) => setNewTemplate(prev => ({
                            ...prev,
                            settings: { ...prev.settings, autoRetry: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm">إعادة المحاولة التلقائية</span>
                      </label>
                      
                      <label className="flex items-center space-x-2 space-x-reverse">
                        <input
                          type="checkbox"
                          checked={newTemplate.settings.notifyOnComplete}
                          onChange={(e) => setNewTemplate(prev => ({
                            ...prev,
                            settings: { ...prev.settings, notifyOnComplete: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm">إشعار عند الإنتهاء</span>
                      </label>
                      
                      <label className="flex items-center space-x-2 space-x-reverse">
                        <input
                          type="checkbox"
                          checked={newTemplate.settings.costOptimization}
                          onChange={(e) => setNewTemplate(prev => ({
                            ...prev,
                            settings: { ...prev.settings, costOptimization: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm">تحسين التكلفة</span>
                      </label>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      خيارات إضافية
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center space-x-2 space-x-reverse">
                        <input
                          type="checkbox"
                          checked={newTemplate.isPublic}
                          onChange={(e) => setNewTemplate(prev => ({ ...prev, isPublic: e.target.checked }))}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm">قالب عام (مشاركة مع المجتمع)</span>
                      </label>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs text-gray-600 dark:text-gray-400">حجم الدفعة</label>
                          <input
                            type="number"
                            min="1"
                            max="20"
                            value={newTemplate.settings.batchSize}
                            onChange={(e) => setNewTemplate(prev => ({
                              ...prev,
                              settings: { ...prev.settings, batchSize: parseInt(e.target.value) || 5 }
                            }))}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded"
                          />
                        </div>
                        
                        <div>
                          <label className="text-xs text-gray-600 dark:text-gray-400">عدد المحاولات</label>
                          <input
                            type="number"
                            min="0"
                            max="10"
                            value={newTemplate.settings.maxRetries}
                            onChange={(e) => setNewTemplate(prev => ({
                              ...prev,
                              settings: { ...prev.settings, maxRetries: parseInt(e.target.value) || 3 }
                            }))}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end space-x-3 space-x-reverse pt-6 border-t border-gray-200 dark:border-gray-600">
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleCreateTemplate}
                  disabled={!newTemplate.name.trim() || newTemplate.items.length === 0}
                  className="inline-flex items-center space-x-2 space-x-reverse bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  <Save size={16} />
                  <span>حفظ القالب</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Template Modal */}
      {editingTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  تعديل القالب: {editingTemplate.name}
                </h3>
                <button
                  onClick={() => setEditingTemplate(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <Plus className="h-5 w-5 rotate-45" />
                </button>
              </div>

              {/* Edit form would go here - similar to create form */}
              <div className="flex items-center justify-end space-x-3 space-x-reverse pt-6 border-t border-gray-200 dark:border-gray-600">
                <button
                  onClick={() => setEditingTemplate(null)}
                  className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  إلغاء
                </button>
                <button
                  onClick={() => {
                    // Handle template update
                    setEditingTemplate(null);
                  }}
                  className="inline-flex items-center space-x-2 space-x-reverse bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  <Save size={16} />
                  <span>حفظ التغييرات</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
