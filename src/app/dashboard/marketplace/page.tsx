'use client';

import DashboardLayout from '@/components/dashboard/DashboardLayout';
import MarketplacePage from '@/app/(dashboard)/marketplace/page';

export default function DashboardMarketplacePage() {
  return (
    <DashboardLayout>
      <MarketplacePage />
    </DashboardLayout>
  );
}