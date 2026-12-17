'use client';

import { CreditCard, ExternalLink, Pencil, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { subscriptionStatusTone } from '@/components/layout/status-tones';
import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { PageHeader } from '@/components/ui/page-header';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAdminSubscriptions, type AdminSubscriptionRow } from '@/hooks/use-admin';
import { useRouter } from '@/i18n/navigation';
import type { SubscriptionStatus } from '@/lib/api/types';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

import { EditDealSheet } from './edit-deal-sheet';
import { RecordPaymentSheet } from './record-payment-sheet';
import { useUrlState } from './use-url-state';

const STATUSES: SubscriptionStatus[] = ['TRIAL', 'ACTIVE', 'PAST_DUE', 'READ_ONLY', 'CANCELLED'];

export function SubscriptionsList() {
  const t = useTranslations('admin.subscriptions');
  const ts = useTranslations('shell');
  const tc = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const url = useUrlState();
  const status = url.get('status');
  const list = useAdminSubscriptions({ status: status || undefined });
  const [editing, setEditing] = useState<AdminSubscriptionRow | null>(null);
  const [paying, setPaying] = useState<AdminSubscriptionRow | null>(null);

  const columns: Column<AdminSubscriptionRow>[] = [
    {
      key: 'hostel',
      header: t('colHostel'),
      mobile: 'title',
      cell: (s) => <span className="font-medium">{s.hostel.name ?? '—'}</span>,
    },
    {
      key: 'plan',
      header: t('colPlan'),
      mobile: 'subtitle',
      cell: (s) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {s.plan.name}
          {s.rateOverride !== null && (
            <Badge tone="accent">
              {t('rateOverride')}: <span className="num">{formatMoney(s.rateOverride)}</span>
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('colStatus'),
      cell: (s) => (
        <Badge dot tone={subscriptionStatusTone(s.status)}>
          {ts(`subscriptionStatus.${s.status}`)}
        </Badge>
      ),
    },
    {
      key: 'monthly',
      header: t('colMonthly'),
      align: 'end',
      cell: (s) => <span className="num">{formatMoney(s.monthlyAmount)}</span>,
    },
    {
      key: 'open',
      header: t('colOpen'),
      align: 'end',
      cell: (s) => <span className="num">{formatMoney(s.openAmount)}</span>,
    },
    {
      key: 'overdue',
      header: t('colOverdue'),
      align: 'end',
      cell: (s) => (
        <span className={cn('num', s.overdueAmount > 0 && 'font-semibold text-danger-text')}>
          {formatMoney(s.overdueAmount)}
        </span>
      ),
    },
    {
      key: 'nextDue',
      header: t('colNextDue'),
      cell: (s) => <span className="num">{formatDate(s.nextDueDate, locale)}</span>,
    },
    {
      key: 'paidThrough',
      header: t('colPaidThrough'),
      cell: (s) => (
        <span className="num">{formatDate(s.paidThrough ?? s.trialEndsAt, locale)}</span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <Tabs
        value={status || 'all'}
        onValueChange={(v) => url.set({ status: v === 'all' ? undefined : v })}
      >
        <TabsList>
          <TabsTrigger value="all">{tc('all')}</TabsTrigger>
          {STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {ts(`subscriptionStatus.${s}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {list.isError ? (
        <div className="grid place-items-center py-12">
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </div>
      ) : (
        <DataTable
          caption={t('title')}
          rows={list.rows}
          columns={columns}
          rowKey={(s) => s.id}
          loading={list.isPending}
          onRowClick={setEditing}
          actionsLabel={tc('actions')}
          rowActions={(s) => (
            <>
              <DropdownMenuItem icon={<Pencil />} onSelect={() => setEditing(s)}>
                {t('editDeal')}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<Wallet />}
                disabled={s.openAmount <= 0}
                onSelect={() => setPaying(s)}
              >
                {t('recordPayment')}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<ExternalLink />}
                onSelect={() => router.push(`/admin/hostels/${s.hostel.id}`)}
              >
                {t('openHostel')}
              </DropdownMenuItem>
            </>
          )}
          empty={<EmptyState icon={CreditCard} title={t('empty')} />}
          footer={
            <LoadMore
              hasNextPage={list.hasNextPage}
              isFetchingNextPage={list.isFetchingNextPage}
              fetchNextPage={list.fetchNextPage}
              label={tc('loadMore')}
            />
          }
        />
      )}

      <EditDealSheet subscription={editing} onClose={() => setEditing(null)} />
      <RecordPaymentSheet subscription={paying} onClose={() => setPaying(null)} />
    </>
  );
}
