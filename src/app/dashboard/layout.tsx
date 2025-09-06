'use client'

import { UserCreditsProvider } from '@/contexts/UserCreditsContext'
import { UserPlansProvider } from '@/contexts/UserPlansContext'
import { UserSitePermissionsProvider } from '@/contexts/UserSitePermissionsContext'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <UserCreditsProvider>
      <UserPlansProvider>
        <UserSitePermissionsProvider>
          {children}
        </UserSitePermissionsProvider>
      </UserPlansProvider>
    </UserCreditsProvider>
  )
}
