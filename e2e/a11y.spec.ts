import { expect, test } from '@playwright/test';

import { hostelId, owner, requireEnv, STATE } from './helpers';

test.use({ storageState: STATE.owner });

test('keyboard: skip link, dialog focus trap and focus return', async ({ page }) => {
  requireEnv(owner.id, owner.pw, hostelId);
  await page.goto(`/en/hostels/${hostelId}/rooms`);
  await expect(page.locator('main h1')).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();

  const opener = page.getByRole('button', { name: 'Add room', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 20; i += 1) await page.keyboard.press('Tab');
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});
