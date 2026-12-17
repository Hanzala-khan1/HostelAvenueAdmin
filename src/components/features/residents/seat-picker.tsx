'use client';

import { BedDouble } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { SeatLegend, SeatTile } from '@/components/ui/seat-tile';
import { Skeleton } from '@/components/ui/skeleton';
import { useRoomsForPicker } from '@/hooks/use-residents';
import type { Schema } from '@/lib/api/types';
import { formatDate, formatMoney } from '@/lib/format';

export type PickerSeat = Schema<'RoomPageDto'>['data'][number]['seats'][number] & {
  roomNumber: string;
};

/**
 * Seat picker for add-resident and transfer. A seat can take a resident only when it has no
 * live stay (`hasResident` from the API) — the API re-checks (`409 SEAT_OCCUPIED`).
 */
export function SeatPicker({
  hostelId,
  value,
  onChange,
  excludeSeatId,
}: {
  hostelId: string;
  value: string | null;
  onChange: (seat: PickerSeat) => void;
  excludeSeatId?: string;
}) {
  const t = useTranslations('residents');
  const tr = useTranslations('residents.seatStatus');
  const tc = useTranslations('common');
  const locale = useLocale();
  const rooms = useRoomsForPicker(hostelId);

  if (rooms.isPending) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }
  if (rooms.rows.length === 0) {
    return (
      <EmptyState
        icon={BedDouble}
        title={t('picker.noRooms')}
        description={t('picker.noRoomsHint')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SeatLegend
        labels={{
          AVAILABLE: tr('AVAILABLE'),
          NEXT_MONTH: tr('NEXT_MONTH'),
          OCCUPIED: tr('OCCUPIED'),
        }}
      />
      {rooms.rows.map((room) => (
        <section key={room.id} aria-label={t('picker.room', { number: room.roomNumber })}>
          <h4 className="mb-2 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
            <span>{t('picker.room', { number: room.roomNumber })}</span>
            <span className="text-2xs font-normal text-muted">
              {t('picker.seater', { count: room.seaterCapacity })} ·{' '}
              {t('picker.floor', { floor: room.floor })}
            </span>
          </h4>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {room.seats.map((seat) => {
              const free = !seat.hasResident && seat.id !== excludeSeatId;
              return (
                <SeatTile
                  key={seat.id}
                  label={`${room.roomNumber}-${seat.label}`}
                  status={seat.status}
                  statusLabel={tr(seat.status)}
                  sublabel={
                    seat.status === 'NEXT_MONTH' && seat.availableFrom
                      ? t('picker.from', { date: formatDate(seat.availableFrom, locale) })
                      : formatMoney(seat.monthlyRent)
                  }
                  selected={value === seat.id}
                  disabled={!free}
                  onClick={
                    free ? () => onChange({ ...seat, roomNumber: room.roomNumber }) : undefined
                  }
                />
              );
            })}
          </div>
        </section>
      ))}
      <div className="flex justify-center">
        <LoadMore
          hasNextPage={rooms.hasNextPage}
          isFetchingNextPage={rooms.isFetchingNextPage}
          fetchNextPage={rooms.fetchNextPage}
          label={tc('loadMore')}
        />
      </div>
    </div>
  );
}
