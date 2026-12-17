'use client';

import { Building2, ClipboardCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { hostelStatusTone, subscriptionStatusTone } from '@/components/layout/status-tones';
import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { FilterBar, PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAdminHostels, usePublicCities, type AdminHostelRow } from '@/hooks/use-admin';
import { useRouter } from '@/i18n/navigation';
import type { HostelStatus, SubscriptionStatus } from '@/lib/api/types';
import { formatDate, formatNumber, formatPhone } from '@/lib/format';

import { localName } from './helpers';
import { SearchInput } from './search-input';
import { useUrlState } from './use-url-state';

const STATUSES: HostelStatus[] = ['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'REMOVED'];
const SUBSCRIPTIONS: SubscriptionStatus[] = [
  'TRIAL',
  'ACTIVE',
  'PAST_DUE',
  'READ_ONLY',
  'CANCELLED',
];

export function HostelsList() {
  const t = useTranslations('admin.hostels');
  const ts = useTranslations('shell');
  const tc = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const url = useUrlState();
  const tab = url.get('tab') === 'queue' ? 'queue' : 'all';
  const q = url.get('q');
  const status = url.get('status');
  const cityId = url.get('cityId');
  const subscription = url.get('subscription');
  const cities = usePublicCities();

  const list = useAdminHostels({
    status: tab === 'queue' ? 'PENDING_APPROVAL' : status || undefined,
    cityId: cityId || undefined,
    // The API needs at least 2 characters.
    q: q.length >= 2 ? q : undefined,
    subscription: subscription || undefined,
  });

  const columns: Column<AdminHostelRow>[] = [
    {
      key: 'hostel',
      header: t('colHostel'),
      mobile: 'title',
      cell: (h) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-fg">{h.name}</p>
          <p className="truncate text-2xs text-muted">
            {h.area}, {h.city}
          </p>
        </div>
      ),
    },
    {
      key: 'owner',
      header: t('colOwner'),
      mobile: 'subtitle',
      cell: (h) => (
        <span className="flex flex-col">
          <span className="truncate">{h.owner.name}</span>
          <span className="num text-start text-2xs text-muted">{formatPhone(h.owner.phone)}</span>
        </span>
      ),
    },
    {
      key: 'seats',
      header: t('colSeats'),
      align: 'end',
      cell: (h) => <span className="num">{formatNumber(h.totalSeats)}</span>,
    },
    {
      key: 'status',
      header: t('colStatus'),
      cell: (h) => (
        <span className="flex flex-wrap gap-1">
          <Badge dot tone={hostelStatusTone(h.status)}>
            {ts(`hostelStatus.${h.status}`)}
          </Badge>
          {h.status === 'ACTIVE' && (
            <Badge tone={h.listingVisible ? 'primary' : 'neutral'}>
              {h.listingVisible ? t('listed') : t('hidden')}
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: 'subscription',
      header: t('colSubscription'),
      cell: (h) =>
        h.subscriptionStatus ? (
          <Badge tone={subscriptionStatusTone(h.subscriptionStatus)}>
            {ts(`subscriptionStatus.${h.subscriptionStatus}`)}
          </Badge>
        ) : (
          '—'
        ),
    },
    {
      key: 'created',
      header: t('colCreated'),
      cell: (h) => <span className="num">{formatDate(h.createdAt, locale)}</span>,
    },
  ];

  const hasFilters = Boolean(q || status || cityId || subscription);

  return (
    <>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <Tabs
        value={tab}
        onValueChange={(v) =>
          url.set({ tab: v === 'queue' ? 'queue' : undefined, status: undefined })
        }
      >
        <TabsList>
          <TabsTrigger value="all">{t('tabAll')}</TabsTrigger>
          <TabsTrigger value="queue">{t('tabQueue')}</TabsTrigger>
        </TabsList>
      </Tabs>

      <FilterBar>
        <SearchInput
          value={q}
          onChange={(v) => url.set({ q: v || undefined })}
          placeholder={t('searchPlaceholder')}
          label={tc('search')}
        />
        {tab === 'all' && (
          <Select
            aria-label={t('colStatus')}
            value={status}
            onChange={(e) => url.set({ status: e.target.value || undefined })}
          >
            <option value="">{t('anyStatus')}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {ts(`hostelStatus.${s}`)}
              </option>
            ))}
          </Select>
        )}
        <Select
          aria-label={t('colCity')}
          value={cityId}
          onChange={(e) => url.set({ cityId: e.target.value || undefined })}
        >
          <option value="">{t('anyCity')}</option>
          {cities.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {localName(c, locale)}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t('colSubscription')}
          value={subscription}
          onChange={(e) => url.set({ subscription: e.target.value || undefined })}
        >
          <option value="">{t('anySubscription')}</option>
          {SUBSCRIPTIONS.map((s) => (
            <option key={s} value={s}>
              {ts(`subscriptionStatus.${s}`)}
            </option>
          ))}
        </Select>
      </FilterBar>

      {list.isError ? (
        <div className="grid place-items-center py-12">
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </div>
      ) : (
        <DataTable
          caption={t('title')}
          rows={list.rows}
          columns={columns}
          rowKey={(h) => h.id}
          loading={list.isPending}
          onRowClick={(h) => router.push(`/admin/hostels/${h.id}`)}
          actionsLabel={tc('actions')}
          rowActions={(h) => (
            <DropdownMenuItem onSelect={() => router.push(`/admin/hostels/${h.id}`)}>
              {t('review')}
            </DropdownMenuItem>
          )}
          empty={
            <EmptyState
              icon={tab === 'queue' && !hasFilters ? ClipboardCheck : Building2}
              title={tab === 'queue' && !hasFilters ? t('queueEmpty') : t('empty')}
            />
          }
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
    </>
  );
}
