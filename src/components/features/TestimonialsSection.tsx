'use client';

import { Star, Quote } from 'lucide-react';
import { useState, useEffect } from 'react';
import {useTranslations} from 'next-intl';

export default function TestimonialsSection() {
  const t = useTranslations('HomePage.testimonials_section');

  const testimonials = [
    {
      id: 1,
      name: t('testimonials.0.name'),
      role: t('testimonials.0.role'),
      company: t('testimonials.0.company'),
      content: t('testimonials.0.content'),
      rating: 5,
      avatar: 'س',
      color: 'bg-pink-500'
    },
    {
      id: 2,
      name: t('testimonials.1.name'),
      role: t('testimonials.1.role'),
      company: t('testimonials.1.company'),
      content: t('testimonials.1.content'),
      rating: 5,
      avatar: 'م',
      color: 'bg-blue-500'
    },
    {
      id: 3,
      name: t('testimonials.2.name'),
      role: t('testimonials.2.role'),
      company: t('testimonials.2.company'),
      content: t('testimonials.2.content'),
      rating: 5,
      avatar: 'ف',
      color: 'bg-green-500'
    },
    {
      id: 4,
      name: t('testimonials.3.name'),
      role: t('testimonials.3.role'),
      company: t('testimonials.3.company'),
      content: t('testimonials.3.content'),
      rating: 5,
      avatar: 'أ',
      color: 'bg-purple-500'
    },
    {
      id: 5,
      name: t('testimonials.4.name'),
      role: t('testimonials.4.role'),
      company: t('testimonials.4.company'),
      content: t('testimonials.4.content'),
      rating: 5,
      avatar: 'ل',
      color: 'bg-indigo-500'
    },
    {
      id: 6,
      name: t('testimonials.5.name'),
      role: t('testimonials.5.role'),
      company: t('testimonials.5.company'),
      content: t('testimonials.5.content'),
      rating: 5,
      avatar: 'ع',
      color: 'bg-red-500'
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const currentTestimonial = testimonials[currentIndex];

  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 dark:text-white mb-6">
            {t('heading')}
          </h2>
          <p className="text-xl text-accent-600 dark:text-gray-300 max-w-3xl mx-auto">
            {t('subheading')}
          </p>
        </div>

        {/* Main Testimonial */}
        <div className="max-w-4xl mx-auto mb-16">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 md:p-12 shadow-2xl border border-accent-100 dark:border-gray-700 relative">
            {/* Quote Icon */}
            <div className="absolute top-6 right-6 text-primary-200 dark:text-primary-700">
              <Quote size={48} />
            </div>

            {/* Rating */}
            <div className="flex justify-center mb-8">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className="w-8 h-8 text-yellow-400 fill-current"
                />
              ))}
            </div>

            {/* Content */}
            <blockquote className="text-xl md:text-2xl text-accent-700 dark:text-gray-200 text-center leading-relaxed mb-8 relative z-10">
              "{currentTestimonial.content}"
            </blockquote>

            {/* Author */}
            <div className="flex items-center justify-center space-x-6 space-x-reverse">
              <div className={`w-16 h-16 ${currentTestimonial.color} rounded-full flex items-center justify-center shadow-lg`}>
                <span className="text-white font-bold text-xl">{currentTestimonial.avatar}</span>
              </div>
              <div className="text-center">
                <div className="font-bold text-accent-900 dark:text-white text-lg">{currentTestimonial.name}</div>
                <div className="text-primary-600 dark:text-primary-400 font-medium">{currentTestimonial.role}</div>
                <div className="text-accent-500 dark:text-gray-400 text-sm">{currentTestimonial.company}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Testimonial Navigation */}
        <div className="flex justify-center space-x-3 space-x-reverse mb-12">
          {testimonials.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                index === currentIndex 
                  ? 'bg-primary-500 dark:bg-primary-400 w-8' 
                  : 'bg-accent-300 dark:bg-gray-600 hover:bg-accent-400 dark:hover:bg-gray-500'
              }`}
              aria-label={`Go to testimonial ${index + 1}`}
            />
          ))}
        </div>

        {/* All Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.slice(0, 6).map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              {/* Rating */}
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 text-yellow-400 fill-current"
                  />
                ))}
              </div>

              {/* Content */}
              <p className="text-accent-600 dark:text-gray-300 mb-6 leading-relaxed text-sm line-clamp-4">
                "{testimonial.content}"
              </p>

              {/* Author */}
              <div className="flex items-center space-x-3 space-x-reverse">
                <div className={`w-10 h-10 ${testimonial.color} rounded-full flex items-center justify-center`}>
                  <span className="text-white font-bold text-sm">{testimonial.avatar}</span>
                </div>
                <div>
                  <div className="font-semibold text-accent-900 dark:text-white text-sm">{testimonial.name}</div>
                  <div className="text-accent-500 dark:text-gray-400 text-xs">{testimonial.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Stats */}
        <div className="mt-16 bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-accent-100 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-primary-600 dark:text-primary-400 mb-2">4.9/5</div>
              <div className="text-accent-600 dark:text-gray-300">{t('stats.average_rating')}</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">+12,000</div>
              <div className="text-accent-600 dark:text-gray-300">{t('stats.satisfied_clients')}</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">99%</div>
              <div className="text-accent-600 dark:text-gray-300">{t('stats.satisfaction_rate')}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
