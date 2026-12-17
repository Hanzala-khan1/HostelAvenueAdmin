'use client';

import { use, type ReactNode } from 'react';

import { AuthGate } from '@/components/auth/auth-gate';
import { HostelShell } from '@/components/layout/hostel-shell';

export default function HostelLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ hostelId: string }>;
}) {
  const { hostelId } = use(params);
  return (
    <AuthGate allow={['OWNER', 'STAFF', 'SUPER_ADMIN']}>
      {(me) => (
        <HostelShell me={me} hostelId={hostelId}>
          {children}
        </HostelShell>
      )}
    </AuthGate>
  );
}
