// A12 performance evidence on the QA server. Stages the 54-enemy stress scene, samples a
// vsync-capped 20 s window and an uncapped 10 s window, then runs five waves to prove the
// object and texture counts stay bounded. Also samples a normal wave-5 scene for 10 s.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/perf.mjs
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';
const OUT = process.env.TD_OUT ?? 'docs/screenshots';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const report = {
  url: URL,
  scene: '54 staged enemies + up to 4 wave-1 spawns, 10 tier-1 towers, 1x, 1280x900',
  capped: null,
  uncapped: null,
  wave5: null,
  counts: null,
  growth: [],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  httpErrors: [],
};

function assert(condition, message) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

function attach(page, tag = '') {
  page.on('console', (message) => {
    if (message.type() === 'error') report.consoleErrors.push(`${tag}${message.text()}`);
  });
  page.on('pageerror', (error) => report.pageErrors.push(`${tag}${String(error)}`));
  page.on('requestfailed', (request) => {
    report.failedRequests.push(`${tag}${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) report.httpErrors.push(`${tag}${response.status()} ${response.url()}`);
  });
}

async function boot(browser, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
  await sleep(350);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
  await sleep(500);
  return { context, page };
}

async function stageStress(page) {
  return page.evaluate(() => {
    const td = window.__td;
    td.giveGold(200000);
    const plan = [
      ['lantern', { c: 5, r: 4 }],
      ['cider', { c: 7, r: 4 }],
      ['frost', { c: 9, r: 4 }],
      ['spear', { c: 3, r: 4 }],
      ['lantern', { c: 7, r: 13 }],
      ['cider', { c: 9, r: 13 }],
      ['frost', { c: 5, r: 16 }],
      ['spear', { c: 3, r: 16 }],
      ['lantern', { c: 23, r: 9 }],
      ['spear', { c: 25, r: 9 }],
    ];
    for (const [typeId, cell] of plan) td.placeTower(typeId, cell);
    td.skipToWave(1);
    td.startWave();
    td.setSpeed(1);
    for (let index = 0; index < 27; index += 1) td.spawn('barrow-knight', index % 2 === 0 ? 'north' : 'south');
    for (let index = 0; index < 27; index += 1) td.spawn('goblin', index % 2 === 0 ? 'south' : 'north');
    const snap = td.snapshot();
    const scene = td.game.scene.getScene('play');
    return {
      phase: snap.phase,
      enemies: snap.enemies.length,
      towers: snap.towers.length,
      children: scene.children.list.length,
      images: scene.children.list.filter((child) => child.type === 'Image').length,
      graphics: scene.children.list.filter((child) => child.type === 'Graphics').length,
      texts: scene.children.list.filter((child) => child.type === 'Text').length,
      textures: Object.keys(td.game.textures.list).length,
    };
  });
}

async function sample(page, ms) {
  return page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        const deltas = [];
        let previous = performance.now();
        const start = previous;
        const heapStart = performance.memory?.usedJSHeapSize ?? null;
        const tick = () => {
          const now = performance.now();
          deltas.push(now - previous);
          previous = now;
          if (now - start < duration) {
            requestAnimationFrame(tick);
            return;
          }
          const warm = deltas.slice(30);
          const sorted = warm.slice().sort((a, b) => a - b);
          const sum = sorted.reduce((total, value) => total + value, 0);
          const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
          const mean = sum / Math.max(1, sorted.length);
          resolve({
            frames: sorted.length,
            meanMs: Math.round(mean * 100) / 100,
            p95Ms: Math.round(pick(0.95) * 100) / 100,
            p99Ms: Math.round(pick(0.99) * 100) / 100,
            minMs: Math.round(sorted[0] * 100) / 100,
            maxMs: Math.round(sorted[sorted.length - 1] * 100) / 100,
            meanFps: Math.round((1000 / mean) * 10) / 10,
            onePercentLowFps: Math.round((1000 / pick(0.99)) * 10) / 10,
            heapStart,
            heapEnd: performance.memory?.usedJSHeapSize ?? null,
          });
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

const capped = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] });

try {
  await mkdir(OUT, { recursive: true });
  // Warm the Vite optimizer once.
  {
    const context = await capped.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
    await sleep(600);
    await context.close();
  }

  // 1. Capped stress sample.
  {
    const { context, page } = await boot(capped);
    attach(page, '[capped] ');
    report.counts = { beforeSample: await stageStress(page), afterSample: null };
    await sleep(1000);
    report.capped = await sample(page, 20000);
    report.counts.afterSample = await page.evaluate(() => {
      const td = window.__td;
      const snap = td.snapshot();
      const scene = td.game.scene.getScene('play');
      return {
        phase: snap.phase,
        enemies: snap.enemies.length,
        projectiles: snap.projectiles.length,
        children: scene.children.list.length,
        images: scene.children.list.filter((child) => child.type === 'Image').length,
        graphics: scene.children.list.filter((child) => child.type === 'Graphics').length,
        texts: scene.children.list.filter((child) => child.type === 'Text').length,
        textures: Object.keys(td.game.textures.list).length,
        heap: performance.memory?.usedJSHeapSize ?? null,
      };
    });
    // Evidence frame: spread 54 enemies over 7.5 s so the sprites read on both lanes.
    await page.evaluate(() => window.__td.reset());
    await stageStress(page);
    await page.evaluate(() => window.__td.killAll());
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const td = window.__td;
          let index = 0;
          const timer = setInterval(() => {
            const phase = index % 4;
            const typeId = phase < 2 ? 'barrow-knight' : 'goblin';
            const lane = phase % 2 === 0 ? 'north' : 'south';
            td.spawn(typeId, lane);
            index += 1;
            if (index >= 54) {
              clearInterval(timer);
              resolve();
            }
          }, 140);
        }),
    );
    await sleep(600);
    report.counts.stressFrame = await page.evaluate(() => {
      const td = window.__td;
      const snap = td.snapshot();
      const scene = td.game.scene.getScene('play');
      return { enemies: snap.enemies.length, projectiles: snap.projectiles.length, children: scene.children.list.length };
    });
    await page.screenshot({ path: `${OUT}/qa-stress.png` });
    await context.close();
  }

  // 2. Uncapped headroom sample.
  {
    const uncappedBrowser = await chromium.launch({
      channel: 'chrome',
      args: ['--enable-precise-memory-info', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--disable-renderer-backgrounding'],
    });
    try {
      const { context, page } = await boot(uncappedBrowser);
      attach(page, '[uncapped] ');
      await stageStress(page);
      await sleep(1000);
      report.uncapped = await sample(page, 10000);
      await context.close();
    } finally {
      await uncappedBrowser.close();
    }
  }

  // 3. Five-wave growth.
  {
    const { context, page } = await boot(capped);
    attach(page, '[growth] ');
    await page.evaluate(() => {
      const td = window.__td;
      td.giveGold(200000);
      for (const [typeId, cell] of [
        ['lantern', { c: 7, r: 4 }],
        ['spear', { c: 16, r: 5 }],
        ['cider', { c: 7, r: 13 }],
        ['frost', { c: 17, r: 13 }],
        ['lantern', { c: 23, r: 9 }],
        ['spear', { c: 25, r: 9 }],
        ['cider', { c: 23, r: 10 }],
        ['spear', { c: 25, r: 10 }],
        ['lantern', { c: 23, r: 11 }],
        ['frost', { c: 25, r: 12 }],
      ]) {
        td.placeTower(typeId, cell);
      }
      for (const tower of td.snapshot().towers) {
        td.upgrade(tower.id);
        td.upgrade(tower.id);
      }
      td.setSpeed(3);
    });
    const readCounts = () =>
      page.evaluate(() => {
        const td = window.__td;
        const snap = td.snapshot();
        const scene = td.game.scene.getScene('play');
        return {
          phase: snap.phase,
          wave: snap.waveIndex,
          enemies: snap.enemies.length,
          projectiles: snap.projectiles.length,
          towers: snap.towers.length,
          children: scene.children.list.length,
          images: scene.children.list.filter((child) => child.type === 'Image').length,
          graphics: scene.children.list.filter((child) => child.type === 'Graphics').length,
          texts: scene.children.list.filter((child) => child.type === 'Text').length,
          textures: Object.keys(td.game.textures.list).length,
          heap: performance.memory?.usedJSHeapSize ?? null,
        };
      });
    report.growth = [await readCounts()];
    for (let wave = 0; wave < 5; wave += 1) {
      await page.evaluate(() => {
        const td = window.__td;
        if (td.snapshot().phase === 'build') td.startWave();
      });
      let guard = 0;
      while (guard < 300) {
        const phase = await page.evaluate(() => window.__td.snapshot().phase);
        if (phase === 'build' || phase === 'victory' || phase === 'defeat') break;
        await page.evaluate(() => window.__td.fastForward(1));
        guard += 1;
      }
      await sleep(150);
      report.growth.push(await readCounts());
    }

    // 4. Normal wave-5 scene, 10 s at 1x.
    await page.evaluate(() => {
      const td = window.__td;
      td.reset();
      td.giveGold(100000);
      for (const [typeId, cell] of [
        ['lantern', { c: 7, r: 4 }],
        ['spear', { c: 16, r: 5 }],
        ['cider', { c: 7, r: 13 }],
        ['frost', { c: 17, r: 13 }],
        ['lantern', { c: 23, r: 9 }],
        ['spear', { c: 25, r: 9 }],
        ['cider', { c: 23, r: 10 }],
        ['spear', { c: 25, r: 10 }],
        ['lantern', { c: 23, r: 11 }],
        ['frost', { c: 25, r: 12 }],
      ]) {
        td.placeTower(typeId, cell);
      }
      td.skipToWave(5);
      td.setSpeed(1);
      td.startWave();
      td.fastForward(8);
    });
    await sleep(500);
    report.wave5 = await sample(page, 10000);
    report.wave5.scene = await page.evaluate(() => {
      const snap = window.__td.snapshot();
      return { wave: snap.waveIndex, phase: snap.phase, enemies: snap.enemies.length, projectiles: snap.projectiles.length };
    });
    await context.close();
  }

  const baseline = report.growth[0];
  const final = report.growth[report.growth.length - 1];
  report.checks = {
    cappedMeanFps: report.capped.meanFps,
    cappedOnePercentLowFps: report.capped.onePercentLowFps,
    cappedHealthy: report.capped.meanFps > 50,
    uncappedP99Under16: report.uncapped.p99Ms < 16.67,
    texturesStable: baseline.textures === final.textures,
    objectsBounded: final.children <= baseline.children + 40,
    wave5MeanFps: report.wave5.meanFps,
    wave5OnePercentLowFps: report.wave5.onePercentLowFps,
    noConsoleErrors: report.consoleErrors.length === 0,
    noPageErrors: report.pageErrors.length === 0,
    noFailedRequests: report.failedRequests.length === 0,
    noHttpErrors: report.httpErrors.length === 0,
  };
  assert(report.checks.cappedHealthy, `capped mean fps is above 50 (${report.capped.meanFps})`);
  assert(report.checks.texturesStable, 'texture count is stable across five waves');
  assert(report.checks.noConsoleErrors, `no console errors (${report.consoleErrors.join(' | ')})`);
  assert(report.checks.noPageErrors, `no page errors (${report.pageErrors.join(' | ')})`);
  assert(report.checks.noFailedRequests, `no failed requests (${report.failedRequests.join(' | ')})`);
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.error = String(error?.stack ?? error);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 1;
} finally {
  await capped.close();
}
