// Shared helpers for the Hearthlight QA scripts.
// Every script drives the real game in system Chrome with Playwright.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const DEV_URL = process.env.TD_URL ?? 'http://localhost:5175/';
export const OUT = process.env.TD_OUT ?? 'docs/screenshots';
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function attachLogs(page, report, tag = '') {
  page.on('console', (message) => {
    const entry = {
      type: message.type(),
      text: message.text(),
      location: message.location?.() ?? null,
    };
    report.console?.push({ tag, ...entry });
    if (message.type() === 'error') report.consoleErrors.push(`${tag}${message.text()}`);
    if (message.type() === 'warning') report.consoleWarnings.push(`${tag}${message.text()}`);
  });
  page.on('pageerror', (error) => report.pageErrors.push(`${tag}${String(error)}`));
  page.on('requestfailed', (request) => {
    report.failedRequests.push(
      `${tag}${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      report.httpErrors.push(`${tag}${response.status()} ${response.url()}`);
    }
  });
}

export async function newReport(url = DEV_URL) {
  return {
    url,
    startedAt: new Date().toISOString(),
    console: [],
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
    checks: {},
    data: {},
    steps: [],
  };
}

export async function launch(browser, viewport = { width: 1280, height: 900 }, opts = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    hasTouch: opts.hasTouch ?? false,
    isMobile: opts.isMobile ?? false,
    reducedMotion: opts.reducedMotion ?? 'no-preference',
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  if (opts.initScript) await page.addInitScript(opts.initScript);
  return { context, page };
}

export async function warm(url = DEV_URL) {
  // The first Vite load can abort a dependency request while the optimizer reloads.
  // Warm it in a throwaway context so that artifact never lands in the evidence.
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
      timeout: 20000,
    });
    await sleep(600);
    await context.close();
  } finally {
    await browser.close();
  }
}

export async function gotoMenu(page, url = DEV_URL) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 20000,
  });
  await sleep(450);
}

export async function startPlay(page, url = DEV_URL) {
  await gotoMenu(page, url);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
    null,
    { timeout: 20000 },
  );
  await sleep(500);
}

export async function readState(page) {
  return page.evaluate(() => {
    const td = window.__td;
    if (!td) return null;
    const s = td.snapshot();
    return {
      phase: s.phase,
      paused: s.paused,
      wave: s.waveIndex,
      totalWaves: s.totalWaves,
      windows: s.windows,
      maxWindows: s.maxWindows,
      gold: s.gold,
      speed: s.speed,
      towers: s.towers.length,
      enemies: s.enemies.length,
      projectiles: s.projectiles.length,
      preview: s.preview
        ? {
            index: s.preview.index,
            tag: s.preview.tag ?? null,
            boss: s.preview.boss,
            groups: s.preview.groups,
          }
        : null,
      storyBeat: s.storyBeat,
      message: s.message,
      best: s.best,
      stats: s.stats,
      towersDetail: s.towers,
    };
  });
}

export async function canvasPoint(page, worldX, worldY) {
  const rect = await page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  });
  if (!rect) throw new Error('canvas not found');
  return {
    x: rect.left + (worldX / 1280) * rect.width,
    y: rect.top + (worldY / 800) * rect.height,
    rect,
  };
}

export async function shot(page, name) {
  const path = `${OUT}/${name}`;
  await mkdir(dirname(path), { recursive: true });
  await page.screenshot({ path });
  return path;
}

export function assert(condition, message) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

export async function writeReport(path, report) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(report, null, 2));
}

export function finish(report) {
  report.checks.noConsoleErrors = report.consoleErrors.length === 0;
  report.checks.noPageErrors = report.pageErrors.length === 0;
  report.checks.noFailedRequests = report.failedRequests.length === 0;
  report.checks.noHttpErrors = report.httpErrors.length === 0;
  report.finishedAt = new Date().toISOString();
  console.log(JSON.stringify(report, null, 2));
}

export async function runScript(fn) {
  const report = await newReport(process.env.TD_URL ?? DEV_URL);
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-precise-memory-info'],
  });
  try {
    await fn({ browser, report });
    finish(report);
    process.exitCode = 0;
  } catch (error) {
    report.error = String(error?.stack ?? error);
    report.steps.push('fail');
    finish(report);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
