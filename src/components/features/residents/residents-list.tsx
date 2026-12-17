'use client';

import { Eye, LogOut, Plus, Search, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { LoadMore } from '@/components/ui/load-more';
import { FilterBar, PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import {
  useResidentList,
  type ResidentListItem,
  type ResidentListQuery,
} from '@/hooks/use-residents';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { formatDate, formatPhone } from '@/lib/format';

import { Money } from '../billing/shared';
import { ResidentStatusBadge, SeatName } from './shared';

const STATUSES = ['CURRENT', 'NOTICE', 'PAST'] as const;

/** FR-36 / FR-35: search + filters kept in the URL, cursor pages. */
export function ResidentsList() {
  const t = useTranslations('residents');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId } = useHostel();
  const write = useWriteAccess('RESIDENTS_WRITE');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const q = params.get('q') ?? '';
  const statusParam = params.get('status');
  const status = (STATUSES as readonly string[]).includes(statusParam ?? '')
    ? (statusParam as ResidentListQuery['status'])
    : statusParam === 'ALL'
      ? undefined
      : 'CURRENT';
  const hasDues = params.get('hasDues') === 'true' ? 'true' : undefined;
  const [text, setText] = useState(q);

  function setParam(key: string, value: string | undefined) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  // Debounced search text → URL (300 ms).
  useEffect(() => {
    if (text === q) return;
    const id = setTimeout(() => setParam('q', text.trim() || undefined), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const list = useResidentList(hostelId, { q: q || undefined, status, hasDues });
  const base = `/hostels/${hostelId}/residents`;

  const columns: Column<ResidentListItem>[] = [
    {
      key: 'name',
      header: t('columns.name'),
      mobile: 'title',
      cell: (r) => (
        <span className="flex flex-col">
          <span className="font-medium text-fg">{r.fullName}</span>
          <span className="num text-start text-2xs text-muted">{r.cnicMasked}</span>
        </span>
      ),
    },
    {
      key: 'seat',
      header: t('columns.seat'),
      mobile: 'subtitle',
      cell: (r) => (
        <span className="flex flex-wrap items-center gap-2">
          <SeatName roomNumber={r.seat.roomNumber} label={r.seat.label} />
          <ResidentStatusBadge status={r.status} />
        </span>
      ),
    },
    {
      key: 'phone',
      header: tc('phone'),
      cell: (r) => <span className="num">{formatPhone(r.phone)}</span>,
    },
    {
      key: 'dates',
      header: t('columns.dates'),
      cell: (r) => (
        <span className="text-xs">
          {formatDate(r.checkInDate, locale)}
          {r.actualCheckoutDate
            ? ` → ${formatDate(r.actualCheckoutDate, locale)}`
            : r.noticeLeaveDate
              ? ` → ${formatDate(r.noticeLeaveDate, locale)}`
              : ''}
        </span>
      ),
    },
    {
      key: 'rent',
      header: t('columns.rent'),
      align: 'end',
      cell: (r) => <Money value={r.monthlyRent} />,
    },
    {
      key: 'due',
      header: t('columns.due'),
      align: 'end',
      cell: (r) => <Money value={r.due} tone={r.due > 0 ? 'danger' : 'muted'} />,
    },
  ];

  const filtered = Boolean(q) || Boolean(hasDues) || status !== 'CURRENT';

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button
            asChild={!write.disabled}
            disabled={write.disabled}
            title={write.reason ? tc(write.reason) : undefined}
          >
            {write.disabled ? (
              <>
                <Plus /> {t('add')}
              </>
            ) : (
              <Link href={`${base}/new`}>
                <Plus /> {t('add')}
              </Link>
            )}
          </Button>
        }
      />
      <FilterBar>
        <div className="relative min-w-[14rem] flex-[2]">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <Input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={tc('search')}
            className="ps-9"
          />
        </div>
        <Select
          aria-label={tc('status')}
          value={status ?? 'ALL'}
          onChange={(e) =>
            setParam('status', e.target.value === 'CURRENT' ? undefined : e.target.value)
          }
        >
          <option value="CURRENT">{t('filters.CURRENT')}</option>
          <option value="NOTICE">{t('filters.NOTICE')}</option>
          <option value="PAST">{t('filters.PAST')}</option>
          <option value="ALL">{tc('all')}</option>
        </Select>
        <Select
          aria-label={t('filters.dues')}
          value={hasDues ?? ''}
          onChange={(e) => setParam('hasDues', e.target.value || undefined)}
        >
          <option value="">{t('filters.anyDues')}</option>
          <option value="true">{t('filters.hasDues')}</option>
        </Select>
      </FilterBar>

      {list.error ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <DataTable
          caption={t('title')}
          rows={list.rows}
          columns={columns}
          rowKey={(r) => r.id}
          loading={list.isPending}
          actionsLabel={tc('actions')}
          onRowClick={(r) => router.push(`${base}/${r.id}`)}
          rowActions={(r) => (
            <>
              <DropdownMenuItem asChild>
                <Link href={`${base}/${r.id}`}>
                  <Eye /> {tc('view')}
                </Link>
              </DropdownMenuItem>
              {r.status !== 'CHECKED_OUT' && !write.disabled && (
                <DropdownMenuItem asChild>
                  <Link href={`${base}/${r.id}/checkout`}>
                    <LogOut /> {t('checkout.action')}
                  </Link>
                </DropdownMenuItem>
              )}
            </>
          )}
          empty={
            <EmptyState
              icon={Users}
              title={filtered ? tc('noResults') : t('empty')}
              description={filtered ? undefined : t('emptyHint')}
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
