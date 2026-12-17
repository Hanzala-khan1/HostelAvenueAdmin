import { expect, test } from '@playwright/test';

import { hostelId, owner, requireEnv, STATE, toast, trackPageErrors } from './helpers';

// One resident's life cycle: room → resident → payment → receipt → checkout.
test.describe.configure({ mode: 'serial' });
test.use({ storageState: STATE.owner });

test('owner: add room, add resident, take payment, print receipt, check out', async ({
  page,
  context,
}) => {
  requireEnv(owner.id, owner.pw, hostelId);
  const errors = trackPageErrors(page);
  const H = hostelId!;
  const room = String(300 + Math.floor(Math.random() * 600));

  await test.step('add room', async () => {
    await page.goto(`/en/hostels/${H}/rooms`);
    await page.getByRole('button', { name: 'Add room', exact: true }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Floor').fill('3');
    await dlg.getByLabel('Room number').fill(room);
    await dlg.getByRole('button', { name: 'Add room' }).click();
    await toast(page, 'Room added');
  });

  await test.step('add resident', async () => {
    await page.goto(`/en/hostels/${H}/residents/new`);
    await page.getByLabel('Full name').fill('E2E Resident');
    await page.getByLabel("Father's name").fill('E2E Father');
    await page.getByLabel('CNIC number').fill(`35202-${String(Date.now()).slice(-7)}-3`);
    await page.getByRole('textbox', { name: 'Phone', exact: true }).fill('03331234567');
    await page.getByLabel('Permanent address').fill('Mohalla Islampura, Multan');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByLabel('Emergency contact name').fill('E2E Father');
    await page.getByLabel('Emergency contact phone').fill('03001112233');
    await page.getByRole('button', { name: 'Next' }).click();
    await page
      .getByRole('button', { name: new RegExp(room) })
      .first()
      .click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByText('The resident agreed to share their data').click();
    await page.getByRole('button', { name: 'Save resident' }).click();
    await toast(page, 'E2E Resident added');
    await page.waitForURL(/residents\/[0-9a-f-]{36}/);
  });

  await test.step('receive payment', async () => {
    await page.getByRole('button', { name: 'Receive payment' }).first().click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Amount').fill('5000');
    await dlg.getByRole('button', { name: 'Record payment' }).click();
    await toast(page, 'Payment recorded');
  });

  await test.step('print receipt', async () => {
    const popupPromise = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await page
      .getByRole('link', { name: 'Print receipt' })
      .or(page.getByRole('button', { name: 'Print receipt' }))
      .click();
    const popup = await popupPromise;
    const p = popup ?? page;
    await p.waitForURL(/print\/.+\/receipt\//);
    await expect(p.getByText('R-', { exact: false }).first()).toBeVisible();
    if (popup) await popup.close();
    else await page.goBack();
    const done = page.getByRole('button', { name: 'Done' });
    if (await done.isVisible().catch(() => false)) await done.click();
  });

  await test.step('check out (dues confirmation if any)', async () => {
    await page.getByRole('link', { name: 'Checkout' }).first().click();
    await page.waitForURL(/checkout/);
    for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Complete checkout' }).click();
    const withDues = page.getByRole('button', { name: 'Checkout with dues' });
    if (
      await withDues.waitFor({ timeout: 5000 }).then(
        () => true,
        () => false,
      )
    ) {
      await withDues.click();
    }
    await toast(page, /checked out/);
  });

  expect(errors).toEqual([]);
});
