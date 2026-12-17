'use client';

import { Ban, BookOpen, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { useHostel } from '@/hooks/use-hostel';
import { useLedger } from '@/hooks/use-residents';
import type { Schema } from '@/lib/api/types';
import { formatDate } from '@/lib/format';

import { Money, formatMonth } from './shared';
import { VoidPaymentDialog } from './void-payment-dialog';

type Entry = Schema<'LedgerResponseDto'>['entries'][number];
type DepositTx = Schema<'LedgerResponseDto'>['deposit']['transactions'][number];

/** FR-41 resident ledger: invoices + payments with running balance (from the API), deposit section. */
export function LedgerView({ stayId }: { stayId: string }) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, isOwner, can } = useHostel();
  const ledger = useLedger(hostelId, stayId, can('BILLING_READ'));
  const [voiding, setVoiding] = useState<Entry | null>(null);

  if (!can('BILLING_READ')) return <Alert tone="info">{tc('noPermission')}</Alert>;
  if (ledger.error)
    return <ErrorState error={ledger.error} onRetry={() => void ledger.refetch()} />;

  const columns: Column<Entry>[] = [
    {
      key: 'what',
      header: t('ledger.entry'),
      mobile: 'title',
      cell: (e) => (
        <span className="flex flex-wrap items-center gap-2">
          <Badge tone={e.kind === 'INVOICE' ? 'neutral' : 'success'}>
            {t(`ledger.kind.${e.kind}`)}
          </Badge>
          <span className="num text-xs">{e.reference}</span>
        </span>
      ),
    },
    {
      key: 'date',
      header: tc('date'),
      mobile: 'subtitle',
      cell: (e) => (
        <span className="text-xs">
          {e.kind === 'INVOICE' ? formatMonth(e.periodMonth, locale) : formatDate(e.date, locale)}
          {e.method && ` · ${t(`methods.${e.method}`)}`}
        </span>
      ),
    },
    {
      key: 'amount',
      header: tc('amount'),
      align: 'end',
      cell: (e) => (
        <Money
          value={e.kind === 'PAYMENT' ? -e.amount : e.amount}
          tone={e.kind === 'PAYMENT' ? 'success' : undefined}
        />
      ),
    },
    {
      key: 'balance',
      header: t('ledger.balance'),
      align: 'end',
      cell: (e) => <Money value={e.balance} tone={e.balance > 0 ? 'danger' : 'muted'} />,
    },
  ];

  const depositColumns: Column<DepositTx>[] = [
    {
      key: 'type',
      header: t('ledger.entry'),
      mobile: 'title',
      cell: (d) => (
        <Badge tone={d.type === 'COLLECTED' ? 'success' : 'warning'}>
          {t(`deposit.type.${d.type}`)}
        </Badge>
      ),
    },
    {
      key: 'date',
      header: tc('date'),
      mobile: 'subtitle',
      cell: (d) => (
        <span className="text-xs">
          {formatDate(d.date, locale)}
          {d.method && ` · ${t(`methods.${d.method}`)}`}
          {d.note && ` · ${d.note}`}
        </span>
      ),
    },
    { key: 'amount', header: tc('amount'), align: 'end', cell: (d) => <Money value={d.amount} /> },
  ];

  const data = ledger.data;
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader
          title={t('ledger.title')}
          description={data?.truncated ? t('ledger.truncated') : undefined}
          actions={
            data && (
              <span className="text-sm">
                {t('ledger.balance')}:{' '}
                <Money value={data.balance} tone={data.balance > 0 ? 'danger' : 'success'} />
              </span>
            )
          }
        />
        <div className="p-3 sm:p-4">
          <DataTable
            caption={t('ledger.title')}
            rows={data?.entries ?? []}
            columns={columns}
            rowKey={(e) => `${e.kind}-${e.id}`}
            loading={ledger.isPending}
            actionsLabel={tc('actions')}
            rowActions={(e) =>
              e.kind === 'PAYMENT' ? (
                <>
                  <DropdownMenuItem asChild>
                    <a
                      href={`/${locale}/print/${hostelId}/receipt/${e.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Printer /> {t('receipt.print')}
                    </a>
                  </DropdownMenuItem>
                  {isOwner && can('BILLING_WRITE') && e.method !== 'DEPOSIT_ADJUSTMENT' && (
                    <DropdownMenuItem tone="danger" icon={<Ban />} onSelect={() => setVoiding(e)}>
                      {t('voidPayment.action')}
                    </DropdownMenuItem>
                  )}
                </>
              ) : (
                <DropdownMenuItem disabled>{t('ledger.noActions')}</DropdownMenuItem>
              )
            }
            empty={<EmptyState icon={BookOpen} title={t('ledger.empty')} />}
          />
        </div>
      </Card>

      <Card>
        <CardHeader
          title={t('deposit.title')}
          actions={data && <Money value={data.deposit.held} className="text-sm font-semibold" />}
        />
        <div className="p-3 sm:p-4">
          <DataTable
            caption={t('deposit.title')}
            rows={data?.deposit.transactions ?? []}
            columns={depositColumns}
            rowKey={(d) => d.id}
            loading={ledger.isPending}
            empty={<p className="py-4 text-center text-sm text-muted">{t('deposit.none')}</p>}
          />
        </div>
      </Card>

      {voiding && (
        <VoidPaymentDialog
          open
          onOpenChange={(o) => !o && setVoiding(null)}
          paymentId={voiding.id}
          receiptLabel={voiding.reference}
        />
      )}
    </div>
  );
}
