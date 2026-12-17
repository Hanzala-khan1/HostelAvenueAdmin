'use client';

import { Bath, Banknote, Images, MoreHorizontal, Pencil, Snowflake, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { RoomResponse } from '@/lib/api/types';
import { formatMoney } from '@/lib/format';

import { SeatGrid } from './seat-grid';

export type RoomAction = 'edit' | 'rent' | 'photos' | 'delete';

export function RoomCard({
  room,
  canWrite,
  pendingSeatId,
  onSeat,
  onAction,
}: {
  room: RoomResponse;
  canWrite: boolean;
  pendingSeatId?: string;
  onSeat: (seatId: string) => void;
  onAction: (action: RoomAction) => void;
}) {
  const t = useTranslations('rooms');
  const tc = useTranslations('common');
  const available = room.seats.filter((s) => s.status === 'AVAILABLE').length;
  const rents = room.seats.map((s) => s.monthlyRent);
  const min = Math.min(...rents);
  const max = Math.max(...rents);

  return (
    <article className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-3.5 shadow-soft">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{t('room', { number: room.roomNumber })}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-muted">
            <span>{t('seater', { count: room.seaterCapacity })}</span>
            <span aria-hidden>·</span>
            <span className="num">
              {min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`}
            </span>
            <span>{t('perSeat')}</span>
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Badge tone={available > 0 ? 'success' : 'neutral'}>
            {t('seatsAvailable', { available, total: room.seats.length })}
          </Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('roomActions', { number: room.roomNumber })}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem
                icon={<Pencil />}
                disabled={!canWrite}
                onSelect={() => onAction('edit')}
              >
                {tc('edit')}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={<Banknote />}
                disabled={!canWrite}
                onSelect={() => onAction('rent')}
              >
                {t('actions.rent')}
              </DropdownMenuItem>
              <DropdownMenuItem icon={<Images />} onSelect={() => onAction('photos')}>
                {t('actions.photos')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                icon={<Trash2 />}
                tone="danger"
                disabled={!canWrite}
                onSelect={() => onAction('delete')}
              >
                {tc('delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      {(room.hasAc || room.hasAttachedBath || room.hasCustomRent) && (
        <div className="flex flex-wrap gap-1">
          {room.hasAc && (
            <Badge tone="primary">
              <Snowflake className="size-3" aria-hidden /> {t('ac')}
            </Badge>
          )}
          {room.hasAttachedBath && (
            <Badge tone="primary">
              <Bath className="size-3" aria-hidden /> {t('attachedBath')}
            </Badge>
          )}
          {room.hasCustomRent && <Badge tone="accent">{t('customRent')}</Badge>}
        </div>
      )}
      <SeatGrid seats={room.seats} pendingSeatId={pendingSeatId} onSeat={onSeat} />
      {room.notes && (
        <p className="border-t border-border pt-2 text-2xs text-muted">{room.notes}</p>
      )}
    </article>
  );
}
