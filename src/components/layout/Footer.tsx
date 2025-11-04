'use client';

import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
 

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const footerClass = 'bg-accent-900 text-white';
  const bottomBarClass = 'border-t border-accent-800';
  const brandTitle = 'دكان مصمم';
  const description = 'أول منصة عربية لتحميل الملفات التصميمية من أشهر المواقع العالمية بأفضل الأسعار وأعلى جودة.';
  const contactEmail = 'support@dmosmm.com';
  const contactPhone = '+966 50 123 4567';
  const contactAddress = 'الرياض، المملكة العربية السعودية';
  const sections = [
    { title: 'الشركة', links: [
      { name: 'من نحن', href: '/about' },
      { name: 'الأسعار', href: '/pricing' },
      { name: 'المواقع المدعومة', href: '/supported-sites' },
      { name: 'اتصل بنا', href: '/contact' },
    ]},
    { title: 'الدعم', links: [
      { name: 'الأسئلة الشائعة', href: '/faq' },
      { name: 'مركز المساعدة', href: '/contact' },
      { name: 'دعم العملاء', href: 'https://wa.me/966501234567' },
      { name: 'تقرير مشكلة', href: '/contact' },
    ]},
    { title: 'المعلومات القانونية', links: [
      { name: 'شروط الخدمة', href: '/terms-of-service' },
      { name: 'سياسة الخصوصية', href: '/privacy-policy' },
      { name: 'ضمان الاسترداد', href: '/faq' },
      { name: 'حماية البيانات', href: '/privacy-policy' },
    ]},
  ];
  const socials = [
    { name: 'Facebook', href: '#', colorClass: 'hover:text-blue-600' },
    { name: 'Twitter', href: '#', colorClass: 'hover:text-sky-500' },
    { name: 'Instagram', href: '#', colorClass: 'hover:text-pink-600' },
    { name: 'YouTube', href: '#', colorClass: 'hover:text-red-600' },
  ];

  return (
    <footer className={footerClass}>
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Brand Column - Spans 2 columns */}
          <div className="lg:col-span-2">
            {/* Logo */}
            <div className="flex items-center space-x-3 space-x-reverse mb-4">
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">د</span>
              </div>
              <span className="text-xl font-bold">{brandTitle}</span>
            </div>

            {/* Description */}
            <p className="text-accent-300 mb-6 leading-relaxed text-sm">{description}</p>

            {/* Contact Info */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-3 space-x-reverse text-sm">
                <Mail className="text-primary-400" size={16} />
                <span className="text-accent-300">{contactEmail}</span>
              </div>
              <div className="flex items-center space-x-3 space-x-reverse text-sm">
                <Phone className="text-primary-400" size={16} />
                <span className="text-accent-300">{contactPhone}</span>
              </div>
              <div className="flex items-start space-x-3 space-x-reverse text-sm">
                <MapPin className="text-primary-400 mt-0.5" size={16} />
                <span className="text-accent-300">{contactAddress}</span>
              </div>
            </div>

            {/* Social Links */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">تابعنا على</h4>
              <div className="flex space-x-3 space-x-reverse">
                {socials.map((social) => (
                  <Link
                    key={social.name}
                    href={social.href}
                    className={`p-2 bg-accent-800 rounded-lg text-accent-400 hover:text-white ${social.colorClass ?? ''} transition-colors`}
                    title={social.name}
                    target={social.href.startsWith('http') ? '_blank' : '_self'}
                    rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  >
                    <span className="text-sm">{social.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Links Columns */}
          {sections.map((section) => (
            <div key={section.title}>
              <h3 className="text-base font-semibold text-white mb-4">
                {section.title}
              </h3>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-accent-300 hover:text-primary-400 transition-colors text-sm hover:underline"
                      target={link.href.startsWith('http') ? '_blank' : '_self'}
                      rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className={bottomBarClass}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-3 md:space-y-0">
            <div className="text-accent-400 text-sm">
              © {currentYear} دكان مصمم. جميع الحقوق محفوظة.
            </div>
            <div className="flex items-center space-x-1 space-x-reverse text-sm text-accent-400">
              <span>{contactEmail}</span>
              <span className="mx-2">•</span>
              <span>{contactPhone}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
