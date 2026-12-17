'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { env } from '@/config/env';
import { api } from '@/lib/api/client';
import type {
  ChangePassword,
  ForgotPassword,
  Login,
  MeResponse,
  RegisterOwner,
  ResetPassword,
  SessionResponse,
} from '@/lib/api/types';

export const meKey = ['me'] as const;

export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: ({ signal }) => api<MeResponse>('/me', { signal }),
    staleTime: 60_000,
    retry: false,
  });
}

/** After login / register: drop everything from a previous session, then load /me. */
function useStartSession() {
  const qc = useQueryClient();
  return async () => {
    qc.clear();
    return qc.fetchQuery({ queryKey: meKey, queryFn: () => api<MeResponse>('/me') });
  };
}

export function useLogin() {
  const start = useStartSession();
  return useMutation({
    meta: { silent: true },
    mutationFn: async (body: Login) => {
      await api<SessionResponse>('/auth/login', { method: 'POST', body });
      return start();
    },
  });
}

export function useRegisterOwner() {
  const start = useStartSession();
  return useMutation({
    meta: { silent: true },
    mutationFn: async (body: Omit<RegisterOwner, 'termsVersion'>) => {
      await api<SessionResponse>('/auth/register', {
        method: 'POST',
        body: { ...body, termsVersion: env.termsVersion },
      });
      return start();
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }).catch(() => undefined),
    onSettled: () => qc.clear(),
  });
}

export function useForgotPassword() {
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: ForgotPassword) =>
      api<void>('/auth/password/forgot', { method: 'POST', body }),
  });
}

export function useResetPassword() {
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: ResetPassword) =>
      api<void>('/auth/password/reset', { method: 'POST', body }),
  });
}

export function useChangePassword() {
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: ChangePassword) =>
      api<void>('/auth/password/change', { method: 'POST', body }),
  });
}

export function useAcceptTerms() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<void>('/me/accept-terms', { method: 'POST', body: { termsVersion: env.termsVersion } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKey }),
  });
}
