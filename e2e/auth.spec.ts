import { expect, test } from '@playwright/test';

import { owner, requireEnv } from './helpers';

test.describe('default locale', () => {
  test.use({ locale: 'fr-FR' });
  test('Urdu (RTL) is the default when the browser language is not supported', async ({ page }) => {
    // Supported browser languages (ur / en) are honoured by locale detection; anything else → ur.
    await page.goto('/');
    await expect(page).toHaveURL(/\/ur\/login/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });
});

test.describe('auth', () => {
  test('wrong password shows a translated error', async ({ page }) => {
    await page.goto('/en/login');
    await page.getByLabel('Phone or email').fill('03009999999');
    await page.locator('input[type="password"]').fill('not-the-password-1');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 10_000 });
  });

  test('owner logs in through the form and lands on a hostel', async ({ page }) => {
    requireEnv(owner.id, owner.pw);
    await page.goto('/en/login');
    await page.getByLabel('Phone or email').fill(owner.id!);
    await page.locator('input[type="password"]').fill(owner.pw!);
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/en\/hostels\/[0-9a-f-]{36}/, { timeout: 15_000 });
  });
});
