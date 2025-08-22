'use client';

import { Star, Quote } from 'lucide-react';
import { useState, useEffect } from 'react';

const testimonials = [
  {
    id: 1,
    name: 'سارة أحمد',
    role: 'مصممة جرافيك',
    company: 'استوديو الإبداع',
    content: 'دكان مصمم وفر علي الكثير من الوقت والمال. أحصل على ملفات عالية الجودة من Shutterstock وFreepik بأسعار رائعة. خدمة العملاء ممتازة والتحميل سريع جداً.',
    rating: 5,
    avatar: 'س',
    color: 'bg-pink-500'
  },
  {
    id: 2,
    name: 'محمد خالد',
    role: 'مطور ويب',
    company: 'شركة التقنية الحديثة',
    content: 'كمطور أحتاج لصور ورسوم متحركة باستمرار. هذه المنصة سهلت علي الحصول على ما أحتاجه من Getty Images وأدوبي ستوك بتكلفة معقولة جداً.',
    rating: 5,
    avatar: 'م',
    color: 'bg-blue-500'
  },
  {
    id: 3,
    name: 'فاطمة علي',
    role: 'مديرة تسويق',
    company: 'وكالة الإبداع الرقمي',
    content: 'نستخدم دكان مصمم لجميع احتياجاتنا من الملفات التصميمية. الجودة ممتازة والأسعار لا تقبل المنافسة. ننصح به جميع الشركات والمصممين.',
    rating: 5,
    avatar: 'ف',
    color: 'bg-green-500'
  },
  {
    id: 4,
    name: 'أحمد حسن',
    role: 'صاحب متجر إلكتروني',
    company: 'متجر الأناقة',
    content: 'بحكم عملي أحتاج لصور منتجات وخلفيات تسويقية باستمرار. دكان مصمم يوفر لي كل ما أحتاجه من مختلف المواقع العالمية بسعر واحد مناسب.',
    rating: 5,
    avatar: 'أ',
    color: 'bg-purple-500'
  },
  {
    id: 5,
    name: 'ليلى سعد',
    role: 'مصممة داخلية',
    company: 'استوديو النور',
    content: 'أستخدم المنصة للحصول على صور عالية الدقة للمشاريع الداخلية. التنوع الهائل في المحتوى والجودة العالية يساعدني في تقديم أفضل النتائج لعملائي.',
    rating: 5,
    avatar: 'ل',
    color: 'bg-indigo-500'
  },
  {
    id: 6,
    name: 'عبدالله محمود',
    role: 'مصور فوتوغرافي',
    company: 'استوديو الضوء',
    content: 'كمصور أحياناً أحتاج لصور إضافية لإكمال المشاريع. دكان مصمم يوفر لي مكتبة ضخمة من الصور الاحترافية بجودة عالية وأسعار معقولة.',
    rating: 5,
    avatar: 'ع',
    color: 'bg-red-500'
  }
];

export default function TestimonialsSection() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const currentTestimonial = testimonials[currentIndex];

  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-primary-50 to-secondary-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 mb-6">
            ماذا يقول 
            <span className="text-primary-600"> عملاؤنا</span>
          </h2>
          <p className="text-xl text-accent-600 max-w-3xl mx-auto">
            آراء حقيقية من مصممين ومطورين وأصحاب أعمال يثقون بخدماتنا يومياً
          </p>
        </div>

        {/* Main Testimonial */}
        <div className="max-w-4xl mx-auto mb-16">
          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-accent-100 relative">
            {/* Quote Icon */}
            <div className="absolute top-6 right-6 text-primary-200">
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
            <blockquote className="text-xl md:text-2xl text-accent-700 text-center leading-relaxed mb-8 relative z-10">
              "{currentTestimonial.content}"
            </blockquote>

            {/* Author */}
            <div className="flex items-center justify-center space-x-6 space-x-reverse">
              <div className={`w-16 h-16 ${currentTestimonial.color} rounded-full flex items-center justify-center shadow-lg`}>
                <span className="text-white font-bold text-xl">{currentTestimonial.avatar}</span>
              </div>
              <div className="text-center">
                <div className="font-bold text-accent-900 text-lg">{currentTestimonial.name}</div>
                <div className="text-primary-600 font-medium">{currentTestimonial.role}</div>
                <div className="text-accent-500 text-sm">{currentTestimonial.company}</div>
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
                  ? 'bg-primary-500 w-8' 
                  : 'bg-accent-300 hover:bg-accent-400'
              }`}
            />
          ))}
        </div>

        {/* All Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.slice(0, 6).map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-white rounded-2xl p-6 shadow-lg border border-accent-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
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
              <p className="text-accent-600 mb-6 leading-relaxed text-sm line-clamp-4">
                "{testimonial.content}"
              </p>

              {/* Author */}
              <div className="flex items-center space-x-3 space-x-reverse">
                <div className={`w-10 h-10 ${testimonial.color} rounded-full flex items-center justify-center`}>
                  <span className="text-white font-bold text-sm">{testimonial.avatar}</span>
                </div>
                <div>
                  <div className="font-semibold text-accent-900 text-sm">{testimonial.name}</div>
                  <div className="text-accent-500 text-xs">{testimonial.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Stats */}
        <div className="mt-16 bg-white rounded-2xl p-8 shadow-lg border border-accent-100">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-primary-600 mb-2">4.9/5</div>
              <div className="text-accent-600">متوسط التقييم</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600 mb-2">+12,000</div>
              <div className="text-accent-600">عميل راضي</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-600 mb-2">99%</div>
              <div className="text-accent-600">معدل الرضا</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
