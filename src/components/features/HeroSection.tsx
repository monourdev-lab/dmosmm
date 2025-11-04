'use client';

import { useState, useEffect } from 'react';
import { isValidUrl } from '@/lib/utils';
import CompactFilePreview from '@/components/features/CompactFilePreview';
import EnhancedSearchBar from './EnhancedSearchBar';
import type { FilePreview } from '@/types';
import {useTranslations} from 'next-intl';
export default function HeroSection() {
  const t = useTranslations('HomePage.hero_section');
  const [isLoading, setIsLoading] = useState(false);
  const [preview, setPreview] = useState<FilePreview | null>(null);
  const [error, setError] = useState('');
  const [particles, setParticles] = useState<Array<{left: string, top: string, delay: string, duration: string}>>([]);
  
  // Generate particles only on client-side to avoid hydration mismatch
  useEffect(() => {
    const newParticles = Array(12).fill(null).map(() => ({
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      delay: `${Math.random() * 5}s`,
      duration: `${4 + Math.random() * 4}s`
    }));
    setParticles(newParticles);
  }, []);

  const handleSearch = async (searchUrl: string) => {
    if (!searchUrl.trim()) {
      setError(t('search_bar.error_empty'));
      return;
    }

    if (!isValidUrl(searchUrl)) {
      setError(t('search_bar.error_invalid'));
      return;
    }

    setIsLoading(true);
    setError('');
    setPreview(null);

    try {
      // Call the preview API endpoint
      const response = await fetch('/api/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: searchUrl }),
      });

      const result = await response.json();
      
      if (result.success && result.data) {
        setPreview(result.data);
      } else {
        setError(result.message || t('search_bar.error_not_found'));
      }
    } catch (error) {
      console.error('Preview API error:', error);
      setError(t('search_bar.error_processing'));
    } finally {
      setIsLoading(false);
    }
  };

  const sectionClass = 'relative min-h-screen flex items-center justify-center overflow-hidden';

  return (
    <section className={sectionClass}>
      {/* Enhanced Multi-layer Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/20 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" />
      <div className="absolute inset-0 bg-gradient-to-tr from-primary-50/20 via-transparent to-secondary-50/20 dark:from-primary-900/10 dark:via-transparent dark:to-secondary-900/10" />
      
      {/* Advanced Animated background elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-primary-300/20 to-secondary-300/20 dark:from-primary-600/15 dark:to-secondary-600/15 rounded-full blur-3xl animate-float" />
      <div className="absolute top-3/4 right-1/4 w-64 h-64 bg-gradient-to-br from-secondary-300/15 to-blue-300/25 dark:from-secondary-600/10 dark:to-blue-600/20 rounded-full blur-3xl animate-float-delayed" />
      <div className="absolute bottom-1/4 left-1/2 w-48 h-48 bg-gradient-to-br from-purple-300/30 to-pink-300/20 dark:from-purple-600/20 dark:to-pink-600/15 rounded-full blur-2xl animate-float-slow" />
      <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-gradient-to-br from-yellow-300/25 to-orange-300/15 dark:from-yellow-500/20 dark:to-orange-500/10 rounded-full blur-xl animate-pulse" style={{animationDelay: '3s'}} />
      
      {/* Geometric decorations */}
      <div className="absolute top-20 left-20 w-4 h-4 bg-primary-400/30 dark:bg-primary-500/40 rounded-full animate-bounce" style={{animationDelay: '2s'}} />
      <div className="absolute top-40 right-32 w-3 h-3 bg-secondary-400/40 dark:bg-secondary-500/50 rotate-45 animate-spin" style={{animationDuration: '8s', animationDelay: '1s'}} />
      <div className="absolute bottom-32 left-16 w-6 h-6 border-2 border-primary-300/30 dark:border-primary-500/40 rounded-full animate-pulse" style={{animationDelay: '4s'}} />
      <div className="absolute bottom-20 right-20 w-2 h-2 bg-purple-400/50 dark:bg-purple-500/60 rounded-full animate-ping" style={{animationDelay: '1.5s'}} />
      
      {/* Enhanced Square Pattern Background */}
      <div className="absolute inset-0 opacity-[0.05] animate-square-pattern">
        <div className="w-full h-full" style={{
          backgroundImage: `
            linear-gradient(90deg, #6366f1 1px, transparent 1px),
            linear-gradient(180deg, #6366f1 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }} />
      </div>
      
      {/* Additional subtle square overlay */}
      <div className="absolute inset-0 opacity-[0.03]">
        <div className="w-full h-full" style={{
          backgroundImage: `
            linear-gradient(90deg, #8b5cf6 1px, transparent 1px),
            linear-gradient(180deg, #8b5cf6 1px, transparent 1px)
          `,
          backgroundSize: '80px 80px',
          transform: 'translate(20px, 20px)'
        }} />
      </div>
      
      {/* Floating particles effect */}
      <div className="absolute inset-0">
        {particles.map((particle, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-primary-400/20 dark:bg-primary-500/30 rounded-full animate-float-particles"
            style={{
              left: particle.left,
              top: particle.top,
              animationDelay: particle.delay,
              animationDuration: particle.duration
            }}
          />
        ))}
      </div>
      
      <div className="relative max-w-5xl mx-auto px-6 text-center z-10">
        {/* Enhanced Badge with multiple elements */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex items-center gap-3 px-6 py-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border border-primary-200/50 dark:border-primary-700/50 rounded-full text-primary-700 dark:text-primary-300 font-semibold text-sm shadow-2xl hover:shadow-3xl hover:scale-105 transition-all duration-300 group">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-green-700 dark:text-green-400 font-bold">{t('badge.available_now')}</span>
            </div>
            <div className="h-4 w-px bg-primary-200 dark:bg-primary-600" />
            <span className="group-hover:text-primary-800 dark:group-hover:text-primary-200 transition-colors">{t('badge.supported_sites')}</span>
            <div className="w-5 h-5 bg-primary-100 dark:bg-primary-800 rounded-full flex items-center justify-center">
              <span className="text-xs font-bold text-primary-600 dark:text-primary-300">✨</span>
            </div>
          </div>
        </div>

        {/* Enhanced Main Title with better typography */}
        <h1 className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black bg-gradient-to-r from-gray-900 via-primary-600 to-secondary-600 dark:from-gray-100 dark:via-primary-400 dark:to-secondary-400 bg-clip-text text-transparent mb-8 max-w-6xl mx-auto arabic-text hero-title gradient-text-arabic whitespace-nowrap overflow-hidden" style={{ padding: '1rem', wordSpacing: 'normal', letterSpacing: 'normal' }}>
          {t('title')}
        </h1>
        
        {/* Enhanced Subtitle with highlights */}
        <div className="mb-12">
          <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 mb-4 max-w-4xl mx-auto leading-relaxed">
            {t('subtitle')}
          </p>
          <div className="flex flex-wrap justify-center items-center gap-6 text-sm font-medium text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full" />
              <span>{t('highlights.save_80')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full" />
              <span>{t('highlights.instant_download')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-purple-400 rounded-full" />
              <span>{t('highlights.original_quality')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-yellow-400 rounded-full" />
              <span>{t('highlights.support')}</span>
            </div>
          </div>
        </div>

        {/* Enhanced Search Bar */}
        <EnhancedSearchBar
          onSearch={handleSearch}
          isLoading={isLoading}
          error={error}
          hasResults={!!preview}
        />

        {/* File Preview */}
        {preview && (
          <div className="mt-8 animate-slide-up">
            <CompactFilePreview preview={preview} />
          </div>
        )}
      </div>
    </section>
  );
}
