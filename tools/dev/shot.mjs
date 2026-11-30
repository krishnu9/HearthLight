// Shared screenshot helper for the Hearthlight agents.
// Usage: node tools/dev/shot.mjs <url> <out.png> [width] [height] [waitMs]
// Prints JSON with console errors. Exit 1 when the page logged an error.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const [, , url, out, widthArg = '1280', heightArg = '900', waitArg = '1500'] = process.argv;

if (!url || !out) {
  console.error('usage: node tools/dev/shot.mjs <url> <out.png> [width] [height] [waitMs]');
  process.exit(2);
}

const width = Number(widthArg);
const height = Number(heightArg);
const waitMs = Number(waitArg);

await mkdir(dirname(out), { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => pageErrors.push(String(error)));
page.on('requestfailed', (request) => {
  failedRequests.push(`${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim());
});

await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(waitMs);
await page.screenshot({ path: out });

console.log(
  JSON.stringify(
    { url, out, width, height, consoleErrors, pageErrors, failedRequests },
    null,
    2,
  ),
);

await browser.close();
if (consoleErrors.length || pageErrors.length) process.exit(1);
