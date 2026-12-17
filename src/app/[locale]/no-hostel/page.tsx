'use client';

import { UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AuthGate } from '@/components/auth/auth-gate';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useLogout } from '@/hooks/use-session';
import { useRouter } from '@/i18n/navigation';

/** A warden whose assignments were all removed. */
export default function NoHostelPage() {
  const t = useTranslations('auth');
  const logout = useLogout();
  const router = useRouter();
  return (
    <AuthGate allow={['STAFF', 'OWNER']}>
      {() => (
        <main className="grid min-h-dvh place-items-center p-4">
          <EmptyState
            icon={UserX}
            title={t('noHostelTitle')}
            description={t('noHostelBody')}
            className="w-full max-w-md border-solid bg-surface"
            action={
              <Button
                variant="secondary"
                loading={logout.isPending}
                onClick={() =>
                  logout.mutate(undefined, { onSettled: () => router.replace('/login') })
                }
              >
                {t('logoutOther')}
              </Button>
            }
          />
        </main>
      )}
    </AuthGate>
  );
}
