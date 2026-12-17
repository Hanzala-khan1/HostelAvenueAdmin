'use client';

import { useLocale, useTranslations } from 'next-intl';

import { SeatTile } from '@/components/ui/seat-tile';
import type { SeatStatus } from '@/hooks/use-rooms';
import { formatDate } from '@/lib/format';

type GridSeat = { id: string; label: string; status: SeatStatus; availableFrom: string | null };

/** Seat tiles of one room; tap → seat sheet. */
export function SeatGrid({
  seats,
  pendingSeatId,
  onSeat,
}: {
  seats: GridSeat[];
  pendingSeatId?: string;
  onSeat: (seatId: string) => void;
}) {
  const t = useTranslations('rooms');
  const locale = useLocale();
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
      {seats.map((s) => (
        <SeatTile
          key={s.id}
          label={s.label}
          status={s.status}
          statusLabel={t(`status.${s.status}`)}
          sublabel={
            s.status === 'NEXT_MONTH' && s.availableFrom
              ? t('availableFrom', { date: formatDate(s.availableFrom, locale) })
              : undefined
          }
          pending={pendingSeatId === s.id}
          onClick={() => onSeat(s.id)}
        />
      ))}
    </div>
  );
}
