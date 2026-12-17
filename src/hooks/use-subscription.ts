'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { Schema } from '@/lib/api/types';

import { hostelKeys } from './use-hostel';
import { meKey } from './use-session';
import { useCursorList } from './use-cursor-list';

export type SubscriptionView = Schema<'SubscriptionViewDto'>;
export type SubscriptionInvoice = Schema<'SubscriptionInvoiceDto'>;
export type PlansResponse = Schema<'PlansResponseDto'>;
export type Plan = PlansResponse['plans'][number];
export type DiscountPackage = PlansResponse['packages'][number];
export type Quote = Schema<'QuoteDto'>;

const subKey = (hostelId: string) => ['hostel', hostelId, 'subscription'] as const;

/** All subscription routes work while read-only and under SUBSCRIPTION_REQUIRED (FR-71/72/74). */
export function useSubscriptionView(hostelId: string) {
  return useQuery({
    queryKey: [...subKey(hostelId), 'view'],
    queryFn: ({ signal }) => api<SubscriptionView>(`/hostels/${hostelId}/subscription`, { signal }),
  });
}

export function useSubscriptionInvoices(hostelId: string) {
  return useCursorList<Schema<'SubscriptionInvoicePageDto'>>(
    [...subKey(hostelId), 'invoices'],
    `/hostels/${hostelId}/subscription/invoices`,
  );
}

export function usePlans(hostelId: string) {
  return useQuery({
    queryKey: [...subKey(hostelId), 'plans'],
    queryFn: ({ signal }) =>
      api<PlansResponse>(`/hostels/${hostelId}/subscription/plans`, { signal }),
    staleTime: 5 * 60_000,
  });
}

function useRefreshAll(hostelId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: subKey(hostelId) });
    void qc.invalidateQueries({ queryKey: hostelKeys.detail(hostelId) });
    void qc.invalidateQueries({ queryKey: meKey });
  };
}

export function usePlanChange(hostelId: string) {
  const refresh = useRefreshAll(hostelId);
  return useMutation({
    meta: { silent: true },
    mutationFn: (planId: string) =>
      api<SubscriptionView>(`/hostels/${hostelId}/subscription/plan-change`, {
        method: 'POST',
        body: { planId },
      }),
    onSuccess: refresh,
  });
}

export function useQuote(hostelId: string) {
  return useMutation({
    mutationFn: (months: number) =>
      api<Quote>(`/hostels/${hostelId}/subscription/quote`, { method: 'POST', body: { months } }),
  });
}

export function useCreatePackageInvoice(hostelId: string) {
  const refresh = useRefreshAll(hostelId);
  return useMutation({
    mutationFn: (body: Schema<'CreatePackageInvoiceDto'>) =>
      api<SubscriptionInvoice>(`/hostels/${hostelId}/subscription/invoices`, {
        method: 'POST',
        body,
      }),
    onSuccess: refresh,
  });
}
