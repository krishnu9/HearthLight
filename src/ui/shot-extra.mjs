// Dev-only screenshot helper for overlay states that need a click before capture.
// Usage: node src/ui/shot-extra.mjs [baseUrl] [outDir]
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = process.argv[2] ?? 'http://localhost:5178/src/ui/demo.html';
const outDir = process.argv[3] ?? 'docs/screenshots';

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];

async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  return page;
}

// Settings: pause -> Settings, desktop.
{
  const page = await open(1280, 900);
  await page.goto(`${base}?state=build&controls=0`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.click('[data-action="pause"]');
  await page.click('[data-action="settings"]');
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${outDir}/ui-settings.png` });
  await page.close();
}

// Tower panel at desktop: the wave state has a selected tower.
{
  const page = await open(1280, 900);
  await page.goto(`${base}?state=wave&controls=0`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${outDir}/ui-tower-panel.png` });
  await page.close();
}

// Compact settings, to prove the modal fits a phone.
{
  const page = await open(375, 667);
  await page.goto(`${base}?state=build&controls=0`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.click('[data-action="pause"]');
  await page.click('[data-action="settings"]');
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${outDir}/ui-mobile-settings.png` });
  await page.close();
}

await browser.close();
console.log(JSON.stringify({ outDir, errors }, null, 2));
if (errors.length) process.exit(1);
