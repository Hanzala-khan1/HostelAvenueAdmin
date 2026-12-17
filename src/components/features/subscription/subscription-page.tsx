'use client';

import { CalendarClock, CreditCard, MessageCircle, Package, Receipt, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { subscriptionStatusTone } from '@/components/layout/status-tones';
import { ErrorState, NoAccess } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { useHostel } from '@/hooks/use-hostel';
import { useSubscriptionInvoices, useSubscriptionView } from '@/hooks/use-subscription';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { whatsappSupportUrl } from '@/lib/support';

import { SubscriptionInvoiceTable } from './invoice-table';
import { PackagesSection } from './packages-section';
import { PlansSection } from './plans-section';

/**
 * FR-71 / FR-72 / FR-99 owner subscription page. Works while READ_ONLY and under
 * SUBSCRIPTION_REQUIRED (the API marks these routes as subscription pages).
 */
export function SubscriptionPage() {
  const t = useTranslations('subscription');
  const tc = useTranslations('common');
  const ts = useTranslations('shell');
  const locale = useLocale();
  const { hostelId, isOwner, name } = useHostel();
  const view = useSubscriptionView(hostelId);
  const history = useSubscriptionInvoices(hostelId);

  if (!isOwner) {
    return (
      <NoAccess
        title={tc('notFoundTitle')}
        body={t('ownerOnly')}
        homeLabel={tc('goHome')}
        homeHref={`/hostels/${hostelId}`}
      />
    );
  }
  if (view.isPending) return <PageSkeleton rows={4} />;
  if (view.isError) {
    return (
      <div className="grid place-items-center py-10">
        <ErrorState
          error={view.error}
          onRetry={() => void view.refetch()}
          homeHref={`/hostels/${hostelId}`}
        />
      </div>
    );
  }

  const v = view.data;
  const support = whatsappSupportUrl(t('payMessage', { hostel: name }));
  const steps = t.raw('paySteps') as string[];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Badge tone={subscriptionStatusTone(v.status)} dot className="text-xs">
            {ts(`subscriptionStatus.${v.status}`)}
          </Badge>
        }
      />

      <div className="flex flex-col gap-5">
        {v.subscriptionRequired && (
          <Alert tone="danger" title={t('requiredTitle')}>
            {t('requiredBody')}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            icon={CreditCard}
            label={t('plan')}
            value={<span className="font-sans">{v.plan.name}</span>}
            hint={v.nextPlan ? t('nextPlan', { plan: v.nextPlan.name }) : undefined}
          />
          <StatTile
            icon={Users}
            label={t('seats')}
            value={formatNumber(v.seats.count)}
            hint={t('seatsValue', {
              count: formatNumber(v.seats.count),
              billable: formatNumber(v.seats.billable),
            })}
          />
          <StatTile
            icon={Receipt}
            tone="accent"
            label={t('monthlyEstimate')}
            value={formatMoney(v.monthlyEstimate)}
            hint={t('seatsHint', { min: formatNumber(v.plan.minBillableSeats) })}
          />
          {v.status === 'TRIAL' && v.trialDaysLeft !== null ? (
            <StatTile
              icon={CalendarClock}
              tone={v.trialDaysLeft <= 3 ? 'warning' : 'primary'}
              label={t('trialEnds')}
              value={formatDate(v.trialEndsAt, locale)}
              hint={t('trialLeft', { days: v.trialDaysLeft })}
            />
          ) : (
            <StatTile
              icon={CalendarClock}
              label={t('paidThrough')}
              value={formatDate(v.paidThrough, locale)}
              hint={`${t('nextBill')}: ${formatDate(v.nextBillDate, locale)}`}
            />
          )}
        </div>

        <Card>
          <CardBody className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
            <div>
              <p className="text-2xs text-muted">{t('nextBill')}</p>
              <p className="num font-medium">{formatDate(v.nextBillDate, locale)}</p>
            </div>
            <div>
              <p className="text-2xs text-muted">{t('graceDays')}</p>
              <p className="font-medium">{t('graceValue', { days: v.graceDays })}</p>
            </div>
            {v.runningPackage && (
              <div className="col-span-2">
                <p className="flex items-center gap-1 text-2xs text-muted">
                  <Package className="size-3" aria-hidden /> {t('runningPackage')}
                </p>
                <p className="font-medium">
                  {t('packageRange', {
                    months: v.runningPackage.months,
                    from: formatDate(v.runningPackage.periodStart, locale),
                    to: formatDate(v.runningPackage.periodEnd, locale),
                  })}
                </p>
              </div>
            )}
            {v.readOnlySince && (
              <div>
                <p className="text-2xs text-muted">{t('readOnlySince')}</p>
                <p className="num font-medium text-danger-text">
                  {formatDate(v.readOnlySince, locale)}
                </p>
              </div>
            )}
          </CardBody>
        </Card>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-labelledby="unpaid" className="flex flex-col gap-3">
            <h2 id="unpaid" className="text-base font-semibold">
              {t('unpaidTitle')}
            </h2>
            <SubscriptionInvoiceTable
              rows={v.unpaidInvoices}
              empty={<EmptyState icon={Receipt} title={t('noUnpaid')} className="py-8" />}
            />
          </section>
          <Card className="self-start">
            <CardHeader title={t('payTitle')} />
            <CardBody className="flex flex-col gap-4">
              <ol className="flex list-decimal flex-col gap-2 ps-5 text-sm text-fg marker:text-muted">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              {support ? (
                <Button asChild>
                  <a href={support} target="_blank" rel="noreferrer">
                    <MessageCircle /> {t('payWhatsapp')}
                  </a>
                </Button>
              ) : (
                <p className="text-xs text-muted">{t('noSupport')}</p>
              )}
            </CardBody>
          </Card>
        </div>

        <PlansSection hostelId={hostelId} view={v} disabled={false} />
        <PackagesSection hostelId={hostelId} disabled={false} />

        <section aria-labelledby="history" className="flex flex-col gap-3">
          <h2 id="history" className="text-base font-semibold">
            {t('historyTitle')}
          </h2>
          <SubscriptionInvoiceTable
            rows={history.rows}
            loading={history.isPending}
            empty={<EmptyState icon={Receipt} title={t('noHistory')} className="py-8" />}
            footer={
              <LoadMore
                hasNextPage={history.hasNextPage}
                isFetchingNextPage={history.isFetchingNextPage}
                fetchNextPage={history.fetchNextPage}
                label={tc('loadMore')}
              />
            }
          />
        </section>
      </div>
    </>
  );
}
