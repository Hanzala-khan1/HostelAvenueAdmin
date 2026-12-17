'use client';

import {
  BedDouble,
  CalendarClock,
  CheckCircle2,
  Copy,
  DoorOpen,
  Share2,
  UserCheck,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { SeatGrid } from '@/components/features/rooms/seat-grid';
import { SeatSheet, type SheetSeat } from '@/components/features/rooms/seat-sheet';
import { ErrorState } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { SeatLegend } from '@/components/ui/seat-tile';
import { Skeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { toast } from '@/components/ui/toaster';
import { useHostel } from '@/hooks/use-hostel';
import { useOverview, useSetSeatStatus } from '@/hooks/use-rooms';
import { useConfirmAvailability } from '@/hooks/use-seat-requests';
import { Link } from '@/i18n/navigation';
import { formatDate, formatNumber, formatRelative } from '@/lib/format';

import { OnboardingChecklist } from './onboarding-checklist';

/** FR-21 occupancy overview + FR-6 onboarding checklist + FR-11 share link. */
export function HostelOverview() {
  const t = useTranslations('hostel.overview');
  const tr = useTranslations('rooms');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId, hostel, name, can } = useHostel();
  const overview = useOverview(hostelId);
  const setStatus = useSetSeatStatus(hostelId);
  const confirm = useConfirmAvailability(hostelId);
  const [selected, setSelected] = useState<{ seat: SheetSeat; room: string } | null>(null);
  const base = `/hostels/${hostelId}`;

  const seatIndex = useMemo(() => {
    const map = new Map<string, { seat: SheetSeat; room: string }>();
    overview.data?.floors.forEach((f) =>
      f.rooms.forEach((r) =>
        r.seats.forEach((s) => map.set(s.id, { seat: s, room: r.roomNumber })),
      ),
    );
    return map;
  }, [overview.data]);

  const header = <PageHeader title={name || t('title')} description={t('subtitle')} />;

  if (overview.isError) {
    return (
      <>
        {header}
        <div className="grid place-items-center py-10">
          <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
        </div>
      </>
    );
  }

  const o = overview.data;
  const counts = o?.counts;

  return (
    <div className="flex flex-col gap-5">
      {header}

      <OnboardingChecklist />

      {o && o.freshness !== 'FRESH' && can('SEAT_STATUS_WRITE') && (
        <Alert
          tone="warning"
          title={t('staleTitle')}
          action={
            <Button
              size="sm"
              loading={confirm.isPending}
              onClick={() =>
                confirm.mutate(undefined, { onSuccess: () => toast.success(t('staleConfirmed')) })
              }
            >
              <CheckCircle2 /> {t('staleConfirm')}
            </Button>
          }
        >
          {o.availabilityUpdatedAt
            ? t(o.freshness === 'VERY_STALE' ? 'veryStaleBody' : 'staleBody', {
                time: formatRelative(o.availabilityUpdatedAt, locale),
              })
            : t('staleNever')}
        </Alert>
      )}

      <section aria-label={t('countsLabel')} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts ? (
          <>
            <StatTile
              label={t('total')}
              value={formatNumber(counts.total)}
              icon={BedDouble}
              tone="primary"
            />
            <StatTile
              label={t('occupied')}
              value={formatNumber(counts.occupied)}
              icon={UserCheck}
              tone="danger"
            />
            <StatTile
              label={t('available')}
              value={formatNumber(counts.available)}
              icon={CheckCircle2}
              tone="success"
            />
            <StatTile
              label={t('nextMonth')}
              value={formatNumber(counts.nextMonth)}
              icon={CalendarClock}
              tone="warning"
            />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[74px]" />)
        )}
      </section>

      {o && o.overdueCheckouts.total > 0 && (
        <Card>
          <CardHeader
            title={t('overdueTitle', { count: o.overdueCheckouts.total })}
            description={t('overdueHint')}
          />
          <ul className="divide-y divide-border">
            {o.overdueCheckouts.items.map((item) => (
              <li
                key={item.stayId}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {item.residentName ?? t('residentHidden')}
                  </span>
                  <span className="block text-2xs text-muted">
                    {t('seatInRoom', { seat: item.seatLabel, room: item.roomNumber })} ·{' '}
                    {t('leaveDate', { date: formatDate(item.leaveDate, locale) })}
                  </span>
                </span>
                {can('RESIDENTS_WRITE') && (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`${base}/residents/${item.stayId}`}>
                      <DoorOpen /> {t('checkout')}
                    </Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader
          title={t('seatMap')}
          description={
            o?.availabilityUpdatedAt
              ? t('updatedAt', { time: formatRelative(o.availabilityUpdatedAt, locale) })
              : t('seatMapHint')
          }
          actions={
            <Button asChild size="sm" variant="secondary">
              <Link href={`${base}/rooms`}>{t('manageRooms')}</Link>
            </Button>
          }
        />
        <CardBody className="flex flex-col gap-5">
          <SeatLegend
            labels={{
              AVAILABLE: tr('status.AVAILABLE'),
              NEXT_MONTH: tr('status.NEXT_MONTH'),
              OCCUPIED: tr('status.OCCUPIED'),
            }}
          />
          {!o ? (
            <Skeleton className="h-48" />
          ) : o.floors.length === 0 ? (
            <EmptyState
              icon={BedDouble}
              title={t('noRooms')}
              description={t('noRoomsHint')}
              action={
                can('ROOMS_WRITE') && (
                  <Button asChild>
                    <Link href={`${base}/rooms`}>{t('addRooms')}</Link>
                  </Button>
                )
              }
            />
          ) : (
            o.floors.map((f) => (
              <section key={f.floor} aria-label={tr('floorLabel', { floor: f.floor })}>
                <h3 className="mb-2 text-2xs font-semibold tracking-wide text-muted uppercase">
                  {tr('floorLabel', { floor: f.floor })}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {f.rooms.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-[var(--radius-card)] border border-border p-3"
                    >
                      <p className="mb-2 flex items-center justify-between text-sm font-semibold">
                        <span>{tr('room', { number: r.roomNumber })}</span>
                        <span className="text-2xs font-normal text-muted">
                          {tr('seater', { count: r.seaterCapacity })}
                          {r.hasAc && ` · ${tr('ac')}`}
                        </span>
                      </p>
                      <SeatGrid
                        seats={r.seats}
                        pendingSeatId={
                          setStatus.isPending ? setStatus.variables?.seatId : undefined
                        }
                        onSeat={(id) => setSelected(seatIndex.get(id) ?? null)}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
          {o?.roomsTruncated && (
            <Alert
              tone="info"
              action={
                <Link href={`${base}/rooms`} className="font-semibold underline">
                  {t('viewAll')}
                </Link>
              }
            >
              {t('roomsTruncated')}
            </Alert>
          )}
        </CardBody>
      </Card>

      {hostel && hostel.status === 'ACTIVE' && (
        <Card>
          <CardHeader title={t('shareTitle')} description={t('shareHint')} />
          <CardBody className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="num min-w-0 flex-1 truncate rounded-[var(--radius-control)] bg-surface-2 px-3 py-2 text-xs">
              {hostel.shareUrl}
            </code>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(hostel.shareUrl)
                    .then(() => toast.success(tc('copied')))
                }
              >
                <Copy /> {tc('copy')}
              </Button>
              <Button asChild size="sm" variant="soft">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${hostel.name} — ${hostel.shareUrl}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Share2 /> {tc('share')}
                </a>
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      <SeatSheet
        seat={selected?.seat ?? null}
        roomNumber={selected?.room ?? ''}
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
        onSetStatus={(seatId, status, availableFrom) =>
          setStatus.mutate(
            { seatId, body: { status, ...(availableFrom ? { availableFrom } : {}) } },
            { onSuccess: () => toast.success(tr('seat.statusSaved')) },
          )
        }
      />
    </div>
  );
}
