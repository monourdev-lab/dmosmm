'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SitePricingNavLink() {
  const pathname = usePathname();
  const isActive = pathname === '/admin/site-pricing';

  return (
    <Link
      href="/admin/site-pricing"
      className={cn(
        "flex items-center gap-2 py-2 px-4 rounded-md text-sm font-medium transition-colors w-full",
        isActive
          ? "bg-primary/10 text-primary"
          : "hover:bg-muted hover:text-primary"
      )}
    >
      <DollarSign className="h-4 w-4" />
      <span>إدارة الاعتمادات</span>
    </Link>
  );
}
