'use client';

import { PiggyBank, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { DataTable, type Column } from '@/components/ui/data-table';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { StatTile } from '@/components/ui/stat-tile';
import { useDeposits } from '@/hooks/use-billing';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import { useRouter } from '@/i18n/navigation';
import type { Schema } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';

import { ResidentStatusBadge } from '../residents/shared';
import { DepositDialog, type DepositType } from './deposit-dialog';
import { Money, hasResident, type WithResident } from './shared';

type Row = WithResident<Schema<'DepositsHeldDto'>['data'][number]>;

/** FR-44 "Deposits held" per resident. */
export function DepositsTab() {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  const write = useWriteAccess('BILLING_WRITE');
  const router = useRouter();
  const deposits = useDeposits(hostelId);
  const [entry, setEntry] = useState<{ row: Row; type: DepositType } | null>(null);
  const totals = deposits.data?.pages[0]?.totals;

  const columns: Column<Row>[] = [
    {
      key: 'resident',
      header: t('invoice.resident'),
      mobile: 'title',
      cell: (d) => <span className="font-medium">{d.resident.fullName}</span>,
    },
    {
      key: 'seat',
      header: t('deposit.seat'),
      mobile: 'subtitle',
      cell: (d) => (
        <span className="flex flex-wrap items-center gap-2">
          <span className="num">
            {d.resident.roomNumber}-{d.resident.seatLabel}
          </span>
          <ResidentStatusBadge status={d.resident.status} />
        </span>
      ),
    },
    {
      key: 'held',
      header: t('deposit.held'),
      align: 'end',
      cell: (d) => <Money value={d.held} className="font-semibold" />,
    },
  ];

  return (
    <>
      {totals && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <StatTile
            label={t('deposit.totalHeld')}
            value={<Money value={totals.held} />}
            icon={PiggyBank}
          />
          <StatTile
            label={t('dues.residents')}
            value={formatNumber(totals.residents)}
            tone="neutral"
          />
        </div>
      )}
      {deposits.error ? (
        <ErrorState error={deposits.error} onRetry={() => void deposits.refetch()} />
      ) : (
        <DataTable
          caption={t('tabs.deposits')}
          rows={deposits.rows.filter(hasResident)}
          columns={columns}
          rowKey={(d) => d.id}
          loading={deposits.isPending}
          actionsLabel={tc('actions')}
          onRowClick={(d) =>
            router.push(`/hostels/${hostelId}/residents/${d.resident.stayId}?tab=ledger`)
          }
          rowActions={(d) =>
            write.disabled ? (
              <DropdownMenuItem disabled>{tc(write.reason ?? 'noPermission')}</DropdownMenuItem>
            ) : (
              <>
                {d.resident.status !== 'CHECKED_OUT' && (
                  <DropdownMenuItem
                    icon={<PiggyBank />}
                    onSelect={() => setEntry({ row: d, type: 'COLLECTED' })}
                  >
                    {t('deposit.COLLECTED.title')}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  icon={<Undo2 />}
                  disabled={d.held <= 0}
                  onSelect={() => setEntry({ row: d, type: 'REFUNDED' })}
                >
                  {t('deposit.REFUNDED.title')}
                </DropdownMenuItem>
              </>
            )
          }
          empty={<EmptyState icon={PiggyBank} title={t('deposit.empty')} />}
          footer={
            <LoadMore
              hasNextPage={deposits.hasNextPage}
              isFetchingNextPage={deposits.isFetchingNextPage}
              fetchNextPage={deposits.fetchNextPage}
              label={tc('loadMore')}
            />
          }
        />
      )}
      {entry && (
        <DepositDialog
          open
          onOpenChange={(o) => !o && setEntry(null)}
          stayId={entry.row.resident.stayId}
          name={entry.row.resident.fullName}
          type={entry.type}
          held={entry.row.held}
        />
      )}
    </>
  );
}
