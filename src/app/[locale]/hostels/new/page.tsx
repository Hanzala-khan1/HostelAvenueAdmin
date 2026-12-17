'use client';

import { AuthGate } from '@/components/auth/auth-gate';
import { CreateHostel } from '@/components/features/hostel/create-hostel';
import { AppShell } from '@/components/layout/app-shell';

/** FR-6 / FR-14: create the first (or another) hostel. Owners only. */
export default function NewHostelPage() {
  return (
    <AuthGate allow={['OWNER']}>
      {(me) => (
        <AppShell me={me} groups={[]}>
          <CreateHostel me={me} />
        </AppShell>
      )}
    </AuthGate>
  );
}
