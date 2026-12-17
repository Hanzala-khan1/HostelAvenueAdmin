'use client';

import { RefreshCw, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useErrorMessage } from '@/hooks/use-error-message';
import { Link } from '@/i18n/navigation';
import { isNoAccess } from '@/lib/api/errors';

/** 403 / 404: "not found / no access" (APPLICATION_FLOWS §0.2). */
export function NoAccess({
  title,
  body,
  homeLabel,
  homeHref = '/',
}: {
  title: string;
  body: string;
  homeLabel: string;
  homeHref?: string;
}) {
  return (
    <EmptyState
      icon={SearchX}
      title={title}
      description={body}
      className="w-full max-w-md border-solid bg-surface"
      action={
        <Button asChild variant="secondary">
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      }
    />
  );
}

/** Any query error: no access → NoAccess; otherwise a translated message + retry. */
export function ErrorState({
  error,
  onRetry,
  homeHref,
}: {
  error: unknown;
  onRetry?: () => void;
  homeHref?: string;
}) {
  const t = useTranslations('common');
  const message = useErrorMessage();
  if (isNoAccess(error)) {
    return (
      <NoAccess
        title={t('notFoundTitle')}
        body={t('notFoundBody')}
        homeLabel={t('goHome')}
        homeHref={homeHref}
      />
    );
  }
  return (
    <EmptyState
      icon={RefreshCw}
      title={t('errorTitle')}
      description={message(error)}
      className="w-full max-w-md border-solid bg-surface"
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            {t('retry')}
          </Button>
        )
      }
    />
  );
}
