'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { QueryOf, Schema } from '@/lib/api/types';

export type OccupancyReport = Schema<'OccupancyReportDto'>;
export type IncomeReport = Schema<'IncomeReportDto'>;
export type ReportKind = 'occupancy' | 'income';
type IncomeQuery = QueryOf<'/api/v1/hostels/{hostelId}/reports/income', 'get'>;
export type ReportLang = NonNullable<IncomeQuery['lang']>;
export type IncomeRange = { from?: string; to?: string };

const reportKey = (hostelId: string) => ['hostel', hostelId, 'reports'] as const;

/** FR-52 */
export function useOccupancyReport(hostelId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...reportKey(hostelId), 'occupancy'],
    queryFn: ({ signal }) =>
      api<OccupancyReport>(`/hostels/${hostelId}/reports/occupancy`, { signal }),
  });
}

/** FR-53 — `from` / `to` are `YYYY-MM` months (API decides the default range). */
export function useIncomeReport(hostelId: string, range: IncomeRange, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...reportKey(hostelId), 'income', range],
    queryFn: ({ signal }) =>
      api<IncomeReport>(`/hostels/${hostelId}/reports/income`, { query: range, signal }),
  });
}

/** FR-55 — the API builds the xlsx (`format=xlsx`). */
export function useDownloadReport(hostelId: string) {
  return useMutation({
    mutationFn: ({
      kind,
      range,
      lang,
    }: {
      kind: ReportKind;
      range?: IncomeRange;
      lang: ReportLang;
    }) =>
      api<Blob>(`/hostels/${hostelId}/reports/${kind}`, {
        query: { ...(kind === 'income' ? range : {}), format: 'xlsx', lang },
        blob: true,
      }),
  });
}
