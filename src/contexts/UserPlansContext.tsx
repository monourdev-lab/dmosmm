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
      // Add timestamp to prevent caching issues after admin changes
      const timestamp = Date.now();
      const [statsResponse, profileResponse] = await Promise.all([
        fetch(`/api/dashboard/stats?t=${timestamp}`),
        fetch(`/api/user/profile?t=${timestamp}`)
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

          // If plan was removed (planType is NONE), user should have 0 credits
          let manualCreditsOnly = 0;
          
          if (user.planType === 'NONE') {
            // Plan was removed - user should have 0 credits regardless of what's in the database
            manualCreditsOnly = 0;
          } else {
            // User still has an active plan, use actual credits
            manualCreditsOnly = user.credits || 0;
            
            // For users with active plans, try to get manual credits separately
            try {
              const manualCreditsResponse = await fetch(`/api/user/manual-credits?t=${timestamp}`)
              if (manualCreditsResponse.ok) {
                const manualCreditsData = await manualCreditsResponse.json()
                if (manualCreditsData.success) {
                  manualCreditsOnly = manualCreditsData.data.manualCreditsOnly
                }
              }
            } catch (error) {
              console.warn('Could not fetch manual credits, using user.credits as fallback')
            }
          }

          // Get all active subscriptions
          const activeSubscriptions = Array.isArray(user.userSubscriptions)
            ? user.userSubscriptions.filter((sub: any) => {
                const notExpired = !sub.endDate || new Date(sub.endDate) >= new Date()
                return sub.status === 'ACTIVE' && notExpired
              })
            : []
          
          // Determine which plan to show based on user's current plan type and active subscriptions
          const activeSubscription = activeSubscriptions[0]
          
          if (activeSubscription && activeSubscription.plan) {
            // User has an active subscription - show plan based on subscription type
            if (activeSubscription.plan.type === 'CREDIT_BASED') {
              creditPlanData = {
                id: 'user_credit_subscription',
                name: activeSubscription.plan.name || 'باقة النقاط',
                type: 'CREDIT_BASED',
                credits: activeSubscription.creditsTotal || 0,
                creditsUsed: activeSubscription.creditsUsed || 0,
                status: 'active',
                currency: 'USD'
              }
            } else if (activeSubscription.plan.type === 'TIME_BASED') {
              monthlyPlanData = {
                id: 'user_monthly_subscription',
                name: activeSubscription.plan.name || 'الاشتراك الشهري',
                type: 'TIME_BASED',
                credits: activeSubscription.creditsTotal || 0,
                creditsUsed: activeSubscription.creditsUsed || 0,
                endDate: activeSubscription.endDate || '2025-09-21T00:00:00.000Z',
                status: 'active',
                currency: 'USD',
                price: activeSubscription.price || 0
              }
            }
          } else if (manualCreditsOnly > 0) {
            // User has no active subscription but has manual credits
            creditPlanData = {
              id: 'user_credit_balance',
              name: 'باقة النقاط',
              type: 'CREDIT_BASED',
              credits: manualCreditsOnly,
              creditsUsed: 0,
              status: 'active',
              currency: 'USD'
            }
          } else if (user.credits && user.credits > 0 && user.planType === 'NONE') {
            // Special case: user has manual credits but planType is NONE
            creditPlanData = {
              id: 'user_manual_credits',
              name: 'أرصدة يدوية',
              type: 'CREDIT_BASED',
              credits: user.credits,
              creditsUsed: 0,
              status: 'active',
              currency: 'USD'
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
