// Visual check: screenshots of given paths in ur + en at 360 px and 1280 px.
// Usage: node scripts/screenshots.mjs <outDir> <loginIdentifierEnv> <loginPasswordEnv> path1 path2 …
// Credentials are read from the named env vars (never passed on the command line).
import { chromium } from '@playwright/test';

const [outDir, idEnv, pwEnv, ...paths] = process.argv.slice(2);
const WEB = process.env.WEB_URL ?? 'http://localhost:3001';
const API = process.env.API_URL ?? 'http://localhost:4000';

const browser = await chromium.launch();
for (const [w, h, tag] of [
  [360, 780, 'm'],
  [1280, 860, 'd'],
]) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    colorScheme: process.env.SCHEME === 'dark' ? 'dark' : 'light',
  });
  if (idEnv !== '-') {
    const res = await ctx.request.post(`${API}/api/v1/auth/login`, {
      headers: { 'Content-Type': 'application/json', Origin: WEB },
      data: { identifier: process.env[idEnv], password: process.env[pwEnv] },
    });
    if (!res.ok()) throw new Error(`login failed ${res.status()}`);
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  for (const locale of ['ur', 'en']) {
    for (const p of paths) {
      await page.goto(`${WEB}/${locale}${p}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      const name = `${outDir}/${tag}-${locale}${p.replace(/[/?=&]/g, '_') || '_root'}.png`;
      await page.screenshot({ path: name, fullPage: tag === 'd' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      console.log(name, overflow ? 'HORIZONTAL-OVERFLOW' : 'ok');
    }
  }
  if (errors.length)
    console.log(`[${tag}] console errors:\n  ${[...new Set(errors)].slice(0, 15).join('\n  ')}`);
  await ctx.close();
}
await browser.close();
