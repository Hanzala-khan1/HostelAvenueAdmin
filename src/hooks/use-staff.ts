'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { Schema } from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';

export type StaffMember = Schema<'StaffResponseDto'>;
export type CreateStaffInput = Schema<'CreateStaffDto'>;
export type UpdateStaffInput = Schema<'UpdateStaffDto'>;
export type StaffCreated = Schema<'StaffCreatedDto'>;
export type StaffPasswordReset = Schema<'StaffPasswordResetDto'>;

const staffKey = (hostelId: string) => ['hostel', hostelId, 'staff'] as const;

/** FR-3: owner-only staff list (cursor). */
export function useStaffList(hostelId: string) {
  return useCursorList<Schema<'StaffPageDto'>>(staffKey(hostelId), `/hostels/${hostelId}/staff`);
}

export function useCreateStaff(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: CreateStaffInput) =>
      api<StaffCreated>(`/hostels/${hostelId}/staff`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: staffKey(hostelId) }),
  });
}

export function useUpdateStaff(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateStaffInput }) =>
      api<StaffMember>(`/hostels/${hostelId}/staff/${id}`, { method: 'PATCH', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: staffKey(hostelId) }),
  });
}

export function useRemoveStaff(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/hostels/${hostelId}/staff/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: staffKey(hostelId) }),
  });
}

export function useResetStaffPassword(hostelId: string) {
  return useMutation({
    mutationFn: (id: string) =>
      api<StaffPasswordReset>(`/hostels/${hostelId}/staff/${id}/reset-password`, {
        method: 'POST',
      }),
  });
}
