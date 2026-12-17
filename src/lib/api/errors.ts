import type { ErrorCode } from './types';

// The API error body (TECH_STACK §8): { statusCode, code, message, details, requestId }.
// `code` values come from the spec; `CLIENT_NETWORK` / `UNKNOWN_ERROR` are client-only.

export type ClientErrorCode = ErrorCode | 'CLIENT_NETWORK' | 'UNKNOWN_ERROR';

/** One invalid field of a `400 VALIDATION_ERROR` (details[]). */
export type FieldError = { path: string; code: string; message: string };

export class ApiError extends Error {
  readonly status: number;
  readonly code: ClientErrorCode;
  readonly details: unknown;
  readonly requestId: string | undefined;

  constructor(init: {
    status: number;
    code: ClientErrorCode;
    message: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.requestId = init.requestId;
  }

  get fieldErrors(): FieldError[] {
    if (this.code !== 'VALIDATION_ERROR' || !Array.isArray(this.details)) return [];
    return this.details.filter(
      (d): d is FieldError => typeof d === 'object' && d !== null && 'path' in d,
    );
  }
}

export function isApiError(error: unknown, ...codes: ClientErrorCode[]): error is ApiError {
  return error instanceof ApiError && (codes.length === 0 || codes.includes(error.code));
}

/** 403 / 404 → "not found / no access" (out-of-scope resources are 404 by design). */
export function isNoAccess(error: unknown): boolean {
  return isApiError(error, 'NOT_FOUND', 'FORBIDDEN');
}
