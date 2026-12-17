'use client';

import { AuthGate } from '@/components/auth/auth-gate';
import { ChangePasswordCard } from '@/components/auth/change-password-card';
import { AdminShell } from '@/components/layout/admin-shell';
import { AppShell } from '@/components/layout/app-shell';

/** Change password (FR-4) for every dashboard role. */
export default function AccountPage() {
  return (
    <AuthGate allow={['OWNER', 'STAFF', 'SUPER_ADMIN']}>
      {(me) =>
        me.user.role === 'SUPER_ADMIN' ? (
          <AdminShell me={me}>
            <ChangePasswordCard />
          </AdminShell>
        ) : (
          <AppShell me={me} groups={[]}>
            <ChangePasswordCard backHref={me.hostels[0] ? `/hostels/${me.hostels[0].id}` : '/'} />
          </AppShell>
        )
      }
    </AuthGate>
  );
}
