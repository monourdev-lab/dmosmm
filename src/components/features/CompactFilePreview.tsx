'use client';

import Image from 'next/image';
import { Download, CheckCircle, FileImage, ExternalLink } from 'lucide-react';
import type { FilePreview } from '@/types';

interface CompactFilePreviewProps {
  preview: FilePreview;
}

export default function CompactFilePreview({ preview }: CompactFilePreviewProps) {
  const handleDownload = () => {
    // Redirect to signup page
    window.location.href = '/auth/signup';
  };

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/80 p-4 max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-center gap-4">
        {/* Thumbnail */}
        <div className="flex-shrink-0">
          {preview.thumbnailUrl ? (
            <Image
              src={preview.thumbnailUrl}
              alt={preview.title}
              width={80}
              height={80}
              className="w-20 h-20 object-cover rounded-xl border border-gray-200"
            />
          ) : (
            <div className="w-20 h-20 bg-gray-100 rounded-xl flex items-center justify-center border border-gray-200">
              <FileImage size={24} className="text-gray-400" />
            </div>
          )}
        </div>

        {/* File Info */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h3 className="font-semibold text-gray-900 text-lg leading-tight truncate mb-1">
            {preview.title}
          </h3>
          
          {/* ID and Provider */}
          <div className="text-sm text-gray-600 space-y-1">
            {preview.id && (
              <div>ID: <span className="font-medium">{preview.id}</span></div>
            )}
            <div>المصدر: <span className="font-medium">{preview.provider}</span></div>
          </div>
        </div>

        {/* Download Button */}
        <div className="flex-shrink-0">
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition-colors"
          >
            <Download size={16} />
            <span>تحميل</span>
          </button>
        </div>
      </div>
    </div>
  );
}
