'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type {
  HostelFacilityList,
  HostelResponse,
  PhotoList,
  PhotoResponse,
  PresignUpload,
  PresignUploadResponse,
} from '@/lib/api/types';

import { hostelKeys } from './use-hostel';
import { meKey } from './use-session';

// --- Location (FR-7) & facilities (FR-8) -------------------------------------------------

export function useSetLocation(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { lat: number; lng: number }) =>
      api<HostelResponse>(`/hostels/${hostelId}/location`, { method: 'PUT', body }),
    onSuccess: (data) => {
      qc.setQueryData(hostelKeys.detail(hostelId), data);
      void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
    },
  });
}

const facilitiesKey = (hostelId: string) => [...hostelKeys.all(hostelId), 'facilities'] as const;

export function useHostelFacilities(hostelId: string) {
  return useQuery({
    queryKey: facilitiesKey(hostelId),
    queryFn: ({ signal }) => api<HostelFacilityList>(`/hostels/${hostelId}/facilities`, { signal }),
    select: (r) => r.data,
  });
}

export function useSetFacilities(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (facilityIds: string[]) =>
      api<HostelFacilityList>(`/hostels/${hostelId}/facilities`, {
        method: 'PUT',
        body: { facilityIds },
      }),
    onSuccess: (data) => {
      qc.setQueryData(facilitiesKey(hostelId), data);
      void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
    },
  });
}

// --- Photos (FR-9 hostel, FR-18 room, FR-19 seat) ----------------------------------------

export type PhotoScope =
  { kind: 'hostel' } | { kind: 'room'; roomId: string } | { kind: 'seat'; seatId: string };

function albumPath(hostelId: string, scope: PhotoScope): string {
  if (scope.kind === 'room') return `/hostels/${hostelId}/rooms/${scope.roomId}/photos`;
  if (scope.kind === 'seat') return `/hostels/${hostelId}/seats/${scope.seatId}/photos`;
  return `/hostels/${hostelId}/photos`;
}

function albumKey(hostelId: string, scope: PhotoScope) {
  const id = scope.kind === 'room' ? scope.roomId : scope.kind === 'seat' ? scope.seatId : '';
  return [...hostelKeys.all(hostelId), 'photos', scope.kind, id] as const;
}

export function usePhotos(hostelId: string, scope: PhotoScope) {
  return useQuery({
    queryKey: albumKey(hostelId, scope),
    queryFn: ({ signal }) => api<PhotoList>(albumPath(hostelId, scope), { signal }),
    select: (r) => r.data,
  });
}

/** Browser-side: resize + convert to WebP (max 1600 px, ≈ 400 KB) before upload (FR-9). */
async function compressToWebp(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const { default: imageCompression } = await import('browser-image-compression');
  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 1600,
    maxSizeMB: 0.4,
    fileType: 'image/webp',
    initialQuality: 0.82,
    useWebWorker: true,
  });
  const bitmap = await createImageBitmap(compressed);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return { blob: compressed, ...size };
}

/** PUT the file to the presigned storage URL (direct upload; never through the API). */
async function putToStorage(presign: PresignUploadResponse, blob: Blob): Promise<void> {
  let res: Response;
  try {
    res = await fetch(presign.uploadUrl, {
      method: presign.method,
      headers: presign.headers as Record<string, string>,
      body: blob,
    });
  } catch {
    throw new ApiError({ status: 0, code: 'CLIENT_NETWORK', message: 'Upload failed' });
  }
  if (!res.ok) {
    throw new ApiError({ status: res.status, code: 'UNKNOWN_ERROR', message: 'Upload failed' });
  }
}

export function useUploadPhoto(hostelId: string, scope: PhotoScope) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const { blob, width, height } = await compressToWebp(file);
      const presignBody: PresignUpload = {
        kind:
          scope.kind === 'room'
            ? 'ROOM_PHOTO'
            : scope.kind === 'seat'
              ? 'SEAT_PHOTO'
              : 'HOSTEL_PHOTO',
        contentType: 'image/webp',
        size: blob.size,
        ...(scope.kind === 'room' ? { roomId: scope.roomId } : {}),
        ...(scope.kind === 'seat' ? { seatId: scope.seatId } : {}),
      };
      const presign = await api<PresignUploadResponse>(`/hostels/${hostelId}/uploads/presign`, {
        method: 'POST',
        body: presignBody,
      });
      await putToStorage(presign, blob);
      return api<PhotoResponse>(albumPath(hostelId, scope), {
        method: 'POST',
        body: { storageKey: presign.storageKey, width, height },
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: albumKey(hostelId, scope) });
      void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
    },
  });
}

export function useReorderPhotos(hostelId: string, scope: PhotoScope) {
  const qc = useQueryClient();
  const key = albumKey(hostelId, scope);
  return useMutation({
    mutationFn: (ids: string[]) =>
      api<PhotoList>(`${albumPath(hostelId, scope)}/order`, { method: 'PATCH', body: { ids } }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<PhotoList>(key);
      if (previous) {
        const byId = new Map(previous.data.map((p) => [p.id, p]));
        const data = ids.flatMap((id, i) => {
          const p = byId.get(id);
          return p ? [{ ...p, isCover: i === 0 }] : [];
        });
        qc.setQueryData<PhotoList>(key, { data });
      }
      return { previous };
    },
    onError: (_e, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export function useDeletePhoto(hostelId: string, scope: PhotoScope) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (photoId: string) =>
      api<void>(`${albumPath(hostelId, scope)}/${photoId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: albumKey(hostelId, scope) });
      void qc.invalidateQueries({ queryKey: hostelKeys.onboarding(hostelId) });
      void qc.invalidateQueries({ queryKey: meKey });
    },
  });
}
