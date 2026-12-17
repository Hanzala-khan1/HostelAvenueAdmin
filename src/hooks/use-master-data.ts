'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { PublicAreaList, PublicCityList, PublicFacilityList } from '@/lib/api/types';

// Public master data (FR-98): small, rarely changing lists — cached for 10 minutes.
const STALE = 10 * 60_000;

export function useCities() {
  return useQuery({
    queryKey: ['master-data', 'cities'],
    queryFn: ({ signal }) => api<PublicCityList>('/public/master-data/cities', { signal }),
    staleTime: STALE,
    select: (r) => r.data,
  });
}

export function useAreas(cityId: string | undefined) {
  return useQuery({
    queryKey: ['master-data', 'areas', cityId],
    queryFn: ({ signal }) =>
      api<PublicAreaList>(`/public/master-data/cities/${cityId}/areas`, { signal }),
    staleTime: STALE,
    enabled: Boolean(cityId),
    select: (r) => r.data,
  });
}

export function useFacilityCatalogue() {
  return useQuery({
    queryKey: ['master-data', 'facilities'],
    queryFn: ({ signal }) => api<PublicFacilityList>('/public/master-data/facilities', { signal }),
    staleTime: STALE,
    select: (r) => r.data,
  });
}

/** Display name of a master-data row in the UI language. */
export function localName(row: { nameEn: string; nameUr: string }, locale: string): string {
  return locale === 'ur' ? row.nameUr || row.nameEn : row.nameEn;
}
