'use client';

import { CalendarClock, Pencil, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { PhotoManager } from '@/components/features/hostel/photo-manager';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import type { SeatStatus } from '@/hooks/use-rooms';
import { Link } from '@/i18n/navigation';
import { formatDate, formatMoney, todayIso } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

import { firstOfNextMonth, seatBadgeTone } from './seat-status';
import { SeatHistoryList } from './seat-history';

export type SheetSeat = {
  id: string;
  label: string;
  status: SeatStatus;
  availableFrom: string | null;
  monthlyRent?: number;
  securityDeposit?: number;
  hasResident?: boolean;
};

const QUICK: { status: SeatStatus; cls: string; dot: string }[] = [
  {
    status: 'AVAILABLE',
    cls: 'hover:border-success data-[on=true]:border-success data-[on=true]:bg-success-soft',
    dot: 'bg-success',
  },
  {
    status: 'NEXT_MONTH',
    cls: 'hover:border-warning data-[on=true]:border-warning data-[on=true]:bg-warning-soft',
    dot: 'bg-warning',
  },
  {
    status: 'OCCUPIED',
    cls: 'hover:border-danger data-[on=true]:border-danger data-[on=true]:bg-danger-soft',
    dot: 'bg-danger',
  },
];

/**
 * Seat bottom sheet (FR-17 / FR-20 / FR-25 / FR-35): one-tap status, details, history, photos.
 * Edit / delete come from the rooms page (`onEdit`, `onDelete`).
 */
export function SeatSheet({
  seat,
  roomNumber,
  open,
  onOpenChange,
  onSetStatus,
  onEdit,
  onDelete,
}: {
  seat: SheetSeat | null;
  roomNumber: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSetStatus: (seatId: string, status: SeatStatus, availableFrom?: string) => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const t = useTranslations('rooms');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, can } = useHostel();
  const statusWrite = useWriteAccess('SEAT_STATUS_WRITE');
  const roomsWrite = useWriteAccess('ROOMS_WRITE');
  const [pickDate, setPickDate] = useState(false);
  const [date, setDate] = useState(() => firstOfNextMonth(todayIso()));
  const [tab, setTab] = useState('status');

  useEffect(() => {
    if (open) {
      setPickDate(false);
      setTab('status');
      setDate(seat?.availableFrom ?? firstOfNextMonth(todayIso()));
    }
  }, [open, seat?.id, seat?.availableFrom]);

  if (!seat) return null;
  const resident = seat.hasResident === true;

  function choose(status: SeatStatus) {
    if (!seat) return;
    if (status === 'NEXT_MONTH') {
      setPickDate(true);
      return;
    }
    onSetStatus(seat.id, status);
    onOpenChange(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title={t('seat.sheetTitle', { label: seat.label, room: roomNumber })}
        description={
          seat.status === 'NEXT_MONTH' && seat.availableFrom
            ? `${t(`status.${seat.status}`)} · ${t('availableFrom', { date: formatDate(seat.availableFrom, locale) })}`
            : t(`status.${seat.status}`)
        }
        closeLabel={tc('close')}
      >
        <Tabs value={tab} onValueChange={setTab} className="px-5 pt-3 pb-6">
          <TabsList>
            <TabsTrigger value="status">{t('seat.tabStatus')}</TabsTrigger>
            <TabsTrigger value="history">{t('seat.tabHistory')}</TabsTrigger>
            <TabsTrigger value="photos">{t('seat.tabPhotos')}</TabsTrigger>
          </TabsList>

          <TabsContent value="status" className="flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <Badge tone={seatBadgeTone(seat.status)} dot>
                {t(`status.${seat.status}`)}
              </Badge>
              {resident && <Badge>{t('seat.withResident')}</Badge>}
            </div>

            <section aria-labelledby="quick-status" className="flex flex-col gap-2">
              <h3 id="quick-status" className="text-sm font-semibold">
                {t('seat.quickStatus')}
              </h3>
              {resident ? (
                <Alert
                  tone="info"
                  action={
                    can('RESIDENTS_READ') && (
                      <Link
                        href={`/hostels/${hostelId}/residents`}
                        className="font-semibold underline underline-offset-2"
                      >
                        {t('seat.openResidents')}
                      </Link>
                    )
                  }
                >
                  {t('seat.hasResident')}
                </Alert>
              ) : (
                <>
                  <p className="text-2xs text-muted">{t('seat.quickStatusHint')}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {QUICK.map((q) => (
                      <button
                        key={q.status}
                        type="button"
                        data-on={seat.status === q.status}
                        disabled={statusWrite.disabled}
                        title={statusWrite.reason ? tc(statusWrite.reason) : undefined}
                        onClick={() => choose(q.status)}
                        className={cn(
                          'flex min-h-20 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-border bg-surface p-2 text-center text-xs font-semibold transition-[border-color,background-color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50',
                          q.cls,
                        )}
                      >
                        <span aria-hidden className={cn('size-4 rounded-full', q.dot)} />
                        {t(`status.${q.status}`)}
                      </button>
                    ))}
                  </div>
                  {pickDate && (
                    <div className="flex flex-wrap items-end gap-2 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft/50 p-3">
                      <Field label={t('seat.nextMonthDate')} className="min-w-40 flex-1">
                        <Input
                          type="date"
                          numeric
                          value={date}
                          min={todayIso()}
                          onChange={(e) => setDate(e.target.value)}
                        />
                      </Field>
                      <Button
                        onClick={() => {
                          onSetStatus(seat.id, 'NEXT_MONTH', date);
                          onOpenChange(false);
                        }}
                        disabled={!date}
                      >
                        <CalendarClock /> {t('seat.saveNextMonth')}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>

            {seat.monthlyRent !== undefined && (
              <dl className="grid grid-cols-2 gap-3 rounded-[var(--radius-card)] border border-border p-3 text-sm">
                <div>
                  <dt className="text-2xs text-muted">{t('rent')}</dt>
                  <dd className="num font-semibold">{formatMoney(seat.monthlyRent)}</dd>
                </div>
                <div>
                  <dt className="text-2xs text-muted">{t('deposit')}</dt>
                  <dd className="num font-semibold">{formatMoney(seat.securityDeposit)}</dd>
                </div>
              </dl>
            )}

            {(onEdit || onDelete) && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {onEdit && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={roomsWrite.disabled}
                    title={roomsWrite.reason ? tc(roomsWrite.reason) : undefined}
                    onClick={onEdit}
                  >
                    <Pencil /> {t('seat.edit')}
                  </Button>
                )}
                {onDelete && (
                  <Button
                    variant="danger-soft"
                    size="sm"
                    disabled={roomsWrite.disabled || resident}
                    title={
                      resident
                        ? t('seat.hasResident')
                        : roomsWrite.reason
                          ? tc(roomsWrite.reason)
                          : undefined
                    }
                    onClick={onDelete}
                  >
                    <Trash2 /> {t('seat.delete')}
                  </Button>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history">
            {tab === 'history' && <SeatHistoryList hostelId={hostelId} seatId={seat.id} />}
          </TabsContent>

          <TabsContent value="photos">
            {tab === 'photos' && (
              <PhotoManager
                hostelId={hostelId}
                scope={{ kind: 'seat', seatId: seat.id }}
                canWrite={!roomsWrite.disabled}
                disabledReason={roomsWrite.reason ? tc(roomsWrite.reason) : undefined}
                compact
              />
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
