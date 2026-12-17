'use client';

import { AlertCircle, HandCoins, Receipt, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { Alert } from '@/components/ui/alert';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { SimpleChart } from '@/components/ui/chart';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { StatTile } from '@/components/ui/stat-tile';
import type { IncomeReport } from '@/hooks/use-reports';
import { formatMoney, formatNumber, formatPhone } from '@/lib/format';

import { PrintTable } from './occupancy-view';

type Month = IncomeReport['months'][number];
type Defaulter = IncomeReport['defaulters'][number];

/** `2026-12` → `Dec 2026` in the UI language. */
export function formatMonth(period: string, locale: string): string {
  const [y, m] = period.split('-').map(Number);
  if (!y || !m) return period;
  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-PK', {
    month: 'short',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(new Date(y, m - 1, 1));
}

/** FR-53 — shared by the reports page and the print page. */
export function IncomeView({ report, print = false }: { report: IncomeReport; print?: boolean }) {
  const t = useTranslations('reports');
  const locale = useLocale();
  const { totals } = report;
  const moneyFmt = useMemo(() => (v: number) => formatMoney(v), []);
  const chartData = useMemo(
    () => report.months.map((m) => ({ label: formatMonth(m.period, locale), value: m.collected })),
    [report.months, locale],
  );

  const monthColumns: Column<Month>[] = [
    {
      key: 'month',
      header: t('income.month'),
      mobile: 'title',
      cell: (m) => formatMonth(m.period, locale),
    },
    {
      key: 'invoiced',
      header: t('income.invoiced'),
      align: 'end',
      cell: (m) => <span className="num">{formatMoney(m.invoiced)}</span>,
    },
    {
      key: 'collected',
      header: t('income.collected'),
      align: 'end',
      cell: (m) => <span className="num text-success-text">{formatMoney(m.collected)}</span>,
    },
    {
      key: 'pending',
      header: t('income.pending'),
      align: 'end',
      cell: (m) => <span className="num text-danger-text">{formatMoney(m.pending)}</span>,
    },
    {
      key: 'invoices',
      header: t('income.invoices'),
      align: 'end',
      cell: (m) => <span className="num">{formatNumber(m.invoices)}</span>,
    },
  ];

  const defaulterColumns: Column<Defaulter>[] = [
    { key: 'name', header: t('income.resident'), mobile: 'title', cell: (d) => d.fullName },
    {
      key: 'seat',
      header: t('income.seat'),
      mobile: 'subtitle',
      cell: (d) => (
        <span className="num">
          {d.roomNumber} · {d.seatLabel}
        </span>
      ),
    },
    {
      key: 'phone',
      header: t('income.phone'),
      cell: (d) => <span className="num">{formatPhone(d.phone)}</span>,
    },
    {
      key: 'due',
      header: t('income.due'),
      align: 'end',
      cell: (d) => <span className="num font-semibold text-danger-text">{formatMoney(d.due)}</span>,
    },
    {
      key: 'months',
      header: t('income.months'),
      align: 'end',
      cell: (d) => <span className="num">{formatNumber(d.months)}</span>,
    },
    { key: 'since', header: t('income.since'), cell: (d) => formatMonth(d.oldestPeriod, locale) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile
          icon={Receipt}
          label={t('income.invoiced')}
          value={formatMoney(totals.invoiced)}
        />
        <StatTile
          icon={HandCoins}
          tone="success"
          label={t('income.collected')}
          value={formatMoney(totals.collected)}
        />
        <StatTile
          icon={AlertCircle}
          tone="danger"
          label={t('income.pending')}
          value={formatMoney(totals.pending)}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {!print && report.months.length > 0 && (
          <Card>
            <CardHeader title={t('income.chart')} />
            <CardBody>
              <SimpleChart
                type="bar"
                data={chartData}
                title={t('income.chart')}
                valueFormat={moneyFmt}
              />
            </CardBody>
          </Card>
        )}
        <Card className={print ? 'lg:col-span-2' : 'self-start'}>
          <CardHeader title={t('income.byMethod')} />
          <CardBody>
            {report.byMethod.length === 0 ? (
              <p className="text-sm text-muted">{t('income.noPayments')}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {report.byMethod.map((m) => (
                  <li key={m.method} className="flex items-center justify-between py-2 text-sm">
                    <span>{t(`methods.${m.method}`)}</span>
                    <span className="num font-medium">{formatMoney(m.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">{t('income.byMonth')}</h2>
        {print ? (
          <PrintTable
            head={monthColumns.map((c) => c.header as string)}
            rows={report.months.map((m) => [
              formatMonth(m.period, locale),
              formatMoney(m.invoiced),
              formatMoney(m.collected),
              formatMoney(m.pending),
              formatNumber(m.invoices),
            ])}
          />
        ) : (
          <DataTable
            rows={report.months}
            columns={monthColumns}
            rowKey={(m) => m.period}
            caption={t('income.byMonth')}
          />
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">{t('income.defaulters')}</h2>
        {report.defaultersTruncated && (
          <Alert tone="warning">{t('income.defaultersTruncated')}</Alert>
        )}
        {print ? (
          <PrintTable
            head={defaulterColumns.map((c) => c.header as string)}
            rows={report.defaulters.map((d) => [
              d.fullName,
              `${d.roomNumber} · ${d.seatLabel}`,
              formatPhone(d.phone),
              formatMoney(d.due),
              formatNumber(d.months),
              formatMonth(d.oldestPeriod, locale),
            ])}
          />
        ) : (
          <DataTable
            rows={report.defaulters}
            columns={defaulterColumns}
            rowKey={(d) => d.stayId}
            caption={t('income.defaulters')}
            empty={<EmptyState icon={Users} title={t('income.noDefaulters')} className="py-8" />}
          />
        )}
      </section>
    </div>
  );
}
