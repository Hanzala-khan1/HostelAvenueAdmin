'use client';

import { KeyRound, Power, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { FilterBar, PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { useAdminUsers, useResetLink, type AdminUserRow, type ResetLink } from '@/hooks/use-admin';
import type { UserRole } from '@/lib/api/types';
import { formatDate, formatDateTime, formatPhone } from '@/lib/format';

import { ResetLinkDialog } from './reset-link-panel';
import { SearchInput } from './search-input';
import { ToggleActiveDialog } from './user-actions';
import { useUrlState } from './use-url-state';

const ROLES: UserRole[] = ['OWNER', 'STAFF', 'STUDENT', 'SUPER_ADMIN'];
const ROLE_TONE = {
  OWNER: 'primary',
  STAFF: 'accent',
  STUDENT: 'neutral',
  SUPER_ADMIN: 'warning',
} as const;

export function UsersList() {
  const t = useTranslations('admin.users');
  const tc = useTranslations('common');
  const locale = useLocale();
  const url = useUrlState();
  const q = url.get('q');
  const role = url.get('role');
  const list = useAdminUsers({ q: q || undefined, role: role || undefined });
  const reset = useResetLink();
  const [toggle, setToggle] = useState<AdminUserRow | null>(null);
  const [link, setLink] = useState<ResetLink | null>(null);

  const columns: Column<AdminUserRow>[] = [
    {
      key: 'user',
      header: t('colUser'),
      mobile: 'title',
      cell: (u) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{u.name}</p>
          <p className="num truncate text-start text-2xs text-muted">
            {formatPhone(u.phone)}
            {u.email ? ` · ${u.email}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('colRole'),
      cell: (u) => <Badge tone={ROLE_TONE[u.role]}>{t(`roles.${u.role}`)}</Badge>,
    },
    {
      key: 'status',
      header: t('colStatus'),
      cell: (u) => (
        <Badge dot tone={u.isActive ? 'success' : 'danger'}>
          {u.isActive ? t('active') : t('disabled')}
        </Badge>
      ),
    },
    {
      key: 'lastLogin',
      header: t('colLastLogin'),
      cell: (u) => (
        <span className="num">
          {u.lastLoginAt ? formatDateTime(u.lastLoginAt, locale) : t('never')}
        </span>
      ),
    },
    {
      key: 'created',
      header: t('colCreated'),
      cell: (u) => <span className="num">{formatDate(u.createdAt, locale)}</span>,
    },
  ];

  return (
    <>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <FilterBar>
        <SearchInput
          value={q}
          onChange={(v) => url.set({ q: v || undefined })}
          placeholder={t('searchPlaceholder')}
          label={tc('search')}
        />
        <Select
          aria-label={t('colRole')}
          value={role}
          onChange={(e) => url.set({ role: e.target.value || undefined })}
        >
          <option value="">{t('anyRole')}</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`roles.${r}`)}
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
          rowKey={(u) => u.id}
          loading={list.isPending}
          actionsLabel={tc('actions')}
          rowActions={(u) => (
            <>
              <DropdownMenuItem
                icon={<KeyRound />}
                disabled={!u.isActive}
                onSelect={() => reset.mutate(u.id, { onSuccess: setLink })}
              >
                {t('resetLink')}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<Power />}
                tone={u.isActive ? 'danger' : undefined}
                onSelect={() => setToggle(u)}
              >
                {u.isActive ? t('disable') : t('enable')}
              </DropdownMenuItem>
            </>
          )}
          empty={<EmptyState icon={Users} title={t('empty')} />}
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

      <ToggleActiveDialog user={toggle} onClose={() => setToggle(null)} />
      <ResetLinkDialog link={link} onClose={() => setLink(null)} />
    </>
  );
}
