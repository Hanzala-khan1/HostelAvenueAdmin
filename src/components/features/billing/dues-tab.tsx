'use client';

import { BellRing, CircleCheck, HandCoins, MessageCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Button, buttonClasses } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { StatTile } from '@/components/ui/stat-tile';
import { useDueReminders, useDues } from '@/hooks/use-billing';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import { useRouter } from '@/i18n/navigation';
import type { Schema } from '@/lib/api/types';
import { formatNumber, formatPhone } from '@/lib/format';

import { PaymentDialog } from './payment-dialog';
import { Money, formatMonth, hasResident, type WithResident } from './shared';

type Row = WithResident<Schema<'DuesResponseDto'>['data'][number]>;
type Reminders = Schema<'DuesRemindersResponseDto'>;
const MAX_REMINDERS = 50; // API limit per call (business.billing.remindersMaxStays).

/** FR-41 dues + FR-43 click-to-send WhatsApp reminders. */
export function DuesTab() {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId } = useHostel();
  const write = useWriteAccess('BILLING_WRITE');
  const router = useRouter();
  const dues = useDues(hostelId);
  const rows = dues.rows.filter(hasResident);
  const remind = useDueReminders(hostelId);
  const [reminders, setReminders] = useState<Reminders | null>(null);
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [paying, setPaying] = useState<Row | null>(null);
  const totals = dues.data?.pages[0]?.totals;

  function sendReminders(stayIds: string[]) {
    remind.mutate(stayIds.slice(0, MAX_REMINDERS), {
      onSuccess: (r) => {
        setOpened(new Set());
        setReminders(r);
      },
    });
  }

  const columns: Column<Row>[] = [
    {
      key: 'resident',
      header: t('invoice.resident'),
      mobile: 'title',
      cell: (d) => (
        <span className="flex flex-col">
          <span className="font-medium">{d.resident.fullName}</span>
          <span className="num text-start text-2xs text-muted">
            {d.resident.roomNumber}-{d.resident.seatLabel} · {formatPhone(d.resident.phone)}
          </span>
        </span>
      ),
    },
    {
      key: 'oldest',
      header: t('dues.oldest'),
      mobile: 'subtitle',
      cell: (d) => (
        <span className="text-xs">
          {t('dues.since', { month: formatMonth(d.oldestUnpaidMonth, locale) })} ·{' '}
          {t('dues.months', { count: d.openInvoices })}
        </span>
      ),
    },
    {
      key: 'overdue',
      header: t('dues.overdue'),
      align: 'end',
      cell: (d) => <Money value={d.overdue} tone={d.overdue > 0 ? 'danger' : 'muted'} />,
    },
    {
      key: 'due',
      header: t('dues.due'),
      align: 'end',
      cell: (d) => <Money value={d.due} className="font-semibold" />,
    },
  ];

  return (
    <>
      {totals && (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <StatTile
            label={t('dues.totalDue')}
            value={<Money value={totals.due} />}
            tone="danger"
            icon={HandCoins}
          />
          <StatTile
            label={t('dues.totalOverdue')}
            value={<Money value={totals.overdue} />}
            tone="warning"
            icon={BellRing}
          />
          <StatTile
            label={t('dues.residents')}
            value={formatNumber(totals.residents)}
            tone="neutral"
          />
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{t('dues.hint')}</p>
        <Button
          variant="secondary"
          disabled={write.disabled || rows.length === 0}
          title={write.reason ? tc(write.reason) : undefined}
          loading={remind.isPending}
          onClick={() => sendReminders(rows.map((d) => d.resident.stayId))}
        >
          <MessageCircle /> {t('dues.remindAll', { count: Math.min(rows.length, MAX_REMINDERS) })}
        </Button>
      </div>
      {dues.error ? (
        <ErrorState error={dues.error} onRetry={() => void dues.refetch()} />
      ) : (
        <DataTable
          caption={t('tabs.dues')}
          rows={rows}
          columns={columns}
          rowKey={(d) => d.id}
          loading={dues.isPending}
          actionsLabel={tc('actions')}
          onRowClick={(d) =>
            router.push(`/hostels/${hostelId}/residents/${d.resident.stayId}?tab=ledger`)
          }
          rowActions={(d) =>
            write.disabled ? (
              <DropdownMenuItem disabled>{tc(write.reason ?? 'noPermission')}</DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem icon={<HandCoins />} onSelect={() => setPaying(d)}>
                  {t('payment.action')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  icon={<MessageCircle />}
                  onSelect={() => sendReminders([d.resident.stayId])}
                >
                  {t('dues.remind')}
                </DropdownMenuItem>
              </>
            )
          }
          empty={<EmptyState icon={CircleCheck} title={t('dues.empty')} />}
          footer={
            <LoadMore
              hasNextPage={dues.hasNextPage}
              isFetchingNextPage={dues.isFetchingNextPage}
              fetchNextPage={dues.fetchNextPage}
              label={tc('loadMore')}
            />
          }
        />
      )}

      {/* Browsers block opening many tabs at once: the owner opens each chat with one tap. */}
      <Dialog open={reminders !== null} onOpenChange={(o) => !o && setReminders(null)}>
        <DialogContent
          title={t('dues.remindersTitle')}
          description={t('dues.remindersHint')}
          closeLabel={tc('close')}
          footer={
            <Button variant="secondary" onClick={() => setReminders(null)}>
              {tc('done')}
            </Button>
          }
        >
          <ul className="flex flex-col gap-2">
            {reminders?.reminders.map((r) => (
              <li
                key={r.stayId}
                className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-border p-3"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{r.fullName}</span>
                  <Money value={r.amount} className="text-xs" tone="muted" />
                </span>
                <a
                  href={r.waUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpened((s) => new Set(s).add(r.stayId))}
                  className={buttonClasses(opened.has(r.stayId) ? 'secondary' : 'primary', 'sm')}
                >
                  <MessageCircle />{' '}
                  {opened.has(r.stayId) ? t('dues.opened') : t('dues.openWhatsapp')}
                </a>
              </li>
            ))}
            {reminders?.skipped.map((s) => (
              <li key={s.stayId} className="px-1 text-xs text-muted">
                {t(`dues.skipped.${s.reason}`)}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      {paying && (
        <PaymentDialog
          open
          onOpenChange={(o) => !o && setPaying(null)}
          target="resident"
          id={paying.resident.stayId}
          title={`${paying.resident.fullName} · ${paying.resident.roomNumber}-${paying.resident.seatLabel}`}
          suggested={paying.due}
        />
      )}
    </>
  );
}
