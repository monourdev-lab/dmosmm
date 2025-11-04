'use client';

import Image from 'next/image';
import { Download, Star, Share2, Eye, Clock, Tag, FileImage, AlertCircle, CreditCard } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import { useSession } from 'next-auth/react';
import type { FilePreview } from '@/types';

interface FilePreviewCardProps {
  preview: FilePreview;
}

export default function FilePreviewCard({ preview }: FilePreviewCardProps) {
  const { data: session } = useSession();
  const { credits, refreshCredits, loading: creditsLoading } = useUserCredits();
  const [providerCost, setProviderCost] = useState<number>(1);
  const [providerInfo, setProviderInfo] = useState<{ displayName: string; displayNameAr: string } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Fetch provider credit cost when component mounts or provider changes
  useEffect(() => {
    const fetchProviderCost = async () => {
      try {
        const response = await fetch('/api/credits/provider-costs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: preview.provider })
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            setProviderCost(data.data.credits);
            setProviderInfo({
              displayName: data.data.displayName,
              displayNameAr: data.data.displayNameAr
            });
          }
        }
      } catch (error) {
        console.error('Error fetching provider cost:', error);
      }
    };

    if (preview.provider) {
      fetchProviderCost();
    }
  }, [preview.provider]);

  const handleDownload = async () => {
    if (!session?.user?.email || !preview.isAvailable) {
      return;
    }

    // Check if user has sufficient credits
    if (credits !== null && credits < providerCost) {
      alert(`رصيد غير كافي! تحتاج إلى ${providerCost} نقطة لتحميل هذا الملف من ${providerInfo?.displayNameAr || preview.provider}. رصيدك الحالي: ${credits} نقطة.`);
      return;
    }

    try {
      console.log('🚀 Starting download process...');
      setIsDownloading(true);
      
      console.log('📤 Sending download request:', {
        url: preview.url || preview.id,
        source: preview.provider,
        imageId: preview.id
      });
      
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: preview.url || preview.id,
          source: preview.provider,
          imageId: preview.id
        })
      });
      
      console.log('📡 Response received:', {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText
      });
      
      const result = await response.json();
      console.log('📄 Response data:', result);
      
      if (result.success && result.data?.downloadUrl) {
        console.log('✅ Download successful! Opening:', result.data.downloadUrl);
        // Open download in new tab
        const newTab = window.open(result.data.downloadUrl, '_blank');
        console.log('🆕 New tab opened:', !!newTab);
        
        // Refresh user credits after successful download
        refreshCredits();
        console.log('🔄 Credits refreshed');
      } else {
        console.error('❌ Download failed:', result);
        alert(`فشل التحميل: ${result.message || 'حدث خطأ غير متوقع'}`);
      }
    } catch (error) {
      console.error('💥 Download error:', error);
      alert('حدث خطأ أثناء التحميل. يرجى المحاولة مرة أخرى.');
    } finally {
      console.log('🏁 Download process finished, setting loading to false');
      setIsDownloading(false);
    }
  };

  const handleFavorite = () => {
    // TODO: Implement favorite logic
    console.log('Add to favorites:', preview.id);
  };

  const handleShare = () => {
    // TODO: Implement share logic
    console.log('Share file:', preview.id);
  };

  const getFileTypeIcon = () => {
    switch (preview.fileType) {
      case 'image':
        return <FileImage className="text-green-500" size={20} />;
      case 'vector':
        return <FileImage className="text-purple-500" size={20} />;
      case 'video':
        return <FileImage className="text-red-500" size={20} />;
      case 'audio':
        return <FileImage className="text-blue-500" size={20} />;
      default:
        return <FileImage className="text-gray-500" size={20} />;
    }
  };

  const getFileTypeName = () => {
    const types: Record<string, string> = {
      image: 'صورة',
      vector: 'فيكتور',
      video: 'فيديو',
      audio: 'صوت',
      document: 'مستند',
      other: 'آخر',
    };
    return types[preview.fileType] || 'ملف';
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-accent-100 overflow-hidden max-w-4xl mx-auto">
      <div className="md:flex">
        {/* Image Preview */}
        <div className="md:w-1/2 relative">
          {preview.thumbnailUrl ? (
            <Image
              src={preview.thumbnailUrl}
              alt={preview.title}
              width={400}
              height={300}
              className="w-full h-64 md:h-full object-cover"
            />
          ) : (
            <div className="w-full h-64 md:h-full bg-accent-100 flex items-center justify-center">
              <FileImage size={64} className="text-accent-400" />
            </div>
          )}
          
          {/* File Type Badge */}
          <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full flex items-center space-x-2 space-x-reverse">
            {getFileTypeIcon()}
            <span className="text-sm font-medium">{getFileTypeName()}</span>
          </div>
        </div>

        {/* File Details */}
        <div className="md:w-1/2 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h3 className="text-xl font-bold text-accent-900 mb-2 line-clamp-2">
                {preview.title}
              </h3>
              <p className="text-accent-600 text-sm mb-3 line-clamp-2">
                {preview.description}
              </p>
            </div>
          </div>

          {/* File Info */}
          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-accent-500">المصدر:</span>
              <span className="font-medium text-accent-700">{preview.provider}</span>
            </div>
            
            {preview.fileSize && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-accent-500">حجم الملف:</span>
                <span className="font-medium text-accent-700">{preview.fileSize}</span>
              </div>
            )}
            
            {preview.dimensions && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-accent-500">الأبعاد:</span>
                <span className="font-medium text-accent-700">{preview.dimensions}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <span className="text-accent-500">الحالة:</span>
              <span className={`font-medium ${preview.isAvailable ? 'text-green-600' : 'text-red-600'}`}>
                {preview.isAvailable ? 'متاح للتحميل' : 'غير متاح'}
              </span>
            </div>
          </div>

          {/* Tags */}
          {preview.tags && preview.tags.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center space-x-2 space-x-reverse mb-2">
                <Tag size={16} className="text-accent-400" />
                <span className="text-sm text-accent-500">العلامات:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {preview.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-accent-100 text-accent-700 text-xs rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleDownload}
              disabled={!preview.isAvailable || isDownloading || (credits !== null && credits < providerCost)}
              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-4 py-3 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDownloading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>جاري التحميل...</span>
                </>
              ) : (
                <>
                  <Download size={20} />
                  <span>تحميل الملف ({providerCost} نقطة)</span>
                </>
              )}
            </button>
            
            <div className="flex gap-2">
              <button
                onClick={handleFavorite}
                className="flex items-center justify-center px-4 py-3 border border-accent-300 rounded-xl hover:bg-accent-50 transition-colors"
              >
                <Star size={20} className="text-accent-600" />
              </button>
              
              <button
                onClick={handleShare}
                className="flex items-center justify-center px-4 py-3 border border-accent-300 rounded-xl hover:bg-accent-50 transition-colors"
              >
                <Share2 size={20} className="text-accent-600" />
              </button>
            </div>
          </div>

          {/* Credit Information Notice */}
          {session?.user && (
            <div className={`mt-4 p-3 rounded-lg border ${
              credits !== null && credits < providerCost 
                ? 'bg-red-50 border-red-200' 
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-start space-x-3 space-x-reverse">
                <div className="flex-shrink-0">
                  {credits !== null && credits < providerCost ? (
                    <AlertCircle className="text-red-500" size={18} />
                  ) : (
                    <CreditCard className="text-blue-500" size={18} />
                  )}
                </div>
                <div className="flex-1">
                  <div className={`text-sm ${
                    credits !== null && credits < providerCost 
                      ? 'text-red-700' 
                      : 'text-blue-700'
                  }`}>
                    {credits !== null && credits < providerCost ? (
                      <>
                        <p className="font-medium mb-1">رصيد غير كافي!</p>
                        <p>
                          تحتاج إلى <span className="font-bold">{providerCost}</span> نقطة لتحميل هذا الملف من {providerInfo?.displayNameAr || preview.provider}.
                        </p>
                        <p>
                          رصيدك الحالي: <span className="font-bold">{credits}</span> نقطة.
                          تحتاج إلى <span className="font-bold text-red-600">{providerCost - credits}</span> نقطة إضافية.
                        </p>
                      </>
                    ) : (
                      <>
                        <p>
                          💰 تكلفة التحميل: <span className="font-bold">{providerCost}</span> نقطة من {providerInfo?.displayNameAr || preview.provider}
                        </p>
                        {credits !== null && (
                          <p>
                            رصيدك الحالي: <span className="font-bold">{credits}</span> نقطة 
                            {credits >= providerCost && (
                              <span className="text-green-600">(كافي للتحميل)</span>
                            )}
                          </p>
                        )}
                      </>
                    )}
                    <button 
                      className="font-medium underline hover:no-underline mt-2 block"
                      onClick={() => window.open('/dashboard/billing', '_blank')}
                    >
                      عرض الخطط وشراء نقاط إضافية
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Guest User Notice */}
          {!session?.user && (
            <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-start space-x-3 space-x-reverse">
                <AlertCircle className="text-yellow-500 flex-shrink-0" size={18} />
                <div className="text-sm text-yellow-700">
                  <p className="font-medium mb-1">مطلوب تسجيل الدخول</p>
                  <p>يجب تسجيل الدخول أولاً لتحميل الملفات.</p>
                  <button 
                    className="font-medium underline hover:no-underline mt-2"
                    onClick={() => window.location.href = '/login'}
                  >
                    تسجيل الدخول الآن
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
