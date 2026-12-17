import type { SeatTone } from '@/components/ui/seat-tile';
import type { BadgeTone } from '@/components/ui/badge';
import type { SeatStatus } from '@/hooks/use-rooms';

// Display mapping only — the status itself always comes from the API (FR-26).

export const SEAT_STATUSES: readonly SeatStatus[] = ['AVAILABLE', 'NEXT_MONTH', 'OCCUPIED'];

export function seatTone(status: SeatStatus): SeatTone {
  return status;
}

export function seatBadgeTone(status: SeatStatus): BadgeTone {
  return ({ AVAILABLE: 'success', NEXT_MONTH: 'warning', OCCUPIED: 'danger' } as const)[status];
}

/** Form default for "Next month": the 1st of next month (FR-25). The API validates the date. */
export function firstOfNextMonth(todayIso: string): string {
  const [y, m] = todayIso.split('-').map(Number) as [number, number];
  const year = m === 12 ? y + 1 : y;
  const month = m === 12 ? 1 : m + 1;
  return `${year}-${String(month).padStart(2, '0')}-01`;
}
