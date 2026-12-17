'use client';

import { Receipt } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useHostel } from '@/hooks/use-hostel';
import { useSeatCost } from '@/hooks/use-rooms';
import { formatMoney } from '@/lib/format';

/**
 * FR-71 / FR-15: before saving, show what the change does to the monthly subscription bill.
 * All numbers come from GET /subscription/seat-cost — no billing maths here.
 */
export function SeatCostNote({ addSeats }: { addSeats: number }) {
  const t = useTranslations('rooms.seatCost');
  const { hostelId, can } = useHostel();
  const cost = useSeatCost(hostelId, addSeats, can('ROOMS_WRITE'));

  if (addSeats === 0 || !can('ROOMS_WRITE')) return null;
  if (cost.isPending) return <Skeleton className="h-14" />;
  if (cost.isError) return null;
  const c = cost.data;
  const seats = Math.abs(addSeats);
  const change = formatMoney(Math.abs(c.monthlyChange));

  return (
    <div className="flex flex-col gap-2">
      <Alert tone={addSeats > 0 ? 'info' : 'success'}>
        <Receipt className="sr-only" />
        <p>
          {addSeats > 0
            ? t('adding', { seats, change })
            : c.monthlyChange === 0
              ? t('removingNoChange', { seats })
              : t('removing', { seats, change })}
        </p>
        <p className="mt-0.5 text-2xs opacity-90">
          {t('newMonthly', {
            amount: formatMoney(c.newMonthly),
            current: formatMoney(c.currentMonthly),
          })}
          {c.newSeats < c.minBillableSeats && ` · ${t('minimum', { min: c.minBillableSeats })}`}
        </p>
        {c.prepaidPackage && addSeats > 0 && (
          <p className="mt-0.5 text-2xs opacity-90">{t('prepaid')}</p>
        )}
      </Alert>
      {!c.withinLimit && c.maxSeats !== null && (
        <Alert tone="warning">{t('overLimit', { max: c.maxSeats, seats: c.newSeats })}</Alert>
      )}
    </div>
  );
}
