'use client';

import type { ReactNode } from 'react';

import { AuthGate } from '@/components/auth/auth-gate';
import { AdminShell } from '@/components/layout/admin-shell';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate allow={['SUPER_ADMIN']}>
      {(me) => <AdminShell me={me}>{children}</AdminShell>}
    </AuthGate>
  );
}
