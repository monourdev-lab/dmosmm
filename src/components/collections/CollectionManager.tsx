'use client';

import React, { useState, useEffect } from 'react';
import { 
  FolderPlus,
  Folder,
  FolderOpen,
  Grid3X3,
  List,
  Search,
  Filter,
  MoreHorizontal,
  Share2,
  Download,
  Edit3,
  Trash2,
  Copy,
  Check,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Users,
  Star,
  Heart,
  Tag,
  Calendar,
  BarChart3,
  TrendingUp,
  Image as ImageIcon,
  Video,
  FileText,
  Music,
  Archive,
  Zap,
  Clock,
  ChevronRight,
  Plus,
  Minus,
  Settings,
  ExternalLink,
  X
} from 'lucide-react';

export interface Collection {
  id: string;
  name: string;
  description?: string;
  thumbnail?: string;
  itemCount: number;
  totalSize: number;
  visibility: 'private' | 'public' | 'shared';
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
  ownerName: string;
  collaborators?: Array<{
    id: string;
    name: string;
    role: 'viewer' | 'editor' | 'admin';
  }>;
  items: Array<{
    id: string;
    fileName: string;
    fileType: string;
    fileSize: number;
    thumbnail?: string;
    downloadUrl: string;
    addedAt: Date;
  }>;
  metadata: {
    category?: string;
    style?: string;
    quality?: number;
    commercial?: number;
    downloadCount?: number;
    viewCount?: number;
    favoriteCount?: number;
  };
}

interface CollectionManagerProps {
  collections: Collection[];
  currentCollection?: Collection;
  onCreateCollection: (data: { name: string; description?: string; visibility: Collection['visibility'] }) => Promise<void>;
  onUpdateCollection: (id: string, data: Partial<Collection>) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
  onDuplicateCollection: (id: string) => Promise<void>;
  onAddItems: (collectionId: string, itemIds: string[]) => Promise<void>;
  onRemoveItems: (collectionId: string, itemIds: string[]) => Promise<void>;
  onShareCollection: (id: string, shareSettings: any) => Promise<void>;
  viewMode?: 'grid' | 'list';
  onViewModeChange?: (mode: 'grid' | 'list') => void;
  className?: string;
}

export default function CollectionManager({
  collections,
  currentCollection,
  onCreateCollection,
  onUpdateCollection,
  onDeleteCollection,
  onDuplicateCollection,
  onAddItems,
  onRemoveItems,
  onShareCollection,
  viewMode = 'grid',
  onViewModeChange,
  className = ''
}: CollectionManagerProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState<Collection | null>(null);
  const [selectedCollections, setSelectedCollections] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size' | 'items'>('date');
  const [newCollection, setNewCollection] = useState({
    name: '',
    description: '',
    visibility: 'private' as Collection['visibility']
  });

  const getVisibilityIcon = (visibility: Collection['visibility']) => {
    switch (visibility) {
      case 'private': return <Lock className="h-4 w-4" />;
      case 'public': return <Unlock className="h-4 w-4" />;
      case 'shared': return <Users className="h-4 w-4" />;
    }
  };

  const getVisibilityColor = (visibility: Collection['visibility']) => {
    switch (visibility) {
      case 'private': return 'text-gray-600 bg-gray-100 border-gray-300';
      case 'public': return 'text-green-600 bg-green-100 border-green-300';
      case 'shared': return 'text-blue-600 bg-blue-100 border-blue-300';
    }
  };

  const formatFileSize = (bytes: number) => {
    const units = ['بايت', 'كيلو', 'ميجا', 'جيجا'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    }).format(date);
  };

  const filteredCollections = collections
    .filter(collection => {
      if (searchTerm && !collection.name.toLowerCase().includes(searchTerm.toLowerCase()) && 
          !collection.description?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterTag !== 'all' && !collection.tags.includes(filterTag)) return false;
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name, 'ar');
        case 'date':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        case 'size':
          return b.totalSize - a.totalSize;
        case 'items':
          return b.itemCount - a.itemCount;
        default:
          return 0;
      }
    });

  const allTags = Array.from(new Set(collections.flatMap(c => c.tags)));

  const handleCreateCollection = async () => {
    if (!newCollection.name.trim()) return;
    
    await onCreateCollection(newCollection);
    setNewCollection({ name: '', description: '', visibility: 'private' });
    setShowCreateModal(false);
  };

  const handleSelectCollection = (collectionId: string) => {
    const newSelected = new Set(selectedCollections);
    if (newSelected.has(collectionId)) {
      newSelected.delete(collectionId);
    } else {
      newSelected.add(collectionId);
    }
    setSelectedCollections(newSelected);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2">
            <Folder className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              إدارة المجموعات
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              نظم ملفاتك في مجموعات للوصول السهل والمشاركة
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 space-x-reverse">
          {/* View Mode Toggle */}
          {onViewModeChange && (
            <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-1">
              <button
                onClick={() => onViewModeChange('grid')}
                className={`rounded-md p-2 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Grid3X3 size={16} />
              </button>
              <button
                onClick={() => onViewModeChange('list')}
                className={`rounded-md p-2 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <List size={16} />
              </button>
            </div>
          )}

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors"
          >
            <FolderPlus size={16} />
            <span>مجموعة جديدة</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center space-x-4 space-x-reverse">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="البحث في المجموعات..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 pr-10 pl-3 py-2 text-sm"
          />
        </div>

        <select
          value={filterTag}
          onChange={(e) => setFilterTag(e.target.value)}
          className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
        >
          <option value="all">جميع العلامات</option>
          {allTags.map(tag => (
            <option key={tag} value={tag}>{tag}</option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
        >
          <option value="date">ترتيب حسب التاريخ</option>
          <option value="name">ترتيب حسب الاسم</option>
          <option value="size">ترتيب حسب الحجم</option>
          <option value="items">ترتيب حسب العدد</option>
        </select>
      </div>

      {/* Bulk Actions */}
      {selectedCollections.size > 0 && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/30 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 space-x-reverse">
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                {selectedCollections.size} مجموعة محددة
              </span>
              <button
                onClick={() => setSelectedCollections(new Set())}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
              >
                إلغاء التحديد
              </button>
            </div>

            <div className="flex items-center space-x-2 space-x-reverse">
              <button
                onClick={() => {/* Handle bulk download */}}
                className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-green-500 hover:bg-green-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                <Download size={14} />
                <span>تحميل الكل</span>
              </button>

              <button
                onClick={() => {/* Handle bulk share */}}
                className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-blue-500 hover:bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                <Share2 size={14} />
                <span>مشاركة</span>
              </button>

              <button
                onClick={() => {/* Handle bulk delete */}}
                className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-red-500 hover:bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                <Trash2 size={14} />
                <span>حذف</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collections Display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredCollections.map((collection) => (
            <div
              key={collection.id}
              className={`rounded-xl border transition-all duration-200 hover:shadow-lg ${
                selectedCollections.has(collection.id)
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              {/* Collection Header */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <input
                    type="checkbox"
                    checked={selectedCollections.has(collection.id)}
                    onChange={() => handleSelectCollection(collection.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />

                  <div className="flex items-center space-x-1 space-x-reverse">
                    {getVisibilityIcon(collection.visibility)}
                    <div className="relative">
                      <button className="rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600">
                        <MoreHorizontal size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thumbnail Grid */}
                <div className="relative mb-4">
                  {collection.items.length > 0 ? (
                    <div className="grid grid-cols-2 gap-1 aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                      {collection.items.slice(0, 4).map((item, index) => (
                        <div
                          key={index}
                          className="bg-gray-200 dark:bg-gray-600 overflow-hidden"
                        >
                          {item.thumbnail ? (
                            <img
                              src={item.thumbnail}
                              alt={item.fileName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon className="h-6 w-6 text-gray-400" />
                            </div>
                          )}
                        </div>
                      ))}
                      {Array.from({ length: Math.max(0, 4 - collection.items.length) }).map((_, index) => (
                        <div key={`empty-${index}`} className="bg-gray-200 dark:bg-gray-600" />
                      ))}
                    </div>
                  ) : (
                    <div className="aspect-square rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center">
                      <FolderOpen className="h-12 w-12 text-gray-400" />
                    </div>
                  )}

                  {/* Item Count Overlay */}
                  {collection.itemCount > 4 && (
                    <div className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-1 text-xs font-medium text-white">
                      +{collection.itemCount - 4}
                    </div>
                  )}
                </div>

                {/* Collection Info */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {collection.name}
                  </h3>
                  
                  {collection.description && (
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {collection.description}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-4 space-x-reverse text-gray-500 dark:text-gray-400">
                      <span>{collection.itemCount} عنصر</span>
                      <span>{formatFileSize(collection.totalSize)}</span>
                    </div>
                    
                    <div className={`inline-flex items-center space-x-1 space-x-reverse rounded-full border px-2 py-1 text-xs font-medium ${getVisibilityColor(collection.visibility)}`}>
                      {getVisibilityIcon(collection.visibility)}
                      <span>
                        {collection.visibility === 'private' ? 'خاص' : 
                         collection.visibility === 'public' ? 'عام' : 'مشارك'}
                      </span>
                    </div>
                  </div>

                  {/* Tags */}
                  {collection.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {collection.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="inline-block rounded-full bg-gray-100 dark:bg-gray-700 px-2 py-0.5 text-xs text-gray-700 dark:text-gray-300"
                        >
                          {tag}
                        </span>
                      ))}
                      {collection.tags.length > 3 && (
                        <span className="inline-block rounded-full bg-gray-100 dark:bg-gray-700 px-2 py-0.5 text-xs text-gray-700 dark:text-gray-300">
                          +{collection.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Collection Stats */}
                  {collection.metadata && (
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-gray-500 dark:text-gray-400">
                      {collection.metadata.downloadCount !== undefined && (
                        <div className="text-center">
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {collection.metadata.downloadCount}
                          </div>
                          <div>تحميل</div>
                        </div>
                      )}
                      {collection.metadata.viewCount !== undefined && (
                        <div className="text-center">
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {collection.metadata.viewCount}
                          </div>
                          <div>مشاهدة</div>
                        </div>
                      )}
                      {collection.metadata.favoriteCount !== undefined && (
                        <div className="text-center">
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {collection.metadata.favoriteCount}
                          </div>
                          <div>إعجاب</div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Last Updated */}
                  <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                    آخر تحديث: {formatDate(collection.updatedAt)}
                  </div>
                </div>

                {/* Collection Actions */}
                <div className="mt-4 flex items-center space-x-2 space-x-reverse">
                  <button
                    onClick={() => {/* Open collection */}}
                    className="flex-1 inline-flex items-center justify-center space-x-1 space-x-reverse rounded-md bg-blue-500 hover:bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors"
                  >
                    <Eye size={14} />
                    <span>فتح</span>
                  </button>

                  <button
                    onClick={() => setShowEditModal(collection)}
                    className="rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-600 dark:text-gray-400 transition-colors"
                    title="تعديل"
                  >
                    <Edit3 size={14} />
                  </button>

                  <button
                    onClick={() => onShareCollection(collection.id, {})}
                    className="rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-600 dark:text-gray-400 transition-colors"
                    title="مشاركة"
                  >
                    <Share2 size={14} />
                  </button>

                  <button
                    onClick={() => onDuplicateCollection(collection.id)}
                    className="rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-600 dark:text-gray-400 transition-colors"
                    title="نسخ"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="space-y-3">
          {filteredCollections.map((collection) => (
            <div
              key={collection.id}
              className={`rounded-lg border transition-all duration-200 ${
                selectedCollections.has(collection.id)
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className="p-4">
                <div className="flex items-center space-x-4 space-x-reverse">
                  <input
                    type="checkbox"
                    checked={selectedCollections.has(collection.id)}
                    onChange={() => handleSelectCollection(collection.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />

                  {/* Thumbnail */}
                  <div className="w-16 h-16 rounded-lg bg-gray-100 dark:bg-gray-700 overflow-hidden flex-shrink-0">
                    {collection.items.length > 0 && collection.items[0].thumbnail ? (
                      <img
                        src={collection.items[0].thumbnail}
                        alt={collection.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Folder className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Collection Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {collection.name}
                      </h3>
                      <div className={`inline-flex items-center space-x-1 space-x-reverse rounded-full border px-2 py-0.5 text-xs font-medium ${getVisibilityColor(collection.visibility)}`}>
                        {getVisibilityIcon(collection.visibility)}
                        <span>
                          {collection.visibility === 'private' ? 'خاص' : 
                           collection.visibility === 'public' ? 'عام' : 'مشارك'}
                        </span>
                      </div>
                    </div>

                    {collection.description && (
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-1">
                        {collection.description}
                      </p>
                    )}

                    <div className="mt-2 flex items-center space-x-6 space-x-reverse text-sm text-gray-500 dark:text-gray-400">
                      <span>{collection.itemCount} عنصر</span>
                      <span>{formatFileSize(collection.totalSize)}</span>
                      <span>بواسطة {collection.ownerName}</span>
                      <span>{formatDate(collection.updatedAt)}</span>
                    </div>

                    {/* Tags */}
                    {collection.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {collection.tags.slice(0, 5).map((tag, index) => (
                          <span
                            key={index}
                            className="inline-block rounded-full bg-gray-100 dark:bg-gray-700 px-2 py-0.5 text-xs text-gray-700 dark:text-gray-300"
                          >
                            {tag}
                          </span>
                        ))}
                        {collection.tags.length > 5 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            +{collection.tags.length - 5} أكثر
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <button
                      onClick={() => {/* Open collection */}}
                      className="rounded-md bg-blue-500 hover:bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors"
                    >
                      فتح
                    </button>

                    <button
                      onClick={() => setShowEditModal(collection)}
                      className="rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-600 dark:text-gray-400 transition-colors"
                      title="تعديل"
                    >
                      <Edit3 size={16} />
                    </button>

                    <button
                      onClick={() => onShareCollection(collection.id, {})}
                      className="rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-600 dark:text-gray-400 transition-colors"
                      title="مشاركة"
                    >
                      <Share2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {filteredCollections.length === 0 && (
        <div className="rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 p-12 text-center">
          <Folder className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">
            {searchTerm || filterTag !== 'all' ? 'لا توجد مجموعات مطابقة' : 'لا توجد مجموعات'}
          </h3>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {searchTerm || filterTag !== 'all' 
              ? 'جرب تعديل مرشحات البحث'
              : 'ابدأ بإنشاء مجموعة جديدة لتنظيم ملفاتك'
            }
          </p>
          {!searchTerm && filterTag === 'all' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              <FolderPlus size={16} />
              <span>إنشاء مجموعة جديدة</span>
            </button>
          )}
        </div>
      )}

      {/* Create Collection Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-gray-800 shadow-2xl">
            <div className="border-b border-gray-200 dark:border-gray-600 p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                إنشاء مجموعة جديدة
              </h3>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  اسم المجموعة *
                </label>
                <input
                  type="text"
                  placeholder="أدخل اسم المجموعة"
                  value={newCollection.name}
                  onChange={(e) => setNewCollection(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  الوصف
                </label>
                <textarea
                  placeholder="وصف اختياري للمجموعة"
                  value={newCollection.description}
                  onChange={(e) => setNewCollection(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  الخصوصية
                </label>
                <select
                  value={newCollection.visibility}
                  onChange={(e) => setNewCollection(prev => ({ ...prev, visibility: e.target.value as Collection['visibility'] }))}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                >
                  <option value="private">خاص - أنت فقط</option>
                  <option value="shared">مشارك - أشخاص محددين</option>
                  <option value="public">عام - الجميع</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-3 space-x-reverse border-t border-gray-200 dark:border-gray-600 p-4">
              <button
                onClick={() => setShowCreateModal(false)}
                className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                <X size={16} />
                <span>إلغاء</span>
              </button>

              <button
                onClick={handleCreateCollection}
                disabled={!newCollection.name.trim()}
                className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 px-4 py-2 text-sm font-medium text-white transition-colors"
              >
                <Check size={16} />
                <span>إنشاء</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Collection Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-gray-800 shadow-2xl">
            <div className="border-b border-gray-200 dark:border-gray-600 p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                تعديل المجموعة
              </h3>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  اسم المجموعة
                </label>
                <input
                  type="text"
                  value={showEditModal.name}
                  onChange={(e) => setShowEditModal(prev => prev ? { ...prev, name: e.target.value } : null)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  الوصف
                </label>
                <textarea
                  value={showEditModal.description || ''}
                  onChange={(e) => setShowEditModal(prev => prev ? { ...prev, description: e.target.value } : null)}
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  العلامات
                </label>
                <input
                  type="text"
                  value={showEditModal.tags.join(', ')}
                  onChange={(e) => setShowEditModal(prev => prev ? { 
                    ...prev, 
                    tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag) 
                  } : null)}
                  placeholder="علامة1, علامة2, علامة3"
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  الخصوصية
                </label>
                <select
                  value={showEditModal.visibility}
                  onChange={(e) => setShowEditModal(prev => prev ? { ...prev, visibility: e.target.value as Collection['visibility'] } : null)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
                >
                  <option value="private">خاص</option>
                  <option value="shared">مشارك</option>
                  <option value="public">عام</option>
                </select>
              </div>

              {/* Collection Stats */}
              <div className="rounded-lg bg-gray-50 dark:bg-gray-700 p-3">
                <div className="grid grid-cols-3 gap-4 text-center text-sm">
                  <div>
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {showEditModal.itemCount}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">عنصر</div>
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {formatFileSize(showEditModal.totalSize)}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">الحجم</div>
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {formatDate(showEditModal.createdAt)}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">تاريخ الإنشاء</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between border-t border-gray-200 dark:border-gray-600 p-4">
              <button
                onClick={() => onDeleteCollection(showEditModal.id)}
                className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-red-500 hover:bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors"
              >
                <Trash2 size={16} />
                <span>حذف المجموعة</span>
              </button>

              <div className="flex space-x-3 space-x-reverse">
                <button
                  onClick={() => setShowEditModal(null)}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <X size={16} />
                  <span>إلغاء</span>
                </button>

                <button
                  onClick={() => {
                    onUpdateCollection(showEditModal.id, showEditModal);
                    setShowEditModal(null);
                  }}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors"
                >
                  <Check size={16} />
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
