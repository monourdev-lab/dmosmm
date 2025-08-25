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
      
      // SINGLE SOURCE OF TRUTH: Use dashboard stats API which gets user.credits directly
      const timestamp = Date.now();
      const statsResponse = await fetch(`/api/dashboard/stats?t=${timestamp}`)
      
      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        if (statsData.success && statsData.stats) {
          // Use the user.credits value directly - this is the single source of truth
          const totalCredits = statsData.stats.currentCredits || 0
          
          // Set all values to the same total - no separate pools, one unified credit system
          setCredits(totalCredits)
          setCreditPlanCredits(totalCredits)  // For backward compatibility
          setMonthlyPlanCredits(0)           // No separate monthly credits
        } else {
          throw new Error('Invalid stats response format')
        }
      } else {
        throw new Error('Failed to fetch dashboard stats')
      }
      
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
