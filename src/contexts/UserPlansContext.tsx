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

      // Debug logging
      console.log('[UserPlansContext] API Response:', {
        success: data.success,
        totalCreditBalance: creditsData.totalCreditBalance,
        manualCredits: creditsData.manualCredits,
        subscriptionCredits: creditsData.subscriptionCredits,
        monthlyCredits: creditsData.monthlyCredits,
        hasActiveMonthly: creditsData.hasActiveMonthly,
        hasActiveCreditBased: creditsData.hasActiveCreditBased,
        activeSubscriptions: creditsData.activeSubscriptions
      });
      
      // Find the best credit-based plan to display
      if (creditsData.hasActiveCreditBased && creditsData.subscriptionCredits > 0) {
        const creditSub = creditsData.activeSubscriptions.find((sub: any) => sub.type === 'CREDIT_BASED' && sub.creditsRemaining > 0);
        if (creditSub) {
          creditPlanData = {
            id: creditSub.id,
            name: creditSub.planName || 'باقة النقاط',
            type: 'CREDIT_BASED',
            credits: creditSub.creditsTotal,
            creditsUsed: creditSub.creditsUsed,
            status: 'active',
            currency: 'USD'
          };
        }
      } else if (creditsData.manualCredits > 0) {
        // Show manual credits as fallback if no active credit subscription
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
      
      // Find the best monthly plan to display
      if (creditsData.hasActiveMonthly && creditsData.monthlyCredits > 0) {
        const monthlySub = creditsData.activeSubscriptions.find((sub: any) => sub.type === 'TIME_BASED' && sub.creditsRemaining > 0);
        if (monthlySub) {
          monthlyPlanData = {
            id: monthlySub.id,
            name: monthlySub.planName || 'الباقة الشهرية',
            type: 'TIME_BASED',
            credits: monthlySub.creditsTotal,
            creditsUsed: monthlySub.creditsUsed,
            endDate: monthlySub.endDate,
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
