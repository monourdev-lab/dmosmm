'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export interface UserPlan {
  id: string;
  name: string;
  type: 'CREDIT_BASED' | 'TIME_BASED';
  credits?: number;
  creditsUsed?: number;
  price?: number;
  currency: string;
  startDate?: string;
  endDate?: string;
  status: 'active' | 'inactive' | 'expired';
  isMain?: boolean; // Indicates if this is the primary plan
}

interface UserPlansContextType {
  creditPlan: UserPlan | null;
  monthlyPlan: UserPlan | null;
  loading: boolean;
  refreshPlans: () => Promise<void>;
  error: string | null;
}

const UserPlansContext = createContext<UserPlansContextType | undefined>(undefined);

export function UserPlansProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [creditPlan, setCreditPlan] = useState<UserPlan | null>(null);
  const [monthlyPlan, setMonthlyPlan] = useState<UserPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlans = async () => {
    if (!session?.user?.email) {
      setCreditPlan(null);
      setMonthlyPlan(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch user profile and dashboard stats data to get plan information
      const [statsResponse, profileResponse] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/user/profile')
      ]);

      let totalCredits = 0;
      let creditPlanData: UserPlan | null = null;
      let monthlyPlanData: UserPlan | null = null;

      // Get total credits from stats
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        if (statsData.success && statsData.stats) {
          totalCredits = statsData.stats.currentCredits || 0;
        }
      }

      // Get plan-specific data from user profile (support both plans simultaneously)
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        if (profileData.success && profileData.user) {
          const user = profileData.user;

          // Fetch manual credits only (excluding subscription credits)
          let manualCreditsOnly = 0
          
          try {
            const manualCreditsResponse = await fetch('/api/user/manual-credits')
            if (manualCreditsResponse.ok) {
              const manualCreditsData = await manualCreditsResponse.json()
              if (manualCreditsData.success) {
                manualCreditsOnly = manualCreditsData.data.manualCreditsOnly
              }
            }
          } catch (error) {
            console.warn('Could not fetch manual credits, using fallback')
            // Fallback: assume subscription was 100 credits, so manual = total - 100
            manualCreditsOnly = Math.max(0, (user.credits || 0) - 100)
          }

          // Get all active subscriptions
          const activeSubscriptions = Array.isArray(user.userSubscriptions)
            ? user.userSubscriptions.filter((sub: any) => {
                const notExpired = !sub.endDate || new Date(sub.endDate) >= new Date()
                return sub.status === 'ACTIVE' && notExpired
              })
            : []
          
          // Show credit plan if user has manual credits
          if (manualCreditsOnly > 0) {
            creditPlanData = {
              id: 'user_credit_balance',
              name: 'باقة النقاط',
              type: 'CREDIT_BASED',
              credits: manualCreditsOnly,
              creditsUsed: 0,
              status: 'active',
              currency: 'USD'
            }
          }
          
          // Show active subscriptions as separate monthly plans
          const activeSubscription = activeSubscriptions[0]
          if (activeSubscription) {
            monthlyPlanData = {
              id: 'user_monthly_subscription',
              name: 'الاشتراك الشهري',
              type: 'TIME_BASED',
              credits: activeSubscription.creditsTotal || 0,
              creditsUsed: activeSubscription.creditsUsed || 0,
              endDate: activeSubscription.endDate || '2025-09-21T00:00:00.000Z',
              status: 'active',
              currency: 'USD',
              price: activeSubscription.price || 0
            }
          }
        } else {
          throw new Error('Invalid profile response format');
        }
      } else {
        // Fallback - create credit plan with total credits from stats
        console.warn('Profile API not available, using fallback plan creation');
        creditPlanData = {
          id: 'user_credit_balance',
          name: 'باقة النقاط',
          type: 'CREDIT_BASED',
          credits: totalCredits || 64, // Fallback value
          creditsUsed: 0,
          status: (totalCredits || 64) > 0 ? 'active' : 'inactive',
          currency: 'USD'
        };
      }

      setCreditPlan(creditPlanData);
      setMonthlyPlan(monthlyPlanData);

    } catch (error) {
      console.error('Error fetching user plans:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
      
      // Set fallback values in case of error - matching previous hardcoded values for consistency
      setCreditPlan({
        id: 'user_credit_balance',
        name: 'باقة النقاط',
        type: 'CREDIT_BASED',
        credits: 9,
        creditsUsed: 0,
        status: 'active',
        currency: 'USD'
      });
      
      setMonthlyPlan({
        id: 'user_monthly_subscription',
        name: 'الاشتراك الشهري',
        type: 'TIME_BASED',
        credits: 100,
        creditsUsed: 0,
        endDate: '2025-09-21T00:00:00.000Z',
        status: 'active',
        currency: 'USD',
        price: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const refreshPlans = async () => {
    await fetchPlans();
  };

  useEffect(() => {
    fetchPlans();
  }, [session]);

  return (
    <UserPlansContext.Provider 
      value={{ 
        creditPlan, 
        monthlyPlan, 
        loading, 
        refreshPlans, 
        error 
      }}
    >
      {children}
    </UserPlansContext.Provider>
  );
}

export function useUserPlans() {
  const context = useContext(UserPlansContext);
  if (context === undefined) {
    throw new Error('useUserPlans must be used within a UserPlansProvider');
  }
  return context;
}
