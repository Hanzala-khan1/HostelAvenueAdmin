'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Badge, type BadgeTone } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import type { SubscriptionInvoice } from '@/hooks/use-subscription';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';

const STATUS_TONE: Record<SubscriptionInvoice['status'], BadgeTone> = {
  UNPAID: 'warning',
  PAID: 'success',
  VOID: 'neutral',
};

export function SubscriptionInvoiceTable({
  rows,
  loading,
  empty,
  footer,
}: {
  rows: SubscriptionInvoice[];
  loading?: boolean;
  empty: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const t = useTranslations('subscription');
  const locale = useLocale();
  const columns: Column<SubscriptionInvoice>[] = [
    {
      key: 'period',
      header: t('invoice.period'),
      mobile: 'title',
      cell: (i) => (
        <span className="num">
          {formatDate(i.periodStart, locale)} – {formatDate(i.periodEnd, locale)}
        </span>
      ),
    },
    {
      key: 'kind',
      header: t('invoice.kind'),
      mobile: 'subtitle',
      cell: (i) => t(`kinds.${i.kind}`),
    },
    {
      key: 'seats',
      header: t('invoice.seats'),
      cell: (i) => <span className="num">{formatNumber(i.billableSeats)}</span>,
    },
    {
      key: 'due',
      header: t('invoice.due'),
      align: 'end',
      cell: (i) => <span className="num font-medium">{formatMoney(i.amountDue)}</span>,
    },
    {
      key: 'paid',
      header: t('invoice.paid'),
      align: 'end',
      cell: (i) => <span className="num">{formatMoney(i.amountPaid)}</span>,
    },
    {
      key: 'dueDate',
      header: t('invoice.dueDate'),
      cell: (i) => <span className="num">{formatDate(i.dueDate, locale)}</span>,
    },
    {
      key: 'status',
      header: t('invoice.status'),
      cell: (i) => (
        <Badge tone={STATUS_TONE[i.status]} dot>
          {t(`invoiceStatus.${i.status}`)}
        </Badge>
      ),
    },
  ];
  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(i) => i.id}
      loading={loading}
      empty={empty}
      footer={footer}
      caption={t('historyTitle')}
    />
  );
}
