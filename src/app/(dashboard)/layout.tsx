'use client'

import { UserCreditsProvider } from '@/contexts/UserCreditsContext'
import { UserPlansProvider } from '@/contexts/UserPlansContext'

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <UserCreditsProvider>
      <UserPlansProvider>
        {children}
      </UserPlansProvider>
    </UserCreditsProvider>
  )
}
