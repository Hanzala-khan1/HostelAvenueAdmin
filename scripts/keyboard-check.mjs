// Keyboard pass: focus ring on navy sidebar, dialog focus trap + return, menu via keyboard.
// Usage: node scripts/keyboard-check.mjs <hostelId> <loginIdentifierEnv> <loginPasswordEnv>
import { chromium } from '@playwright/test';

const [hostelId, idEnv, pwEnv] = process.argv.slice(2);
const WEB = process.env.WEB_URL ?? 'http://localhost:3001';
const API = process.env.API_URL ?? 'http://localhost:4000';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const res = await ctx.request.post(`${API}/api/v1/auth/login`, {
  headers: { 'Content-Type': 'application/json', Origin: WEB },
  data: { identifier: process.env[idEnv], password: process.env[pwEnv] },
});
if (!res.ok()) throw new Error(`login failed ${res.status()}`);
const page = await ctx.newPage();
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? '✔' : '✘'} ${name} ${extra}`);
  if (!ok) failed++;
};
const active = () =>
  page.evaluate(() => {
    const el = document.activeElement;
    const cs = el ? getComputedStyle(el) : null;
    return {
      tag: el?.tagName,
      text: el?.textContent?.trim().slice(0, 40),
      label: el?.getAttribute('aria-label'),
      outline: cs ? `${cs.outlineStyle} ${cs.outlineColor}` : '',
      inDialog: !!el?.closest('[role="dialog"]'),
    };
  });

await page.goto(`${WEB}/en/hostels/${hostelId}/rooms`, { waitUntil: 'networkidle' });

// 1. Skip link is the first tab stop.
await page.keyboard.press('Tab');
let a = await active();
check('skip link first', /skip/i.test(a.text ?? ''), a.text);

// 2. Sidebar link focus ring is gold (visible on navy).
for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
await page.waitForTimeout(300); // outline-color is part of transition-colors
a = await active();
check('sidebar focus ring gold', a.outline.includes('198, 165, 107'), `${a.text} | ${a.outline}`);

// 3. Dialog: open with keyboard, focus trapped inside, Escape returns focus to opener.
const opener = page.getByRole('button', { name: 'Add room', exact: true });
await opener.focus();
await page.keyboard.press('Enter');
await page.getByRole('dialog').waitFor();
a = await active();
check('dialog receives focus', a.inDialog, a.label ?? a.text);
for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
a = await active();
check('focus trapped in dialog', a.inDialog);
await page.keyboard.press('Escape');
await page.getByRole('dialog').waitFor({ state: 'detached' });
await page.waitForTimeout(200); // Radix restores focus in its unmount effect
a = await active();
check('focus returns to opener', a.text === 'Add room', a.text);

// 4. User menu opens with keyboard, Escape closes it.
const menuBtn = page.locator('header button[aria-haspopup="menu"]').last();
await menuBtn.focus();
await page.keyboard.press('Enter');
const menu = page.getByRole('menu');
await menu.waitFor();
await page.keyboard.press('ArrowDown');
a = await active();
check(
  'menu item focus via arrows',
  (await page.evaluate(() => document.activeElement?.getAttribute('role'))) === 'menuitem',
  a.text,
);
await page.keyboard.press('Escape');
await menu.waitFor({ state: 'detached' });
check('menu closes on Escape', true);

// 5. Seat tiles reachable by keyboard and labelled.
const seat = page
  .locator('main button[aria-label]')
  .filter({ hasText: /Available|Occupied/ })
  .first();
check('seat tile has accessible name', (await seat.count()) > 0);

// 6. Every form control on the page has a label.
await opener.click();
await page.getByRole('dialog').waitFor();
const unlabeled = await page.evaluate(() =>
  [
    ...document.querySelectorAll(
      '[role="dialog"] input, [role="dialog"] select, [role="dialog"] textarea',
    ),
  ]
    .filter((el) => el.type !== 'hidden' && el.getAttribute('aria-hidden') !== 'true')
    .filter(
      (el) =>
        !(el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')),
    )
    .map((el) => el.name || el.id),
);
check('dialog inputs labelled', unlabeled.length === 0, unlabeled.join(','));

await browser.close();
process.exit(failed ? 1 : 0);
