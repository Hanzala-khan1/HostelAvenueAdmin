'use client';

import { Package, Pencil, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePackages, usePlans, type AdminPackage, type AdminPlan } from '@/hooks/use-admin';
import { formatMoney, formatNumber } from '@/lib/format';

import { PackageDialog } from './package-dialog';
import { PlanSheet } from './plan-sheet';
import { useUrlState } from './use-url-state';

export function PlansPage() {
  const t = useTranslations('admin.plans');
  const tc = useTranslations('common');
  const url = useUrlState();
  const tab = url.get('tab') === 'packages' ? 'packages' : 'plans';
  const plans = usePlans();
  const packages = usePackages();
  const [plan, setPlan] = useState<AdminPlan | null | undefined>(undefined);
  const [pkg, setPkg] = useState<AdminPackage | null | undefined>(undefined);

  const planColumns: Column<AdminPlan>[] = [
    {
      key: 'name',
      header: t('name'),
      mobile: 'title',
      cell: (p) => (
        <span className="flex items-center gap-2">
          <span className="font-medium">{p.name}</span>
          <span className="num text-2xs text-muted">{p.code}</span>
        </span>
      ),
    },
    {
      key: 'rate',
      header: t('ratePerSeat'),
      align: 'end',
      cell: (p) => <span className="num">{formatMoney(p.ratePerSeat)}</span>,
    },
    {
      key: 'seats',
      header: t('maxSeats'),
      cell: (p) =>
        p.maxSeats === null ? (
          t('unlimited')
        ) : (
          <span className="num">{formatNumber(p.maxSeats)}</span>
        ),
    },
    {
      key: 'min',
      header: t('minBillableSeats'),
      align: 'end',
      cell: (p) => <span className="num">{formatNumber(p.minBillableSeats)}</span>,
    },
    {
      key: 'features',
      header: t('features'),
      cell: (p) => (
        <span className="flex flex-wrap gap-1">
          {p.features.reminders && <Badge tone="primary">{t('reminders')}</Badge>}
          {p.features.reports && <Badge tone="primary">{t('reports')}</Badge>}
          {p.features.featured && <Badge tone="accent">{t('featured')}</Badge>}
          <Badge>
            {t('maxStaff')}: <span className="num">{p.features.maxStaff}</span>
          </Badge>
          <Badge>
            {t('maxHostels')}: <span className="num">{p.features.maxHostels}</span>
          </Badge>
        </span>
      ),
    },
    {
      key: 'cityRates',
      header: t('cityRates'),
      align: 'end',
      cell: (p) => <span className="num">{p.cityRates.length}</span>,
    },
    {
      key: 'active',
      header: tc('status'),
      cell: (p) => (
        <Badge dot tone={p.isActive ? 'success' : 'neutral'}>
          {p.isActive ? t('active') : t('inactive')}
        </Badge>
      ),
    },
  ];

  const packageColumns: Column<AdminPackage>[] = [
    {
      key: 'summary',
      header: t('prepayMonths'),
      mobile: 'title',
      cell: (p) => (
        <span className="num font-medium">
          {p.discountType === 'PERCENT'
            ? t('packageSummaryPercent', { months: p.prepayMonths, value: p.discountValue })
            : t('packageSummaryFree', { months: p.prepayMonths, value: p.discountValue })}
        </span>
      ),
    },
    { key: 'type', header: t('discountType'), cell: (p) => t(`discountTypes.${p.discountType}`) },
    {
      key: 'active',
      header: tc('status'),
      cell: (p) => (
        <Badge dot tone={p.isActive ? 'success' : 'neutral'}>
          {p.isActive ? t('active') : t('inactive')}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          tab === 'plans' ? (
            <Button onClick={() => setPlan(null)}>
              <Plus /> {t('create')}
            </Button>
          ) : (
            <Button onClick={() => setPkg(null)}>
              <Plus /> {t('packageCreate')}
            </Button>
          )
        }
      />
      <Tabs
        value={tab}
        onValueChange={(v) => url.set({ tab: v === 'packages' ? 'packages' : undefined })}
      >
        <TabsList>
          <TabsTrigger value="plans">{t('tabPlans')}</TabsTrigger>
          <TabsTrigger value="packages">{t('tabPackages')}</TabsTrigger>
        </TabsList>
        <TabsContent value="plans">
          {plans.isError ? (
            <ErrorState error={plans.error} onRetry={() => void plans.refetch()} />
          ) : (
            <DataTable
              caption={t('tabPlans')}
              rows={plans.data ?? []}
              columns={planColumns}
              rowKey={(p) => p.id}
              loading={plans.isPending}
              onRowClick={setPlan}
              actionsLabel={tc('actions')}
              rowActions={(p) => (
                <DropdownMenuItem icon={<Pencil />} onSelect={() => setPlan(p)}>
                  {tc('edit')}
                </DropdownMenuItem>
              )}
              empty={<EmptyState icon={Package} title={t('empty')} />}
            />
          )}
        </TabsContent>
        <TabsContent value="packages">
          {packages.isError ? (
            <ErrorState error={packages.error} onRetry={() => void packages.refetch()} />
          ) : (
            <DataTable
              caption={t('tabPackages')}
              rows={packages.data ?? []}
              columns={packageColumns}
              rowKey={(p) => p.id}
              loading={packages.isPending}
              onRowClick={setPkg}
              actionsLabel={tc('actions')}
              rowActions={(p) => (
                <DropdownMenuItem icon={<Pencil />} onSelect={() => setPkg(p)}>
                  {tc('edit')}
                </DropdownMenuItem>
              )}
              empty={<EmptyState icon={Package} title={t('packagesEmpty')} />}
            />
          )}
        </TabsContent>
      </Tabs>

      <PlanSheet
        plan={plan === undefined ? undefined : (plans.data?.find((p) => p.id === plan?.id) ?? plan)}
        onClose={() => setPlan(undefined)}
      />
      <PackageDialog pkg={pkg} onClose={() => setPkg(undefined)} />
    </>
  );
}
