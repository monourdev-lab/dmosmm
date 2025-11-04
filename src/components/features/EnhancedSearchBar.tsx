'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  AlertCircle, 
  CheckCircle, 
  Sparkles, 
  Clock, 
  Link2,
  X,
  Loader2,
  Globe,
  Zap
} from 'lucide-react';
import { isValidUrl, extractDomain } from '@/lib/utils';

interface EnhancedSearchBarProps {
  onSearch: (url: string) => Promise<void>;
  isLoading: boolean;
  error: string;
  hasResults: boolean;
}

const SUPPORTED_DOMAINS = [
  'shutterstock.com',
  'gettyimages.com', 
  'freepik.com',
  'adobe.com',
  'pexels.com'
];

const EXAMPLE_URLS = [
  'https://www.shutterstock.com/image-vector/set-ramadan-kareem-labels-eid-offer-1385292311',
  'https://www.freepik.com/free-vector/ramadan-kareem-greeting-design_12345678.htm',
  'https://www.pexels.com/photo/green-leafed-trees-forest-1103970/'
];

export default function EnhancedSearchBar({ 
  onSearch, 
  isLoading, 
  error, 
  hasResults 
}: EnhancedSearchBarProps) {
  const [url, setUrl] = useState('');
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches] = useState<string[]>([
    'https://www.shutterstock.com/image-vector/set-ramadan-kareem-labels-eid-offer-1385292311'
  ]);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionRef = useRef<HTMLDivElement>(null);

  // Debounced URL validation
  useEffect(() => {
    const timer = setTimeout(() => {
      if (url.trim()) {
        const valid = isValidUrl(url);
        setIsValid(valid);
      } else {
        setIsValid(null);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [url]);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleInputChange = (value: string) => {
    setUrl(value);
    setShowSuggestions(value.length > 0);
  };

  const handleSearch = async (searchUrl?: string) => {
    const targetUrl = searchUrl || url;
    if (!targetUrl.trim()) return;
    
    setShowSuggestions(false);
    await onSearch(targetUrl);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pastedData = e.clipboardData.getData('text');
    if (isValidUrl(pastedData)) {
      e.preventDefault();
      setUrl(pastedData);
      // Auto-search after paste if valid
      setTimeout(() => handleSearch(pastedData), 100);
    }
  };

  const clearInput = () => {
    setUrl('');
    setIsValid(null);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const selectExample = (exampleUrl: string) => {
    setUrl(exampleUrl);
    setShowSuggestions(false);
    handleSearch(exampleUrl);
  };

  const getDomainStatus = (inputUrl: string) => {
    if (!inputUrl) return null;
    const domain = extractDomain(inputUrl);
    return SUPPORTED_DOMAINS.includes(domain) ? 'supported' : 'unsupported';
  };

  const domainStatus = getDomainStatus(url);

  return (
    <div className="max-w-3xl mx-auto relative">
      {/* Main Search Container */}
      <div className="relative">
        {/* Search Bar */}
        <div className={`
          relative overflow-hidden bg-white dark:bg-gray-800 rounded-2xl shadow-xl dark:shadow-none border dark:border-gray-700 transition-all duration-300
          ${isLoading ? 'border-blue-300 shadow-blue-100 dark:shadow-none' : 
            error ? 'border-red-300 shadow-red-100 dark:shadow-none' : 
            isValid === true ? 'border-green-300 shadow-green-100 dark:shadow-none' : 
            isValid === false ? 'border-red-300 shadow-red-100 dark:shadow-none' : 
            'border-gray-200 hover:border-gray-300 focus-within:border-blue-400 focus-within:shadow-blue-100 dark:focus-within:shadow-none'
          }
        `}>
          {/* Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 opacity-50 dark:from-blue-900/10 dark:via-purple-900/10 dark:to-pink-900/10 dark:opacity-40"></div>
          
          <div className="relative flex items-center p-2">
            {/* Input Field */}
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyPress={handleKeyPress}
                onPaste={handlePaste}
                onFocus={() => setShowSuggestions(url.length > 0)}
                placeholder="ادخل رابط الملف من أي موقع مدعوم..."
                className="w-full px-4 py-4 text-right placeholder:text-gray-400 dark:placeholder:text-gray-500 bg-transparent border-0 focus:ring-0 focus:outline-none text-lg text-gray-900 dark:text-gray-100"
                dir="rtl"
                disabled={isLoading}
              />
              
              {/* Input Status Icons */}
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 flex items-center space-x-2 space-x-reverse">
                {isLoading && (
                  <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                )}
                {!isLoading && url && (
                  <>
                    {isValid === true && (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    )}
                    {isValid === false && (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <button
                      onClick={clearInput}
                      className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                    >
                      <X className="w-4 h-4 text-gray-400 dark:text-gray-300" />
                    </button>
                  </>
                )}
                {!url && <Link2 className="w-5 h-5 text-gray-300 dark:text-gray-500" />}
              </div>
            </div>

            {/* Search Button */}
            <button
              onClick={() => handleSearch()}
              disabled={isLoading || !url.trim()}
              className={`
                ml-2 px-6 py-4 font-semibold rounded-xl transition-all duration-300 flex items-center gap-2 whitespace-nowrap
                ${isLoading || !url.trim()
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl transform hover:scale-105'
                }
              `}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="hidden sm:inline">جاري البحث...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span className="hidden sm:inline">بحث</span>
                </>
              )}
            </button>
          </div>

          {/* Domain Status Bar */}
          {url && domainStatus && (
            <div className={`
              px-4 py-2 text-sm border-t
              ${domainStatus === 'supported' 
                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-100 dark:border-green-800' 
                : 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-100 dark:border-yellow-800'
              }
            `}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  {domainStatus === 'supported' 
                    ? `✅ ${extractDomain(url)} مدعوم` 
                    : `⚠️ ${extractDomain(url)} قد يحتاج معالجة خاصة`
                  }
                </span>
                {domainStatus === 'supported' && (
                  <span className="flex items-center gap-1 text-xs">
                    <Zap className="w-3 h-3" />
                    استخراج سريع
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && (
          <div 
            ref={suggestionRef}
            className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden"
          >
            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-3">
                  <Clock className="w-4 h-4" />
                  البحث الأخير
                </div>
                {recentSearches.map((recent, index) => (
                  <button
                    key={index}
                    onClick={() => selectExample(recent)}
                    className="w-full text-right p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors text-sm text-gray-700 dark:text-gray-200 truncate"
                  >
                    {recent}
                  </button>
                ))}
              </div>
            )}

            {/* Example URLs */}
            <div className="p-4">
              <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-3">
                <Sparkles className="w-4 h-4" />
                أمثلة للتجربة
              </div>
              {EXAMPLE_URLS.map((example, index) => (
                <button
                  key={index}
                  onClick={() => selectExample(example)}
                  className="w-full text-right p-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-900/20 dark:hover:to-purple-900/20 rounded-lg transition-all duration-200 text-sm group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300 truncate">{example}</span>
                    <span className="text-xs text-blue-500 dark:text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity">
                      جرب
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Status Messages */}
      <div className="mt-4 min-h-[24px]">
        {error && (
          <div className="flex items-center justify-center gap-2 text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}
        
        {!error && hasResults && (
          <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-300 bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
            <CheckCircle size={18} />
            <span>تم العثور على الملف بنجاح! 🎉</span>
          </div>
        )}
      </div>

      {/* Quick Tips */}
      {!url && !isLoading && (
        <div className="mt-6 text-center">
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
            💡 يمكنك لصق رابط مباشرة من الحافظة أو اختيار مثال للتجربة
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {SUPPORTED_DOMAINS.slice(0, 4).map((domain) => (
              <span 
                key={domain}
                className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300 text-xs rounded-full"
              >
                {domain}
              </span>
            ))}
            <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-300 text-xs rounded-full">
              +12 موقع آخر
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
