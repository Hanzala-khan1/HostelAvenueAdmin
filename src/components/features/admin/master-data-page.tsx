'use client';

import { Database, Pencil, Plus, Power } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { FilterBar, PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toaster';
import {
  useMasterDataList,
  useSaveMasterData,
  type MasterDataKind,
  usePublicCities,
} from '@/hooks/use-admin';
import type { Schema } from '@/lib/api/types';

import { localName } from './helpers';
import { MasterDataForm } from './master-data-form';
import { useUrlState } from './use-url-state';

const KINDS: MasterDataKind[] = ['cities', 'areas', 'universities', 'metro-stations', 'facilities'];

/** Any master-data row: the union of the list item shapes from the spec. */
type Row = { id: string } & Partial<
  Schema<'CityPageDto'>['data'][number] &
    Schema<'AreaPageDto'>['data'][number] &
    Schema<'LandmarkPageDto'>['data'][number] &
    Schema<'FacilityPageDto'>['data'][number]
>;
type RowPage = { data: Row[]; nextCursor: string | null };

const BY_CITY: MasterDataKind[] = ['areas', 'universities', 'metro-stations'];

export function MasterDataPage() {
  const t = useTranslations('admin.masterData');
  const tc = useTranslations('common');
  const locale = useLocale();
  const url = useUrlState();
  const rawTab = url.get('tab', 'cities') as MasterDataKind;
  const kind = KINDS.includes(rawTab) ? rawTab : 'cities';
  const cityId = url.get('cityId');
  const byCity = BY_CITY.includes(kind);

  // The table pages through every city. Names and pickers need more than the loaded page, so they
  // use the full list of active cities plus the inactive ones loaded so far.
  const citiesList = useMasterDataList<Schema<'CityPageDto'>>('cities');
  const activeCities = usePublicCities();
  const cities = useMemo(() => {
    const active = activeCities.data ?? [];
    const known = new Set(active.map((c) => c.id));
    return [...active, ...citiesList.rows.filter((c) => !known.has(c.id))].sort((a, b) =>
      localName(a, locale).localeCompare(localName(b, locale), locale),
    );
  }, [activeCities.data, citiesList.rows, locale]);
  const cityName = useMemo(() => {
    const m = new Map(cities.map((c) => [c.id, localName(c, locale)]));
    return (id?: string) => (id ? (m.get(id) ?? '—') : '—');
  }, [cities, locale]);

  const list = useMasterDataList<RowPage>(kind, byCity ? { cityId: cityId || undefined } : {});
  const rows = kind === 'cities' ? (citiesList.rows as Row[]) : list.rows;
  const source = kind === 'cities' ? citiesList : list;
  const save = useSaveMasterData(kind);
  const [editing, setEditing] = useState<Row | null | undefined>(undefined);
  const [toggling, setToggling] = useState<Row | null>(null);

  const nameCol: Column<Row> = {
    key: 'name',
    header: tc('name'),
    mobile: 'title',
    cell: (r) => (
      <span className="flex flex-col">
        <span className="font-medium">{locale === 'ur' ? r.nameUr : r.nameEn}</span>
        <span className="text-2xs text-muted" lang={locale === 'ur' ? 'en' : 'ur'}>
          {locale === 'ur' ? r.nameEn : r.nameUr}
        </span>
      </span>
    ),
  };
  const activeCol: Column<Row> = {
    key: 'active',
    header: tc('status'),
    cell: (r) => (
      <Badge dot tone={r.isActive ? 'success' : 'neutral'}>
        {r.isActive ? t('active') : t('inactive')}
      </Badge>
    ),
  };
  const coordsCol: Column<Row> = {
    key: 'coords',
    header: `${t('lat')}, ${t('lng')}`,
    cell: (r) => (
      <span className="num text-xs">
        {r.lat?.toFixed(4)}, {r.lng?.toFixed(4)}
      </span>
    ),
  };
  const cityCol: Column<Row> = {
    key: 'city',
    header: t('city'),
    mobile: 'subtitle',
    cell: (r) => cityName(r.cityId),
  };
  const slugCol: Column<Row> = {
    key: 'slug',
    header: t('slug'),
    cell: (r) => <span className="num text-xs text-muted">{r.slug}</span>,
  };

  const columns: Column<Row>[] =
    kind === 'cities'
      ? [nameCol, slugCol, coordsCol, activeCol]
      : kind === 'areas'
        ? [nameCol, cityCol, slugCol, activeCol]
        : kind === 'facilities'
          ? [
              nameCol,
              {
                key: 'code',
                header: t('code'),
                cell: (r) => <span className="num text-xs">{r.code}</span>,
              },
              {
                key: 'icon',
                header: t('icon'),
                cell: (r) => <span className="num text-xs">{r.icon}</span>,
              },
              {
                key: 'filter',
                header: t('isFilterable'),
                cell: (r) =>
                  r.isFilterable ? (
                    <Badge tone="primary">{tc('yes')}</Badge>
                  ) : (
                    <Badge>{tc('no')}</Badge>
                  ),
              },
              {
                key: 'sort',
                header: t('sortOrder'),
                align: 'end',
                cell: (r) => <span className="num">{r.sortOrder}</span>,
              },
            ]
          : [nameCol, cityCol, coordsCol, activeCol];

  const hasActive = kind !== 'facilities';
  const toggleName = toggling ? ((locale === 'ur' ? toggling.nameUr : toggling.nameEn) ?? '') : '';

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus /> {t('add')}
          </Button>
        }
      />
      <Tabs
        value={kind}
        onValueChange={(v) => url.set({ tab: v === 'cities' ? undefined : v, cityId: undefined })}
      >
        <TabsList>
          {KINDS.map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {byCity && (
        <FilterBar>
          <Select
            aria-label={t('city')}
            value={cityId}
            onChange={(e) => url.set({ cityId: e.target.value || undefined })}
          >
            <option value="">{t('allCities')}</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {localName(c, locale)}
              </option>
            ))}
          </Select>
        </FilterBar>
      )}

      {source.isError ? (
        <div className="grid place-items-center py-12">
          <ErrorState error={source.error} onRetry={() => void source.refetch()} />
        </div>
      ) : (
        <DataTable
          caption={t(`tabs.${kind}`)}
          rows={rows}
          columns={columns}
          rowKey={(r) => r.id}
          loading={source.isPending}
          onRowClick={setEditing}
          actionsLabel={tc('actions')}
          rowActions={(r) => (
            <>
              <DropdownMenuItem icon={<Pencil />} onSelect={() => setEditing(r)}>
                {tc('edit')}
              </DropdownMenuItem>
              {hasActive && (
                <DropdownMenuItem
                  icon={<Power />}
                  tone={r.isActive ? 'danger' : undefined}
                  onSelect={() => setToggling(r)}
                >
                  {r.isActive ? t('deactivate') : t('activate')}
                </DropdownMenuItem>
              )}
            </>
          )}
          empty={<EmptyState icon={Database} title={t('empty')} />}
          footer={
            <LoadMore
              hasNextPage={source.hasNextPage}
              isFetchingNextPage={source.isFetchingNextPage}
              fetchNextPage={source.fetchNextPage}
              label={tc('loadMore')}
            />
          }
        />
      )}

      <MasterDataForm
        kind={kind}
        item={editing}
        cities={cities}
        defaultCityId={cityId}
        onClose={() => setEditing(undefined)}
      />
      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(o) => !o && setToggling(null)}
        tone={toggling?.isActive ? 'danger' : 'primary'}
        title={
          toggling?.isActive
            ? t('deactivateTitle', { name: toggleName })
            : t('activateTitle', { name: toggleName })
        }
        description={toggling?.isActive ? t('deactivateBody') : t('activateBody')}
        confirmLabel={toggling?.isActive ? t('deactivate') : t('activate')}
        cancelLabel={tc('cancel')}
        onConfirm={async () => {
          if (!toggling) return;
          await save.mutateAsync({ id: toggling.id, body: { isActive: !toggling.isActive } });
          toast.success(t('saved'));
        }}
      />
    </>
  );
}
