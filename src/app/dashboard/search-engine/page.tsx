'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { 
  Search, 
  Filter, 
  Grid, 
  List,
  Download,
  ExternalLink,
  Heart,
  Eye,
  Calendar,
  Tag,
  Globe,
  Loader2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

// Types for search results
interface SearchResult {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  source: string;
  sourceUrl: string;
  type: 'vector' | 'photo' | 'template' | 'video' | 'audio' | 'font';
  tags: string[];
  createdAt: string;
  downloads: number;
  likes: number;
  premium: boolean;
  author: string;
  fileSize?: string;
  dimensions?: string;
  format?: string[];
}

interface SearchFilters {
  source: string[];
  type: string[];
  premium: boolean | null;
  sortBy: 'relevance' | 'date' | 'popular' | 'downloads';
}

const supportedSources = [
  { id: 'shutterstock', name: 'Shutterstock', color: 'bg-red-500' },
  { id: 'adobe-stock', name: 'Adobe Stock', color: 'bg-purple-500' },
  { id: 'depositphotos', name: 'Depositphotos', color: 'bg-orange-500' },
  { id: 'freepik', name: 'Freepik', color: 'bg-blue-500' },
  { id: 'istock', name: 'iStock', color: 'bg-indigo-500' },
  { id: 'getty-images', name: 'Getty Images', color: 'bg-pink-500' },
  { id: 'vecteezy', name: 'Vecteezy', color: 'bg-orange-400' },
  { id: '123rf', name: '123RF', color: 'bg-blue-600' },
  { id: 'dreamstime', name: 'Dreamstime', color: 'bg-pink-600' },
];

const fileTypes = [
  { id: 'vector', name: 'Vector', icon: '🎨' },
  { id: 'photo', name: 'صور', icon: '📸' },
  { id: 'template', name: 'قوالب', icon: '📄' },
  { id: 'video', name: 'فيديو', icon: '🎥' },
  { id: 'audio', name: 'صوتيات', icon: '🎵' },
  { id: 'font', name: 'خطوط', icon: '✒️' },
];

export default function SearchEnginePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  
  const [filters, setFilters] = useState<SearchFilters>({
    source: [],
    type: [],
    premium: null,
    sortBy: 'relevance'
  });

  // Search function using API endpoint
  const handleSearch = async (query: string, page: number = 1) => {
    if (!query.trim()) {
      setError('يرجى إدخال كلمة البحث');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/search-engine', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          page,
          limit: 20,
          filters
        })
      });

      const result = await response.json();
      
      if (!result.success) {
        setError(result.error || 'حدث خطأ أثناء البحث');
        return;
      }

      const { results, totalResults: total, totalPages } = result.data;

      if (page === 1) {
        setSearchResults(results);
      } else {
        setSearchResults(prev => [...prev, ...results]);
      }
      
      setTotalResults(total);
      setCurrentPage(page);
    } catch (err) {
      console.error('Search error:', err);
      setError('حدث خطأ أثناء البحث، يرجى المحاولة مرة أخرى');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (filterType: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  const getSourceInfo = (sourceId: string) => {
    return supportedSources.find(source => source.id === sourceId) || supportedSources[0];
  };

  const getFileTypeInfo = (typeId: string) => {
    return fileTypes.find(type => type.id === typeId) || fileTypes[0];
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto" dir="rtl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            محرك دكان مصمم
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            ابحث عبر جميع المواقع المدعومة واعثر على التصاميم والملفات التي تحتاجها
          </p>
          
          {/* Under Development Notice */}
          <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 border-2 border-orange-200 dark:border-orange-700 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-center space-x-3 space-x-reverse">
              <div className="bg-orange-500 p-2 rounded-lg">
                <AlertCircle className="h-6 w-6 text-white" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-orange-800 dark:text-orange-200 mb-1">
                  🚧 قيد التطوير
                </h3>
                <p className="text-sm text-orange-700 dark:text-orange-300">
                  هذه الميزة قيد التطوير حالياً. سيتم إطلاقها قريباً مع المزيد من المزايا المتقدمة.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6 transition-colors duration-200">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
                placeholder="ابحث عن التصاميم، الصور، الفيديوهات، الخطوط وأكثر..."
                className="w-full pr-10 pl-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-200"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 flex items-center gap-2 transition-colors duration-200"
            >
              <Filter size={20} />
              <span className="hidden md:inline">فلترة</span>
            </button>
            <button
              onClick={() => handleSearch(searchQuery)}
              disabled={isLoading}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
              بحث
            </button>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Source Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">المصدر</label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {supportedSources.map(source => (
                      <label key={source.id} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filters.source.includes(source.id)}
                          onChange={(e) => {
                            const newSources = e.target.checked
                              ? [...filters.source, source.id]
                              : filters.source.filter(s => s !== source.id);
                            handleFilterChange('source', newSources);
                          }}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">{source.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Type Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">نوع الملف</label>
                  <div className="space-y-2">
                    {fileTypes.map(type => (
                      <label key={type.id} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filters.type.includes(type.id)}
                          onChange={(e) => {
                            const newTypes = e.target.checked
                              ? [...filters.type, type.id]
                              : filters.type.filter(t => t !== type.id);
                            handleFilterChange('type', newTypes);
                          }}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">{type.icon} {type.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Premium Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">النوع</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="premium"
                        checked={filters.premium === null}
                        onChange={() => handleFilterChange('premium', null)}
                        className="border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">الكل</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="premium"
                        checked={filters.premium === false}
                        onChange={() => handleFilterChange('premium', false)}
                        className="border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">مجاني</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="premium"
                        checked={filters.premium === true}
                        onChange={() => handleFilterChange('premium', true)}
                        className="border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="mr-2 text-sm text-gray-700 dark:text-gray-300">مدفوع</span>
                    </label>
                  </div>
                </div>

                {/* Sort Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">ترتيب حسب</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 transition-colors duration-200"
                  >
                    <option value="relevance">الأكثر صلة</option>
                    <option value="date">الأحدث</option>
                    <option value="popular">الأكثر شعبية</option>
                    <option value="downloads">الأكثر تحميلاً</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6 flex items-center gap-3 transition-colors duration-200">
            <AlertCircle className="text-red-500" size={20} />
            <span className="text-red-700 dark:text-red-400">{error}</span>
          </div>
        )}

        {/* Results Header */}
        {searchResults.length > 0 && (
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <span className="text-gray-600 dark:text-gray-400">
                {totalResults.toLocaleString()} نتيجة {searchQuery && `لـ "${searchQuery}"`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors duration-200 ${viewMode === 'grid' ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <Grid size={20} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors duration-200 ${viewMode === 'list' ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
              >
                <List size={20} />
              </button>
            </div>
          </div>
        )}

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : 'space-y-4'} mb-8`}>
            {searchResults.map((result) => {
              const sourceInfo = getSourceInfo(result.source);
              const typeInfo = getFileTypeInfo(result.type);
              
              return viewMode === 'grid' ? (
                // Grid View
                <div key={result.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-all duration-200">
                  <div className="relative group">
                    <img
                      src={result.thumbnail}
                      alt={result.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 flex gap-2">
                        <button className="p-2 bg-white rounded-full hover:bg-gray-100">
                          <Eye size={16} />
                        </button>
                        <button className="p-2 bg-white rounded-full hover:bg-gray-100">
                          <Heart size={16} />
                        </button>
                        <button className="p-2 bg-primary-600 text-white rounded-full hover:bg-primary-700">
                          <Download size={16} />
                        </button>
                      </div>
                    </div>
                    {result.premium && (
                      <span className="absolute top-2 right-2 px-2 py-1 bg-yellow-500 text-white text-xs rounded-full">
                        مدفوع
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`w-3 h-3 rounded-full ${sourceInfo.color}`}></span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{sourceInfo.name}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">•</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{typeInfo.icon} {typeInfo.name}</span>
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1 line-clamp-2">{result.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-2">{result.description}</p>
                    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{(result.downloads || 0).toLocaleString()} تحميل</span>
                      <span>{(result.likes || 0).toLocaleString()} إعجاب</span>
                    </div>
                  </div>
                </div>
              ) : (
                // List View
                <div key={result.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 flex gap-4 hover:shadow-md transition-all duration-200">
                  <img
                    src={result.thumbnail}
                    alt={result.title}
                    className="w-24 h-24 object-cover rounded-lg flex-shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`w-3 h-3 rounded-full ${sourceInfo.color}`}></span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{sourceInfo.name}</span>
                      <span className="text-sm text-gray-400 dark:text-gray-500">•</span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{typeInfo.icon} {typeInfo.name}</span>
                      {result.premium && (
                        <>
                          <span className="text-sm text-gray-400 dark:text-gray-500">•</span>
                          <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-xs rounded-full">مدفوع</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">{result.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2 line-clamp-2">{result.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                      <span>بواسطة {result.author}</span>
                      <span>{(result.downloads || 0).toLocaleString()} تحميل</span>
                      <span>{(result.likes || 0).toLocaleString()} إعجاب</span>
                      {result.dimensions && <span>{result.dimensions}</span>}
                      {result.fileSize && <span>{result.fileSize}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200">
                      <Eye size={16} />
                    </button>
                    <button className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200">
                      <Heart size={16} />
                    </button>
                    <button className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
                      <Download size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Load More */}
        {searchResults.length > 0 && !isLoading && (
          <div className="text-center">
            <button
              onClick={() => handleSearch(searchQuery, currentPage + 1)}
              className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
            >
              تحميل المزيد
            </button>
          </div>
        )}

        {/* Loading */}
        {isLoading && searchResults.length === 0 && (
          <div className="text-center py-12">
            <Loader2 className="animate-spin mx-auto mb-4 text-primary-600" size={40} />
            <p className="text-gray-600 dark:text-gray-400">جاري البحث...</p>
          </div>
        )}

        {/* No Results */}
        {!isLoading && searchResults.length === 0 && searchQuery && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="text-gray-400 dark:text-gray-500" size={24} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">لم نجد نتائج</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">حاول استخدام كلمات مفتاحية أخرى أو تقليل الفلاتر</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
                setFilters({
                  source: [],
                  type: [],
                  premium: null,
                  sortBy: 'relevance'
                });
              }}
              className="px-4 py-2 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors duration-200"
            >
              مسح البحث
            </button>
          </div>
        )}

        {/* Welcome State */}
        {!searchQuery && searchResults.length === 0 && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="text-white" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              مرحباً بك في محرك دكان مصمم
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-2xl mx-auto">
              ابحث عبر ملايين التصاميم والصور والفيديوهات من أفضل المواقع العالمية في مكان واحد. 
              نوفر لك إمكانية الوصول إلى محتوى عالي الجودة من {supportedSources.length} موقع مختلف.
            </p>
            
            {/* Supported Sources */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
              {supportedSources.map(source => (
                <div key={source.id} className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-sm transition-all duration-200">
                  <div className={`w-8 h-8 ${source.color} rounded-full mb-2`}></div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{source.name}</span>
                </div>
              ))}
            </div>

            {/* Popular Searches */}
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">عمليات البحث الشائعة</h3>
              <div className="flex flex-wrap justify-center gap-2">
                {['Arabic calligraphy', 'Logo design', 'Business cards', 'Social media templates', 'Illustrations', 'Stock photos', 'Icons', 'Presentations'].map(term => (
                  <button
                    key={term}
                    onClick={() => {
                      setSearchQuery(term);
                      handleSearch(term);
                    }}
                    className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200 text-sm"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
