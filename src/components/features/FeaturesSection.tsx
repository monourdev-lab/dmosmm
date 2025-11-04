'use client';

import { Download, Shield, Zap, Users, Clock, Star, Globe } from 'lucide-react';
import {useTranslations} from 'next-intl';

export default function FeaturesSection() {
  const t = useTranslations('HomePage.features_section');

  const features = [
    {
      icon: Download,
      title: t('features.0.title'),
      description: t('features.0.description'),
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      icon: Shield,
      title: t('features.1.title'),
      description: t('features.1.description'),
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      icon: Zap,
      title: t('features.2.title'),
      description: t('features.2.description'),
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
    },
    {
      icon: Globe,
      title: t('features.3.title'),
      description: t('features.3.description'),
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      icon: Users,
      title: t('features.4.title'),
      description: t('features.4.description'),
      color: 'text-red-600',
      bgColor: 'bg-red-100',
    },
    {
      icon: Star,
      title: t('features.5.title'),
      description: t('features.5.description'),
      color: 'text-pink-600',
      bgColor: 'bg-pink-100',
    },
  ];

  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-white to-blue-50/30 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 rounded-full text-sm font-medium mb-4">
            <Star className="w-4 h-4" />
            <span>{t('title')}</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 dark:text-white mb-6">
            {t('heading')}
          </h2>
          <p className="text-xl text-accent-600 dark:text-gray-300 max-w-3xl mx-auto">
            {t('subheading')}
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="group relative bg-white dark:bg-gray-800 border-2 border-accent-100 dark:border-gray-700 rounded-3xl p-8 hover:shadow-2xl hover:border-primary-200 dark:hover:border-primary-700 transition-all duration-500 hover:-translate-y-2 overflow-hidden"
              >
                {/* Background gradient on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 to-transparent dark:from-primary-900/20 dark:to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                {/* Icon */}
                <div className={`relative w-20 h-20 ${feature.bgColor} dark:bg-opacity-20 rounded-3xl flex items-center justify-center mb-6 group-hover:scale-110 transition-all duration-500 shadow-lg group-hover:shadow-xl`}>
                  <Icon className={`${feature.color} dark:text-primary-300 group-hover:scale-110 transition-transform duration-500`} size={36} />
                </div>

                {/* Content */}
                <h3 className="relative text-xl font-bold text-accent-900 dark:text-white mb-4 group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="relative text-accent-600 dark:text-gray-300 leading-relaxed group-hover:text-accent-700 dark:group-hover:text-gray-200 transition-colors duration-300">
                  {feature.description}
                </p>
                
                {/* Removed heart icon overlay */}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
