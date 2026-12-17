import { expect, request, test } from '@playwright/test';

import { API, hostelId, owner, requireEnv, STATE, toast, trackPageErrors, WEB } from './helpers';

test.use({ storageState: STATE.owner });

// FR-101 end to end: a student (created through the API) requests a free seat; the owner accepts,
// sees the phone, and adds the student as a resident from the request.
test('seat request: accept, see phone, add as resident', async ({ page }) => {
  requireEnv(owner.id, owner.pw, hostelId);
  const H = hostelId!;
  const errors = trackPageErrors(page);
  const headers = { 'Content-Type': 'application/json', Origin: WEB };

  // A free seat from the owner's overview.
  const overview = await (await page.request.get(`${API}/api/v1/hostels/${H}/overview`)).json();
  const seat = overview.floors
    .flatMap(
      (f: {
        rooms: { roomNumber: string; seats: { id: string; label: string; status: string }[] }[];
      }) => f.rooms.flatMap((r) => r.seats.map((s) => ({ ...s, room: r.roomNumber }))),
    )
    .find((s: { status: string }) => s.status === 'AVAILABLE');
  expect(seat, 'needs one AVAILABLE seat').toBeTruthy();

  // A new student who asks for that seat.
  const name = `E2E Student ${Date.now().toString().slice(-5)}`;
  const phone = `0344${String(Date.now()).slice(-7)}`;
  const student = await request.newContext();
  const reg = await student.post(`${API}/api/v1/auth/student/register`, {
    headers,
    data: {
      name,
      phone,
      password: 'E2eStudent#2026',
      acceptTerms: true,
      termsVersion: '1',
      gender: 'MALE',
      occupation: 'STUDENT',
      organizationName: 'COMSATS',
      organizationLocation: 'Islamabad',
    },
  });
  expect(reg.ok(), `student register ${reg.status()}`).toBeTruthy();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  const req = await student.post(`${API}/api/v1/student/seat-requests`, {
    headers,
    data: { seatId: seat.id, moveInDate: today, message: 'Can I visit this evening?' },
  });
  expect(req.ok(), `seat request ${req.status()} ${await req.text()}`).toBeTruthy();
  await student.dispose();

  await test.step('inbox shows the new request without the phone', async () => {
    await page.goto(`/en/hostels/${H}/seat-requests`);
    const card = page.locator('li').filter({ hasText: name });
    await expect(card).toBeVisible();
    await expect(card.getByText('Phone shown after you accept')).toBeVisible();
    await expect(card.getByText('Can I visit this evening?')).toBeVisible();
  });

  await test.step('accept reveals call / WhatsApp', async () => {
    const card = page.locator('li').filter({ hasText: name });
    await card.getByRole('button', { name: 'Accept' }).click();
    await toast(page, `you can now call ${name}`);
    await page.getByRole('button', { name: 'Accepted', exact: true }).click();
    const accepted = page.locator('li').filter({ hasText: name });
    await expect(accepted.getByRole('link', { name: /Call/ })).toHaveAttribute('href', /^tel:/);
  });

  await test.step('add as resident from the request', async () => {
    await page
      .locator('li')
      .filter({ hasText: name })
      .getByRole('link', { name: 'Add as resident' })
      .click();
    await expect(page.getByLabel('Full name')).toHaveValue(name);
    await page.getByLabel("Father's name").fill('E2E Father');
    await page.getByLabel('CNIC number').fill(`61101-${String(Date.now()).slice(-7)}-5`);
    await page.getByLabel('Permanent address').fill('House 1, Street 2, Rawalpindi');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByLabel('Emergency contact name').fill('E2E Father');
    await page.getByLabel('Emergency contact phone').fill('03001112233');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(`${seat.room}-${seat.label}`).first()).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByText('The resident agreed to share their data').click();
    await page.getByRole('button', { name: 'Save resident' }).click();
    await toast(page, `${name} added`);
    await page.waitForURL(/residents\/[0-9a-f-]{36}/);
  });

  expect(errors).toEqual([]);
});
