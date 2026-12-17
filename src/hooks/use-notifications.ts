'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { NotificationPage, ReadAllResult } from '@/lib/api/types';

import { useCursorList } from './use-cursor-list';

const key = ['notifications'] as const;
const POLL_MS = 60_000; // Module 12: poll every 60 s while the dashboard is open.

export function useUnreadCount() {
  return useQuery({
    queryKey: [...key, 'unread'],
    queryFn: ({ signal }) =>
      api<NotificationPage>('/me/notifications', { query: { unread: 1, limit: 1 }, signal }),
    select: (page) => page.unreadCount,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useNotificationList(enabled: boolean) {
  return useCursorList<NotificationPage>([...key, 'list'], '/me/notifications', {}, { enabled });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/me/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<ReadAllResult>('/me/notifications/read-all', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
}
