'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import { useUserPlans } from '@/contexts/UserPlansContext';
import { useTheme } from '@/contexts/ThemeContext';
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
  Puzzle,
  Sun,
  Moon
} from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isAccountSectionExpanded, setIsAccountSectionExpanded] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();
  const { credits } = useUserCredits();
  const { creditPlan, monthlyPlan, loading: plansLoading } = useUserPlans();
  const { actualTheme, toggleTheme } = useTheme();

  // Initialize client-side state from localStorage after hydration
  useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      const savedCollapsed = localStorage.getItem('sidebar-collapsed');
      const savedExpanded = localStorage.getItem('account-section-expanded');
      
      if (savedCollapsed !== null) {
        setIsCollapsed(JSON.parse(savedCollapsed));
      }
      if (savedExpanded !== null) {
        setIsAccountSectionExpanded(JSON.parse(savedExpanded));
      }
    }
  }, []);

  // Save collapsed state to localStorage when it changes
  useEffect(() => {
    if (isClient && typeof window !== 'undefined') {
      localStorage.setItem('sidebar-collapsed', JSON.stringify(isCollapsed));
    }
  }, [isCollapsed, isClient]);

  // Save account section state to localStorage when it changes
  useEffect(() => {
    if (isClient && typeof window !== 'undefined') {
      localStorage.setItem('account-section-expanded', JSON.stringify(isAccountSectionExpanded));
    }
  }, [isAccountSectionExpanded, isClient]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isProfileDropdownOpen) {
        const target = event.target as Element;
        if (!target.closest('.profile-dropdown')) {
          setIsProfileDropdownOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileDropdownOpen]);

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
      name: 'سوق المصمم',
      href: '/dashboard/marketplace',
      icon: ShoppingBag,
      active: pathname?.startsWith('/dashboard/marketplace') && !pathname?.includes('/my-orders')
    },
    {
      name: 'اضافات الدكان',
      href: '/dashboard/extensions',
      icon: Puzzle,
      active: pathname === '/dashboard/extensions'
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

          {/* Clean Plan Summary */}
          {!isCollapsed && (
            <div className="p-4 border-b border-accent-200 dark:border-gray-700 flex-shrink-0">
              {plansLoading ? (
                <div className="bg-accent-100 dark:bg-gray-700 rounded-lg h-14 animate-pulse"></div>
              ) : (
                <div className="space-y-3">
                  {/* Credit Plan Summary - only show if has remaining credits */}
                  {creditPlan && creditPlan.credits !== undefined && ((creditPlan.credits || 0) - (creditPlan.creditsUsed || 0)) > 0 && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-medium text-green-700 dark:text-green-300">باقة النقاط</div>
                          <div className="text-sm font-bold text-green-800 dark:text-green-200">
                            {((creditPlan.credits || 0) - (creditPlan.creditsUsed || 0)).toLocaleString()} نقطة
                          </div>
                        </div>
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-xs">✓</span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Monthly Plan Summary - only show if has remaining credits */}
                  {monthlyPlan && monthlyPlan.credits !== undefined && ((monthlyPlan.credits || 0) - (monthlyPlan.creditsUsed || 0)) > 0 && (
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-medium text-blue-700 dark:text-blue-300">الباقة الشهرية</div>
                          <div className="text-sm font-bold text-blue-800 dark:text-blue-200">
                            {((monthlyPlan.credits || 0) - (monthlyPlan.creditsUsed || 0))} تحميل
                          </div>
                        </div>
                        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-xs">∞</span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* No Plans - Show credits if available or billing link */}
                  {!creditPlan && !monthlyPlan && (
                    <div className="space-y-2">
                      {credits && credits > 0 && (
                        <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs font-medium text-gray-600 dark:text-gray-400">رصيد النقاط</div>
                              <div className="text-sm font-bold text-gray-800 dark:text-gray-200">
                                {credits.toLocaleString()} نقطة
                              </div>
                            </div>
                            <div className="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center">
                              <span className="text-white font-bold text-xs">⚡</span>
                            </div>
                          </div>
                        </div>
                      )}
                      <Link 
                        href="/dashboard/billing"
                        className="block p-3 text-center bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 rounded-lg border border-primary-200 dark:border-primary-700 hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
                      >
                        <div className="text-xs text-primary-700 dark:text-primary-300">لا توجد باقات</div>
                        <div className="text-sm font-medium text-primary-600 dark:text-primary-400">عرض الباقات</div>
                      </Link>
                    </div>
                  )}
                </div>
              )}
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
        <div className="sticky top-0 z-30 bg-white dark:bg-gray-800 shadow-sm border-b border-accent-200 dark:border-gray-700 px-4 lg:px-6 h-16 flex items-center justify-between flex-shrink-0 transition-colors duration-300">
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
            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-accent-100 dark:hover:bg-gray-700 transition-colors group"
              title={actualTheme === 'dark' ? 'تبديل إلى الوضع النهاري' : 'تبديل إلى الوضع الليلي'}
            >
              {actualTheme === 'dark' ? (
                <Sun size={20} className="text-accent-600 dark:text-gray-400 group-hover:text-accent-900 dark:group-hover:text-gray-200 transition-colors" />
              ) : (
                <Moon size={20} className="text-accent-600 dark:text-gray-400 group-hover:text-accent-900 dark:group-hover:text-gray-200 transition-colors" />
              )}
            </button>

            {/* Notifications Bell */}
            <NotificationsBell />
            
            {/* User Profile Dropdown */}
            <div className="relative profile-dropdown">
              <button 
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center space-x-3 space-x-reverse p-2 rounded-lg hover:bg-accent-100 dark:hover:bg-gray-700 transition-colors"
              >
                <Avatar
                  src={session?.user?.image}
                  name={session?.user?.name || ''}
                  email={session?.user?.email || ''}
                  size="sm"
                  className="flex-shrink-0"
                />
                <div className="hidden md:block text-right">
                  <div className="text-sm font-medium text-accent-900 dark:text-gray-100">
                    {session?.user?.name || 'المستخدم'}
                  </div>
                  <div className="text-xs text-accent-600 dark:text-gray-400">
                    {session?.user?.email}
                  </div>
                </div>
                <ChevronDown size={16} className="text-accent-600 dark:text-gray-400" />
              </button>
              
              {/* Dropdown Menu */}
              {isProfileDropdownOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-accent-200 dark:border-gray-700 z-50">
                  <div className="p-4 border-b border-accent-200 dark:border-gray-700">
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <Avatar
                        src={session?.user?.image}
                        name={session?.user?.name || ''}
                        email={session?.user?.email || ''}
                        size="md"
                        className="flex-shrink-0"
                      />
                      <div>
                        <div className="text-sm font-medium text-accent-900 dark:text-gray-100">
                          {session?.user?.name || 'المستخدم'}
                        </div>
                        <div className="text-xs text-accent-600 dark:text-gray-400">
                          {session?.user?.email}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-2">
                    {accountManagementItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsProfileDropdownOpen(false)}
                          className="flex items-center space-x-3 space-x-reverse w-full px-3 py-2 text-sm rounded-lg hover:bg-accent-100 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Icon size={16} className="text-accent-600 dark:text-gray-400" />
                          <span className="text-accent-900 dark:text-gray-100">{item.name}</span>
                        </Link>
                      );
                    })}
                    
                    <hr className="my-2 border-accent-200 dark:border-gray-700" />
                    
                    <button
                      onClick={() => {
                        setIsProfileDropdownOpen(false);
                        signOut();
                      }}
                      className="flex items-center space-x-3 space-x-reverse w-full px-3 py-2 text-sm rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <LogOut size={16} />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>
                </div>
              )}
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

// Inline notifications bell component to show unread badge and dropdown
import { Bell } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { useRouter } from 'next/navigation';

function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, markAsRead } = useNotifications();
  const router = useRouter();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (!target.closest('.notifications-dropdown')) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const latest = notifications.slice(0, 5);

  return (
    <div className="relative notifications-dropdown">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-accent-100 dark:hover:bg-gray-700 transition-colors"
        title="الإشعارات"
      >
        <Bell size={20} className="text-accent-600 dark:text-gray-400" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -left-1 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-accent-200 dark:border-gray-700 z-50">
          <div className="p-3 border-b border-accent-200 dark:border-gray-700 flex items-center justify-between">
            <span className="text-sm font-semibold">الإشعارات</span>
            <button
              className="text-xs text-primary-600 hover:underline"
              onClick={() => { setOpen(false); router.push('/notifications'); }}
            >
              عرض الكل
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {latest.length === 0 ? (
              <div className="p-4 text-sm text-accent-600 dark:text-gray-400">لا توجد إشعارات</div>
            ) : (
              latest.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead) markAsRead(n.id, true);
                    setOpen(false);
                    if (n.actionUrl) {
                      window.open(n.actionUrl, '_blank');
                    } else {
                      router.push('/notifications');
                    }
                  }}
                  className={`w-full text-right p-3 flex items-start gap-3 hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors ${n.isRead ? 'opacity-80' : ''}`}
                >
                  {n.imageUrl ? (
                    <img src={n.imageUrl} alt="" className="w-8 h-8 rounded object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded bg-accent-100 dark:bg-gray-700 flex items-center justify-center">
                      <Bell size={16} className="text-accent-600 dark:text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="text-xs text-accent-600 dark:text-gray-400 mb-0.5">{n.type}</div>
                    <div className="text-sm font-medium text-accent-900 dark:text-gray-100 truncate">
                      {n.titleAr || n.title}
                    </div>
                    <div className="text-xs text-accent-600 dark:text-gray-400 truncate">
                      {n.messageAr || n.message}
                    </div>
                  </div>
                  {!n.isRead && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300">جديد</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
