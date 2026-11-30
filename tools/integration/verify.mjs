// Hearthlight integration evidence. Drives the real game through menu, build, all 20 waves,
// victory, defeat and restart, and captures the screenshots the integration brief asks for.
//
// Usage: node tools/integration/verify.mjs
// Requires a dev server on http://localhost:5174/ (npm run dev -- --port 5174 --strictPort).
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const URL = process.env.TD_URL ?? 'http://localhost:5174/';
const OUT = 'docs/screenshots';

const report = {
  url: URL,
  steps: [],
  phases: {},
  placedTowers: 0,
  towerTiers: [],
  victory: false,
  defeat: false,
  restartClean: false,
  menuRoundTrip: false,
  selection: { selected: false, cleared: false },
  fps: null,
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readState(page) {
  return page.evaluate(() => {
    const td = window.__td;
    if (!td) return null;
    const s = td.snapshot();
    return {
      phase: s.phase,
      wave: s.waveIndex,
      windows: s.windows,
      gold: s.gold,
      towers: s.towers.length,
      enemies: s.enemies.length,
      projectiles: s.projectiles.length,
    };
  });
}

async function canvasPoint(page, worldX, worldY) {
  const rect = await page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  });
  assert(rect, 'the canvas exists');
  return {
    x: rect.left + (worldX / 1280) * rect.width,
    y: rect.top + (worldY / 800) * rect.height,
  };
}

const browser = await chromium.launch({ channel: 'chrome' });

try {
  await mkdir(OUT, { recursive: true });

  // Warm the Vite dependency optimizer before the measured run. A first load after an
  // optimizer pass aborts the old dependency request while it reloads; that is a dev-server
  // artifact, not a game failure, so it must not land in the evidence.
  const warm = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await warm.goto(URL, { waitUntil: 'load' });
  await warm.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await sleep(600);
  await warm.close();

  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  page.on('console', (message) => {
    if (message.type() === 'error') report.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => report.pageErrors.push(String(error)));
  page.on('requestfailed', (request) => {
    report.failedRequests.push(
      `${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });

  // 1. Menu -------------------------------------------------------------------------------
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await sleep(500);
  await page.screenshot({ path: `${OUT}/integration-menu.png` });
  report.steps.push('menu');

  // 2. Start and check the run ------------------------------------------------------------
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(700);

  const boot = await page.evaluate(() => {
    const td = window.__td;
    const s = td.snapshot();
    return {
      booted: td.game.isBooted,
      phase: s.phase,
      wave: s.waveIndex,
      gold: s.gold,
      windows: s.windows,
    };
  });
  assert(boot.booted, 'window.__td.game.isBooted');
  assert(boot.phase === 'build' && boot.wave === 1, 'the run starts in build at wave 1');
  report.phases.start = boot;
  report.steps.push(`start:${boot.phase}:wave-${boot.wave}`);

  // 3. Build (place 10 towers, upgrade every one to tier 3) -------------------------------
  const built = await page.evaluate(() => {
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
    let placed = 0;
    for (const [typeId, cell] of plan) {
      if (td.placeTower(typeId, cell).ok) placed += 1;
    }
    for (const tower of td.snapshot().towers) {
      td.upgrade(tower.id);
      td.upgrade(tower.id);
    }
    return {
      placed,
      tiers: td.snapshot().towers.map((t) => ({ id: t.id, type: t.typeId, tier: t.tier })),
    };
  });
  assert(built.placed >= 6 && built.placed <= 10, `placed 6-10 towers (placed ${built.placed})`);
  assert(
    built.tiers.every((tower) => tower.tier === 3),
    'every placed tower reached tier 3',
  );
  report.placedTowers = built.placed;
  report.towerTiers = built.tiers;
  await sleep(400);

  // Canvas selection: click a placed tower so the build shot shows the range and selection
  // rings, then clear the selection on empty ground.
  const towerPoint = await canvasPoint(page, 7.5 * 32, 80 + 4.5 * 32);
  await page.mouse.click(towerPoint.x, towerPoint.y);
  await sleep(350);
  const selected = await page.evaluate(() => window.__td.uiState().selectedTowerId);
  report.selection.selected = Boolean(selected);
  assert(Boolean(selected), 'clicking a tower selects it on the canvas');
  await page.screenshot({ path: `${OUT}/integration-build.png` });
  report.steps.push(`build:${built.placed}-towers+selected`);

  const emptyPoint = await canvasPoint(page, 1.5 * 32, 80 + 1.5 * 32);
  await page.mouse.click(emptyPoint.x, emptyPoint.y);
  await sleep(350);
  const cleared = await page.evaluate(() => window.__td.uiState().selectedTowerId);
  report.selection.cleared = cleared === null;
  assert(cleared === null, 'clicking empty ground clears the selection');

  // 4. Run all 20 waves -------------------------------------------------------------------
  await page.evaluate(() => window.__td.setSpeed(3));
  let tookWaveShot = false;
  let ended = null;

  for (let guard = 0; guard < 900; guard += 1) {
    const state = await readState(page);
    assert(state, 'window.__td snapshot is readable');
    if (state.phase === 'victory' || state.phase === 'defeat') {
      ended = state;
      report.steps.push(`end:${state.phase}:wave-${state.wave}:windows-${state.windows}`);
      break;
    }

    if (state.phase === 'build') {
      const startingWave = state.wave;
      await page.evaluate(() => window.__td.startWave());
      report.steps.push(`start-wave:${startingWave}`);

      if (!tookWaveShot && startingWave === 5) {
        // Slow the clock so one frame can catch enemies in range, shots in flight and hit FX.
        await page.evaluate(() => window.__td.setSpeed(1));
        await page.evaluate(() => window.__td.fastForward(5));
        // Let the build-action toast fade so it does not cover the combat frame.
        await sleep(2600);
        const mid = await readState(page);
        await page.screenshot({ path: `${OUT}/integration-wave.png` });
        report.steps.push(`wave-5-mid-combat:wave-${mid?.wave}:enemies-${mid?.enemies}`);
        tookWaveShot = true;
        await page.evaluate(() => window.__td.setSpeed(3));
        continue;
      }

      if (report.fps === null && startingWave === 13) {
        // The 54-enemy rush is the reference scene for the frame sample.
        await page.evaluate(() => window.__td.fastForward(3));
        report.fps = await page.evaluate(
          () =>
            new Promise((resolve) => {
              let frames = 0;
              const start = performance.now();
              const tick = () => {
                frames += 1;
                if (performance.now() - start < 3000) {
                  requestAnimationFrame(tick);
                } else {
                  resolve(Math.round((frames / (performance.now() - start)) * 1000 * 10) / 10);
                }
              };
              requestAnimationFrame(tick);
            }),
        );
        report.steps.push(`fps-sample:wave-13:${report.fps}`);
        continue;
      }
    }

    await page.evaluate(() => window.__td.fastForward(2));
  }

  assert(ended, 'the wave loop finished');
  assert(tookWaveShot, 'wave 5 was captured mid-combat');
  assert(ended.phase === 'victory', `the full night ends in victory (got ${ended.phase})`);
  report.victory = ended.phase === 'victory';
  report.phases.victory = ended;

  await sleep(500);
  await page.screenshot({ path: `${OUT}/integration-victory.png` });

  // 5. Defeat: reset, spawn 20 enemies, leak them all -------------------------------------
  const defeatRun = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    for (let i = 0; i < 20; i += 1) td.spawn('barghest');
    const before = td.snapshot();
    td.leakAll();
    const after = td.snapshot();
    return {
      beforeEnemies: before.enemies.length,
      beforeWindows: before.windows,
      phase: after.phase,
      windows: after.windows,
      enemies: after.enemies.length,
    };
  });
  await sleep(600);
  assert(defeatRun.beforeEnemies === 20, '20 enemies spawned for the defeat test');
  assert(defeatRun.phase === 'defeat', `leaking every window ends in defeat (got ${defeatRun.phase})`);
  assert(defeatRun.windows === 0, 'every window is dark');
  report.defeat = defeatRun.phase === 'defeat';
  report.phases.defeat = defeatRun;
  await page.screenshot({ path: `${OUT}/integration-defeat.png` });
  report.steps.push(`defeat:windows-${defeatRun.windows}`);

  // 6. Restart from the defeat modal, then the Menu round-trip ----------------------------
  await page.getByRole('button', { name: 'Restart' }).click();
  await sleep(500);
  const restart = await page.evaluate(() => {
    const td = window.__td;
    const s = td.snapshot();
    return {
      phase: s.phase,
      wave: s.waveIndex,
      windows: s.windows,
      towers: s.towers.length,
      enemies: s.enemies.length,
      projectiles: s.projectiles.length,
      overlays: document.querySelectorAll('#ui .hl-ui').length,
      legacy: window.__td !== undefined,
    };
  });
  assert(restart.phase === 'build' && restart.wave === 1, 'modal Restart returns to build at wave 1');
  assert(restart.windows === 20, 'restart restores all 20 windows');
  assert(restart.towers === 0 && restart.enemies === 0, 'restart clears towers and enemies');
  assert(restart.overlays === 1, `the overlay is mounted exactly once (found ${restart.overlays})`);
  assert(restart.legacy, 'the debug handle survives a restart');
  report.restartClean = true;
  report.phases.restart = restart;
  report.steps.push('modal-restart:clean');

  // Pause -> Menu -> MenuScene, then Enter -> play again. No stale handle, no double mount.
  await page.getByRole('button', { name: 'Pause' }).click();
  await sleep(350);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await sleep(400);
  const backToMenu = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}');
    return {
      menuActive: window.game?.scene?.isActive('menu') ?? false,
      handleGone: window.__td === undefined,
      overlays: document.querySelectorAll('#ui .hl-ui').length,
      bestWave: saved.best?.wave ?? 0,
    };
  });
  assert(backToMenu.menuActive, 'the menu scene is active after leaving the run');
  assert(backToMenu.handleGone, 'the debug handle is removed on the menu');
  assert(backToMenu.overlays === 0, 'the overlay is cleaned up on the menu');
  assert(backToMenu.bestWave === 20, `the best run persists (wave ${backToMenu.bestWave})`);

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(500);
  const reentry = await page.evaluate(() => {
    const s = window.__td.snapshot();
    return {
      phase: s.phase,
      wave: s.waveIndex,
      windows: s.windows,
      overlays: document.querySelectorAll('#ui .hl-ui').length,
    };
  });
  assert(reentry.phase === 'build' && reentry.wave === 1, 're-entry starts a fresh build at wave 1');
  assert(reentry.windows === 20, 're-entry restores 20 windows');
  assert(reentry.overlays === 1, `re-entry mounts the overlay once (found ${reentry.overlays})`);
  report.menuRoundTrip = true;
  report.steps.push('menu-round-trip:clean');

  // Interactive controls on the fresh run: card -> canvas placement, refusal toast,
  // keyboard upgrade, disarmed Escape, overlay start, Escape pause and modal Resume.
  await page.locator('.hl-card[data-type="lantern"]').click();
  await sleep(250);
  const armed = await page.evaluate(() => window.__td.uiState().placingType);
  assert(armed === 'lantern', 'the build card arms a tower type');

  const pathPoint = await canvasPoint(page, 5.5 * 32, 80 + 3.5 * 32);
  await page.mouse.click(pathPoint.x, pathPoint.y);
  await sleep(300);
  const refusal = await page.evaluate(() => {
    const toast = document.getElementById('toast');
    return { text: toast?.textContent ?? '', visible: toast?.dataset.visible ?? 'false' };
  });
  assert(
    refusal.visible === 'true' && /road/i.test(refusal.text),
    `a path placement is refused with a toast (got "${refusal.text}")`,
  );

  const buildPoint = await canvasPoint(page, 1.5 * 32, 80 + 1.5 * 32);
  await page.mouse.click(buildPoint.x, buildPoint.y);
  await sleep(350);
  const placed = await page.evaluate(() => {
    const s = window.__td.snapshot();
    return { towers: s.towers.length, gold: s.gold };
  });
  assert(placed.towers === 1, 'a canvas click places the armed tower');
  assert(placed.gold < 220, 'placing spends gold');

  await page.keyboard.press('u');
  await sleep(300);
  const upgraded = await page.evaluate(() => window.__td.snapshot().towers[0]?.tier ?? 0);
  assert(upgraded === 2, 'U upgrades the selected tower');

  await page.keyboard.press('Escape');
  await sleep(250);
  const disarmed = await page.evaluate(() => window.__td.uiState().placingType);
  assert(disarmed === null, 'Escape cancels placement first');

  await page.getByRole('button', { name: 'Start wave' }).click();
  await sleep(350);
  const wavePhase = await page.evaluate(() => window.__td.snapshot().phase);
  assert(wavePhase === 'wave', 'Start wave begins the wave');

  await page.keyboard.press('Escape');
  await sleep(350);
  const paused = await page.evaluate(() => window.__td.snapshot().paused);
  assert(paused === true, 'Escape pauses the run with nothing armed');
  await page.locator('[data-action="resume"]').click();
  await sleep(300);
  const resumed = await page.evaluate(() => window.__td.snapshot().paused);
  assert(resumed === false, 'Resume unpauses the run');
  report.steps.push('interactive:place-refuse-upgrade-start-pause');

  // Debug helpers QA depends on: gold, skip, fast-forward, reset, spawn, kill and win.
  const debugApi = await page.evaluate(() => {
    const td = window.__td;
    const goldBefore = td.snapshot().gold;
    td.giveGold(50);
    const gold = td.snapshot().gold;
    td.skipToWave(10);
    const skipped = td.snapshot();
    td.fastForward(1);
    const afterFastForward = td.snapshot().phase;
    td.reset();
    const reset = td.snapshot();
    return {
      goldBefore,
      gold,
      skippedWave: skipped.waveIndex,
      skippedPhase: skipped.phase,
      afterFastForward,
      resetWave: reset.waveIndex,
      resetPhase: reset.phase,
      resetGold: reset.gold,
    };
  });
  assert(
    debugApi.gold === debugApi.goldBefore + 50,
    `giveGold adds gold (${debugApi.goldBefore} -> ${debugApi.gold})`,
  );
  assert(
    debugApi.skippedWave === 10 && debugApi.skippedPhase === 'build',
    'skipToWave enters build at the requested wave',
  );
  assert(debugApi.afterFastForward === 'build', 'fastForward runs without waiting');
  assert(
    debugApi.resetWave === 1 && debugApi.resetPhase === 'build' && debugApi.resetGold === 220,
    'reset returns a fresh run',
  );

  const debugCombat = await page.evaluate(() => {
    const td = window.__td;
    td.startWave();
    td.spawn('barghest', 'north');
    const withEnemy = td.snapshot().enemies.length;
    td.killAll();
    const afterKill = td.snapshot().enemies.length;
    td.winWave();
    const afterWin = td.snapshot();
    return {
      withEnemy,
      afterKill,
      winPhase: afterWin.phase,
      winWave: afterWin.waveIndex,
    };
  });
  assert(debugCombat.withEnemy >= 1, 'spawn adds an enemy');
  assert(debugCombat.afterKill === 0, 'killAll clears the field');
  assert(
    debugCombat.winPhase === 'build' && debugCombat.winWave === 2,
    'winWave clears the wave and advances to build for wave 2',
  );
  report.steps.push('debug-api:gold-skip-fastforward-reset-spawn-kill-win');

  // Settings wiring: a mute toggle and reduced motion persist and reach the document root.
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.locator('[data-action="settings"]').click();
  await sleep(300);
  await page.locator('[data-setting="muted"]').click();
  await page.locator('[data-setting="reducedMotion"]').click();
  await sleep(300);
  const settings = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}');
    return {
      muted: saved.settings?.muted ?? false,
      reducedMotion: saved.settings?.reducedMotion ?? false,
      rootClass: document.documentElement.classList.contains('reduced-motion'),
    };
  });
  assert(settings.muted === true, 'mute persists through setSetting');
  assert(settings.reducedMotion === true, 'reduced motion persists through setSetting');
  assert(settings.rootClass === true, 'reduced motion reaches the document root');
  // Restore the default settings and leave the modal.
  await page.locator('[data-setting="muted"]').click();
  await page.locator('[data-setting="reducedMotion"]').click();
  await sleep(200);
  await page.locator('[data-action="settings-back"]').click();
  await sleep(200);
  await page.locator('[data-action="resume"]').click();
  await sleep(250);
  report.steps.push('settings:mute-reduced-motion-persist');

  // 7. Mobile: 390x844 with the compact sheet hidden and a touch tap that places a tower --
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
  });
  const mobile = await mobileContext.newPage();
  mobile.on('console', (message) => {
    if (message.type() === 'error') report.consoleErrors.push(`[mobile] ${message.text()}`);
  });
  mobile.on('pageerror', (error) => report.pageErrors.push(`[mobile] ${String(error)}`));
  mobile.on('requestfailed', (request) => {
    report.failedRequests.push(
      `[mobile] ${request.method()} ${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
    );
  });

  await mobile.goto(URL, { waitUntil: 'load' });
  await mobile.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
    timeout: 15000,
  });
  await mobile.keyboard.press('Enter');
  await mobile.waitForFunction(
    () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(500);
  await mobile.evaluate(() => {
    const td = window.__td;
    td.giveGold(400);
    td.placeTower('lantern', { c: 3, r: 4 });
    td.placeTower('frost', { c: 5, r: 4 });
    td.startWave();
    td.fastForward(7);
  });
  // Let the placement toast fade so the compact sheet head is not covered.
  await sleep(2900);
  const hide = mobile.getByRole('button', { name: 'Collapse the bottom panel' });
  if ((await hide.count()) > 0) {
    await hide.first().click();
  }
  await sleep(400);
  await mobile.screenshot({ path: `${OUT}/integration-mobile.png` });
  report.steps.push('mobile:sheet-hidden');

  // A touch tap places an armed tower on the small board.
  const mobileBefore = await mobile.evaluate(() => window.__td.snapshot().towers.length);
  await mobile.evaluate(() => window.__td.selectType('lantern'));
  const tapPoint = await canvasPoint(mobile, 2.5 * 32, 80 + 1.5 * 32);
  await mobile.touchscreen.tap(tapPoint.x, tapPoint.y);
  await sleep(400);
  const mobileAfter = await mobile.evaluate(() => window.__td.snapshot().towers.length);
  assert(mobileAfter === mobileBefore + 1, 'a touch tap places a tower on the mobile board');
  report.mobileTouch = true;
  report.steps.push(`mobile:touch-place:${mobileBefore}->${mobileAfter}`);
  await mobileContext.close();

  // 8. Report -----------------------------------------------------------------------------
  assert(report.consoleErrors.length === 0, 'no console errors');
  assert(report.pageErrors.length === 0, 'no page errors');
  assert(report.failedRequests.length === 0, 'no failed requests');
  assert(report.victory, 'victory was reached');
  assert(report.defeat, 'defeat was reached');
  assert(report.restartClean, 'restart is clean');
  assert(report.menuRoundTrip, 'the menu round-trip is clean');
  assert(report.fps !== null && report.fps > 40, `frame sample is healthy (${report.fps} fps)`);

  report.steps.push('pass');
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.steps.push('fail');
  report.error = String(error && error.stack ? error.stack : error);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
