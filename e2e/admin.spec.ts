import { expect, test } from '@playwright/test';

import { admin, hostelId, requireEnv, STATE, trackPageErrors } from './helpers';

test.describe('super admin', () => {
  test.use({ storageState: STATE.admin });
  test.beforeEach(() => requireEnv(admin.id, admin.pw));

  test('admin screens load without errors', async ({ page }) => {
    const errors = trackPageErrors(page);
    for (const path of [
      '/admin',
      '/admin/hostels',
      '/admin/owners',
      '/admin/users',
      '/admin/subscriptions',
      '/admin/plans',
      '/admin/master-data',
    ]) {
      await page.goto(`/en${path}`);
      await expect(page.locator('main h1')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('approve a pending hostel (when E2E_PENDING_HOSTEL_ID is set)', async ({ page }) => {
    const pending = process.env.E2E_PENDING_HOSTEL_ID;
    test.skip(!pending, 'no pending hostel configured');
    await page.goto(`/en/admin/hostels/${pending}`);
    await page.getByRole('button', { name: 'Approve' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
    await expect(page.getByText('Hostel approved').first()).toBeVisible({ timeout: 10_000 });
  });

  test('support mode: open hostel as admin, then end it', async ({ page }) => {
    requireEnv(hostelId);
    await page.goto(`/en/admin/hostels/${hostelId}`);
    await page.getByRole('button', { name: 'Open in support mode' }).click();
    await page.waitForURL(new RegExp(`/hostels/${hostelId}$`), { timeout: 15_000 });
    await expect(page.getByText('Acting as admin').first()).toBeVisible();
    await page.getByRole('button', { name: 'End support mode' }).click();
    await page.waitForURL(new RegExp(`/admin/hostels/${hostelId}`), { timeout: 15_000 });
  });
});
