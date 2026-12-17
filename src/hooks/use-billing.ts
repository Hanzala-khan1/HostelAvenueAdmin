'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { Schema } from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';
import { useInvalidateHostel } from './use-residents';

export type Invoice = Schema<'InvoiceResponseDto'>;
export type InvoiceStatus = Invoice['status'];
export type InvoiceListQuery = { periodMonth?: string; status?: InvoiceStatus; stayId?: string };
export type Receipt = Schema<'ReceiptResponseDto'>;
export type PaymentResult = Schema<'PaymentResultDto'>;

export const billingKeys = {
  invoices: (hostelId: string) => ['hostel', hostelId, 'billing', 'invoices'] as const,
  invoice: (hostelId: string, id: string) =>
    ['hostel', hostelId, 'billing', 'invoice', id] as const,
  dues: (hostelId: string) => ['hostel', hostelId, 'billing', 'dues'] as const,
  deposits: (hostelId: string) => ['hostel', hostelId, 'billing', 'deposits'] as const,
  receipt: (hostelId: string, paymentId: string) =>
    ['hostel', hostelId, 'billing', 'receipt', paymentId] as const,
};

export function useInvoiceList(hostelId: string, query: InvoiceListQuery) {
  return useCursorList<Schema<'InvoicePageDto'>>(
    billingKeys.invoices(hostelId),
    `/hostels/${hostelId}/invoices`,
    query,
  );
}

export function useInvoice(hostelId: string, invoiceId: string | null) {
  return useQuery({
    queryKey: billingKeys.invoice(hostelId, invoiceId ?? ''),
    queryFn: ({ signal }) => api<Invoice>(`/hostels/${hostelId}/invoices/${invoiceId}`, { signal }),
    enabled: Boolean(invoiceId),
  });
}

export function useCreateInvoice(hostelId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: Schema<'CreateInvoiceDto'>) =>
      api<Invoice>(`/hostels/${hostelId}/invoices`, { method: 'POST', body }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateInvoice(hostelId: string, invoiceId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: Schema<'UpdateInvoiceDto'>) =>
      api<Invoice>(`/hostels/${hostelId}/invoices/${invoiceId}`, { method: 'PATCH', body }),
    onSuccess: () => invalidate(),
  });
}

export function useVoidInvoice(hostelId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    mutationFn: (invoiceId: string) =>
      api<Invoice>(`/hostels/${hostelId}/invoices/${invoiceId}/void`, { method: 'POST' }),
    onSuccess: () => invalidate(),
  });
}

/** FR-40: pay one invoice, or (target `resident`) the stay's oldest open months first. */
export function useRecordPayment(hostelId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: ({
      target,
      id,
      body,
    }: {
      target: 'invoice' | 'resident';
      id: string;
      body: Schema<'RecordPaymentDto'>;
    }) =>
      api<PaymentResult>(
        target === 'invoice'
          ? `/hostels/${hostelId}/invoices/${id}/payments`
          : `/hostels/${hostelId}/residents/${id}/payments`,
        { method: 'POST', body },
      ),
    onSuccess: () => invalidate(),
  });
}

export function useVoidPayment(hostelId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: string; reason: string }) =>
      api<PaymentResult>(`/hostels/${hostelId}/payments/${paymentId}/void`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: () => invalidate(),
  });
}

export function useReceipt(hostelId: string, paymentId: string) {
  return useQuery({
    queryKey: billingKeys.receipt(hostelId, paymentId),
    queryFn: ({ signal }) =>
      api<Receipt>(`/hostels/${hostelId}/payments/${paymentId}/receipt`, { signal }),
  });
}

export function useDues(hostelId: string) {
  return useCursorList<Schema<'DuesResponseDto'>>(
    billingKeys.dues(hostelId),
    `/hostels/${hostelId}/dues`,
  );
}

export function useDueReminders(hostelId: string) {
  return useMutation({
    mutationFn: (stayIds: string[]) =>
      api<Schema<'DuesRemindersResponseDto'>>(`/hostels/${hostelId}/reminders/dues`, {
        method: 'POST',
        body: { stayIds },
      }),
  });
}

export function useDeposits(hostelId: string) {
  return useCursorList<Schema<'DepositsHeldDto'>>(
    billingKeys.deposits(hostelId),
    `/hostels/${hostelId}/deposits`,
  );
}

export function useDepositEntry(hostelId: string) {
  const invalidate = useInvalidateHostel(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ stayId, body }: { stayId: string; body: Schema<'DepositEntryDto'> }) =>
      api<Schema<'DepositEntryResponseDto'>>(`/hostels/${hostelId}/residents/${stayId}/deposit`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => invalidate(),
  });
}
