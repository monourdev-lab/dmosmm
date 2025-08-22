'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Menu, X, User, LogIn, Search } from 'lucide-react';
import AuthStatus from '@/components/auth/AuthStatus';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { data: session } = useSession();

  return (
    <header className="bg-white shadow-sm border-b border-accent-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" className="flex items-center space-x-2 space-x-reverse">
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">د</span>
              </div>
              <span className="text-xl font-bold text-accent-900">دكان مصمم</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8 space-x-reverse">
            <Link 
              href="/" 
              className="text-accent-700 hover:text-primary-600 transition-colors"
            >
              الرئيسية
            </Link>
            <Link 
              href="/pricing" 
              className="text-accent-700 hover:text-primary-600 transition-colors"
            >
              الأسعار
            </Link>
            <Link 
              href="/supported-sites" 
              className="text-accent-700 hover:text-primary-600 transition-colors"
            >
              المواقع المدعومة
            </Link>
            <Link 
              href="/faq" 
              className="text-accent-700 hover:text-primary-600 transition-colors"
            >
              الأسئلة الشائعة
            </Link>
            <Link 
              href="/contact" 
              className="text-accent-700 hover:text-primary-600 transition-colors"
            >
              اتصل بنا
            </Link>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center">
            <AuthStatus />
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-accent-700 hover:text-accent-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white border-t border-accent-200">
              <Link
                href="/"
                className="block px-3 py-2 text-accent-700 hover:text-primary-600 hover:bg-accent-50 rounded-md transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                الرئيسية
              </Link>
              <Link
                href="/pricing"
                className="block px-3 py-2 text-accent-700 hover:text-primary-600 hover:bg-accent-50 rounded-md transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                الأسعار
              </Link>
              <Link
                href="/supported-sites"
                className="block px-3 py-2 text-accent-700 hover:text-primary-600 hover:bg-accent-50 rounded-md transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                المواقع المدعومة
              </Link>
              <Link
                href="/faq"
                className="block px-3 py-2 text-accent-700 hover:text-primary-600 hover:bg-accent-50 rounded-md transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                الأسئلة الشائعة
              </Link>
              <Link
                href="/contact"
                className="block px-3 py-2 text-accent-700 hover:text-primary-600 hover:bg-accent-50 rounded-md transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                اتصل بنا
              </Link>
              <div className="flex justify-center px-3 py-2">
                <AuthStatus />
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
