'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { api } from '@/lib/api/client';
import type {
  CreateHostel,
  HostelResponse,
  MyHostel,
  OnboardingResponse,
  Permission,
  SubscriptionSummary,
  SupportSession,
  UpdateHostel,
} from '@/lib/api/types';

import { meKey } from './use-session';

export const hostelKeys = {
  all: (hostelId: string) => ['hostel', hostelId] as const,
  detail: (hostelId: string) => ['hostel', hostelId, 'detail'] as const,
  onboarding: (hostelId: string) => ['hostel', hostelId, 'onboarding'] as const,
};

export function useHostelDetail(hostelId: string) {
  return useQuery({
    queryKey: hostelKeys.detail(hostelId),
    queryFn: ({ signal }) => api<HostelResponse>(`/hostels/${hostelId}`, { signal }),
  });
}

export function useOnboarding(hostelId: string) {
  return useQuery({
    queryKey: hostelKeys.onboarding(hostelId),
    queryFn: ({ signal }) => api<OnboardingResponse>(`/hostels/${hostelId}/onboarding`, { signal }),
  });
}

export function useCreateHostel() {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: CreateHostel) => api<HostelResponse>('/hostels', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKey }),
  });
}

export function useUpdateHostel(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: UpdateHostel) =>
      api<HostelResponse>(`/hostels/${hostelId}`, { method: 'PATCH', body }),
    onSuccess: (data) => {
      qc.setQueryData(hostelKeys.detail(hostelId), data);
      void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
      void qc.invalidateQueries({ queryKey: meKey });
    },
  });
}

export function useSubmitHostel(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<HostelResponse>(`/hostels/${hostelId}/submit`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: hostelKeys.all(hostelId) });
      void qc.invalidateQueries({ queryKey: meKey });
    },
  });
}

export function useStartSupport() {
  return useMutation({
    mutationFn: (hostelId: string) =>
      api<SupportSession>(`/admin/hostels/${hostelId}/support-session`, { method: 'POST' }),
  });
}

export function useEndSupport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/admin/support-session', { method: 'DELETE' }),
    onSuccess: () => qc.removeQueries({ queryKey: ['hostel'] }),
  });
}

// --- Hostel context (UI only: what to show / hide; the API enforces) ---------------------

export type HostelContextValue = {
  hostelId: string;
  /** From /me (owner / staff); null for an admin in support mode. */
  summary: MyHostel | null;
  hostel: HostelResponse | undefined;
  name: string;
  /** Owner of this hostel, or a Super Admin in support mode (owner-only screens). */
  isOwner: boolean;
  supportMode: boolean;
  subscription: SubscriptionSummary | undefined;
  readOnly: boolean;
  can: (permission: Permission) => boolean;
};

export const HostelContext = createContext<HostelContextValue | null>(null);

export function useHostel(): HostelContextValue {
  const ctx = useContext(HostelContext);
  if (!ctx) throw new Error('useHostel() must be used inside the hostel layout');
  return ctx;
}

/**
 * For write buttons: `disabled` when read-only or the permission is missing, with the reason
 * as a translation key of `common` for a title / tooltip.
 */
export function useWriteAccess(permission?: Permission): {
  disabled: boolean;
  reason?: 'readOnlyDisabled' | 'noPermission';
} {
  const { readOnly, can, supportMode } = useHostel();
  if (permission && !can(permission)) return { disabled: true, reason: 'noPermission' };
  if (readOnly && !supportMode) return { disabled: true, reason: 'readOnlyDisabled' };
  return { disabled: false };
}
