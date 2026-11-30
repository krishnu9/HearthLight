// Playwright proof for the audio demo page.
// Usage: node src/audio/shot-extra.mjs [url] [desktopOut] [mobileOut]
// Exits 1 on a console error, a page error, or a context that is not running.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const url = process.argv[2] ?? 'http://localhost:5177/src/audio/demo.html';
const desktopOut = process.argv[3] ?? 'docs/screenshots/audio-demo.png';
const mobileOut = process.argv[4] ?? 'docs/screenshots/audio-demo-mobile.png';

await mkdir(dirname(desktopOut), { recursive: true });
await mkdir(dirname(mobileOut), { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const consoleErrors = [];
const consoleWarnings = [];
const pageErrors = [];
const failedRequests = [];

async function openPage(viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
    else if (message.type() === 'warning') consoleWarnings.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(String(error)));
  page.on('requestfailed', (request) => {
    failedRequests.push(
      `${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });
  // Each run starts from default settings so the screenshots are reproducible.
  await page.addInitScript(() => localStorage.removeItem('hearthlight.save'));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.__audioDemo === 'function');
  return page;
}

async function readDemo(page) {
  return page.evaluate(() => window.__audioDemo?.() ?? null);
}

const desktop = await openPage({ width: 1280, height: 900 });
await desktop.click('#enable');
await desktop.waitForTimeout(350);
for (const id of ['uiClick', 'build', 'explosion']) {
  await desktop.click(`[data-sound="${id}"]`);
  await desktop.waitForTimeout(120);
}
await desktop.click('#mute');
await desktop.waitForTimeout(350);
const desktopState = await readDemo(desktop);
await desktop.screenshot({ path: desktopOut });

const mobile = await openPage({ width: 390, height: 844 });
await mobile.click('#enable');
await mobile.waitForTimeout(350);
for (const id of ['uiClick', 'waveStart']) {
  await mobile.click(`[data-sound="${id}"]`);
  await mobile.waitForTimeout(120);
}
await mobile.waitForTimeout(250);
await mobile.evaluate(() => window.scrollTo(0, 0));
await mobile.waitForTimeout(150);
const mobileState = await readDemo(mobile);
await mobile.screenshot({ path: mobileOut });

const result = {
  url,
  desktop: { out: desktopOut, audio: desktopState },
  mobile: { out: mobileOut, audio: mobileState },
  consoleErrors,
  consoleWarnings,
  pageErrors,
  failedRequests,
};

console.log(JSON.stringify(result, null, 2));

await browser.close();

const contextOk =
  desktopState?.contextState === 'running' &&
  mobileState?.contextState === 'running';
if (consoleErrors.length || pageErrors.length || !contextOk) process.exit(1);
