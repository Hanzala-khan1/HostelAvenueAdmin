'use client';

import { Eye, Inbox, MessageCircle, Phone, Share2, UserRoundSearch } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

import { ErrorState } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { SimpleChart } from '@/components/ui/chart';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { useHostel } from '@/hooks/use-hostel';
import { useLeads } from '@/hooks/use-seat-requests';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import type { LeadsRange } from '@/lib/api/types';
import { formatNumber, formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

const RANGES: LeadsRange[] = ['7d', '30d', '90d'];
const METRICS = [
  { key: 'pageViews', icon: Eye, tone: 'primary' },
  { key: 'contactReveals', icon: UserRoundSearch, tone: 'accent' },
  { key: 'callClicks', icon: Phone, tone: 'success' },
  { key: 'whatsappClicks', icon: MessageCircle, tone: 'success' },
  { key: 'seatRequests', icon: Inbox, tone: 'warning' },
] as const;

/** FR-70: what the finder sends to this hostel — counts only, no student identities. */
export function LeadsView() {
  const t = useTranslations('seatRequests.leads');
  const locale = useLocale();
  const { hostelId } = useHostel();
  const router = useRouter();
  const pathname = usePathname();
  const raw = useSearchParams().get('range');
  const range: LeadsRange = (RANGES as string[]).includes(raw ?? '') ? (raw as LeadsRange) : '30d';
  const leads = useLeads(hostelId, range);
  const d = leads.data;
  const total = d ? Object.values(d.totals).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <div
            role="group"
            aria-label={t('rangeLabel')}
            className="inline-flex rounded-[10px] border border-border bg-surface p-1"
          >
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() =>
                  router.replace(r === '30d' ? pathname : `${pathname}?range=${r}`, {
                    scroll: false,
                  })
                }
                className={cn(
                  'num min-h-9 rounded-[8px] px-3.5 text-sm font-medium transition-colors duration-150',
                  range === r ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg',
                )}
              >
                {t(`range.${r}`)}
              </button>
            ))}
          </div>
        }
      />

      {leads.isError ? (
        <div className="grid place-items-center py-10">
          <ErrorState error={leads.error} onRetry={() => void leads.refetch()} />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {d
              ? METRICS.map((m) => (
                  <StatTile
                    key={m.key}
                    label={t(m.key)}
                    value={formatNumber(d.totals[m.key])}
                    icon={m.icon}
                    tone={m.tone}
                  />
                ))
              : METRICS.map((m) => <Skeleton key={m.key} className="h-[74px]" />)}
          </section>

          {d && total === 0 ? (
            <EmptyState
              icon={Share2}
              title={t('emptyTitle')}
              description={t('emptyHint')}
              action={
                <Button asChild variant="secondary" size="sm">
                  <Link href={`/hostels/${hostelId}`}>
                    <Share2 /> {t('shareLink')}
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Card>
                <CardHeader title={t('byDay')} description={t('pageViews')} />
                <CardBody>
                  {d ? (
                    <SimpleChart
                      type="bar"
                      title={`${t('byDay')} — ${t('pageViews')}`}
                      data={d.byDay.map((day) => ({
                        label: formatShortDate(day.date, locale),
                        value: day.pageViews,
                      }))}
                      valueFormat={formatNumber}
                    />
                  ) : (
                    <Skeleton className="h-[220px]" />
                  )}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title={t('bySource')} />
                {d ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-2xs text-muted">
                        <th scope="col" className="px-4 py-2 text-start font-medium sm:px-5">
                          {t('sourceCol')}
                        </th>
                        <th scope="col" className="px-2 py-2 text-end font-medium">
                          {t('pageViews')}
                        </th>
                        <th scope="col" className="px-4 py-2 text-end font-medium sm:px-5">
                          {t('seatRequests')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {d.bySource.map((s) => (
                        <tr key={s.source}>
                          <th scope="row" className="px-4 py-2.5 text-start font-medium sm:px-5">
                            {t(`source.${s.source}`)}
                          </th>
                          <td className="num px-2 py-2.5 text-end">{formatNumber(s.pageViews)}</td>
                          <td className="num px-4 py-2.5 text-end sm:px-5">
                            {formatNumber(s.seatRequests)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <CardBody>
                    <Skeleton className="h-40" />
                  </CardBody>
                )}
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
