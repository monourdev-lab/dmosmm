'use client';

import { useState } from 'react';
import { Download, Eye, Heart, ExternalLink } from 'lucide-react';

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

interface SourceInfo {
  id: string;
  name: string;
  color: string;
}

interface TypeInfo {
  id: string;
  name: string;
  icon: string;
}

interface SearchResultCardProps {
  result: SearchResult;
  sourceInfo: SourceInfo;
  typeInfo: TypeInfo;
  viewMode: 'grid' | 'list';
  onPreview?: (result: SearchResult) => void;
  onLike?: (result: SearchResult) => void;
  onDownload?: (result: SearchResult) => void;
}

export default function SearchResultCard({ 
  result, 
  sourceInfo, 
  typeInfo, 
  viewMode,
  onPreview,
  onLike,
  onDownload
}: SearchResultCardProps) {
  const [isLiked, setIsLiked] = useState(false);

  const handleLike = () => {
    setIsLiked(!isLiked);
    onLike?.(result);
  };

  const handlePreview = () => {
    onPreview?.(result);
  };

  const handleDownload = () => {
    onDownload?.(result);
  };

  if (viewMode === 'grid') {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
        <div className="relative group">
          <img
            src={result.thumbnail}
            alt={result.title}
            className="w-full h-48 object-cover"
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 flex gap-2">
              <button 
                onClick={handlePreview}
                className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                title="معاينة"
              >
                <Eye size={16} />
              </button>
              <button 
                onClick={handleLike}
                className={`p-2 rounded-full transition-colors ${
                  isLiked 
                    ? 'bg-red-500 text-white hover:bg-red-600' 
                    : 'bg-white hover:bg-gray-100'
                }`}
                title="إعجاب"
              >
                <Heart size={16} className={isLiked ? 'fill-current' : ''} />
              </button>
              <button 
                onClick={handleDownload}
                className="p-2 bg-primary-600 text-white rounded-full hover:bg-primary-700 transition-colors"
                title="تحميل"
              >
                <Download size={16} />
              </button>
            </div>
          </div>
          {result.premium && (
            <span className="absolute top-2 right-2 px-2 py-1 bg-yellow-500 text-white text-xs rounded-full">
              مدفوع
            </span>
          )}
          <a 
            href={result.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute top-2 left-2 p-1 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-75 transition-all opacity-0 group-hover:opacity-100"
            title={`فتح في ${sourceInfo.name}`}
          >
            <ExternalLink size={12} />
          </a>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-3 h-3 rounded-full ${sourceInfo.color}`}></span>
            <span className="text-xs text-gray-500">{sourceInfo.name}</span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500">{typeInfo.icon} {typeInfo.name}</span>
          </div>
          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{result.title}</h3>
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">{result.description}</p>
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>{result.downloads.toLocaleString()} تحميل</span>
            <span className={`${isLiked ? 'text-red-500' : ''}`}>
              {(result.likes + (isLiked ? 1 : 0)).toLocaleString()} إعجاب
            </span>
          </div>
          {result.tags && result.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {result.tags.slice(0, 3).map(tag => (
                <span 
                  key={tag}
                  className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                >
                  #{tag}
                </span>
              ))}
              {result.tags.length > 3 && (
                <span className="text-xs text-gray-400">+{result.tags.length - 3}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex gap-4 hover:shadow-md transition-shadow">
      <div className="relative group flex-shrink-0">
        <img
          src={result.thumbnail}
          alt={result.title}
          className="w-24 h-24 object-cover rounded-lg"
        />
        <a 
          href={result.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-1 left-1 p-1 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-75 transition-all opacity-0 group-hover:opacity-100"
          title={`فتح في ${sourceInfo.name}`}
        >
          <ExternalLink size={10} />
        </a>
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <span className={`w-3 h-3 rounded-full ${sourceInfo.color}`}></span>
          <span className="text-sm text-gray-500">{sourceInfo.name}</span>
          <span className="text-sm text-gray-400">•</span>
          <span className="text-sm text-gray-500">{typeInfo.icon} {typeInfo.name}</span>
          {result.premium && (
            <>
              <span className="text-sm text-gray-400">•</span>
              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">مدفوع</span>
            </>
          )}
        </div>
        <h3 className="font-semibold text-gray-900 mb-1">{result.title}</h3>
        <p className="text-sm text-gray-600 mb-2 line-clamp-2">{result.description}</p>
        <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
          <span>بواسطة {result.author}</span>
          <span>{result.downloads.toLocaleString()} تحميل</span>
          <span className={`${isLiked ? 'text-red-500' : ''}`}>
            {(result.likes + (isLiked ? 1 : 0)).toLocaleString()} إعجاب
          </span>
          {result.dimensions && <span>{result.dimensions}</span>}
          {result.fileSize && <span>{result.fileSize}</span>}
        </div>
        {result.tags && result.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {result.tags.slice(0, 4).map(tag => (
              <span 
                key={tag}
                className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
              >
                #{tag}
              </span>
            ))}
            {result.tags.length > 4 && (
              <span className="text-xs text-gray-400">+{result.tags.length - 4}</span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 flex-shrink-0">
        <button 
          onClick={handlePreview}
          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          title="معاينة"
        >
          <Eye size={16} />
        </button>
        <button 
          onClick={handleLike}
          className={`p-2 rounded-lg transition-colors ${
            isLiked 
              ? 'text-red-500 bg-red-50 hover:bg-red-100' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
          title="إعجاب"
        >
          <Heart size={16} className={isLiked ? 'fill-current' : ''} />
        </button>
        <button 
          onClick={handleDownload}
          className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          title="تحميل"
        >
          <Download size={16} />
        </button>
      </div>
    </div>
  );
}
