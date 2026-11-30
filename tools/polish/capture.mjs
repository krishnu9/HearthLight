// Polish evidence screenshots. Drives the real game on the dev server with the same
// `window.__td` handle QA uses, then captures the frames listed in the polish brief.
//
// Usage: node tools/polish/capture.mjs
// Requires a dev server on http://localhost:5176/ (npm run dev -- --port 5176 --strictPort).
import { chromium } from 'playwright';

const URL = process.env.TD_URL ?? 'http://localhost:5176/';
const OUT = 'docs/screenshots';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const report = { url: URL, shots: [], checks: {}, consoleErrors: [], pageErrors: [] };

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function openPlay(browser, viewport, touch = false) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: touch });
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') report.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => report.pageErrors.push(String(error)));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await sleep(400);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(500);
  return { context, page };
}

const browser = await chromium.launch({ channel: 'chrome' });

try {
  // Warm the Vite dependency optimizer so no reload lands in the evidence.
  const warmContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const warm = await warmContext.newPage();
  await warm.goto(URL, { waitUntil: 'load' });
  await warm.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await sleep(600);
  await warmContext.close();

  // 1. Wave 5 mid-combat with effects -----------------------------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 1280, height: 900 });
    await page.evaluate(() => {
      const td = window.__td;
      td.giveGold(10000);
      const plan = [
        ['lantern', { c: 5, r: 4 }],
        ['cider', { c: 7, r: 4 }],
        ['frost', { c: 8, r: 4 }],
        ['spear', { c: 16, r: 5 }],
      ];
      for (const [typeId, cell] of plan) td.placeTower(typeId, cell);
      td.skipToWave(5);
      td.startWave();
      td.setSpeed(1);
      // A staged rush keeps the frame busy at wave 5, which is otherwise a light wave.
      for (let i = 0; i < 12; i += 1) td.spawn('goblin');
      for (let i = 0; i < 4; i += 1) td.spawn('barghest');
    });
    await sleep(4500);
    const atShot = await page.waitForFunction(
      () => {
        const s = window.__td.snapshot();
        return s.enemies.length >= 10 && s.projectiles.length >= 1
          ? { enemies: s.enemies.length, projectiles: s.projectiles.length }
          : false;
      },
      null,
      { timeout: 20000, polling: 30 },
    );
    const state = await atShot.jsonValue();
    await page.screenshot({ path: `${OUT}/polish-wave5.png` });
    report.shots.push({ file: 'polish-wave5.png', wave: 5, ...state });
    await context.close();
  }

  // 2. Boss at wave 20 --------------------------------------------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 1280, height: 900 });
    await page.evaluate(() => {
      const td = window.__td;
      td.giveGold(100000);
      const plan = [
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
      ];
      for (const [typeId, cell] of plan) td.placeTower(typeId, cell);
      for (const tower of td.snapshot().towers) {
        td.upgrade(tower.id);
      }
      td.skipToWave(20);
      td.startWave();
      td.setSpeed(3);
    });
    await page.waitForFunction(
      () => {
        const s = window.__td.snapshot();
        const boss = s.enemies.find((enemy) => enemy.typeId === 'horned-hunter');
        return Boolean(boss) && boss.x > 140;
      },
      null,
      { timeout: 90000, polling: 100 },
    );
    await page.evaluate(() => {
      window.__td.setSpeed(1);
      // Freeze the render loop without opening the UI pause modal.
      window.__td.game.loop.sleep();
    });
    await sleep(150);
    await page.screenshot({ path: `${OUT}/polish-boss.png` });
    const state = await page.evaluate(() => {
      const s = window.__td.snapshot();
      const boss = s.enemies.find((enemy) => enemy.typeId === 'horned-hunter');
      return { wave: s.waveIndex, boss: boss ? { x: Math.round(boss.x), hp: Math.round(boss.hp) } : null };
    });
    report.shots.push({ file: 'polish-boss.png', ...state });
    assert(state.boss, 'the boss is on the board for the boss shot');
    await context.close();
  }

  // 3. Victory: dawn wash, lit windows, slowed snow ---------------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 1280, height: 900 });
    await page.evaluate(() => {
      const td = window.__td;
      td.giveGold(100000);
      for (const [typeId, cell] of [
        ['lantern', { c: 7, r: 4 }],
        ['spear', { c: 16, r: 5 }],
        ['cider', { c: 7, r: 13 }],
        ['frost', { c: 17, r: 13 }],
      ]) {
        td.placeTower(typeId, cell);
      }
      td.skipToWave(20);
      td.startWave();
      td.winWave();
    });
    await sleep(2400);
    await page.screenshot({ path: `${OUT}/polish-victory.png` });
    const phase = await page.evaluate(() => window.__td.snapshot().phase);
    report.shots.push({ file: 'polish-victory.png', phase });
    assert(phase === 'victory', 'the victory shot is in the victory phase');
    await context.close();
  }

  // 4. Defeat: cold wash, dark windows, gust ----------------------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 1280, height: 900 });
    await page.evaluate(() => {
      const td = window.__td;
      td.reset();
      for (let i = 0; i < 20; i += 1) td.spawn('barghest');
      td.leakAll();
    });
    await sleep(900);
    await page.screenshot({ path: `${OUT}/polish-defeat.png` });
    const state = await page.evaluate(() => {
      const s = window.__td.snapshot();
      return { phase: s.phase, windows: s.windows };
    });
    report.shots.push({ file: 'polish-defeat.png', ...state });
    assert(state.phase === 'defeat', 'the defeat shot is in the defeat phase');
    await context.close();
  }

  // 5. Reduced motion ---------------------------------------------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 1280, height: 900 });
    const reduced = await page.evaluate(() => {
      const td = window.__td;
      td.actions.setSetting('reducedMotion', true);
      td.giveGold(4000);
      td.placeTower('lantern', { c: 7, r: 4 });
      td.placeTower('cider', { c: 7, r: 13 });
      td.skipToWave(5);
      td.startWave();
      td.setSpeed(1);
      for (let i = 0; i < 10; i += 1) td.spawn('goblin');
      return {
        setting: document.documentElement.classList.contains('reduced-motion'),
      };
    });
    await sleep(650);
    await page.screenshot({ path: `${OUT}/polish-reduced-motion.png` });
    report.shots.push({ file: 'polish-reduced-motion.png', reducedMotion: reduced.setting });
    assert(reduced.setting, 'reduced motion reaches the document root');
    await context.close();
  }

  // 6. Mobile with the rotate hint --------------------------------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 390, height: 844 }, true);
    await page.evaluate(() => {
      const td = window.__td;
      td.giveGold(400);
      td.placeTower('lantern', { c: 3, r: 4 });
      td.placeTower('frost', { c: 5, r: 4 });
      td.startWave();
    });
    await sleep(1400);
    await page.screenshot({ path: `${OUT}/polish-mobile.png` });
    const hint = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
    report.shots.push({ file: 'polish-mobile.png', ...hint });
    await context.close();
  }

  // 7. Enemy contrast: all six enemies on the path, labelled ------------------------------
  {
    const { context, page } = await openPlay(browser, { width: 1280, height: 900 });
    // Wave 9 has one Barrow Knight at the start and the next one 11.3 s later. Start the
    // wave so enemies move, clear that first spawn, then stage the six types.
    await page.evaluate(() => {
      const td = window.__td;
      td.skipToWave(9);
      td.startWave();
      td.setSpeed(1);
    });
    await sleep(250);
    await page.evaluate(() => window.__td.killAll());
    // Spawn fastest first so each enemy gets its own stretch of road, then let the slow
    // Horned Hunter walk fully on-board before the frame is captured.
    const order = ['night-rider', 'banshee', 'goblin', 'barghest', 'barrow-knight', 'horned-hunter'];
    for (const enemyId of order) {
      await page.evaluate((id) => window.__td.spawn(id), enemyId);
      await sleep(1400);
    }
    await sleep(1200);
    const staged = await page.evaluate(() => {
      const td = window.__td;
      // Freeze the render loop without opening the UI pause modal.
      td.game.loop.sleep();
      const canvas = document.querySelector('#game canvas');
      const rect = canvas.getBoundingClientRect();
      const snapshot = td.snapshot();
      const names = {
        barghest: 'Barghest',
        'night-rider': 'Night Rider',
        'barrow-knight': 'Barrow Knight',
        banshee: 'Banshee',
        goblin: 'Goblin',
        'horned-hunter': 'Horned Hunter',
      };
      const box = document.createElement('div');
      box.id = 'polish-labels';
      box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;';
      snapshot.enemies.forEach((enemy, index) => {
        const label = document.createElement('div');
        label.textContent = names[enemy.typeId] ?? enemy.typeId;
        const rawX = rect.left + (enemy.x / 1280) * rect.width;
        const rawY = rect.top + (enemy.y / 800) * rect.height;
        const sx = Math.min(Math.max(rawX, 74), rect.right - 74);
        // Alternate above and below so two neighbours never stack their labels.
        const sy = index % 2 === 0 ? rawY - 34 : rawY + 22;
        const top = Math.min(Math.max(sy, 58), rect.bottom - 26);
        label.style.cssText =
          'position:absolute;transform:translateX(-50%);padding:2px 6px;border-radius:4px;' +
          'background:rgba(7,10,18,0.9);border:1px solid #ffd166;color:#e8f0ff;' +
          'font:600 12px system-ui,sans-serif;white-space:nowrap;' +
          `left:${Math.round(sx)}px;top:${Math.round(top)}px;`;
        box.appendChild(label);
      });
      document.body.appendChild(box);
      return {
        count: snapshot.enemies.length,
        types: snapshot.enemies.map((enemy) => enemy.typeId).sort(),
      };
    });
    await sleep(150);
    await page.screenshot({ path: `${OUT}/polish-enemy-contrast.png` });
    report.shots.push({ file: 'polish-enemy-contrast.png', ...staged });
    assert(staged.count === 6, `six enemies are staged (got ${staged.count})`);
    await context.close();
  }

  report.checks.noConsoleErrors = report.consoleErrors.length === 0;
  report.checks.noPageErrors = report.pageErrors.length === 0;
  assert(report.checks.noConsoleErrors, `no console errors (${report.consoleErrors.join(' | ')})`);
  assert(report.checks.noPageErrors, `no page errors (${report.pageErrors.join(' | ')})`);
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
