'use client';

import { useEffect, type ReactNode } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Spinner } from '@/components/ui/spinner';
import { useMe } from '@/hooks/use-session';
import { usePathname, useRouter } from '@/i18n/navigation';
import { onSessionExpired } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import type { MeResponse, UserRole } from '@/lib/api/types';
import { homePathFor } from '@/lib/auth/redirects';

import { StudentBlocked } from './student-blocked';
import { TermsDialog } from './terms-dialog';

export function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Spinner className="size-6 text-primary" />
    </div>
  );
}

/**
 * Client-side session gate: loads GET /me (the client refreshes once on 401), redirects to
 * /login?next=… when the session is gone, blocks students and wrong roles. UX only — the API
 * enforces every rule.
 */
export function AuthGate({
  allow,
  children,
}: {
  allow: readonly UserRole[];
  children: (me: MeResponse) => ReactNode;
}) {
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const unauthenticated = isApiError(me.error, 'UNAUTHENTICATED');
  const role = me.data?.user.role;
  const wrongRole = role !== undefined && role !== 'STUDENT' && !allow.includes(role);

  useEffect(() => {
    const toLogin = () =>
      router.replace({
        pathname: '/login',
        query: { next: `${pathname}${window.location.search}` },
      });
    if (unauthenticated) toLogin();
    return onSessionExpired(toLogin);
  }, [unauthenticated, router, pathname]);

  useEffect(() => {
    if (wrongRole && me.data) router.replace(homePathFor(me.data) ?? '/');
  }, [wrongRole, me.data, router]);

  if (me.isPending || unauthenticated || wrongRole) return <FullPageSpinner />;
  if (me.error) {
    return (
      <main className="grid min-h-dvh place-items-center p-4">
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      </main>
    );
  }
  if (me.data.user.role === 'STUDENT') return <StudentBlocked />;

  return (
    <>
      {children(me.data)}
      {me.data.termsUpdateRequired && <TermsDialog />}
    </>
  );
}
