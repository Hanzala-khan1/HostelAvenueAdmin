// Renders public/icon.svg to the PNG sizes the manifest and iOS need. Run after editing the SVG.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

const svg = await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
const out = [
  ['icon-192.png', 192, 0],
  ['icon-512.png', 512, 0],
  ['apple-touch-icon.png', 180, 0],
  // Maskable: full-bleed navy with the mark inside the 80 % safe zone.
  ['icon-maskable-512.png', 512, 0.1],
];
for (const [name, size, pad] of out) {
  await page.setViewportSize({ width: size, height: size });
  const inset = Math.round(size * pad);
  await page.setContent(
    `<body style="margin:0;background:${pad ? '#101C2C' : 'transparent'}">` +
      `<div style="padding:${inset}px;width:${size - 2 * inset}px;height:${size - 2 * inset}px">` +
      svg.replace('<svg ', `<svg width="${size - 2 * inset}" height="${size - 2 * inset}" `) +
      `</div></body>`,
  );
  await page.screenshot({
    path: fileURLToPath(new URL(`../public/${name}`, import.meta.url)),
    omitBackground: !pad,
  });
  console.log(name);
}
await browser.close();
