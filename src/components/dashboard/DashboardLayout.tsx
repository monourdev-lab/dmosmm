'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import { useUserPlans } from '@/contexts/UserPlansContext';
import UserPlanCard from './UserPlanCard';
import Avatar from '@/components/ui/Avatar';
import { 
  Home, 
  Download, 
  User, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  Newspaper,
  FileImage,
  BarChart3,
  CreditCard,
  ShoppingBag,
  Receipt,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  Puzzle
} from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    // Initialize from localStorage immediately to prevent flash
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebar-collapsed');
      return saved !== null ? JSON.parse(saved) : false;
    }
    return false;
  });
  const [isAccountSectionExpanded, setIsAccountSectionExpanded] = useState(() => {
    // Initialize account section state from localStorage
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('account-section-expanded');
      return saved !== null ? JSON.parse(saved) : true;
    }
    return true;
  });
  const pathname = usePathname();
  const { data: session } = useSession();
  const { credits } = useUserCredits();
  const { creditPlan, monthlyPlan, loading: plansLoading } = useUserPlans();

  // Save collapsed state to localStorage when it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebar-collapsed', JSON.stringify(isCollapsed));
    }
  }, [isCollapsed]);

  // Save account section state to localStorage when it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('account-section-expanded', JSON.stringify(isAccountSectionExpanded));
    }
  }, [isAccountSectionExpanded]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const toggleAccountSection = () => {
    setIsAccountSectionExpanded(!isAccountSectionExpanded);
  };

  // Regular navigation items
  const navigationItems = [
    {
      name: 'الرئيسية',
      href: '/dashboard',
      icon: Home,
      active: pathname === '/dashboard'
    },
    {
      name: 'الأخبار والتحديثات',
      href: '/dashboard/news',
      icon: Newspaper,
      active: pathname === '/dashboard/news'
    },
    {
      name: 'محرك دكان مصمم',
      href: '/dashboard/search-engine',
      icon: Search,
      active: pathname === '/dashboard/search-engine'
    },
    {
      name: 'تحميل الملفات الأصلية',
      href: '/dashboard/downloads',
      icon: Download,
      active: pathname === '/dashboard/downloads'
    },
    {
      name: 'الملفات المحملة',
      href: '/dashboard/files',
      icon: FileImage,
      active: pathname === '/dashboard/files'
    },
    {
      name: 'اضافات الدكان',
      href: '/dashboard/extensions',
      icon: Puzzle,
      active: pathname === '/dashboard/extensions'
    },
    {
      name: 'سوق المصمم',
      href: '/marketplace',
      icon: ShoppingBag,
      active: pathname?.startsWith('/marketplace') && !pathname?.includes('/my-orders')
    }
  ];

  // Account management items
  const accountManagementItems = [
    {
      name: 'الملف الشخصي',
      href: '/dashboard/profile',
      icon: User,
      active: pathname === '/dashboard/profile'
    },
    {
      name: 'طلباتي',
      href: '/my-orders',
      icon: Receipt,
      active: pathname === '/my-orders'
    },
    {
      name: 'الاشتراك والفواتير',
      href: '/dashboard/billing',
      icon: CreditCard,
      active: pathname === '/dashboard/billing'
    },
    {
      name: 'الإحصائيات',
      href: '/dashboard/stats',
      icon: BarChart3,
      active: pathname === '/dashboard/stats'
    },
    {
      name: 'الإعدادات',
      href: '/dashboard/settings',
      icon: Settings,
      active: pathname === '/dashboard/settings'
    }
  ];

  // Check if any account management item is active
  const isAccountSectionActive = accountManagementItems.some(item => item.active);

  return (
    <div className="min-h-screen bg-primary-50 dark:bg-gray-900 text-accent-900 dark:text-gray-100 transition-colors duration-300" dir="rtl">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 right-0 z-50 bg-white dark:bg-gray-800 shadow-xl transform transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-16' : 'w-64'
      } ${
        isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
      }`}>
        <div className="flex flex-col h-screen">
          {/* Logo */}
          <div className={`flex items-center h-16 border-b border-accent-200 dark:border-gray-700 flex-shrink-0 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-6'
          }`}>
            <Link href="/dashboard" className={`flex items-center ${
              isCollapsed ? '' : 'space-x-2 space-x-reverse'
            }`}>
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">د</span>
              </div>
              {!isCollapsed && (
                <span className="text-lg font-bold text-accent-900 dark:text-gray-100">دكان مصمم</span>
              )}
            </Link>
            {!isCollapsed && (
              <>
                <button
                  onClick={toggleCollapse}
                  className="hidden lg:flex p-1 text-accent-600 dark:text-gray-400 hover:text-accent-900 dark:hover:text-gray-200 hover:bg-accent-100 dark:hover:bg-gray-700 rounded transition-colors"
                  title="طي الشريط الجانبي"
                >
                  <ChevronRight size={20} />
                </button>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="lg:hidden p-1 text-accent-600 dark:text-gray-400 hover:text-accent-900 dark:hover:text-gray-200 transition-colors"
                >
                  <X size={20} />
                </button>
              </>
            )}
          </div>

          {/* User Info & Plans */}
          {!isCollapsed && (
            <div className="p-4 border-b border-accent-200 dark:border-gray-700 flex-shrink-0 max-h-80 overflow-y-auto">
              {/* User Info */}
              <div className="flex items-center space-x-3 space-x-reverse mb-4">
                <Avatar
                  src={session?.user?.image}
                  name={session?.user?.name || ''}
                  email={session?.user?.email || ''}
                  size="md"
                  className="flex-shrink-0"
                />
                <div>
                  <h3 className="text-sm font-medium text-accent-900 dark:text-gray-100">
                    {session?.user?.name || 'المستخدم'}
                  </h3>
                  <p className="text-xs text-accent-600 dark:text-gray-400">{session?.user?.email}</p>
                </div>
              </div>

              {/* Plans */}
              {plansLoading ? (
                <div className="space-y-2">
                  <div className="h-16 bg-accent-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                  <div className="h-16 bg-accent-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                </div>
              ) : (
                <div className="space-y-2">
                  {creditPlan && (
                    <UserPlanCard plan={creditPlan} isCompact={true} showDetails={false} />
                  )}
                  {monthlyPlan && (
                    <UserPlanCard plan={monthlyPlan} isCompact={true} showDetails={false} />
                  )}
                  {!creditPlan && !monthlyPlan && (
                    <div className="p-3 text-center text-xs text-accent-500 dark:text-gray-400 bg-accent-50 dark:bg-gray-700 rounded-lg">
                      <p>لا توجد باقات نشطة</p>
                      <Link 
                        href="/dashboard/billing"
                        className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 underline mt-1 inline-block"
                      >
                        عرض الباقات المتاحة
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {isCollapsed && (
            <div className="p-2 border-b border-accent-200 dark:border-gray-700 flex-shrink-0 flex justify-center">
              <Avatar
                src={session?.user?.image}
                name={session?.user?.name || ''}
                email={session?.user?.email || ''}
                size="md"
                className="flex-shrink-0"
                title={session?.user?.name || 'المستخدم'}
              />
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {/* Regular Navigation Items */}
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`group flex items-center rounded-lg text-sm font-medium transition-all duration-200 ${
                    isCollapsed ? 'px-2 py-3 justify-center' : 'px-3 py-2.5 space-x-3 space-x-reverse'
                  } ${
                    item.active
                      ? 'bg-primary-500 text-white'
                      : 'text-accent-700 dark:text-gray-300 hover:bg-accent-100 dark:hover:bg-gray-700 hover:text-accent-900 dark:hover:text-gray-100'
                  }`}
                  title={isCollapsed ? item.name : ''}
                >
                  <Icon size={18} className={isCollapsed ? '' : 'flex-shrink-0'} />
                  {!isCollapsed && <span>{item.name}</span>}
                  
                  {/* Tooltip for collapsed state */}
                  {isCollapsed && (
                    <div className="absolute right-14 bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                      {item.name}
                      <div className="absolute right-0 top-1/2 transform translate-x-full -translate-y-1/2 border-4 border-transparent border-r-gray-800"></div>
                    </div>
                  )}
                </Link>
              );
            })}

            {/* Account Management Section */}
            {!isCollapsed ? (
              <div className="space-y-2">
                {/* Account Management Header */}
                <button
                  onClick={toggleAccountSection}
                  className={`group flex items-center w-full rounded-lg text-sm font-medium px-3 py-2.5 space-x-3 space-x-reverse transition-all duration-200 ${
                    isAccountSectionActive
                      ? 'bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'text-accent-700 dark:text-gray-300 hover:bg-accent-100 dark:hover:bg-gray-700 hover:text-accent-900 dark:hover:text-gray-100'
                  }`}
                >
                  <User size={18} className="flex-shrink-0" />
                  <span className="flex-1 text-right">إدارة الحساب</span>
                  {isAccountSectionExpanded ? (
                    <ChevronUp size={16} className="flex-shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="flex-shrink-0" />
                  )}
                </button>

                {/* Account Management Items */}
                {isAccountSectionExpanded && (
                  <div className="space-y-1 mr-4">
                    {accountManagementItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsSidebarOpen(false)}
                          className={`group flex items-center rounded-lg text-sm font-medium px-3 py-2 space-x-3 space-x-reverse transition-all duration-200 ${
                            item.active
                              ? 'bg-primary-500 text-white'
                              : 'text-accent-600 dark:text-gray-400 hover:bg-accent-100 dark:hover:bg-gray-700 hover:text-accent-900 dark:hover:text-gray-100'
                          }`}
                        >
                          <Icon size={16} className="flex-shrink-0" />
                          <span>{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* Account Management Items for Collapsed Sidebar */
              accountManagementItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`group flex items-center rounded-lg text-sm font-medium px-2 py-3 justify-center transition-all duration-200 relative ${
                      item.active
                        ? 'bg-primary-500 text-white'
                        : 'text-accent-700 dark:text-gray-300 hover:bg-accent-100 dark:hover:bg-gray-700 hover:text-accent-900 dark:hover:text-gray-100'
                    }`}
                    title={item.name}
                  >
                    <Icon size={18} />
                    
                    {/* Tooltip for collapsed state */}
                    <div className="absolute right-14 bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                      {item.name}
                      <div className="absolute right-0 top-1/2 transform translate-x-full -translate-y-1/2 border-4 border-transparent border-r-gray-800"></div>
                    </div>
                  </Link>
                );
              })
            )}
          </nav>

          {/* Expand Button for Collapsed State */}
          {isCollapsed && (
            <div className="p-2 border-t border-accent-200 dark:border-gray-700 flex-shrink-0">
              <button
                onClick={toggleCollapse}
                className="group flex items-center justify-center w-full px-2 py-3 rounded-lg text-sm font-medium text-accent-700 dark:text-gray-300 hover:bg-accent-100 dark:hover:bg-gray-700 hover:text-accent-900 dark:hover:text-gray-100 transition-all duration-200 relative"
                title="توسيع الشريط الجانبي"
              >
                <ChevronLeft size={18} />
                
                {/* Tooltip for expand button */}
                <div className="absolute right-14 bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                  توسيع الشريط الجانبي
                  <div className="absolute right-0 top-1/2 transform translate-x-full -translate-y-1/2 border-4 border-transparent border-r-gray-800"></div>
                </div>
              </button>
            </div>
          )}

          {/* Logout */}
          <div className="p-4 border-t border-accent-200 dark:border-gray-700 flex-shrink-0">
            <button
              onClick={() => signOut()}
              className={`group flex items-center w-full rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-all duration-200 relative ${
                isCollapsed ? 'px-2 py-3 justify-center' : 'px-3 py-2.5 space-x-3 space-x-reverse'
              }`}
              title={isCollapsed ? 'تسجيل الخروج' : ''}
            >
              <LogOut size={18} className={isCollapsed ? '' : 'flex-shrink-0'} />
              {!isCollapsed && <span>تسجيل الخروج</span>}
              
              {/* Tooltip for collapsed state */}
              {isCollapsed && (
                <div className="absolute right-14 bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                  تسجيل الخروج
                  <div className="absolute right-0 top-1/2 transform translate-x-full -translate-y-1/2 border-4 border-transparent border-r-gray-800"></div>
                </div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
        isCollapsed ? 'lg:mr-16' : 'lg:mr-64'
      }`}>
        {/* Top Bar */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-accent-200 dark:border-gray-700 px-4 lg:px-6 h-16 flex items-center justify-between flex-shrink-0 transition-colors duration-300">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="lg:hidden p-2 text-accent-600 dark:text-gray-400 hover:text-accent-900 dark:hover:text-gray-200 rounded-lg hover:bg-accent-100 dark:hover:bg-gray-700 transition-colors"
          >
            <Menu size={20} />
          </button>
          
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="hidden sm:block">
              <h1 className="text-lg font-semibold text-accent-900 dark:text-gray-100">
                لوحة التحكم
              </h1>
            </div>
          </div>

          <div className="flex items-center space-x-4 space-x-reverse">
            <div className="hidden md:flex items-center space-x-2 space-x-reverse text-sm text-accent-600 dark:text-gray-400">
              <span>مرحباً،</span>
              <span className="font-medium text-accent-900 dark:text-gray-100">{session?.user?.name}</span>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
