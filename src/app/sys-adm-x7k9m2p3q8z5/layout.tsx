'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  LayoutDashboard, Users, Download, Activity, Settings, 
  LogOut, Menu, X, CreditCard, Shield, ShoppingBag, ChevronLeft, ChevronRight,
  Lock, Eye, MessageSquare, Tag, ChevronDown, User, Sun, Moon, Globe, DollarSign,
  Database, Home
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    // Initialize from localStorage immediately to prevent flash
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('admin-sidebar-collapsed');
      return saved !== null ? JSON.parse(saved) : false;
    }
    return false;
  });
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const { actualTheme, toggleTheme } = useTheme();

  // Skip layout for login page - moved after all hooks
  const isLoginPage = pathname === '/sys-adm-x7k9m2p3q8z5/login';

  // Navigation items
  const navigationItems = [
    {
      name: 'لوحة التحكم',
      href: '/sys-adm-x7k9m2p3q8z5/dashboard',
      icon: LayoutDashboard,
    },
    {
      name: 'إدارة المستخدمين',
      href: '/sys-adm-x7k9m2p3q8z5/users',
      icon: Users,
    },
    {
      name: 'صلاحيات المواقع',
      href: '/sys-adm-x7k9m2p3q8z5/user-sites',
      icon: Globe,
    },
    {
      name: 'مراقبة التحميلات',
      href: '/sys-adm-x7k9m2p3q8z5/downloads',
      icon: Download,
    },
    {
      name: 'سجل الأنشطة',
      href: '/sys-adm-x7k9m2p3q8z5/logs',
      icon: Activity,
    },
    {
      name: 'إدارة الاعتمادات',
      href: '/sys-adm-x7k9m2p3q8z5/credits',
      icon: CreditCard,
    },
    {
      name: 'إدارة المواقع المدعومة',
      href: '/sys-adm-x7k9m2p3q8z5/supported-sites',
      icon: DollarSign,
    },
    {
      name: 'إدارة الإعلانات',
      href: '/sys-adm-x7k9m2p3q8z5/announcements',
      icon: MessageSquare,
    },
    {
      name: 'الأخبار والتحديثات',
      href: '/sys-adm-x7k9m2p3q8z5/news',
      icon: MessageSquare,
    },
    {
      name: 'إدارة الكوبونات',
      href: '/sys-adm-x7k9m2p3q8z5/coupons',
      icon: Tag,
    },
    {
      name: 'إدارة السوق',
      href: '/sys-adm-x7k9m2p3q8z5/marketplace',
      icon: ShoppingBag,
      subItems: [
        {
          name: 'نظرة عامة',
          href: '/sys-adm-x7k9m2p3q8z5/marketplace/overview',
        },
        {
          name: 'المنتجات والفئات',
          href: '/sys-adm-x7k9m2p3q8z5/marketplace',
        },
        {
          name: 'الطلبات',
          href: '/sys-adm-x7k9m2p3q8z5/marketplace/orders',
        },
      ],
    },
    {
      name: 'إدارة قاعدة البيانات',
      href: '/sys-adm-x7k9m2p3q8z5/database',
      icon: Database,
      subItems: [
        {
          name: 'نظرة عامة',
          href: '/sys-adm-x7k9m2p3q8z5/database',
        },
        {
          name: 'الجداول',
          href: '/sys-adm-x7k9m2p3q8z5/database/tables',
        },
        {
          name: 'النسخ الاحتياطي',
          href: '/sys-adm-x7k9m2p3q8z5/database/backup',
        },
        {
          name: 'الاستعادة',
          href: '/sys-adm-x7k9m2p3q8z5/database/restore',
        },
        {
          name: 'مراقبة الأداء',
          href: '/sys-adm-x7k9m2p3q8z5/database/performance',
        },
        {
          name: 'سجل العمليات',
          href: '/sys-adm-x7k9m2p3q8z5/database/logs',
        },
      ],
    },
    {
      name: 'الأمان والخصوصية',
      href: '/sys-adm-x7k9m2p3q8z5/security',
      icon: Lock,
      subItems: [
        {
          name: 'مراقبة الأمان',
          href: '/sys-adm-x7k9m2p3q8z5/security/monitoring',
        },
        {
          name: 'سجل الأمان',
          href: '/sys-adm-x7k9m2p3q8z5/security/audit',
        },
        {
          name: 'إدارة الخصوصية',
          href: '/sys-adm-x7k9m2p3q8z5/security/privacy',
        },
        {
          name: 'إعدادات الأمان',
          href: '/sys-adm-x7k9m2p3q8z5/security/settings',
        },
      ],
    },
    {
      name: 'إعدادات النظام',
      href: '/sys-adm-x7k9m2p3q8z5/settings',
      icon: Settings,
      adminOnly: true,
    },
  ];

  // Save collapsed state to localStorage when it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('admin-sidebar-collapsed', JSON.stringify(isCollapsed));
    }
  }, [isCollapsed]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const toggleMenu = (menuHref: string) => {
    setExpandedMenus(prev => 
      prev.includes(menuHref) 
        ? prev.filter(href => href !== menuHref)
        : [...prev, menuHref]
    );
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isProfileDropdownOpen) {
        const target = event.target as Element;
        if (!target.closest('.admin-profile-dropdown')) {
          setIsProfileDropdownOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileDropdownOpen]);

  // Auto-expand menu based on current path
  useEffect(() => {
    const currentMenu = navigationItems.find(item => 
      item.subItems && item.subItems.some(sub => pathname === sub.href)
    );
    
    if (currentMenu && !expandedMenus.includes(currentMenu.href)) {
      setExpandedMenus(prev => [...prev, currentMenu.href]);
    }
  }, [pathname]);

  useEffect(() => {
    // Skip auth check for login page
    if (isLoginPage) {
      setIsLoading(false);
      return;
    }

    const checkAuth = async () => {
      // Development bypass: allow preview with ?dev=1
      if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('dev') === '1') {
          setAdminUser({
            id: 'dev-admin',
            email: 'dev@example.com',
            name: 'Dev Admin',
            role: 'SUPER_ADMIN'
          });
          setIsLoading(false);
          return;
        }
      }

      const token = localStorage.getItem('adminToken');
      
      if (!token) {
        router.push('/sys-adm-x7k9m2p3q8z5/login');
        return;
      }

      try {
        // Decode JWT token to get user info
        const tokenParts = token.split('.');
        if (tokenParts.length !== 3) {
          throw new Error('Invalid token format');
        }
        
        const payload = JSON.parse(atob(tokenParts[1]));
        
        // Check if token is expired
        if (payload.exp && payload.exp < Date.now() / 1000) {
          throw new Error('Token expired');
        }
        
        // Validate token with server by making a test API call
        try {
          const testResponse = await fetch('/api/admin/dashboard?t=' + Date.now(), {
            method: 'HEAD', // Just check headers, don't need response body
            headers: { 'Authorization': `Bearer ${token}` }
          });
          
          if (!testResponse.ok) {
            throw new Error('Token validation failed');
          }
        } catch (apiError) {
          console.log('Token validation failed:', apiError);
          throw new Error('Token validation failed');
        }
        
        // Client-side role check: be permissive if server validated
        // Some dev tokens may omit role; default to 'ADMIN' after server validation
        const effectiveRole = (payload.role === 'ADMIN' || payload.role === 'SUPER_ADMIN') 
          ? payload.role 
          : 'ADMIN';

        setAdminUser({
          id: payload.userId,
          email: payload.email,
          name: payload.name || (payload.email ? payload.email.split('@')[0] : 'مشرف'),
          role: effectiveRole
        });
      } catch (error) {
        localStorage.removeItem('adminToken');
        router.push('/sys-adm-x7k9m2p3q8z5/login');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router, isLoginPage]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    router.push('/sys-adm-x7k9m2p3q8z5/login');
  };

  // Return children directly for login page
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600">جاري التحميل...</span>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex transition-colors duration-300" dir="rtl">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-gray-600 bg-opacity-75 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 right-0 z-30 bg-white dark:bg-gray-800 shadow-lg transform transition-all duration-300 ease-in-out 
        lg:fixed lg:translate-x-0 flex flex-col h-screen
        ${isCollapsed ? 'w-16' : 'w-64'}
        ${sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
      `}>
        <div className={`flex items-center h-16 bg-blue-600 flex-shrink-0 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-6'
        }`}>
          <div className={`flex items-center ${
            isCollapsed ? '' : 'gap-3'
          }`}>
            <Shield className="w-8 h-8 text-white" />
            {!isCollapsed && (
              <span className="text-white font-bold text-lg">لوحة الإدارة</span>
            )}
          </div>
          {!isCollapsed && (
            <>
              <button
                onClick={toggleCollapse}
                className="hidden lg:flex p-1 text-white hover:text-gray-200 hover:bg-blue-500 rounded"
                title="طي الشريط الجانبي"
              >
                <ChevronRight size={20} />
              </button>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden text-white hover:text-gray-200"
              >
                <X className="w-6 h-6" />
              </button>
            </>
          )}
        </div>


        {/* Navigation */}
        <nav className="mt-6 px-3 flex-1 min-h-0 overflow-y-auto">
          <ul className="space-y-1 pb-4">
            {navigationItems.map((item) => {
              // Hide admin-only items for regular admins
              if (item.adminOnly && adminUser.role !== 'SUPER_ADMIN') {
                return null;
              }

              const isActive = pathname === item.href || (item.subItems && item.subItems.some(sub => pathname === sub.href));
              const isExpanded = expandedMenus.includes(item.href);
              const hasSubItems = item.subItems && item.subItems.length > 0;
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  {/* Main menu item */}
                  <button
                    onClick={() => {
                      if (hasSubItems && !isCollapsed) {
                        toggleMenu(item.href);
                      } else {
                        router.push(item.href);
                        setSidebarOpen(false);
                      }
                    }}
                    className={`group w-full flex items-center rounded-lg text-sm font-medium transition-all duration-200 text-right relative ${
                      isCollapsed ? 'px-2 py-3 justify-center' : 'px-3 py-2 gap-3'
                    } ${
                      isActive 
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-l-4 border-blue-700' 
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                    title={isCollapsed ? item.name : ''}
                  >
                    <Icon className={`w-5 h-5 ${isCollapsed ? '' : 'flex-shrink-0'}`} />
                    {!isCollapsed && (
                      <>
                        <span className="flex-1">{item.name}</span>
                        {hasSubItems && (
                          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`} />
                        )}
                      </>
                    )}
                    
                    {/* Tooltip for collapsed state */}
                    {isCollapsed && (
                      <div className="absolute right-14 bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                        {item.name}
                        <div className="absolute right-0 top-1/2 transform translate-x-full -translate-y-1/2 border-4 border-transparent border-r-gray-800"></div>
                      </div>
                    )}
                  </button>
                  
                  {/* Submenu items */}
                  {hasSubItems && !isCollapsed && isExpanded && (
                    <ul className="mt-2 mr-8 space-y-1">
                      {item.subItems.map((subItem) => {
                        const isSubActive = pathname === subItem.href;
                        return (
                          <li key={subItem.href}>
                            <button
                              onClick={() => {
                                router.push(subItem.href);
                                setSidebarOpen(false);
                              }}
                              className={`group w-full flex items-center rounded-lg text-sm font-medium transition-all duration-200 text-right px-3 py-2 ${
                                isSubActive 
                                  ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' 
                                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-gray-200'
                              }`}
                            >
                              <div className="w-2 h-2 rounded-full bg-current opacity-60 ml-3"></div>
                              <span>{subItem.name}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Expand Button for Collapsed State */}
        {isCollapsed && (
          <div className="p-2 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
            <button
              onClick={toggleCollapse}
              className="group flex items-center justify-center w-full px-2 py-3 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100 transition-all duration-200 relative"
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

        {/* Logout button */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
          <button
            onClick={handleLogout}
            className={`group w-full flex items-center rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 relative ${
              isCollapsed ? 'px-2 py-3 justify-center' : 'px-3 py-2 gap-3'
            }`}
            title={isCollapsed ? 'تسجيل الخروج' : ''}
          >
            <LogOut className={`w-5 h-5 ${isCollapsed ? '' : 'flex-shrink-0'}`} />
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

      {/* Main content */}
      <div className={`flex-1 flex flex-col min-w-0 overflow-hidden transition-all duration-300 ${
        isCollapsed ? 'lg:mr-16' : 'lg:mr-64'
      }`}>
        {/* Top bar - Sticky */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 flex-shrink-0 sticky top-0 z-20 transition-colors duration-300">
          <div className="px-4 lg:px-6 py-4 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            
            <div className="flex-1 text-right">
              <h1 className="text-xl lg:text-2xl font-semibold text-gray-900 dark:text-gray-100 truncate transition-colors">
                {navigationItems.find(item => item.href === pathname)?.name || 'لوحة الإدارة'}
              </h1>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Dark Mode Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                title={actualTheme === 'dark' ? 'تبديل إلى الوضع النهاري' : 'تبديل إلى الوضع الليلي'}
              >
                {actualTheme === 'dark' ? (
                  <Sun size={20} className="text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-200 transition-colors" />
                ) : (
                  <Moon size={20} className="text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-200 transition-colors" />
                )}
              </button>
              
              {/* Admin Profile Dropdown */}
              <div className="relative admin-profile-dropdown">
                <button 
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 dark:text-blue-300 font-semibold text-xs">
                      {adminUser.name.charAt(0)}
                    </span>
                  </div>
                  <div className="hidden md:block text-right">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {adminUser.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {adminUser.role === 'SUPER_ADMIN' ? 'مدير عام' : 'مدير'}
                    </div>
                  </div>
                  <ChevronDown size={16} className="text-gray-600 dark:text-gray-400" />
                </button>
                
                {/* Dropdown Menu */}
                {isProfileDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-blue-600 dark:text-blue-300 font-semibold text-sm">
                            {adminUser.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {adminUser.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {adminUser.email}
                          </div>
                          <div className="text-xs text-blue-600 dark:text-blue-300 font-medium">
                            {adminUser.role === 'SUPER_ADMIN' ? 'مدير عام' : 'مدير'}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-2">
                      <button
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          router.push('/sys-adm-x7k9m2p3q8z5/settings');
                        }}
                        className="flex items-center gap-3 w-full px-3 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-right"
                      >
                        <Settings size={16} className="text-gray-600 dark:text-gray-400" />
                        <span className="text-gray-900 dark:text-gray-100">إعدادات الحساب</span>
                      </button>
                      
                      {adminUser.role === 'SUPER_ADMIN' && (
                        <button
                          onClick={() => {
                            setIsProfileDropdownOpen(false);
                            router.push('/sys-adm-x7k9m2p3q8z5/security');
                          }}
                          className="flex items-center gap-3 w-full px-3 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-right"
                        >
                          <Lock size={16} className="text-gray-600 dark:text-gray-400" />
                          <span className="text-gray-900 dark:text-gray-100">الأمان والخصوصية</span>
                        </button>
                      )}
                      
                      <hr className="my-2 border-gray-200 dark:border-gray-700" />
                      
                      <button
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="flex items-center gap-3 w-full px-3 py-2 text-sm rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-right"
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
        </div>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto min-h-0">
          <div className="max-w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
