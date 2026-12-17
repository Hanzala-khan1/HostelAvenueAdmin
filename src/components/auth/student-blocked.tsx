'use client';

import { GraduationCap } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { env } from '@/config/env';
import { useLogout } from '@/hooks/use-session';
import { useRouter } from '@/i18n/navigation';

/** STUDENT accounts are not served by the dashboard — link to the public site. */
export function StudentBlocked() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const logout = useLogout();
  const router = useRouter();
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <EmptyState
        icon={GraduationCap}
        title={t('studentTitle')}
        description={t('studentBody')}
        className="w-full max-w-md border-solid bg-surface"
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <a href={`${env.siteUrl}/${locale}`}>{t('studentCta')}</a>
            </Button>
            <Button
              variant="secondary"
              loading={logout.isPending}
              onClick={() =>
                logout.mutate(undefined, { onSettled: () => router.replace('/login') })
              }
            >
              {t('logoutOther')}
            </Button>
          </div>
        }
      />
    </main>
  );
}
