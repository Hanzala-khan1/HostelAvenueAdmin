'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import { usePathname, useRouter } from '@/i18n/navigation';

/** Filters / tabs live in the URL (shareable, survive reload). Empty values are removed. */
export function useUrlState() {
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const get = useCallback((key: string, fallback = '') => search.get(key) ?? fallback, [search]);

  const set = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(search.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [search, pathname, router],
  );

  return { get, set };
}
