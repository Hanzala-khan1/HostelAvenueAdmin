'use client';

import {
  Activity,
  BadgeCheck,
  BedDouble,
  Building2,
  Eye,
  FlaskConical,
  Target,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { SimpleChart } from '@/components/ui/chart';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { useKpis, type KpiRange } from '@/hooks/use-admin';
import { formatDate, formatDateTime, formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

import { useUrlState } from './use-url-state';

const RANGES: KpiRange[] = ['7d', '30d', '90d', '365d'];

export function KpiDashboard() {
  const t = useTranslations('admin.kpis');
  const ts = useTranslations('shell');
  const locale = useLocale();
  const url = useUrlState();
  const raw = url.get('range', '90d') as KpiRange;
  const range = RANGES.includes(raw) ? raw : '90d';
  const kpis = useKpis(range);
  const k = kpis.data;

  // Chart.js draws on canvas: resolve the theme tokens to real colours at render time.
  const colors = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const s = getComputedStyle(document.documentElement);
    const v = (n: string) => s.getPropertyValue(n).trim();
    return {
      primary: v('--primary'),
      success: v('--success'),
      warning: v('--warning'),
      danger: v('--danger'),
      neutral: v('--neutral'),
      accent: v('--accent'),
    };
    // Recompute when data changes (theme switches re-render the page anyway).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  const hostelChart = useMemo(
    () =>
      k && colors
        ? [
            {
              label: ts('hostelStatus.DRAFT'),
              value: k.hostels.byStatus.DRAFT,
              color: colors.neutral,
            },
            {
              label: ts('hostelStatus.PENDING_APPROVAL'),
              value: k.hostels.byStatus.PENDING_APPROVAL,
              color: colors.warning,
            },
            {
              label: ts('hostelStatus.ACTIVE'),
              value: k.hostels.byStatus.ACTIVE,
              color: colors.success,
            },
            {
              label: ts('hostelStatus.REMOVED'),
              value: k.hostels.byStatus.REMOVED,
              color: colors.danger,
            },
          ]
        : [],
    [k, colors, ts],
  );
  const subChart = useMemo(
    () =>
      k && colors
        ? [
            {
              label: ts('subscriptionStatus.TRIAL'),
              value: k.subscriptions.byStatus.TRIAL,
              color: colors.primary,
            },
            {
              label: ts('subscriptionStatus.ACTIVE'),
              value: k.subscriptions.byStatus.ACTIVE,
              color: colors.success,
            },
            {
              label: ts('subscriptionStatus.PAST_DUE'),
              value: k.subscriptions.byStatus.PAST_DUE,
              color: colors.warning,
            },
            {
              label: ts('subscriptionStatus.READ_ONLY'),
              value: k.subscriptions.byStatus.READ_ONLY,
              color: colors.danger,
            },
            {
              label: ts('subscriptionStatus.CANCELLED'),
              value: k.subscriptions.byStatus.CANCELLED,
              color: colors.neutral,
            },
          ]
        : [],
    [k, colors, ts],
  );
  const finderChart = useMemo(
    () =>
      k && colors
        ? [
            { label: t('pageViews'), value: k.finder.pageViews, color: colors.primary },
            { label: t('contactReveals'), value: k.finder.contactReveals, color: colors.accent },
            { label: t('callClicks'), value: k.finder.callClicks, color: colors.success },
            { label: t('whatsappClicks'), value: k.finder.whatsappClicks, color: colors.success },
            { label: t('seatRequests'), value: k.finder.seatRequests, color: colors.warning },
          ]
        : [],
    [k, colors, t],
  );

  const rangePicker = (
    <div
      role="radiogroup"
      aria-label={t('range')}
      className="inline-flex rounded-[var(--radius-control)] border border-border bg-surface p-0.5 shadow-soft"
    >
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          role="radio"
          aria-checked={r === range}
          onClick={() => url.set({ range: r === '90d' ? undefined : r })}
          className={cn(
            'h-8 rounded-[8px] px-3 text-xs font-medium text-muted transition-colors duration-150 hover:text-fg',
            r === range && 'bg-primary-soft text-primary-text hover:text-primary-text',
          )}
        >
          {t(`ranges.${r}`)}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={
          k ? (
            <span className="num">
              {t('periodLabel', { from: formatDate(k.from, locale), to: formatDate(k.to, locale) })}
            </span>
          ) : (
            t('subtitle')
          )
        }
        actions={rangePicker}
      />

      {kpis.isError ? (
        <div className="grid place-items-center py-12">
          <ErrorState error={kpis.error} onRetry={() => void kpis.refetch()} />
        </div>
      ) : !k ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-busy>
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-[88px]" />
          ))}
        </div>
      ) : (
        <div
          className={cn('flex flex-col gap-5 transition-opacity', kpis.isFetching && 'opacity-70')}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              icon={Target}
              tone="accent"
              label={t('target')}
              value={t('targetValue', { count: k.target.payingHostels, goal: k.target.goal })}
            />
            <StatTile
              icon={Wallet}
              tone="success"
              label={t('mrr')}
              value={formatMoney(k.subscriptions.mrr)}
            />
            <StatTile
              icon={FlaskConical}
              label={t('trialsStarted')}
              value={formatNumber(k.trials.started)}
              hint={`${t('trialsEnded')}: ${formatNumber(k.trials.ended)}`}
            />
            <StatTile
              icon={BadgeCheck}
              tone="success"
              label={t('conversion')}
              value={formatPercent(k.trials.conversionRate)}
              hint={t('conversionHint', { converted: k.trials.converted, ended: k.trials.ended })}
            />
            <StatTile
              icon={Building2}
              label={t('activeHostels')}
              value={formatNumber(k.hostels.byStatus.ACTIVE)}
              hint={`${t('listedHostels')}: ${formatNumber(k.hostels.listed)}`}
            />
            <StatTile
              icon={BedDouble}
              label={t('activeSeats')}
              value={formatNumber(k.hostels.activeSeats)}
              hint={`${t('listedSeats')}: ${formatNumber(k.hostels.listedSeats)}`}
            />
            <StatTile
              icon={TrendingDown}
              tone={k.subscriptions.churnRate ? 'danger' : 'neutral'}
              label={t('churn')}
              value={formatPercent(k.subscriptions.churnRate)}
              hint={t('churnHint', {
                churned: k.subscriptions.churned,
                payingAtStart: k.subscriptions.payingAtStart,
              })}
            />
            <StatTile
              icon={Activity}
              tone="warning"
              label={t('seatUpdates')}
              value={formatNumber(k.seatUpdates.events)}
              hint={t('seatUpdatesHint', {
                hostels: k.seatUpdates.hostelsUpdating,
                perWeek:
                  k.seatUpdates.perListedHostelPerWeek === null
                    ? '—'
                    : k.seatUpdates.perListedHostelPerWeek.toFixed(1),
              })}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title={t('hostelsByStatus')} />
              <CardBody>
                <SimpleChart type="doughnut" title={t('hostelsByStatus')} data={hostelChart} />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={t('subscriptionsByStatus')} />
              <CardBody>
                <SimpleChart
                  type="bar"
                  title={t('subscriptionsByStatus')}
                  data={subChart}
                  valueFormat={formatNumber}
                />
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title={t('finder')}
              description={
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="size-3.5" aria-hidden />
                  {t('visitors')}: <span className="num">{formatNumber(k.finder.visitors)}</span>
                </span>
              }
            />
            <CardBody>
              <SimpleChart
                type="bar"
                title={t('finderChart')}
                data={finderChart}
                valueFormat={formatNumber}
              />
            </CardBody>
          </Card>

          <p className="text-2xs text-muted">
            {t('generatedAt', { time: formatDateTime(k.generatedAt, locale) })}
          </p>
        </div>
      )}
    </>
  );
}
