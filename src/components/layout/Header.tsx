'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Menu, X } from 'lucide-react';
import AuthStatus from '@/components/auth/AuthStatus';
import { ThemeToggle } from '@/components/ui/ThemeSelector';
 

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { data: session } = useSession();
  const brandTitle = 'دكان مصمم';
  const brandBadge = 'نسخة تجريبية';
  const headerClass = 'bg-white dark:bg-gray-800 shadow-sm border-b border-accent-200 dark:border-gray-700 sticky top-0 z-50 transition-colors duration-300';
  const navClass = 'hidden md:flex items-center space-x-8 space-x-reverse';
  const mobileItemClass = 'block px-3 py-2 text-accent-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-accent-50 dark:hover:bg-gray-700 rounded-md transition-colors';
  const navItems = [
    { label: 'الرئيسية', href: '/' },
    { label: 'الأسعار', href: '/pricing' },
    { label: 'المواقع المدعومة', href: '/supported-sites' },
    { label: 'الأسئلة الشائعة', href: '/faq' },
    { label: 'اتصل بنا', href: '/contact' },
  ];

  return (
    <header className={headerClass}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">د</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-accent-900 dark:text-gray-100">{brandTitle}</span>
                {/* Beta Badge */}
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-orange-500 text-white dark:bg-orange-600 dark:text-white shadow-sm border border-orange-600 dark:border-orange-500 whitespace-nowrap">
                  {brandBadge}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className={navClass}>
            {navItems.map((item) => (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                className={'text-accent-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors flex items-center gap-2'}
              >
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-4 space-x-reverse">
            <ThemeToggle />
            <AuthStatus />
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-accent-700 dark:text-gray-300 hover:text-accent-900 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white dark:bg-gray-800 border-t border-accent-200 dark:border-gray-700">
              {navItems.map((item) => (
                <Link
                  key={`m-${item.href}-${item.label}`}
                  href={item.href}
                  className={mobileItemClass}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span className="flex items-center gap-2">{item.label}</span>
                </Link>
              ))}
              <div className="px-3 py-2 border-t border-accent-200 dark:border-gray-700">
                <div className="flex items-center justify-center space-x-4 space-x-reverse py-2">
                  <ThemeToggle />
                  <AuthStatus />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
