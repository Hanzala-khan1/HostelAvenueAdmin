'use client';

import { useTranslations } from 'next-intl';
import type { FieldError } from 'react-hook-form';

/**
 * Translates a react-hook-form field error. Client rules use keys of `common.validation`;
 * server field errors (type "server") already carry the API message.
 */
export function useFieldError(): (error: FieldError | undefined) => string | undefined {
  const t = useTranslations('common.validation');
  return (error) => {
    if (!error?.message) return undefined;
    if (error.type === 'server') return error.message;
    const key = error.message as Parameters<typeof t>[0];
    return t.has(key) ? t(key, { min: 8, max: 120 }) : error.message;
  };
}
