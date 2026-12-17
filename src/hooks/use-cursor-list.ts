'use client';

import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import { useMemo } from 'react';

import { api, type Query } from '@/lib/api/client';
import type { CursorPage } from '@/lib/api/types';

/**
 * Cursor-paginated list (`?cursor=&limit=` → `{ data, nextCursor }`) with "Load more".
 * `P` is the page type from the spec, e.g. `useCursorList<ResidentPage>(…)`.
 */
export function useCursorList<P extends CursorPage<unknown>>(
  key: QueryKey,
  path: string,
  query: Query = {},
  options: { enabled?: boolean; limit?: number } = {},
) {
  const { enabled = true, limit = 20 } = options;
  const q = useInfiniteQuery({
    queryKey: [...key, query],
    queryFn: ({ pageParam, signal }) =>
      api<P>(path, { query: { ...query, cursor: pageParam, limit }, signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  });
  const rows = useMemo(() => (q.data?.pages.flatMap((p) => p.data) ?? []) as P['data'], [q.data]);
  return { ...q, rows };
}
