'use client';

import { FileText, HandCoins, Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { LoadMore } from '@/components/ui/load-more';
import { FilterBar } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import { useInvoiceList, type Invoice, type InvoiceStatus } from '@/hooks/use-billing';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import { usePathname, useRouter } from '@/i18n/navigation';
import { formatDate } from '@/lib/format';

import { CreateInvoiceDialog } from './create-invoice-dialog';
import { InvoiceSheet } from './invoice-sheet';
import { PaymentDialog } from './payment-dialog';
import { InvoiceStatusBadge, Money, formatMonth } from './shared';

const STATUSES: InvoiceStatus[] = ['UNPAID', 'PARTIAL', 'PAID', 'VOID'];

export function InvoicesTab() {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId } = useHostel();
  const write = useWriteAccess('BILLING_WRITE');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const periodMonth = params.get('month') ?? undefined;
  const statusParam = params.get('status') as InvoiceStatus | null;
  const status = statusParam && STATUSES.includes(statusParam) ? statusParam : undefined;
  const selected = params.get('invoice');
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<Invoice | null>(null);
  const list = useInvoiceList(hostelId, { periodMonth, status });

  function setParam(key: string, value: string | undefined) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const columns: Column<Invoice>[] = [
    {
      key: 'resident',
      header: t('invoice.resident'),
      mobile: 'title',
      cell: (i) => (
        <span className="flex flex-col">
          <span className="font-medium">{i.resident?.fullName ?? t('unknownResident')}</span>
          <span className="num text-start text-2xs text-muted">
            {i.resident && `${i.resident.roomNumber}-${i.resident.seatLabel} · `}
            {i.invoiceNumber}
          </span>
        </span>
      ),
    },
    {
      key: 'month',
      header: t('invoice.month'),
      mobile: 'subtitle',
      cell: (i) => (
        <span className="flex flex-wrap items-center gap-2">
          {formatMonth(i.periodMonth, locale)}
          <InvoiceStatusBadge status={i.status} overdue={i.overdue} />
        </span>
      ),
    },
    {
      key: 'due',
      header: t('invoice.dueDate'),
      cell: (i) => <span className="text-xs">{formatDate(i.dueDate, locale)}</span>,
    },
    {
      key: 'total',
      header: t('invoice.total'),
      align: 'end',
      cell: (i) => <Money value={i.totalAmount} />,
    },
    {
      key: 'balance',
      header: t('invoice.balance'),
      align: 'end',
      cell: (i) => <Money value={i.balance} tone={i.balance > 0 ? 'danger' : 'muted'} />,
    },
  ];

  return (
    <>
      <FilterBar>
        <Input
          type="month"
          numeric
          aria-label={t('invoice.month')}
          value={periodMonth ?? ''}
          onChange={(e) => setParam('month', e.target.value || undefined)}
        />
        <Select
          aria-label={tc('status')}
          value={status ?? ''}
          onChange={(e) => setParam('status', e.target.value || undefined)}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`invoiceStatus.${s}`)}
            </option>
          ))}
        </Select>
        <div className="flex sm:ms-auto">
          <Button
            onClick={() => setCreating(true)}
            disabled={write.disabled}
            title={write.reason ? tc(write.reason) : undefined}
            className="w-full sm:w-auto"
          >
            <Plus /> {t('invoice.create')}
          </Button>
        </div>
      </FilterBar>

      {list.error ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <DataTable
          caption={t('tabs.invoices')}
          rows={list.rows}
          columns={columns}
          rowKey={(i) => i.id}
          loading={list.isPending}
          actionsLabel={tc('actions')}
          onRowClick={(i) => setParam('invoice', i.id)}
          rowActions={(i) => (
            <>
              <DropdownMenuItem icon={<FileText />} onSelect={() => setParam('invoice', i.id)}>
                {tc('view')}
              </DropdownMenuItem>
              {!write.disabled && i.balance > 0 && i.status !== 'VOID' && (
                <DropdownMenuItem icon={<HandCoins />} onSelect={() => setPaying(i)}>
                  {t('payment.action')}
                </DropdownMenuItem>
              )}
            </>
          )}
          empty={
            <EmptyState
              icon={FileText}
              title={periodMonth || status ? tc('noResults') : t('invoice.empty')}
              description={t('invoice.emptyHint')}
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

      <InvoiceSheet invoiceId={selected} onClose={() => setParam('invoice', undefined)} />
      <CreateInvoiceDialog open={creating} onOpenChange={setCreating} />
      {paying && (
        <PaymentDialog
          open
          onOpenChange={(o) => !o && setPaying(null)}
          target="invoice"
          id={paying.id}
          title={`${paying.invoiceNumber} · ${paying.resident?.fullName ?? t('unknownResident')}`}
          suggested={paying.balance}
        />
      )}
    </>
  );
}
