'use client';

import { useState, useEffect } from 'react';

const stats = [
  {
    id: 1,
    number: 50000,
    label: 'ملف تم تحميله',
    prefix: '+',
    suffix: '',
    color: 'text-primary-600',
  },
  {
    id: 2,
    number: 12000,
    label: 'عميل راضي',
    prefix: '+',
    suffix: '',
    color: 'text-green-600',
  },
  {
    id: 3,
    number: 25,
    label: 'موقع مدعوم',
    prefix: '+',
    suffix: '',
    color: 'text-purple-600',
  },
  {
    id: 4,
    number: 99,
    label: 'معدل الرضا',
    prefix: '',
    suffix: '%',
    color: 'text-secondary-600',
  },
];

function AnimatedNumber({ 
  targetNumber, 
  duration = 2000, 
  prefix = '', 
  suffix = '' 
}: {
  targetNumber: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
}) {
  const [currentNumber, setCurrentNumber] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const endTime = startTime + duration;

    const timer = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(endTime - now, 0);
      const elapsed = duration - remaining;
      const progress = elapsed / duration;

      if (progress >= 1) {
        setCurrentNumber(targetNumber);
        clearInterval(timer);
      } else {
        // Easing function for smooth animation
        const easeOut = 1 - Math.pow(1 - progress, 3);
        setCurrentNumber(Math.floor(targetNumber * easeOut));
      }
    }, 16); // ~60fps

    return () => clearInterval(timer);
  }, [targetNumber, duration]);

  return (
    <span>
      {prefix}{currentNumber.toLocaleString('ar-EG')}{suffix}
    </span>
  );
}

export default function StatsSection() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.3 }
    );

    const element = document.getElementById('stats-section');
    if (element) {
      observer.observe(element);
    }

    return () => {
      if (element) {
        observer.unobserve(element);
      }
    };
  }, []);

  return (
    <section 
      id="stats-section"
      className="py-16 md:py-24 bg-accent-50 dark:bg-gray-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 dark:text-white mb-6">
            أرقام تتحدث عن 
            <span className="text-primary-600 dark:text-primary-400"> نجاحنا</span>
          </h2>
          <p className="text-xl text-accent-600 dark:text-gray-300 max-w-3xl mx-auto">
            إنجازاتنا تعكس ثقة عملائنا وجودة خدماتنا المتميزة
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center shadow-lg border border-accent-100 dark:border-gray-700 hover:shadow-xl transition-shadow duration-300"
            >
              <div className={`text-4xl md:text-5xl font-bold ${stat.color} dark:text-primary-300 mb-4`}>
                {isVisible ? (
                  <AnimatedNumber
                    targetNumber={stat.number}
                    prefix={stat.prefix}
                    suffix={stat.suffix}
                  />
                ) : (
                  `${stat.prefix}0${stat.suffix}`
                )}
              </div>
              <div className="text-accent-700 dark:text-gray-300 font-medium text-lg">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Testimonial */}
        <div className="mt-16 bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-accent-100 dark:border-gray-700">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className="w-6 h-6 text-yellow-400 fill-current"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              ))}
            </div>
            <blockquote className="text-xl text-accent-700 dark:text-gray-200 italic mb-6 max-w-4xl mx-auto">
              "دكان مصمم غير طريقة عملي كمصمم. الآن أحصل على أفضل الملفات التصميمية 
              بتكلفة أقل وجودة أعلى. خدمة العملاء ممتازة والموقع سهل الاستخدام."
            </blockquote>
            <div className="flex items-center justify-center space-x-4 space-x-reverse">
              <div className="w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">أ</span>
              </div>
              <div className="text-right">
                <div className="font-semibold text-accent-900 dark:text-white">أحمد محمد</div>
                <div className="text-accent-600 dark:text-gray-400 text-sm">مصمم جرافيكي</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
