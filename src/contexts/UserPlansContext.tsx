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

      // Use the unified credits API
      const timestamp = Date.now();
      const response = await fetch(`/api/user/credits?t=${timestamp}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch credits');
      }
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Unknown error');
      }

      const creditsData = data.data;
      let creditPlanData: UserPlan | null = null;
      let monthlyPlanData: UserPlan | null = null;

      // Show manual credits as main credit plan if user has them
      if (creditsData.manualCredits > 0) {
        creditPlanData = {
          id: 'user_manual_credits',
          name: 'النقاط المتاحة',
          type: 'CREDIT_BASED',
          credits: creditsData.manualCredits,
          creditsUsed: 0,
          status: 'active',
          currency: 'USD'
        };
      }
      
      // Show credit-based subscription if active
      if (creditsData.showCreditBasedSubscription && creditsData.subscriptionCredits > 0) {
        const creditSubscription = creditsData.activeSubscriptions.find((sub: any) => sub.type === 'CREDIT_BASED');
        if (creditSubscription) {
          // If user has no manual credits, show subscription as main plan
          if (!creditPlanData) {
            creditPlanData = {
              id: 'user_credit_subscription',
              name: 'باقة النقاط',
              type: 'CREDIT_BASED',
              credits: creditSubscription.creditsTotal,
              creditsUsed: creditSubscription.creditsUsed,
              status: 'active',
              currency: 'USD'
            };
          }
        }
      }
      
      // Show monthly subscription if active (should NOT show since we cancelled it)
      if (creditsData.showMonthlyCredits && creditsData.monthlyCredits > 0) {
        const monthlySubscription = creditsData.activeSubscriptions.find((sub: any) => sub.type === 'TIME_BASED');
        if (monthlySubscription) {
          monthlyPlanData = {
            id: 'user_monthly_subscription',
            name: 'الاشتراك الشهري',
            type: 'TIME_BASED',
            credits: monthlySubscription.creditsTotal,
            creditsUsed: monthlySubscription.creditsUsed,
            endDate: monthlySubscription.endDate,
            status: 'active',
            currency: 'USD',
            price: 0
          };
        }
      }

      setCreditPlan(creditPlanData);
      setMonthlyPlan(monthlyPlanData);

    } catch (error) {
      console.error('Error fetching user plans:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
      
      // In case of error, don't show any plans
      setCreditPlan(null);
      setMonthlyPlan(null);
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
