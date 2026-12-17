import { expect, type Page, test } from '@playwright/test';

export const API = process.env.API_URL ?? 'http://localhost:4000';
export const WEB = process.env.WEB_URL ?? 'http://localhost:3001';

export const owner = { id: process.env.E2E_OWNER_ID, pw: process.env.E2E_OWNER_PW };
export const admin = { id: process.env.E2E_ADMIN_ID, pw: process.env.E2E_ADMIN_PW };
export const hostelId = process.env.E2E_HOSTEL_ID;

/** Skip the file when its accounts are not configured (never hardcode credentials). */
export function requireEnv(...values: (string | undefined)[]) {
  test.skip(
    values.some((v) => !v),
    'E2E_* env vars not set — see e2e/README.md',
  );
}

/** Saved sessions written by `auth.setup.ts` (one API login per role per run). */
export const STATE = {
  dir: 'e2e/.auth',
  owner: 'e2e/.auth/owner.json',
  admin: 'e2e/.auth/admin.json',
} as const;

/** Collects uncaught page errors; API 4xx logged by the browser are expected in some flows. */
export function trackPageErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

export const toast = (page: Page, text: string | RegExp) =>
  expect(page.getByText(text).first()).toBeVisible({ timeout: 10_000 });
