// Functional check of the main owner flows through the real UI + API (English, desktop).
// Usage: QA_ID=… QA_PW=… HID=… node scripts/flow-check.mjs <outDir>
import { chromium } from '@playwright/test';

const out = process.argv[2] ?? '/tmp/ha-flow';
const WEB = process.env.WEB_URL ?? 'http://localhost:3001';
const API = process.env.API_URL ?? 'http://localhost:4000';
const H = process.env.HID;
const room = String(300 + Math.floor(Math.random() * 600));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.request.post(`${API}/api/v1/auth/login`, {
  headers: { 'Content-Type': 'application/json', Origin: WEB },
  data: { identifier: process.env.QA_ID, password: process.env.QA_PW },
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let n = 0;
async function step(name, fn) {
  n += 1;
  try {
    await fn();
    await page.screenshot({ path: `${out}/${n}-${name}.png` });
    console.log(`✔ ${n} ${name}`);
  } catch (e) {
    await page.screenshot({ path: `${out}/${n}-${name}-FAIL.png` });
    console.log(`✘ ${n} ${name}: ${e.message.split('\n')[0]}`);
    await browser.close();
    process.exit(1);
  }
}
const toast = (text) => page.getByText(text).first().waitFor({ timeout: 10000 });

await step('add-room', async () => {
  await page.goto(`${WEB}/en/hostels/${H}/rooms`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add room' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Floor').fill('3');
  await dlg.getByLabel('Room number').fill(room);
  await dlg.getByRole('button', { name: 'Add room' }).click();
  await toast('Room added');
});

await step('add-resident', async () => {
  await page.goto(`${WEB}/en/hostels/${H}/residents/new`, { waitUntil: 'networkidle' });
  const cnic = `35202-${String(Date.now()).slice(-7)}-3`;
  await page.getByLabel('Full name').fill('Bilal Ahmed');
  await page.getByLabel("Father's name").fill('Ahmed Khan');
  await page.getByLabel('CNIC number').fill(cnic);
  await page.getByRole('textbox', { name: 'Phone', exact: true }).fill('03331234567');
  await page.getByLabel('Permanent address').fill('Mohalla Islampura, Multan');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Emergency contact name').fill('Ahmed Khan');
  await page.getByLabel('Emergency contact phone').fill('03001112233');
  await page.getByRole('button', { name: 'Next' }).click();
  await page
    .getByRole('button', { name: new RegExp(`${room}`) })
    .first()
    .click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText('The resident agreed to share their data').click();
  await page.getByRole('button', { name: 'Save resident' }).click();
  await toast('Bilal Ahmed added');
});

await step('receive-payment', async () => {
  await page.waitForURL(/residents\/[0-9a-f-]{36}/, { timeout: 10000 }).catch(() => {});
  await page.getByRole('button', { name: 'Receive payment' }).first().click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Amount').fill('5000');
  await dlg.getByRole('button', { name: 'Record payment' }).click();
  await toast('Payment recorded');
});

await step('receipt-print', async () => {
  const [popup] = await Promise.all([
    ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null),
    page
      .getByRole('link', { name: 'Print receipt' })
      .or(page.getByRole('button', { name: 'Print receipt' }))
      .click(),
  ]);
  const p = popup ?? page;
  await p.waitForURL(/print\/.+\/receipt\//, { timeout: 10000 });
  await p.getByText('R-000', { exact: false }).first().waitFor({ timeout: 10000 });
  await p.screenshot({ path: `${out}/receipt.png` });
  if (popup) await popup.close();
  else await page.goBack();
  const done = page.getByRole('button', { name: 'Done' });
  if (await done.isVisible().catch(() => false)) await done.click();
});

await step('checkout', async () => {
  await page.getByRole('link', { name: 'Checkout' }).first().click();
  await page.waitForURL(/checkout/);
  for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Complete checkout' }).click();
  const pending = page.getByRole('button', { name: 'Checkout with dues' });
  if (
    await pending.waitFor({ timeout: 5000 }).then(
      () => true,
      () => false,
    )
  )
    await pending.click();
  await toast('checked out');
});

console.log(
  errors.length ? `console errors:\n  ${[...new Set(errors)].join('\n  ')}` : 'no console errors',
);
await browser.close();
