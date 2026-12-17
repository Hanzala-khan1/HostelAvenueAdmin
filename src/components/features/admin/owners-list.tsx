'use client';

import { Building, KeyRound, Plus, Power, UserCog } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { FilterBar, PageHeader } from '@/components/ui/page-header';
import {
  useAdminOwners,
  useResetLink,
  type AdminOwnerRow,
  type ResetLink,
} from '@/hooks/use-admin';
import { formatDate, formatDateTime, formatNumber, formatPhone } from '@/lib/format';

import { AddHostelDialog } from './add-hostel-dialog';
import { CreateOwnerDialog } from './create-owner-dialog';
import { ResetLinkDialog } from './reset-link-panel';
import { SearchInput } from './search-input';
import { ToggleActiveDialog } from './user-actions';
import { useUrlState } from './use-url-state';

export function OwnersList() {
  const t = useTranslations('admin.owners');
  const tu = useTranslations('admin.users');
  const tc = useTranslations('common');
  const locale = useLocale();
  const url = useUrlState();
  const q = url.get('q');
  const list = useAdminOwners({ q: q || undefined });
  const reset = useResetLink();
  const [creating, setCreating] = useState(false);
  const [addFor, setAddFor] = useState<AdminOwnerRow | null>(null);
  const [toggle, setToggle] = useState<AdminOwnerRow | null>(null);
  const [link, setLink] = useState<ResetLink | null>(null);

  const columns: Column<AdminOwnerRow>[] = [
    {
      key: 'owner',
      header: tu('colUser'),
      mobile: 'title',
      cell: (o) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{o.name}</p>
          <p className="num truncate text-start text-2xs text-muted">
            {formatPhone(o.phone)}
            {o.email ? ` · ${o.email}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'hostels',
      header: t('colHostels'),
      align: 'end',
      cell: (o) => <span className="num">{formatNumber(o.hostelCount)}</span>,
    },
    {
      key: 'status',
      header: tu('colStatus'),
      cell: (o) => (
        <Badge dot tone={o.isActive ? 'success' : 'danger'}>
          {o.isActive ? tu('active') : tu('disabled')}
        </Badge>
      ),
    },
    {
      key: 'lastLogin',
      header: tu('colLastLogin'),
      cell: (o) => (
        <span className="num">
          {o.lastLoginAt ? formatDateTime(o.lastLoginAt, locale) : tu('never')}
        </span>
      ),
    },
    {
      key: 'created',
      header: tu('colCreated'),
      cell: (o) => <span className="num">{formatDate(o.createdAt, locale)}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> {t('create')}
          </Button>
        }
      />
      <FilterBar>
        <SearchInput
          value={q}
          onChange={(v) => url.set({ q: v || undefined })}
          placeholder={t('searchPlaceholder')}
          label={tc('search')}
        />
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
          rowKey={(o) => o.id}
          loading={list.isPending}
          actionsLabel={tc('actions')}
          rowActions={(o) => (
            <>
              <DropdownMenuItem
                icon={<Building />}
                disabled={!o.isActive}
                onSelect={() => setAddFor(o)}
              >
                {t('addHostel')}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<KeyRound />}
                disabled={!o.isActive}
                onSelect={() => reset.mutate(o.id, { onSuccess: setLink })}
              >
                {tu('resetLink')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                icon={<Power />}
                tone={o.isActive ? 'danger' : undefined}
                onSelect={() => setToggle(o)}
              >
                {o.isActive ? tu('disable') : tu('enable')}
              </DropdownMenuItem>
            </>
          )}
          empty={<EmptyState icon={UserCog} title={t('empty')} />}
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

      <CreateOwnerDialog open={creating} onOpenChange={setCreating} />
      <AddHostelDialog owner={addFor} onClose={() => setAddFor(null)} />
      <ToggleActiveDialog user={toggle} onClose={() => setToggle(null)} />
      <ResetLinkDialog link={link} onClose={() => setLink(null)} />
    </>
  );
}
