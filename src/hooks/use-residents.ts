'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { Schema } from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';

export type ResidentListItem = Schema<'ResidentPageDto'>['data'][number];
export type Resident = Schema<'ResidentResponseDto'>;
export type ResidentStatus = Resident['status'];
export type ResidentListQuery = {
  q?: string;
  status?: 'CURRENT' | 'NOTICE' | 'PAST';
  hasDues?: 'true' | 'false';
  roomId?: string;
};
export type PaymentMethod = Schema<'RecordPaymentDto'>['method'];
export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'CASH',
  'EASYPAISA',
  'JAZZCASH',
  'BANK_TRANSFER',
];

export const residentKeys = {
  all: (hostelId: string) => ['hostel', hostelId, 'residents'] as const,
  list: (hostelId: string) => ['hostel', hostelId, 'residents', 'list'] as const,
  detail: (hostelId: string, stayId: string) =>
    ['hostel', hostelId, 'residents', 'detail', stayId] as const,
  ledger: (hostelId: string, stayId: string) =>
    ['hostel', hostelId, 'residents', 'ledger', stayId] as const,
  summary: (hostelId: string, stayId: string, date: string) =>
    ['hostel', hostelId, 'residents', 'checkout-summary', stayId, date] as const,
  rooms: (hostelId: string) => ['hostel', hostelId, 'rooms', 'picker'] as const,
};

/**
 * Most resident / billing writes change seats, occupancy, invoices and dues at once (the API
 * recomputes them). Refresh everything of this hostel; queries refetch only when shown.
 */
export function useInvalidateHostel(hostelId: string) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['hostel', hostelId] });
}

export function useResidentList(hostelId: string, query: ResidentListQuery) {
  return useCursorList<Schema<'ResidentPageDto'>>(
    residentKeys.list(hostelId),
    `/hostels/${hostelId}/residents`,
    query,
  );
}

export function useResident(hostelId: string, stayId: string) {
  return useQuery({
    queryKey: residentKeys.detail(hostelId, stayId),
    queryFn: ({ signal }) => api<Resident>(`/hostels/${hostelId}/residents/${stayId}`, { signal }),
  });
}

export function useLedger(hostelId: string, stayId: string, enabled = true) {
  return useQuery({
    queryKey: residentKeys.ledger(hostelId, stayId),
    queryFn: ({ signal }) =>
      api<Schema<'LedgerResponseDto'>>(`/hostels/${hostelId}/residents/${stayId}/ledger`, {
        signal,
      }),
    enabled,
  });
}

/** Rooms with their seats for the seat picker (add resident, transfer). */
export function useRoomsForPicker(hostelId: string) {
  return useCursorList<Schema<'RoomPageDto'>>(
    residentKeys.rooms(hostelId),
    `/hostels/${hostelId}/rooms`,
    {},
    {
      limit: 50,
    },
  );
}

export function lookupCnic(hostelId: string, cnic: string) {
  return api<Schema<'CnicLookupResponseDto'>>(`/hostels/${hostelId}/residents/lookup`, {
    query: { cnic },
  });
}

export function useCreateResident(hostelId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: Schema<'CreateResidentDto'>) =>
      api<Resident>(`/hostels/${hostelId}/residents`, { method: 'POST', body }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateResident(hostelId: string, stayId: string) {
  const qc = useQueryClient();
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: Schema<'UpdateResidentDto'>) =>
      api<Resident>(`/hostels/${hostelId}/residents/${stayId}`, { method: 'PATCH', body }),
    onSuccess: (data) => {
      qc.setQueryData(residentKeys.detail(hostelId, stayId), data);
      void invalidate();
    },
  });
}

function useResidentWrite<TBody>(
  hostelId: string,
  stayId: string,
  run: (body: TBody) => Promise<Resident>,
) {
  const qc = useQueryClient();
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    mutationFn: run,
    onSuccess: (data) => {
      qc.setQueryData(residentKeys.detail(hostelId, stayId), data);
      void invalidate();
    },
  });
}

export function useAddNotice(hostelId: string, stayId: string) {
  return useResidentWrite(hostelId, stayId, (body: Schema<'AddNoticeDto'>) =>
    api<Resident>(`/hostels/${hostelId}/residents/${stayId}/notice`, { method: 'POST', body }),
  );
}

export function useWithdrawNotice(hostelId: string, stayId: string) {
  return useResidentWrite(hostelId, stayId, () =>
    api<Resident>(`/hostels/${hostelId}/residents/${stayId}/notice`, { method: 'DELETE' }),
  );
}

export function useTransfer(hostelId: string, stayId: string) {
  return useResidentWrite(hostelId, stayId, (body: Schema<'TransferResidentDto'>) =>
    api<Resident>(`/hostels/${hostelId}/residents/${stayId}/transfer`, { method: 'POST', body }),
  );
}

export function useCheckoutSummary(hostelId: string, stayId: string, checkoutDate: string) {
  return useQuery({
    queryKey: residentKeys.summary(hostelId, stayId, checkoutDate),
    queryFn: ({ signal }) =>
      api<Schema<'CheckoutSummaryDto'>>(
        `/hostels/${hostelId}/residents/${stayId}/checkout-summary`,
        {
          query: { checkoutDate },
          signal,
        },
      ),
    enabled: Boolean(checkoutDate),
  });
}

export function useCheckout(hostelId: string, stayId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: Schema<'CheckoutDto'>) =>
      api<Schema<'CheckoutResponseDto'>>(`/hostels/${hostelId}/residents/${stayId}/checkout`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => invalidate(),
  });
}

/** FR-30: presign (private bucket) → PUT the file to storage → attach to the stay. */
export function useUploadCnicDoc(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ stayId, file }: { stayId: string; file: File }) => {
      const presign = await api<Schema<'PresignUploadResponseDto'>>(
        `/hostels/${hostelId}/uploads/presign`,
        {
          method: 'POST',
          body: { kind: 'CNIC_DOC', contentType: file.type, size: file.size },
        },
      );
      // Direct upload to object storage (not the API): large files never pass through NestJS.
      const res = await fetch(presign.uploadUrl, {
        method: presign.method,
        headers: presign.headers as Record<string, string>,
        body: file,
      });
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      return api<Resident>(`/hostels/${hostelId}/residents/${stayId}/cnic-doc`, {
        method: 'PUT',
        body: { storageKey: presign.storageKey },
      });
    },
    onSuccess: (data, { stayId }) => qc.setQueryData(residentKeys.detail(hostelId, stayId), data),
  });
}

export function useCnicDocUrl(hostelId: string, stayId: string) {
  return useMutation({
    mutationFn: () =>
      api<Schema<'CnicDocViewUrlDto'>>(
        `/hostels/${hostelId}/residents/${stayId}/cnic-doc/view-url`,
        {
          method: 'POST',
        },
      ),
  });
}

export function useFullCnic(hostelId: string, stayId: string) {
  return useMutation({
    mutationFn: () => api<Schema<'FullCnicDto'>>(`/hostels/${hostelId}/residents/${stayId}/cnic`),
  });
}
