'use client';

import { BedDouble, CalendarClock, DoorOpen, Percent, UserCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { Alert } from '@/components/ui/alert';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { SimpleChart } from '@/components/ui/chart';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { StatTile } from '@/components/ui/stat-tile';
import type { OccupancyReport } from '@/hooks/use-reports';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';

type SeatRow = OccupancyReport['seats'][number];
const TONE: Record<SeatRow['status'], BadgeTone> = {
  AVAILABLE: 'success',
  NEXT_MONTH: 'warning',
  OCCUPIED: 'danger',
};

function cssVar(name: string): string {
  return typeof window === 'undefined'
    ? ''
    : getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** FR-52 — shared by the reports page and the print page. */
export function OccupancyView({
  report,
  print = false,
}: {
  report: OccupancyReport;
  print?: boolean;
}) {
  const t = useTranslations('reports');
  const locale = useLocale();
  const { totals } = report;

  const chartData = useMemo(
    () => [
      { label: t('seatStatus.OCCUPIED'), value: totals.occupied, color: cssVar('--danger') },
      { label: t('seatStatus.NEXT_MONTH'), value: totals.nextMonth, color: cssVar('--warning') },
      { label: t('seatStatus.AVAILABLE'), value: totals.available, color: cssVar('--success') },
    ],
    [t, totals],
  );

  const columns: Column<SeatRow>[] = [
    {
      key: 'seat',
      header: t('occupancy.seat'),
      mobile: 'title',
      cell: (s) => (
        <span>
          <span className="num">{s.roomNumber}</span> · <span className="num">{s.label}</span>
        </span>
      ),
    },
    {
      key: 'room',
      header: t('occupancy.room'),
      mobile: 'subtitle',
      cell: (s) => (
        <span className="text-muted">
          {t('occupancy.floor')} <span className="num">{s.floor}</span> ·{' '}
          {t('occupancy.seater', { count: s.seaterCapacity })}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('occupancy.status'),
      cell: (s) => (
        <Badge tone={TONE[s.status]} dot>
          {t(`seatStatus.${s.status}`)}
        </Badge>
      ),
    },
    { key: 'resident', header: t('occupancy.resident'), cell: (s) => s.resident?.fullName ?? '—' },
    {
      key: 'rent',
      header: t('occupancy.rent'),
      align: 'end',
      cell: (s) => <span className="num">{formatMoney(s.monthlyRent)}</span>,
    },
    {
      key: 'from',
      header: t('occupancy.availableFrom'),
      cell: (s) => (
        <span className="num">{s.availableFrom ? formatDate(s.availableFrom, locale) : '—'}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile
          icon={BedDouble}
          label={t('occupancy.seats')}
          value={formatNumber(totals.seats)}
        />
        <StatTile
          icon={UserCheck}
          tone="danger"
          label={t('occupancy.occupied')}
          value={formatNumber(totals.occupied)}
        />
        <StatTile
          icon={CalendarClock}
          tone="warning"
          label={t('occupancy.nextMonth')}
          value={formatNumber(totals.nextMonth)}
        />
        <StatTile
          icon={DoorOpen}
          tone="success"
          label={t('occupancy.available')}
          value={formatNumber(totals.available)}
        />
        <StatTile
          icon={Percent}
          tone="accent"
          label={t('occupancy.rate')}
          value={`${Math.round(totals.occupancyPercent)}%`}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {!print && totals.seats > 0 && (
        <Card>
          <CardHeader title={t('occupancy.chart')} />
          <CardBody>
            <SimpleChart
              type="doughnut"
              data={chartData}
              title={t('occupancy.chart')}
              height={240}
            />
          </CardBody>
        </Card>
      )}

      {report.truncated && <Alert tone="warning">{t('truncated')}</Alert>}

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">{t('occupancy.listTitle')}</h2>
        {print ? (
          <PrintTable
            head={columns.map((c) => c.header as string)}
            rows={report.seats.map((s) => [
              `${s.roomNumber} · ${s.label}`,
              `${s.floor} · ${t('occupancy.seater', { count: s.seaterCapacity })}`,
              t(`seatStatus.${s.status}`),
              s.resident?.fullName ?? '—',
              formatMoney(s.monthlyRent),
              s.availableFrom ? formatDate(s.availableFrom, locale) : '—',
            ])}
          />
        ) : (
          <DataTable
            rows={report.seats}
            columns={columns}
            rowKey={(s) => s.seatId}
            caption={t('occupancy.listTitle')}
            empty={<EmptyState icon={BedDouble} title={t('occupancy.empty')} />}
          />
        )}
      </section>
    </div>
  );
}

/** Plain table for print pages (no responsive card mode). */
export function PrintTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} className="border-b-2 border-border py-1.5 pe-2 text-start font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="break-inside-avoid border-b border-border">
            {r.map((c, j) => (
              <td key={j} className="py-1.5 pe-2">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
