'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface UserCreditsContextType {
  credits: number | null;
  creditPlanCredits: number | null;
  monthlyPlanCredits: number | null;
  loading: boolean;
  error: string | null;
  refreshCredits: () => Promise<void>;
}

const UserCreditsContext = createContext<UserCreditsContextType | undefined>(undefined)

export function UserCreditsProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const [credits, setCredits] = useState<number | null>(null)
  const [creditPlanCredits, setCreditPlanCredits] = useState<number | null>(null)
  const [monthlyPlanCredits, setMonthlyPlanCredits] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCredits = async () => {
    if (!session?.user?.email) {
      setCredits(null)
      setCreditPlanCredits(null)
      setMonthlyPlanCredits(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      // Use the unified credits API for consistent data
      const timestamp = Date.now();
      const response = await fetch(`/api/user/credits?t=${timestamp}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch credits')
      }
      
      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.error || 'Unknown error')
      }
      
      const creditsData = data.data
      
      // Debug logging
      console.log('[UserCreditsContext] API Response:', {
        success: data.success,
        totalCreditBalance: creditsData.totalCreditBalance,
        manualCredits: creditsData.manualCredits,
        subscriptionCredits: creditsData.subscriptionCredits,
        monthlyCredits: creditsData.monthlyCredits,
        hasActiveMonthly: creditsData.hasActiveMonthly,
        hasActiveCreditBased: creditsData.hasActiveCreditBased,
        activeSubscriptions: creditsData.activeSubscriptions
      });
      
      // Use the new totalCreditBalance which is explicit and only includes manual + credit subscriptions
      const headerCredits = creditsData.totalCreditBalance || 0;
      console.log('[UserCreditsContext] Setting header credits to:', headerCredits);
      setCredits(headerCredits)
      
      // For backward compatibility, set credit plan credits
      setCreditPlanCredits(creditsData.subscriptionCredits || 0)
      
      // Monthly credits should be 0 since we cancelled the monthly subscription
      setMonthlyPlanCredits(creditsData.monthlyCredits || 0)
      
    } catch (error) {
      console.error('Error fetching user credits:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
      // In case of error, don't show fallback values that might be wrong
      setCredits(0)
      setCreditPlanCredits(0)
      setMonthlyPlanCredits(0)
    } finally {
      setLoading(false)
    }
  }

  const refreshCredits = async () => {
    await fetchCredits()
  }

  useEffect(() => {
    fetchCredits()
  }, [session])

  return (
    <UserCreditsContext.Provider value={{ credits, creditPlanCredits, monthlyPlanCredits, refreshCredits, loading, error }}>
      {children}
    </UserCreditsContext.Provider>
  )
}

export function useUserCredits() {
  const context = useContext(UserCreditsContext)
  if (context === undefined) {
    throw new Error('useUserCredits must be used within a UserCreditsProvider')
  }
  return context
}
