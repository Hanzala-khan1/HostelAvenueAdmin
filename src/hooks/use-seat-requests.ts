'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type {
  ConfirmAvailabilityResponse,
  ConvertSeatRequest,
  HostelSeatRequest,
  HostelSeatRequestPage,
  Leads,
  LeadsRange,
  QueryOf,
  ResidentResponse,
  SeatRequestStatus,
} from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';
import { hostelKeys } from './use-hostel';
import { roomKeys } from './use-rooms';

type InboxQuery = QueryOf<'/api/v1/hostels/{hostelId}/seat-requests', 'get'>;

export const seatRequestKeys = {
  all: (h: string) => [...hostelKeys.all(h), 'seat-requests'] as const,
  detail: (h: string, id: string) => [...hostelKeys.all(h), 'seat-requests', 'detail', id] as const,
  leads: (h: string, range: LeadsRange) => [...hostelKeys.all(h), 'leads', range] as const,
};

/** FR-101 inbox, newest first. The API marks the listed requests read. */
export function useSeatRequests(hostelId: string, status?: SeatRequestStatus) {
  const query: InboxQuery = status ? { status } : {};
  return useCursorList<HostelSeatRequestPage>(
    seatRequestKeys.all(hostelId),
    `/hostels/${hostelId}/seat-requests`,
    query,
  );
}

export function useSeatRequest(hostelId: string, requestId: string) {
  return useQuery({
    queryKey: seatRequestKeys.detail(hostelId, requestId),
    queryFn: ({ signal }) =>
      api<HostelSeatRequest>(`/hostels/${hostelId}/seat-requests/${requestId}`, { signal }),
  });
}

function useRequestAction<TVars, TResult>(
  hostelId: string,
  fn: (vars: TVars) => Promise<TResult>,
  { seats = false }: { seats?: boolean } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: seatRequestKeys.all(hostelId) });
      if (seats) void qc.invalidateQueries({ queryKey: hostelKeys.all(hostelId) });
    },
  });
}

export function useAcceptSeatRequest(hostelId: string) {
  return useRequestAction(hostelId, (id: string) =>
    api<HostelSeatRequest>(`/hostels/${hostelId}/seat-requests/${id}/accept`, { method: 'POST' }),
  );
}

export function useRejectSeatRequest(hostelId: string) {
  return useRequestAction(hostelId, ({ id, reason }: { id: string; reason?: string }) =>
    api<HostelSeatRequest>(`/hostels/${hostelId}/seat-requests/${id}/reject`, {
      method: 'POST',
      body: { reason },
    }),
  );
}

export function useDeleteSeatRequest(hostelId: string) {
  return useRequestAction(hostelId, (id: string) =>
    api<void>(`/hostels/${hostelId}/seat-requests/${id}`, { method: 'DELETE' }),
  );
}

/** "Add as resident" on an accepted request (the add-resident form without a seat). */
export function useConvertSeatRequest(hostelId: string, requestId: string) {
  return useRequestAction(
    hostelId,
    (body: ConvertSeatRequest) =>
      api<ResidentResponse>(`/hostels/${hostelId}/seat-requests/${requestId}/convert`, {
        method: 'POST',
        body,
      }),
    { seats: true },
  );
}

/** FR-70: counts only, no student identities. */
export function useLeads(hostelId: string, range: LeadsRange) {
  return useQuery({
    queryKey: seatRequestKeys.leads(hostelId, range),
    queryFn: ({ signal }) => api<Leads>(`/hostels/${hostelId}/leads`, { query: { range }, signal }),
  });
}

/** FR-28 "Everything is still correct". */
export function useConfirmAvailability(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<ConfirmAvailabilityResponse>(`/hostels/${hostelId}/availability/confirm`, {
        method: 'POST',
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: roomKeys.overview(hostelId) }),
  });
}
