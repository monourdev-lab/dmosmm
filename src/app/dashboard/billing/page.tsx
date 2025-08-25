'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { 
  CreditCard, 
  Download, 
  Calendar, 
  Receipt, 
  Package,
  Star,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  ExternalLink
} from 'lucide-react';
import { formatArabicDate } from '@/lib/dateUtils';
import { useUserPlans } from '@/contexts/UserPlansContext';
import UserPlanCard from '@/components/dashboard/UserPlanCard';

interface Subscription {
  id: string;
  plan: string;
  status: 'active' | 'inactive' | 'expired';
  credits: number;
  creditsUsed: number;
  price: number;
  currency: string;
  renewalDate: string;
  autoRenewal: boolean;
}

interface Transaction {
  id: string;
  type: 'purchase' | 'refund' | 'bonus';
  description: string;
  amount: number;
  currency: string;
  credits: number;
  date: string;
  status: 'completed' | 'pending' | 'failed';
  invoice?: string;
}

export default function BillingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { creditPlan, monthlyPlan, loading: plansLoading } = useUserPlans();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/login');
      return;
    }

    const loadBillingData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch billing data
        const billingResponse = await fetch('/api/user/billing');
        if (!billingResponse.ok) {
          throw new Error('Failed to fetch billing data');
        }
        
        const billingData = await billingResponse.json();
        
        if (billingData.success) {
          setSubscription(billingData.data.subscription);
          setTransactions(billingData.data.transactions);
          setStats(billingData.data.stats);
        } else {
          throw new Error(billingData.error || 'Failed to load billing data');
        }

        // Fetch available plans
        const plansResponse = await fetch('/api/user/plans');
        if (plansResponse.ok) {
          const plansData = await plansResponse.json();
          if (plansData.success) {
            setPlans(plansData.data.plans);
            setCurrentPlan(plansData.data.currentPlan);
          }
        }
        
      } catch (error) {
        console.error('Failed to load billing data:', error);
        setError(error instanceof Error ? error.message : 'حدث خطأ في تحميل البيانات');
      } finally {
        setLoading(false);
      }
    };

    loadBillingData();
  }, [session, status, router]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
      case 'completed':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'pending':
        return <Clock size={16} className="text-yellow-500" />;
      case 'failed':
      case 'expired':
        return <AlertCircle size={16} className="text-red-500" />;
      default:
        return <Clock size={16} className="text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'نشط';
      case 'inactive':
        return 'غير نشط';
      case 'expired':
        return 'منتهي الصلاحية';
      case 'completed':
        return 'مكتمل';
      case 'pending':
        return 'في الانتظار';
      case 'failed':
        return 'فشل';
      default:
        return status;
    }
  };

  // Show loading state for the entire page if session is loading
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 dark:border-primary-400"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen p-6">
        {/* Error State */}
        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="text-red-400 dark:text-red-500" size={20} />
              <p className="mr-3 text-red-800 dark:text-red-300">{error}</p>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="mt-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm underline"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-accent-900 dark:text-white mb-2">الاشتراك والفواتير</h1>
          <p className="text-accent-600 dark:text-gray-400">
            إدارة اشتراكك وعرض تاريخ المدفوعات
          </p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 space-x-reverse bg-accent-100 dark:bg-gray-800 p-1 rounded-lg mb-6 w-fit">
          {[
            { id: 'overview', label: 'نظرة عامة' },
            { id: 'plans', label: 'الباقات' },
            { id: 'history', label: 'تاريخ المعاملات' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-gray-700 text-accent-900 dark:text-white shadow-sm'
                  : 'text-accent-600 dark:text-gray-400 hover:text-accent-900 dark:hover:text-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* User Plans */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-4">باقاتك الحالية</h2>
              {plansLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="h-32 bg-accent-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                  <div className="h-32 bg-accent-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {creditPlan && (
                  <UserPlanCard plan={creditPlan} showDetails={true} />
                )}
                {monthlyPlan && (
                  <UserPlanCard plan={monthlyPlan} showDetails={true} />
                )}
                {!creditPlan && !monthlyPlan && (
                  <div className="col-span-full text-center p-8 text-accent-500 dark:text-gray-400">
                    <Package size={48} className="mx-auto mb-3 text-accent-400 dark:text-gray-500" />
                    <p className="mb-2">لا توجد باقات نشطة</p>
                    <button 
                      onClick={() => setActiveTab('plans')}
                      className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 underline"
                    >
                      عرض الباقات المتاحة
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

            {/* Current Subscription */}
            {loading ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700">
                <div className="animate-pulse">
                  <div className="h-6 bg-accent-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
                  <div className="space-y-3">
                    <div className="h-4 bg-accent-100 dark:bg-gray-600 rounded w-full"></div>
                    <div className="h-4 bg-accent-100 dark:bg-gray-600 rounded w-3/4"></div>
                    <div className="h-4 bg-accent-100 dark:bg-gray-600 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ) : subscription ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-accent-900 dark:text-white">اشتراكك الحالي</h2>
                  {getStatusIcon(subscription.status)}
                </div>
              
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400 mb-1">الباقة</p>
                    <p className="text-lg font-semibold text-accent-900 dark:text-white">{subscription.plan}</p>
                    <p className="text-xs text-accent-500 dark:text-gray-400">{getStatusText(subscription.status)}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400 mb-1">النقاط المتبقية</p>
                    <p className="text-lg font-semibold text-accent-900 dark:text-white">
                      {(subscription.credits - subscription.creditsUsed).toLocaleString()}
                    </p>
                    <p className="text-xs text-accent-500 dark:text-gray-400">
                      من أصل {subscription.credits.toLocaleString()}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400 mb-1">تاريخ التجديد</p>
                    <p className="text-lg font-semibold text-accent-900 dark:text-white">
                      {formatArabicDate(subscription.renewalDate, { format: 'medium' })}
                    </p>
                    <p className="text-xs text-accent-500 dark:text-gray-400">
                      {subscription.autoRenewal ? 'تجديد تلقائي' : 'تجديد يدوي'}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400 mb-1">التكلفة الشهرية</p>
                    <p className="text-lg font-semibold text-accent-900 dark:text-white">
                      ${subscription.price}
                    </p>
                    <p className="text-xs text-accent-500 dark:text-gray-400">{subscription.currency}</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-accent-600 dark:text-gray-400">استخدام النقاط</span>
                    <span className="text-sm font-medium text-accent-900 dark:text-white">
                      {((subscription.creditsUsed / subscription.credits) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-accent-100 dark:bg-gray-700 rounded-full h-2">
                    <div 
                      className="bg-primary-500 dark:bg-primary-400 h-2 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${(subscription.creditsUsed / subscription.credits) * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 space-x-reverse mt-6">
                  <button className="flex items-center space-x-2 space-x-reverse px-4 py-2 bg-primary-500 dark:bg-primary-600 text-white rounded-lg hover:bg-primary-600 dark:hover:bg-primary-700 transition-colors">
                    <Plus size={16} />
                    <span>شراء نقاط إضافية</span>
                  </button>
                  <button className="flex items-center space-x-2 space-x-reverse px-4 py-2 border border-accent-300 dark:border-gray-600 text-accent-700 dark:text-gray-300 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors">
                    <Package size={16} />
                    <span>تغيير الباقة</span>
                  </button>
                </div>
            </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 text-center">
                <Package size={48} className="mx-auto text-accent-400 dark:text-gray-500 mb-4" />
                <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">لا يوجد اشتراك نشط</h3>
                <p className="text-accent-600 dark:text-gray-400 mb-4">اختر باقة مناسبة لك لبدء التحميل</p>
                <button 
                  onClick={() => setActiveTab('plans')}
                  className="px-6 py-2 bg-primary-500 dark:bg-primary-600 text-white rounded-lg hover:bg-primary-600 dark:hover:bg-primary-700 transition-colors"
                >
                  عرض الباقات
                </button>
              </div>
            )}

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700">
                <div className="flex items-center space-x-3 space-x-reverse">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <Download size={24} className="text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400">إجمالي التحميلات</p>
                    <p className="text-xl font-bold text-accent-900 dark:text-white">{stats.totalDownloads || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700">
                <div className="flex items-center space-x-3 space-x-reverse">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <CreditCard size={24} className="text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400">إجمالي المدفوعات</p>
                    <p className="text-xl font-bold text-accent-900 dark:text-white">
                      ${stats.totalPayments ? stats.totalPayments.toFixed(2) : '0.00'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700">
                <div className="flex items-center space-x-3 space-x-reverse">
                  <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <Calendar size={24} className="text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-accent-600 dark:text-gray-400">عضو منذ</p>
                    <p className="text-xl font-bold text-accent-900 dark:text-white">{stats.memberSince || 'غير محدد'}</p>
                  </div>
                </div>
              </div>
            </div>
        </div>
      )}

        {activeTab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan, index) => (
              <div 
                key={index}
                className={`relative bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border-2 transition-all hover:shadow-md ${
                  plan.popular 
                    ? 'border-primary-500 dark:border-primary-400 ring-2 ring-primary-100 dark:ring-primary-900/30' 
                    : 'border-accent-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-500'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <div className="flex items-center space-x-1 space-x-reverse bg-primary-500 dark:bg-primary-600 text-white px-3 py-1 rounded-full text-xs font-medium">
                      <Star size={12} fill="currentColor" />
                      <span>الأكثر شعبية</span>
                    </div>
                  </div>
                )}

                <div className="text-center mb-6">
                  <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">{plan.name}</h3>
                  <div className="mb-2">
                    <span className="text-3xl font-bold text-accent-900 dark:text-white">${plan.price}</span>
                    <span className="text-accent-600 dark:text-gray-400 text-sm ml-1">/باقة</span>
                  </div>
                  <p className="text-primary-600 dark:text-primary-400 font-medium">{plan.credits.toLocaleString()} نقطة</p>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature: string, featureIndex: number) => (
                    <li key={featureIndex} className="flex items-center space-x-2 space-x-reverse text-sm text-accent-700 dark:text-gray-300">
                      <CheckCircle size={16} className="text-green-500 dark:text-green-400 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button 
                  className={`w-full py-3 rounded-lg font-medium transition-colors ${
                    plan.popular
                      ? 'bg-primary-500 dark:bg-primary-600 text-white hover:bg-primary-600 dark:hover:bg-primary-700'
                      : 'border border-accent-300 dark:border-gray-600 text-accent-700 dark:text-gray-300 hover:bg-accent-50 dark:hover:bg-gray-700'
                  }`}
                  disabled={currentPlan === plan.name}
                >
                  {currentPlan === plan.name ? 'الباقة الحالية' : 'اختيار الباقة'}
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-accent-200 dark:border-gray-700">
            <div className="p-6 border-b border-accent-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-accent-900 dark:text-white">تاريخ المعاملات</h2>
              <p className="text-sm text-accent-600 dark:text-gray-400 mt-1">جميع مدفوعاتك وعمليات الشراء السابقة</p>
            </div>

            {loading ? (
              <div className="p-6">
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center space-x-4 space-x-reverse">
                      <div className="bg-accent-200 dark:bg-gray-600 rounded-full w-10 h-10"></div>
                      <div className="flex-1 space-y-2">
                        <div className="bg-accent-200 dark:bg-gray-600 rounded w-3/4 h-4"></div>
                        <div className="bg-accent-100 dark:bg-gray-700 rounded w-1/2 h-3"></div>
                      </div>
                      <div className="bg-accent-200 dark:bg-gray-600 rounded w-20 h-4"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : transactions.length > 0 ? (
              <div className="divide-y divide-accent-200 dark:divide-gray-700">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="p-6 hover:bg-accent-25 dark:hover:bg-gray-700/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 space-x-reverse">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          transaction.type === 'purchase' 
                            ? 'bg-blue-100 dark:bg-blue-900/30' 
                            : transaction.type === 'refund' 
                            ? 'bg-red-100 dark:bg-red-900/30' 
                            : 'bg-green-100 dark:bg-green-900/30'
                        }`}>
                          {transaction.type === 'purchase' && <CreditCard size={20} className="text-blue-600 dark:text-blue-400" />}
                          {transaction.type === 'refund' && <AlertCircle size={20} className="text-red-600 dark:text-red-400" />}
                          {transaction.type === 'bonus' && <Star size={20} className="text-green-600 dark:text-green-400" />}
                        </div>
                        
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">
                            {transaction.description}
                          </h4>
                          <div className="flex items-center space-x-4 space-x-reverse text-xs text-accent-500 dark:text-gray-400 mt-1">
                            <span>{formatArabicDate(transaction.date, { format: 'medium' })}</span>
                            <span>•</span>
                            <span>{transaction.credits.toLocaleString()} نقطة</span>
                            {transaction.invoice && (
                              <>
                                <span>•</span>
                                <button className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center space-x-1 space-x-reverse">
                                  <ExternalLink size={12} />
                                  <span>الفاتورة</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-left">
                        <div className="flex items-center space-x-2 space-x-reverse">
                          {getStatusIcon(transaction.status)}
                          <span className={`text-sm font-medium ${
                            transaction.type === 'refund' ? 'text-red-600 dark:text-red-400' : 'text-accent-900 dark:text-white'
                          }`}>
                            {transaction.amount > 0 && (transaction.type === 'refund' ? '-' : '')}
                            {transaction.amount > 0 ? `$${transaction.amount}` : 'مجاني'}
                          </span>
                        </div>
                        <p className="text-xs text-accent-500 dark:text-gray-400 mt-1">
                          {getStatusText(transaction.status)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center">
                <Receipt size={48} className="mx-auto text-accent-400 dark:text-gray-500 mb-4" />
                <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">لا توجد معاملات</h3>
                <p className="text-accent-600 dark:text-gray-400">ستظهر هنا جميع عمليات الشراء والمدفوعات</p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
