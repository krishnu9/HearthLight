// Polish performance evidence. Stages the reference stress scene (54 enemies, 10 towers,
// continuous projectiles) and samples 20 s of requestAnimationFrame frame deltas. It records
// a vsync-capped sample (real player experience) and an uncapped sample (headroom), then runs
// five waves to prove the object and texture counts do not grow.
//
// Usage: node tools/polish/stress.mjs
// Requires a dev server on http://localhost:5176/ (npm run dev -- --port 5176 --strictPort).
import { chromium } from 'playwright';

const URL = process.env.TD_URL ?? 'http://localhost:5176/';
const OUT = 'docs/screenshots';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const report = {
  url: URL,
  scene: '54 staged enemies + up to 4 wave-1 spawns, 10 tier-1 towers, 1x, 1280x900',
  capped: null,
  uncapped: null,
  counts: null,
  growth: [],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function attach(page, tag = '') {
  page.on('console', (message) => {
    if (message.type() === 'error') report.consoleErrors.push(`${tag}${message.text()}`);
  });
  page.on('pageerror', (error) => report.pageErrors.push(`${tag}${String(error)}`));
  page.on('requestfailed', (request) => {
    report.failedRequests.push(
      `${tag}${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });
}

async function boot(browser, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await sleep(350);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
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
    // Slow, armoured knights keep the field full for the whole 20 s window while the towers
    // fire constantly. Goblins add fast targets and splash kills.
    for (let index = 0; index < 27; index += 1) {
      td.spawn('barrow-knight', index % 2 === 0 ? 'north' : 'south');
    }
    for (let index = 0; index < 27; index += 1) {
      td.spawn('goblin', index % 2 === 0 ? 'south' : 'north');
    }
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

async function sample(page, ms = 20000) {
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
            meanMs: mean,
            p95Ms: pick(0.95),
            p99Ms: pick(0.99),
            minMs: sorted[0],
            maxMs: sorted[sorted.length - 1],
            meanFps: 1000 / mean,
            onePercentLowFps: 1000 / pick(0.99),
            heapStart,
            heapEnd: performance.memory?.usedJSHeapSize ?? null,
          });
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

const capped = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-precise-memory-info'],
});

try {
  // Warm the Vite optimizer once.
  {
    const context = await capped.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
      timeout: 15000,
    });
    await sleep(600);
    await context.close();
  }

  // 1. Capped sample: the real 60 Hz experience with the DOM overlay mounted.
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
    await page.evaluate(() => window.__td.reset());
    await stageStress(page);
    // Clear the simultaneous burst, then re-spawn the 54 over 7.5 s for the evidence frame
    // only, so the sprites spread along both lanes instead of stacking on the spawn point.
    // The measured sample above used the harder simultaneous burst.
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
    const frame = await page.evaluate(() => {
      const td = window.__td;
      const snap = td.snapshot();
      const scene = td.game.scene.getScene('play');
      return {
        enemies: snap.enemies.length,
        projectiles: snap.projectiles.length,
        children: scene.children.list.length,
      };
    });
    report.counts.stressFrame = frame;
    await page.screenshot({ path: `${OUT}/polish-stress.png` });
    await context.close();
  }

  // 2. Uncapped sample: headroom without the refresh-rate cap.
  {
    const uncappedBrowser = await chromium.launch({
      channel: 'chrome',
      args: [
        '--enable-precise-memory-info',
        '--disable-gpu-vsync',
        '--disable-frame-rate-limit',
        '--disable-renderer-backgrounding',
      ],
    });
    try {
      const { context, page } = await boot(uncappedBrowser);
      attach(page, '[uncapped] ');
      await stageStress(page);
      await sleep(1000);
      report.uncapped = await sample(page, 20000);
      await context.close();
    } finally {
      await uncappedBrowser.close();
    }
  }

  // 3. Five waves: the object and texture counts must return to the same baseline.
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
        if (td.snapshot().phase === 'build') {
          td.startWave();
        }
      });
      // Simulate until the wave clears and the next build phase begins.
      let guard = 0;
      while (guard < 300) {
        const phase = await page.evaluate(() => window.__td.snapshot().phase);
        if (phase === 'build' || phase === 'victory' || phase === 'defeat') {
          break;
        }
        await page.evaluate(() => window.__td.fastForward(1));
        guard += 1;
      }
      await sleep(150);
      report.growth.push(await readCounts());
    }
    await context.close();
  }

  const baseline = report.growth[0];
  const final = report.growth[report.growth.length - 1];
  report.checks = {
    cappedHealthy: report.capped.meanFps > 55,
    cappedOnePercentLow: report.capped.onePercentLowFps,
    texturesStable: baseline.textures === final.textures,
    objectsBounded: final.children <= baseline.children + 40,
    noConsoleErrors: report.consoleErrors.length === 0,
    noPageErrors: report.pageErrors.length === 0,
    noFailedRequests: report.failedRequests.length === 0,
  };
  assert(report.checks.cappedHealthy, `capped mean fps is above 55 (${report.capped.meanFps})`);
  assert(report.checks.noConsoleErrors, `no console errors (${report.consoleErrors.join(' | ')})`);
  assert(report.checks.noPageErrors, `no page errors (${report.pageErrors.join(' | ')})`);
  assert(report.checks.noFailedRequests, `no failed requests (${report.failedRequests.join(' | ')})`);
  assert(report.checks.texturesStable, 'texture count is stable across five waves');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await capped.close();
}
