'use client';

import { useEffect } from 'react';

import { AuthGate, FullPageSpinner } from '@/components/auth/auth-gate';
import { useRouter } from '@/i18n/navigation';
import type { MeResponse } from '@/lib/api/types';
import { homePathFor } from '@/lib/auth/redirects';

function RedirectHome({ me }: { me: MeResponse }) {
  const router = useRouter();
  useEffect(() => {
    const home = homePathFor(me);
    if (home) router.replace(home);
  }, [me, router]);
  return <FullPageSpinner />;
}

/** `/` → the user's home by role (FR-1 "After login"). */
export default function HomePage() {
  return (
    <AuthGate allow={['OWNER', 'STAFF', 'SUPER_ADMIN']}>
      {(me) => <RedirectHome me={me} />}
    </AuthGate>
  );
}
