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
      
      // Fetch real user profile data to get plan-specific balances
      const [statsResponse, profileResponse] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/user/profile')
      ])
      
      let totalCredits = 0
      let creditPlanBalance = 0
      let monthlyPlanBalance = 0
      
      // Get total credits from stats (aggregate)
      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        if (statsData.success && statsData.stats) {
          totalCredits = statsData.stats.currentCredits || 0
        }
      }
      
      // Get per-plan data from profile (supports having both plans simultaneously)
      if (profileResponse.ok) {
        const profileData = await profileResponse.json()
        if (profileData.success && profileData.user) {
          const user = profileData.user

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

          // Calculate remaining credits from subscriptions only
          let subscriptionCredits = 0
          activeSubscriptions.forEach((sub: any) => {
            const remaining = Math.max(0, (sub.creditsTotal || 0) - (sub.creditsUsed || 0))
            subscriptionCredits += remaining
          })
          
          // Set balances for each plan type - separate pools
          creditPlanBalance = manualCreditsOnly
          monthlyPlanBalance = subscriptionCredits
        } else {
          throw new Error('Invalid profile response format')
        }
      } else {
        // Fallback values if profile fetch fails
        console.warn('Profile API not available, using fallback credits distribution')
        creditPlanBalance = totalCredits || 64
        monthlyPlanBalance = 0
      }
      
      // Set all credit values: overall credits = sum of available balances
      const overall = creditPlanBalance + monthlyPlanBalance
      setCredits(overall)
      setCreditPlanCredits(creditPlanBalance)
      setMonthlyPlanCredits(monthlyPlanBalance)
      
    } catch (error) {
      console.error('Error fetching user credits:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
      // Set fallback values in case of error
      setCredits(109) // 9 + 100
      setCreditPlanCredits(9)
      setMonthlyPlanCredits(100)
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
