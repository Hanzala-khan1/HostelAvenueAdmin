'use client';

import {
  Building2,
  CreditCard,
  Database,
  LayoutDashboard,
  Package,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import type { MeResponse } from '@/lib/api/types';

import { AppShell, type NavGroup } from './app-shell';

/** Super admin frame for `/admin/*` (desktop-first, usable on a tablet). */
export function AdminShell({ me, children }: { me: MeResponse; children: ReactNode }) {
  const t = useTranslations('nav');
  const ts = useTranslations('shell');
  const groups: NavGroup[] = [
    {
      items: [
        { href: '/admin', label: t('adminDashboard'), icon: LayoutDashboard, exact: true },
        { href: '/admin/hostels', label: t('adminHostels'), icon: Building2 },
      ],
    },
    {
      label: t('platform'),
      items: [
        { href: '/admin/owners', label: t('adminOwners'), icon: UserCog },
        { href: '/admin/users', label: t('adminUsers'), icon: Users },
        { href: '/admin/subscriptions', label: t('adminSubscriptions'), icon: CreditCard },
        { href: '/admin/plans', label: t('adminPlans'), icon: Package },
        { href: '/admin/master-data', label: t('adminMasterData'), icon: Database },
      ],
    },
  ];
  return (
    <AppShell
      me={me}
      groups={groups}
      switcher={
        <span className="flex items-center gap-2 px-2 text-sm font-semibold">
          <ShieldCheck className="size-4 text-primary-text" aria-hidden />
          {ts('adminPanel')}
        </span>
      }
    >
      {children}
    </AppShell>
  );
}
