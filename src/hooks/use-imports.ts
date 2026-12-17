'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { Schema } from '@/lib/api/types';

export type ImportJob = Schema<'ImportJobDto'>;
export type ImportType = ImportJob['type'];
export type ImportCommitResult = Schema<'ImportCommitResultDto'>;
type PresignResponse = Schema<'PresignUploadResponseDto'>;

const jobKey = (hostelId: string, jobId: string) => ['hostel', hostelId, 'imports', jobId] as const;

/** FR-49: download the xlsx template for a type. */
export function useDownloadTemplate() {
  return useMutation({
    mutationFn: (type: ImportType) => api<Blob>(`/imports/templates/${type}`, { blob: true }),
  });
}

/**
 * Direct-to-storage upload with the presigned PUT (TECH_STACK §4). Goes to the storage URL from
 * the API, not to the API itself, so it uses fetch without cookies.
 */
async function putFile(presign: PresignResponse, file: File): Promise<void> {
  let res: Response;
  try {
    res = await fetch(presign.uploadUrl, {
      method: presign.method,
      headers: presign.headers as Record<string, string>,
      body: file,
    });
  } catch {
    throw new ApiError({ status: 0, code: 'CLIENT_NETWORK', message: 'Upload failed' });
  }
  if (!res.ok)
    throw new ApiError({ status: res.status, code: 'UNKNOWN_ERROR', message: 'Upload failed' });
}

/** presign → PUT file → POST /imports (server parses and returns the preview job). */
export function useStartImport(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: async ({ type, file }: { type: ImportType; file: File }) => {
      const presign = await api<PresignResponse>(`/hostels/${hostelId}/imports/presign`, {
        method: 'POST',
        body: { contentType: file.type || contentTypeOf(file.name), size: file.size },
      });
      await putFile(presign, file);
      return api<ImportJob>(`/hostels/${hostelId}/imports`, {
        method: 'POST',
        body: { type, storageKey: presign.storageKey, originalFilename: file.name },
      });
    },
    onSuccess: (job) => qc.setQueryData(jobKey(hostelId, job.id), job),
  });
}

function contentTypeOf(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'csv') return 'text/csv';
  if (ext === 'xls') return 'application/vnd.ms-excel';
  return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
}

/** The job (preview / committed). Parsing runs inline today; if it moves to a worker, poll here. */
export function useImportJob(hostelId: string, jobId: string | null) {
  return useQuery({
    queryKey: jobKey(hostelId, jobId ?? 'none'),
    queryFn: ({ signal }) => api<ImportJob>(`/hostels/${hostelId}/imports/${jobId}`, { signal }),
    enabled: Boolean(jobId),
    staleTime: Infinity,
  });
}

export function useCommitImport(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ jobId, consentConfirmed }: { jobId: string; consentConfirmed?: boolean }) =>
      api<ImportCommitResult>(`/hostels/${hostelId}/imports/${jobId}/commit`, {
        method: 'POST',
        body: { consentConfirmed },
      }),
    onSuccess: () => {
      // New rooms / residents: everything of this hostel may have changed.
      void qc.invalidateQueries({ queryKey: ['hostel', hostelId] });
    },
    onError: (error, { jobId }) => {
      // IMPORT_STALE: the API refreshed the preview — reload the job.
      if (error.code === 'IMPORT_STALE')
        void qc.invalidateQueries({ queryKey: jobKey(hostelId, jobId) });
    },
  });
}

export function useCancelImport(hostelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) =>
      api<ImportJob>(`/hostels/${hostelId}/imports/${jobId}/cancel`, { method: 'POST' }),
    onSuccess: (job) => qc.setQueryData(jobKey(hostelId, job.id), job),
  });
}
