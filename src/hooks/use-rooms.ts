'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type {
  ApplyRoomRate,
  ApplyRoomRateResult,
  BulkCreateRooms,
  CreateRoom,
  OverviewResponse,
  PutRoomRates,
  RoomList,
  RoomPage,
  RoomRateList,
  RoomRent,
  RoomResponse,
  SeatCostResponse,
  SeatHistory,
  SeatResponse,
  SeatStatusResponse,
  SetSeatStatus,
  UpdateRoom,
  UpdateSeat,
} from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';
import { hostelKeys } from './use-hostel';
import { meKey } from './use-session';

export type SeatStatus = SeatResponse['status'];

export const roomKeys = {
  rooms: (h: string) => [...hostelKeys.all(h), 'rooms'] as const,
  overview: (h: string) => [...hostelKeys.all(h), 'overview'] as const,
  rates: (h: string) => [...hostelKeys.all(h), 'room-rates'] as const,
  history: (h: string, seatId: string) => [...hostelKeys.all(h), 'seat-history', seatId] as const,
  seatCost: (h: string, add: number) => [...hostelKeys.all(h), 'seat-cost', add] as const,
};

const ROOMS_PAGE = 50;

/** Everything a room / seat change can affect on screen. */
function invalidateRoomData(qc: QueryClient, hostelId: string) {
  void qc.invalidateQueries({ queryKey: roomKeys.rooms(hostelId) });
  void qc.invalidateQueries({ queryKey: roomKeys.overview(hostelId) });
  void qc.invalidateQueries({ queryKey: roomKeys.rates(hostelId) });
  void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
  void qc.invalidateQueries({ queryKey: [...hostelKeys.all(hostelId), 'seat-cost'] });
}

// --- Queries -------------------------------------------------------------------------------

export function useOverview(hostelId: string) {
  return useQuery({
    queryKey: roomKeys.overview(hostelId),
    queryFn: ({ signal }) => api<OverviewResponse>(`/hostels/${hostelId}/overview`, { signal }),
  });
}

export function useRooms(hostelId: string) {
  return useCursorList<RoomPage>(
    roomKeys.rooms(hostelId),
    `/hostels/${hostelId}/rooms`,
    {},
    { limit: ROOMS_PAGE },
  );
}

export function useRoomRates(hostelId: string) {
  return useQuery({
    queryKey: roomKeys.rates(hostelId),
    queryFn: ({ signal }) => api<RoomRateList>(`/hostels/${hostelId}/room-rates`, { signal }),
    select: (r) => r.data,
  });
}

export function useSeatHistory(hostelId: string, seatId: string | undefined) {
  return useCursorList<SeatHistory>(
    roomKeys.history(hostelId, seatId ?? ''),
    `/hostels/${hostelId}/seats/${seatId}/history`,
    {},
    { enabled: Boolean(seatId), limit: 10 },
  );
}

/** FR-71 preview: monthly bill impact of adding (or removing, negative) seats. */
export function useSeatCost(hostelId: string, addSeats: number, enabled: boolean) {
  return useQuery({
    queryKey: roomKeys.seatCost(hostelId, addSeats),
    queryFn: ({ signal }) =>
      api<SeatCostResponse>(`/hostels/${hostelId}/subscription/seat-cost`, {
        query: { addSeats },
        signal,
      }),
    enabled: enabled && addSeats !== 0,
    staleTime: 60_000,
  });
}

// --- Rooms -------------------------------------------------------------------------------

export function useCreateRoom(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: CreateRoom) =>
      api<RoomResponse>(`/hostels/${hostelId}/rooms`, { method: 'POST', body }),
    onSuccess: () => {
      invalidateRoomData(qc, hostelId);
      void qc.invalidateQueries({ queryKey: meKey });
    },
  });
}

export function useBulkCreateRooms(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: BulkCreateRooms) =>
      api<RoomList>(`/hostels/${hostelId}/rooms/bulk`, { method: 'POST', body }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}

export function useUpdateRoom(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ roomId, body }: { roomId: string; body: UpdateRoom }) =>
      api<RoomResponse>(`/hostels/${hostelId}/rooms/${roomId}`, { method: 'PATCH', body }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}

export function useDeleteRoom(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roomId: string) =>
      api<void>(`/hostels/${hostelId}/rooms/${roomId}`, { method: 'DELETE' }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}

export function useSetRoomRent(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ roomId, body }: { roomId: string; body: RoomRent }) =>
      api<RoomResponse>(`/hostels/${hostelId}/rooms/${roomId}/seats/rent`, {
        method: 'PATCH',
        body,
      }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}

// --- Seats -------------------------------------------------------------------------------

export function useUpdateSeat(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ seatId, body }: { seatId: string; body: UpdateSeat }) =>
      api<SeatResponse>(`/hostels/${hostelId}/seats/${seatId}`, { method: 'PATCH', body }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}

export function useDeleteSeat(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (seatId: string) =>
      api<void>(`/hostels/${hostelId}/seats/${seatId}`, { method: 'DELETE' }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}

type SeatPatch = { status: SeatStatus; availableFrom: string | null };

function patchSeatInCaches(qc: QueryClient, hostelId: string, seatId: string, patch: SeatPatch) {
  qc.setQueriesData<InfiniteData<RoomPage>>({ queryKey: roomKeys.rooms(hostelId) }, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            data: page.data.map((room) => ({
              ...room,
              seats: room.seats.map((s) => (s.id === seatId ? { ...s, ...patch } : s)),
            })),
          })),
        }
      : data,
  );
  qc.setQueryData<OverviewResponse>(roomKeys.overview(hostelId), (data) =>
    data
      ? {
          ...data,
          floors: data.floors.map((f) => ({
            ...f,
            rooms: f.rooms.map((r) => ({
              ...r,
              seats: r.seats.map((s) => (s.id === seatId ? { ...s, ...patch } : s)),
            })),
          })),
        }
      : data,
  );
}

/**
 * FR-25 quick status: the tile changes colour at once (optimistic) and rolls back on error.
 * The API decides the real status; counts are refreshed from the API afterwards.
 */
export function useSetSeatStatus(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ seatId, body }: { seatId: string; body: SetSeatStatus }) =>
      api<SeatStatusResponse>(`/hostels/${hostelId}/seats/${seatId}/status`, {
        method: 'PUT',
        body,
      }),
    onMutate: async ({ seatId, body }) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: roomKeys.rooms(hostelId) }),
        qc.cancelQueries({ queryKey: roomKeys.overview(hostelId) }),
      ]);
      const rooms = qc.getQueriesData<InfiniteData<RoomPage>>({
        queryKey: roomKeys.rooms(hostelId),
      });
      const overview = qc.getQueryData<OverviewResponse>(roomKeys.overview(hostelId));
      patchSeatInCaches(qc, hostelId, seatId, {
        status: body.status,
        availableFrom: body.availableFrom ?? null,
      });
      return { rooms, overview };
    },
    onError: (_e, _v, ctx) => {
      ctx?.rooms.forEach(([key, data]) => qc.setQueryData(key, data));
      if (ctx?.overview) qc.setQueryData(roomKeys.overview(hostelId), ctx.overview);
    },
    onSuccess: (res) =>
      patchSeatInCaches(qc, hostelId, res.seatId, {
        status: res.status,
        availableFrom: res.availableFrom,
      }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: roomKeys.overview(hostelId) });
      void qc.invalidateQueries({ queryKey: roomKeys.rooms(hostelId) });
    },
  });
}

// --- Rent list (FR-102) --------------------------------------------------------------------

export function usePutRoomRates(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: PutRoomRates) =>
      api<RoomRateList>(`/hostels/${hostelId}/room-rates`, { method: 'PUT', body }),
    onSuccess: (data) => {
      qc.setQueryData(roomKeys.rates(hostelId), data);
      void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
    },
  });
}

export function useApplyRoomRate(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ seaterCapacity, body }: { seaterCapacity: number; body: ApplyRoomRate }) =>
      api<ApplyRoomRateResult>(`/hostels/${hostelId}/room-rates/${seaterCapacity}/apply`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => invalidateRoomData(qc, hostelId),
  });
}
