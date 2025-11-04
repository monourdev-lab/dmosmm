'use client';

import { useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send, 
  MessageCircle, 
  Headphones,
  Globe,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    type: 'general'
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitStatus('success');
      setFormData({ name: '', email: '', subject: '', message: '', type: 'general' });
      
      // Reset success message after 5 seconds
      setTimeout(() => setSubmitStatus('idle'), 5000);
    }, 2000);
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-gray-900 dark:to-gray-800 py-16 md:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-6xl font-bold text-accent-900 dark:text-white mb-6">
                تواصل
                <span className="text-primary-500"> معنا</span>
              </h1>
              <p className="text-xl md:text-2xl text-accent-600 dark:text-gray-300 max-w-3xl mx-auto">
                نحن هنا لمساعدتك! لا تتردد في التواصل معنا لأي استفسار أو مساعدة
              </p>
            </div>
          </div>
        </section>

        {/* Contact Content */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              
              {/* Contact Information */}
              <div className="lg:col-span-1">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-xl border border-accent-100 dark:border-gray-700">
                  <h2 className="text-2xl font-bold text-accent-900 dark:text-white mb-6">معلومات التواصل</h2>
                  
                  {/* Contact Methods */}
                  <div className="space-y-6 mb-8">
                    <div className="flex items-center space-x-4 space-x-reverse">
                      <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                        <Mail className="text-primary-600" size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-accent-900 dark:text-gray-100">البريد الإلكتروني</div>
                        <div className="text-accent-600 dark:text-gray-300">support@dmosmm.com</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4 space-x-reverse">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <Phone className="text-green-600" size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-accent-900 dark:text-gray-100">رقم الهاتف</div>
                        <div className="text-accent-600 dark:text-gray-300">+966 50 123 4567</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4 space-x-reverse">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <MessageCircle className="text-blue-600" size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-accent-900 dark:text-gray-100">واتساب</div>
                        <div className="text-accent-600 dark:text-gray-300">+966 50 123 4567</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4 space-x-reverse">
                      <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                        <Globe className="text-purple-600" size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-accent-900 dark:text-gray-100">الموقع الإلكتروني</div>
                        <div className="text-accent-600 dark:text-gray-300">www.dmosmm.com</div>
                      </div>
                    </div>
                  </div>

                  {/* Working Hours */}
                  <div className="border-t border-accent-200 dark:border-gray-700 pt-6">
                    <div className="flex items-center space-x-3 space-x-reverse mb-4">
                      <Clock className="text-accent-600 dark:text-gray-300" size={20} />
                      <h3 className="font-semibold text-accent-900 dark:text-white">ساعات العمل</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-accent-600 dark:text-gray-300">الأحد - الخميس</span>
                        <span className="text-accent-900 dark:text-gray-100">9:00 ص - 6:00 م</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-accent-600 dark:text-gray-300">الجمعة - السبت</span>
                        <span className="text-accent-900 dark:text-gray-100">10:00 ص - 4:00 م</span>
                      </div>
                    </div>
                  </div>

                  {/* Support Note */}
                  <div className="mt-6 p-4 bg-secondary-50 dark:bg-gray-700/50 rounded-xl border border-secondary-200 dark:border-gray-600">
                    <div className="flex items-start space-x-3 space-x-reverse">
                      <Headphones className="text-secondary-600 dark:text-secondary-300 mt-1" size={18} />
                      <div>
                        <div className="font-medium text-secondary-900 dark:text-white text-sm">دعم فني 24/7</div>
                        <div className="text-secondary-700 dark:text-gray-300 text-sm">
                          فريق الدعم الفني متاح على مدار الساعة لحل أي مشكلة تواجهك
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Form */}
              <div className="lg:col-span-2">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-xl border border-accent-100 dark:border-gray-700">
                  <h2 className="text-2xl font-bold text-accent-900 dark:text-white mb-6">أرسل لنا رسالة</h2>
                  
                  {/* Success Message */}
                  {submitStatus === 'success' && (
                    <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <CheckCircle className="text-green-600 dark:text-green-400" size={20} />
                        <div>
                          <div className="font-medium text-green-900 dark:text-green-200">تم إرسال الرسالة بنجاح!</div>
                          <div className="text-green-700 dark:text-green-300 text-sm">سنقوم بالرد عليك خلال 24 ساعة</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Error Message */}
                  {submitStatus === 'error' && (
                    <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <AlertCircle className="text-red-600 dark:text-red-400" size={20} />
                        <div>
                          <div className="font-medium text-red-900 dark:text-red-200">حدث خطأ في الإرسال</div>
                          <div className="text-red-700 dark:text-red-300 text-sm">يرجى المحاولة مرة أخرى</div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Name and Email */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          الاسم الكامل *
                        </label>
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-3 border border-accent-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-900 dark:text-gray-100 placeholder:dark:text-gray-400"
                          placeholder="أدخل اسمك الكامل"
                        />
                      </div>
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          البريد الإلكتروني *
                        </label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-3 border border-accent-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-900 dark:text-gray-100 placeholder:dark:text-gray-400"
                          placeholder="example@email.com"
                        />
                      </div>
                    </div>

                    {/* Subject Type */}
                    <div>
                      <label htmlFor="type" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                        نوع الاستفسار *
                      </label>
                      <select
                        id="type"
                        name="type"
                        value={formData.type}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-accent-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-900 dark:text-gray-100"
                      >
                        <option value="general">استفسار عام</option>
                        <option value="support">دعم فني</option>
                        <option value="billing">فوترة ومدفوعات</option>
                        <option value="business">شراكة تجارية</option>
                        <option value="complaint">شكوى</option>
                        <option value="suggestion">اقتراح</option>
                      </select>
                    </div>

                    {/* Subject */}
                    <div>
                      <label htmlFor="subject" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                        عنوان الرسالة *
                      </label>
                      <input
                        type="text"
                        id="subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-accent-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-900 dark:text-gray-100 placeholder:dark:text-gray-400"
                        placeholder="عنوان مختصر للرسالة"
                      />
                    </div>

                    {/* Message */}
                    <div>
                      <label htmlFor="message" className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                        نص الرسالة *
                      </label>
                      <textarea
                        id="message"
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        required
                        rows={6}
                        className="w-full px-4 py-3 border border-accent-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none dark:bg-gray-900 dark:text-gray-100 placeholder:dark:text-gray-400"
                        placeholder="اكتب رسالتك هنا..."
                      />
                    </div>

                    {/* Submit Button */}
                    <div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full md:w-auto px-8 py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 space-x-reverse"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="loading-dots w-4 h-4">
                              <div></div>
                              <div></div>
                              <div></div>
                              <div></div>
                            </div>
                            <span>جاري الإرسال...</span>
                          </>
                        ) : (
                          <>
                            <Send size={20} />
                            <span>إرسال الرسالة</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Quick Links */}
        <section className="py-16 bg-accent-50 dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-accent-900 dark:text-white mb-4">
                هل تبحث عن إجابة سريعة؟
              </h2>
              <p className="text-xl text-accent-600 dark:text-gray-300">
                تحقق من الأسئلة الشائعة قبل التواصل معنا
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 text-center">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="text-primary-600" size={24} />
                </div>
                <h3 className="font-bold text-accent-900 dark:text-white mb-2">الأسئلة الشائعة</h3>
                <p className="text-accent-600 dark:text-gray-300 text-sm mb-4">
                  إجابات للأسئلة الأكثر تكراراً من عملائنا
                </p>
                <a
                  href="/faq"
                  className="inline-block px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm"
                >
                  عرض الأسئلة
                </a>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Headphones className="text-green-600" size={24} />
                </div>
                <h3 className="font-bold text-accent-900 dark:text-white mb-2">الدعم الفني</h3>
                <p className="text-accent-600 dark:text-gray-300 text-sm mb-4">
                  مساعدة فورية من فريق الدعم الفني المتخصص
                </p>
                <a
                  href="https://wa.me/966501234567"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
                >
                  واتساب الدعم
                </a>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="text-blue-600" size={24} />
                </div>
                <h3 className="font-bold text-accent-900 dark:text-white mb-2">البريد الإلكتروني</h3>
                <p className="text-accent-600 dark:text-gray-300 text-sm mb-4">
                  أرسل لنا استفسارك وسنرد عليك خلال 24 ساعة
                </p>
                <a
                  href="mailto:support@dmosmm.com"
                  className="inline-block px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                >
                  إرسال إيميل
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
