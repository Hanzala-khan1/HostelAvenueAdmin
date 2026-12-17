import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { isApiError } from '@/lib/api/errors';

/**
 * Binds `400 VALIDATION_ERROR` field errors to form inputs. Returns true when at least one field
 * error was applied (then the caller does not need a toast).
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
): boolean {
  if (!isApiError(error, 'VALIDATION_ERROR')) return false;
  let applied = false;
  for (const fe of error.fieldErrors) {
    if (fields.includes(fe.path)) {
      setError(fe.path as Path<T>, { type: 'server', message: fe.message });
      applied = true;
    }
  }
  return applied;
}

/** Empty strings from inputs → undefined, so optional API fields are omitted. */
export function emptyToUndefined<T extends Record<string, unknown>>(values: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) out[k] = v === '' ? undefined : v;
  return out as T;
}
