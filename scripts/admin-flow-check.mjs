// Functional check: owner submits the hostel, admin approves it, then opens support mode.
// Usage: QA_ID QA_PW ADMIN_ID ADMIN_PW HID=… node scripts/admin-flow-check.mjs <outDir>
import { chromium } from '@playwright/test';

const out = process.argv[2] ?? '/tmp/ha-admin-flow';
const WEB = process.env.WEB_URL ?? 'http://localhost:3001';
const API = process.env.API_URL ?? 'http://localhost:4000';
const H = process.env.HID;
const browser = await chromium.launch();
let n = 0;

async function session(id, pw) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const res = await ctx.request.post(`${API}/api/v1/auth/login`, {
    headers: { 'Content-Type': 'application/json', Origin: WEB },
    data: { identifier: id, password: pw },
  });
  if (!res.ok()) throw new Error(`login ${res.status()}`);
  return ctx.newPage();
}
async function step(page, name, fn) {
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

const owner = await session(process.env.QA_ID, process.env.QA_PW);
await step(owner, 'owner-submit', async () => {
  await owner.goto(`${WEB}/en/hostels/${H}`, { waitUntil: 'networkidle' });
  await owner.getByRole('button', { name: 'Submit for approval' }).first().click();
  await owner.getByRole('dialog').getByRole('button', { name: 'Submit for approval' }).click();
  await owner.getByText('Submitted for approval').first().waitFor({ timeout: 10000 });
});

const admin = await session(process.env.ADMIN_ID, process.env.ADMIN_PW);
await step(admin, 'admin-approve', async () => {
  await admin.goto(`${WEB}/en/admin/hostels/${H}`, { waitUntil: 'networkidle' });
  await admin.getByRole('button', { name: 'Approve' }).first().click();
  await admin.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  await admin.getByText('Hostel approved').first().waitFor({ timeout: 10000 });
});
await step(admin, 'support-mode', async () => {
  await admin.getByRole('button', { name: 'Open in support mode' }).click();
  await admin.waitForURL(new RegExp(`/hostels/${H}$`), { timeout: 15000 });
  await admin.getByText('Acting as admin').first().waitFor({ timeout: 10000 });
});
await step(admin, 'end-support', async () => {
  await admin.getByRole('button', { name: 'End support mode' }).click();
  await admin.waitForURL(new RegExp(`/admin/hostels/${H}`), { timeout: 15000 });
});
await browser.close();
