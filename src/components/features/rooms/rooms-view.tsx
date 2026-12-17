'use client';

import { BedDouble, Layers, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import { PhotoManager } from '@/components/features/hostel/photo-manager';
import { ErrorState } from '@/components/layout/states';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { LoadMore } from '@/components/ui/load-more';
import { PageHeader } from '@/components/ui/page-header';
import { SeatLegend } from '@/components/ui/seat-tile';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toaster';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import {
  useDeleteRoom,
  useDeleteSeat,
  useRooms,
  useSeatCost,
  useSetSeatStatus,
} from '@/hooks/use-rooms';
import { usePathname, useRouter } from '@/i18n/navigation';
import type { RoomResponse } from '@/lib/api/types';
import { formatMoney } from '@/lib/format';

import { BulkRoomsDialog } from './bulk-rooms-dialog';
import { RentList } from './rent-list';
import { RoomCard, type RoomAction } from './room-card';
import { RoomFormDialog } from './room-form-dialog';
import { RoomRentDialog } from './room-rent-dialog';
import { SeatEditDialog } from './seat-edit-dialog';
import { SeatSheet } from './seat-sheet';

type Dialog =
  | { kind: 'create' }
  | { kind: 'bulk' }
  | { kind: 'edit' | 'rent' | 'photos' | 'delete'; room: RoomResponse }
  | { kind: 'seat-edit' | 'seat-delete'; room: RoomResponse; seatId: string }
  | null;

/** The saving of removing seats, for the confirm text (FR-71); from the API, no maths here. */
function useRemovalSaving(seats: number, open: boolean) {
  const { hostelId, can } = useHostel();
  const cost = useSeatCost(hostelId, -seats, open && can('ROOMS_WRITE'));
  return cost.data && cost.data.monthlyChange !== 0
    ? formatMoney(Math.abs(cost.data.monthlyChange))
    : null;
}

/** Rooms & seats (FR-15..FR-25, FR-102): floors → room cards → seat tiles; rent list tab. */
export function RoomsView() {
  const t = useTranslations('rooms');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  const write = useWriteAccess('ROOMS_WRITE');
  const rooms = useRooms(hostelId);
  const setStatus = useSetSeatStatus(hostelId);
  const deleteRoom = useDeleteRoom(hostelId);
  const deleteSeat = useDeleteSeat(hostelId);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [seatSel, setSeatSel] = useState<{ roomId: string; seatId: string } | null>(null);
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab = search.get('tab') === 'rates' ? 'rates' : 'rooms';

  const floors = useMemo(() => {
    const map = new Map<string, RoomResponse[]>();
    for (const r of rooms.rows) map.set(r.floor, [...(map.get(r.floor) ?? []), r]);
    return [...map.entries()];
  }, [rooms.rows]);

  const roomOf = (id: string) => rooms.rows.find((r) => r.id === id);
  const selRoom = seatSel ? roomOf(seatSel.roomId) : undefined;
  const selSeat = selRoom?.seats.find((s) => s.id === seatSel?.seatId);

  const deleteRoomSeats = dialog?.kind === 'delete' ? dialog.room.seats.length : 0;
  const roomSaving = useRemovalSaving(deleteRoomSeats, dialog?.kind === 'delete');
  const seatSaving = useRemovalSaving(1, dialog?.kind === 'seat-delete');
  const dialogSeat =
    dialog && 'seatId' in dialog
      ? (dialog.room.seats.find((s) => s.id === dialog.seatId) ?? null)
      : null;

  function onAction(room: RoomResponse, action: RoomAction) {
    setDialog({ kind: action, room });
  }

  const actions = (
    <>
      <Button
        variant="secondary"
        disabled={write.disabled}
        title={write.reason ? tc(write.reason) : undefined}
        onClick={() => setDialog({ kind: 'bulk' })}
      >
        <Layers /> {t('addMany')}
      </Button>
      <Button
        disabled={write.disabled}
        title={write.reason ? tc(write.reason) : undefined}
        onClick={() => setDialog({ kind: 'create' })}
      >
        <Plus /> {t('addRoom')}
      </Button>
    </>
  );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={tab === 'rooms' ? actions : undefined}
      />
      <Tabs
        value={tab}
        onValueChange={(v) =>
          router.replace(v === 'rates' ? `${pathname}?tab=rates` : pathname, { scroll: false })
        }
      >
        <TabsList>
          <TabsTrigger value="rooms">{t('tabs.rooms')}</TabsTrigger>
          <TabsTrigger value="rates">{t('tabs.rates')}</TabsTrigger>
        </TabsList>

        <TabsContent value="rooms" className="flex flex-col gap-6">
          <SeatLegend
            labels={{
              AVAILABLE: t('status.AVAILABLE'),
              NEXT_MONTH: t('status.NEXT_MONTH'),
              OCCUPIED: t('status.OCCUPIED'),
            }}
          />
          {rooms.isPending ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-44" />
              ))}
            </div>
          ) : rooms.isError ? (
            <ErrorState error={rooms.error} onRetry={() => void rooms.refetch()} />
          ) : floors.length === 0 ? (
            <EmptyState
              icon={BedDouble}
              title={t('empty')}
              description={t('emptyHint')}
              action={
                !write.disabled && (
                  <div className="flex flex-wrap justify-center gap-2">{actions}</div>
                )
              }
            />
          ) : (
            floors.map(([floor, list]) => (
              <section key={floor} aria-labelledby={`floor-${floor}`}>
                <h2 id={`floor-${floor}`} className="mb-3 text-sm font-semibold text-muted">
                  {t('floorLabel', { floor })}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      canWrite={!write.disabled}
                      pendingSeatId={setStatus.isPending ? setStatus.variables?.seatId : undefined}
                      onSeat={(seatId) => setSeatSel({ roomId: room.id, seatId })}
                      onAction={(a) => onAction(room, a)}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
          <div className="flex justify-center">
            <LoadMore
              hasNextPage={rooms.hasNextPage}
              isFetchingNextPage={rooms.isFetchingNextPage}
              fetchNextPage={rooms.fetchNextPage}
              label={tc('loadMore')}
            />
          </div>
        </TabsContent>

        <TabsContent value="rates">
          <RentList />
        </TabsContent>
      </Tabs>

      <RoomFormDialog
        open={dialog?.kind === 'create' || dialog?.kind === 'edit'}
        onOpenChange={(o) => !o && setDialog(null)}
        room={dialog?.kind === 'edit' ? dialog.room : undefined}
        defaultFloor={floors.at(-1)?.[0]}
      />
      <BulkRoomsDialog open={dialog?.kind === 'bulk'} onOpenChange={(o) => !o && setDialog(null)} />
      <RoomRentDialog
        room={dialog?.kind === 'rent' ? dialog.room : null}
        open={dialog?.kind === 'rent'}
        onOpenChange={(o) => !o && setDialog(null)}
      />
      <SeatEditDialog
        seat={dialog?.kind === 'seat-edit' ? dialogSeat : null}
        roomNumber={dialog && 'room' in dialog ? dialog.room.roomNumber : ''}
        open={dialog?.kind === 'seat-edit'}
        onOpenChange={(o) => !o && setDialog(null)}
      />

      <Sheet open={dialog?.kind === 'photos'} onOpenChange={(o) => !o && setDialog(null)}>
        {dialog?.kind === 'photos' && (
          <SheetContent
            title={t('photosTitle', { number: dialog.room.roomNumber })}
            description={t('photosHint')}
            closeLabel={tc('close')}
          >
            <div className="p-5">
              <PhotoManager
                hostelId={hostelId}
                scope={{ kind: 'room', roomId: dialog.room.id }}
                canWrite={!write.disabled}
                disabledReason={write.reason ? tc(write.reason) : undefined}
                compact
              />
            </div>
          </SheetContent>
        )}
      </Sheet>

      <ConfirmDialog
        open={dialog?.kind === 'delete'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={
          dialog?.kind === 'delete' ? t('deleteRoom.title', { number: dialog.room.roomNumber }) : ''
        }
        description={
          dialog?.kind === 'delete'
            ? `${t('deleteRoom.body', { number: dialog.room.roomNumber, seats: deleteRoomSeats })}${
                roomSaving
                  ? ` ${t('deleteRoom.bill', { seats: deleteRoomSeats, change: roomSaving })}`
                  : ''
              }`
            : ''
        }
        confirmLabel={t('deleteRoom.confirm')}
        cancelLabel={tc('cancel')}
        onConfirm={() =>
          deleteRoom.mutateAsync((dialog as { room: RoomResponse }).room.id).then(() => {
            toast.success(t('deleteRoom.done'));
          })
        }
      />

      <ConfirmDialog
        open={dialog?.kind === 'seat-delete'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialogSeat ? t('deleteSeat.title', { label: dialogSeat.label }) : ''}
        description={
          dialog?.kind === 'seat-delete' && dialogSeat
            ? `${t('deleteSeat.body', {
                label: dialogSeat.label,
                number: dialog.room.roomNumber,
                count: dialog.room.seaterCapacity - 1,
              })}${seatSaving ? ` ${t('deleteSeat.bill', { change: seatSaving })}` : ''}`
            : ''
        }
        confirmLabel={t('deleteSeat.confirm')}
        cancelLabel={tc('cancel')}
        onConfirm={() =>
          deleteSeat.mutateAsync(dialogSeat!.id).then(() => {
            toast.success(t('deleteSeat.done'));
          })
        }
      />

      <SeatSheet
        seat={selSeat ?? null}
        roomNumber={selRoom?.roomNumber ?? ''}
        open={selSeat !== undefined}
        onOpenChange={(o) => !o && setSeatSel(null)}
        onSetStatus={(seatId, status, availableFrom) =>
          setStatus.mutate(
            { seatId, body: { status, ...(availableFrom ? { availableFrom } : {}) } },
            { onSuccess: () => toast.success(t('seat.statusSaved')) },
          )
        }
        onEdit={() => {
          if (selRoom && selSeat)
            setDialog({ kind: 'seat-edit', room: selRoom, seatId: selSeat.id });
          setSeatSel(null);
        }}
        onDelete={
          selRoom && selRoom.seats.length > 1
            ? () => {
                if (selRoom && selSeat)
                  setDialog({ kind: 'seat-delete', room: selRoom, seatId: selSeat.id });
                setSeatSel(null);
              }
            : undefined
        }
      />
    </>
  );
}
