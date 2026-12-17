'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { ApiError } from '@/lib/api/errors';

/** Maps any error to a translated message via its API `code` (messages/…/errors.json). */
export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations('errors');
  return useCallback(
    (error: unknown) => {
      if (error instanceof ApiError) {
        const key = error.code as Parameters<typeof t>[0];
        if (t.has(key)) return t(key);
        if (error.status >= 500) return t('INTERNAL_ERROR');
      }
      return t('UNKNOWN_ERROR');
    },
    [t],
  );
}
