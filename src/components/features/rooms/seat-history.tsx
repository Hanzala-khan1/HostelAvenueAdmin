'use client';

import { History } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { Skeleton } from '@/components/ui/skeleton';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useSeatHistory } from '@/hooks/use-rooms';
import { formatDate, formatMoney } from '@/lib/format';

/** FR-35: every stay of a seat, newest first (cursor-paginated). */
export function SeatHistoryList({ hostelId, seatId }: { hostelId: string; seatId: string }) {
  const t = useTranslations('rooms.history');
  const tc = useTranslations('common');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const history = useSeatHistory(hostelId, seatId);

  if (history.isPending) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    );
  }
  if (history.isError)
    return <p className="text-sm text-danger-text">{errorMessage(history.error)}</p>;
  if (history.rows.length === 0)
    return <EmptyState icon={History} title={t('empty')} className="py-8" />;

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2">
        {history.rows.map((s) => (
          <li key={s.id} className="rounded-[var(--radius-card)] border border-border p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold">{s.fullName}</p>
              <Badge
                tone={
                  s.status === 'CHECKED_OUT'
                    ? 'neutral'
                    : s.status === 'NOTICE_GIVEN'
                      ? 'warning'
                      : 'success'
                }
              >
                {t(`stayStatus.${s.status}`)}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted">
              <span className="num">{formatDate(s.checkInDate, locale)}</span> →{' '}
              {s.actualCheckoutDate ? (
                <span className="num">{formatDate(s.actualCheckoutDate, locale)}</span>
              ) : (
                t('current')
              )}
            </p>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-2xs">
              <div>
                <dt className="text-muted">{t('rent')}</dt>
                <dd className="num font-medium">{formatMoney(s.monthlyRent)}</dd>
              </div>
              <div>
                <dt className="text-muted">{t('depositRefunded')}</dt>
                <dd className="num font-medium">{formatMoney(s.deposit.refunded)}</dd>
              </div>
              <div>
                <dt className="text-muted">{t('due')}</dt>
                <dd
                  className={s.due > 0 ? 'num font-semibold text-danger-text' : 'num font-medium'}
                >
                  {formatMoney(s.due)}
                </dd>
              </div>
            </dl>
            {s.status === 'CHECKED_OUT' && (
              <p className="mt-2 text-2xs text-muted">
                {t('clearanceLabel')}: {t(`clearance.${s.clearanceStatus}`)}
              </p>
            )}
          </li>
        ))}
      </ol>
      <div className="flex justify-center">
        <LoadMore
          hasNextPage={history.hasNextPage}
          isFetchingNextPage={history.isFetchingNextPage}
          fetchNextPage={history.fetchNextPage}
          label={tc('loadMore')}
        />
      </div>
    </div>
  );
}
