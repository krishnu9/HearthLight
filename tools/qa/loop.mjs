// A2 full loop evidence: menu -> 20 waves -> dawn victory, defeat, restart from both modals
// and mid-wave, menu round-trip, best preserved. Debug gold is used here, so this is the
// LOOP TEST, not the difficulty probe.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/loop.mjs
import {
  assert,
  attachLogs,
  launch,
  readState,
  runScript,
  shot,
  sleep,
  startPlay,
  warm,
} from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';
const BUILD_PLAN = [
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

async function overlayCount(page) {
  return page.evaluate(() => document.querySelectorAll('#ui .hl-ui').length);
}

async function saveJson(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}'));
}

async function runScriptMain() {
  await runScript(async ({ browser, report }) => {
    await warm(URL);
    const { context, page } = await launch(browser, { width: 1280, height: 900 });
    attachLogs(page, report);

    // 1. Menu ----------------------------------------------------------------------------
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
      timeout: 20000,
    });
    await sleep(600);
    const menu = await page.evaluate(() => ({
      menuActive: window.game.scene.isActive('menu'),
      hasCanvas: Boolean(document.querySelector('#game canvas')),
      title: document.title,
      handle: typeof window.__td,
    }));
    assert(menu.menuActive, 'the menu scene is active');
    assert(menu.hasCanvas, 'the canvas exists on the menu');
    report.data.menu = menu;
    report.steps.push('menu');
    await shot(page, 'qa-menu.png');

    // 2. Start a run ---------------------------------------------------------------------
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
      null,
      { timeout: 20000 },
    );
    await sleep(600);
    const boot = await readState(page);
    assert(boot.phase === 'build', `the run starts in build (got ${boot.phase})`);
    assert(boot.wave === 1, `the run starts at wave 1 (got ${boot.wave})`);
    assert(boot.gold === 220, `start gold is 220 (got ${boot.gold})`);
    assert(boot.windows === 20 && boot.maxWindows === 20, '20 lit windows at start');
    assert(boot.totalWaves === 20, `totalWaves is 20 (got ${boot.totalWaves})`);
    report.data.boot = boot;
    report.steps.push('start:build:wave-1');
    await shot(page, 'qa-play.png');

    // 3. Strong defence for the loop test ------------------------------------------------
    const built = await page.evaluate((plan) => {
      const td = window.__td;
      td.giveGold(100000);
      let placed = 0;
      const refusals = [];
      for (const [typeId, cell] of plan) {
        const result = td.placeTower(typeId, cell);
        if (result.ok) placed += 1;
        else refusals.push({ typeId, cell, reason: result.reason });
      }
      for (const tower of td.snapshot().towers) {
        td.upgrade(tower.id);
        td.upgrade(tower.id);
      }
      return {
        placed,
        refusals,
        tiers: td.snapshot().towers.map((t) => t.tier),
        goldAfter: td.snapshot().gold,
      };
    }, BUILD_PLAN);
    assert(built.placed === BUILD_PLAN.length, `all ${BUILD_PLAN.length} loop towers placed (got ${built.placed})`);
    assert(built.tiers.every((tier) => tier === 3), 'every loop tower reached tier 3');
    report.data.build = built;
    report.steps.push(`build:${built.placed}-tier3`);

    // 4. Wave 1..20 with the game clock at 3x --------------------------------------------
    await page.evaluate(() => window.__td.setSpeed(3));
    const waves = [];
    const storyByWave = {};
    let end = null;
    let guard = 0;
    let started = 0;

    while (guard < 1200) {
      guard += 1;
      const state = await readState(page);
      assert(state, 'the snapshot is readable');
      if (state.phase === 'victory' || state.phase === 'defeat') {
        end = state;
        break;
      }
      if (state.phase === 'build') {
        const startedWave = state.wave;
        const result = await page.evaluate(() => window.__td.startWave());
        assert(result.ok, `startWave at wave ${startedWave} succeeds (${result.reason})`);
        started += 1;
        const during = await readState(page);
        storyByWave[startedWave] = during.storyBeat;
        waves.push({
          wave: startedWave,
          storyBeat: during.storyBeat,
          windowsAtStart: during.windows,
          goldAtStart: during.gold,
          towers: during.towers,
        });
        if (startedWave === 1) {
          // One frame of combat for the evidence set.
          await page.evaluate(() => window.__td.fastForward(4));
          await sleep(400);
          await shot(page, 'qa-wave.png');
        }
      }
      await page.evaluate(() => window.__td.fastForward(2));
    }

    assert(end, 'the 20-wave loop ended');
    assert(end.phase === 'victory', `the full night ends in victory (got ${end.phase}: wave ${end.wave}, windows ${end.windows})`);
    assert(end.wave === 20, `victory reports wave 20 (got ${end.wave})`);
    assert(started === 20, `all 20 waves started (got ${started})`);
    assert(Boolean(storyByWave[1]), 'wave 1 shows a story beat');
    assert(Boolean(storyByWave[10]), 'wave 10 shows a story beat');
    assert(Boolean(storyByWave[20]), 'wave 20 shows a story beat');
    report.data.waves = waves;
    report.data.storyByWave = storyByWave;
    report.data.victory = end;
    report.steps.push(`end:victory:wave-${end.wave}:windows-${end.windows}`);
    await sleep(600);
    await shot(page, 'qa-victory.png');

    // Victory modal Restart ---------------------------------------------------------------
    await page.locator('[data-action="restart"]').click();
    await sleep(700);
    const afterVictoryRestart = await readState(page);
    const victoryRestartOverlays = await overlayCount(page);
    assert(afterVictoryRestart.phase === 'build' && afterVictoryRestart.wave === 1, 'victory modal Restart returns to build wave 1');
    assert(afterVictoryRestart.windows === 20, 'victory modal Restart restores 20 windows');
    assert(afterVictoryRestart.towers === 0 && afterVictoryRestart.enemies === 0, 'victory modal Restart clears the field');
    assert(victoryRestartOverlays === 1, `overlay mounted once after victory restart (got ${victoryRestartOverlays})`);
    assert(afterVictoryRestart.best.wave === 20, `best wave 20 survives the restart (got ${afterVictoryRestart.best.wave})`);
    const savedAfterVictory = await saveJson(page);
    assert(savedAfterVictory.best?.wave === 20, `best wave 20 is saved (got ${savedAfterVictory.best?.wave})`);
    report.data.afterVictoryRestart = { ...afterVictoryRestart, overlays: victoryRestartOverlays, savedBest: savedAfterVictory.best };

    // 5. Defeat: leak 20 windows ----------------------------------------------------------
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
        windowsAfter: after.windows,
        enemies: after.enemies.length,
        best: after.best,
      };
    });
    assert(defeatRun.beforeEnemies === 20, `20 enemies spawned for the defeat test (got ${defeatRun.beforeEnemies})`);
    assert(defeatRun.phase === 'defeat', `leaking 20 windows ends in defeat (got ${defeatRun.phase})`);
    assert(defeatRun.windows === 0, `all windows are dark (got ${defeatRun.windows})`);
    assert(defeatRun.best.wave === 20, `defeat does not downgrade the best wave (got ${defeatRun.best.wave})`);
    report.data.defeat = defeatRun;
    report.steps.push('defeat:windows-0');
    await sleep(700);
    await shot(page, 'qa-defeat.png');

    // Defeat modal Restart ----------------------------------------------------------------
    await page.locator('[data-action="restart"]').click();
    await sleep(600);
    const afterDefeatRestart = await readState(page);
    assert(afterDefeatRestart.phase === 'build' && afterDefeatRestart.wave === 1, 'defeat modal Restart returns to build wave 1');
    assert(afterDefeatRestart.windows === 20, 'defeat modal Restart restores 20 windows');
    assert(afterDefeatRestart.best.wave === 20, 'best wave 20 survives the defeat restart');
    report.data.afterDefeatRestart = afterDefeatRestart;
    report.steps.push('defeat-modal-restart:clean');

    // 6. Mid-wave restart from the pause modal -------------------------------------------
    const midSetup = await page.evaluate(() => {
      const td = window.__td;
      td.giveGold(2000);
      td.placeTower('lantern', { c: 7, r: 4 });
      td.startWave();
      td.fastForward(3);
      return td.snapshot();
    });
    assert(midSetup.phase === 'wave', `the run is mid-wave before the restart (got ${midSetup.phase})`);
    await page.keyboard.press('Escape');
    await sleep(400);
    const paused = await readState(page);
    assert(paused.paused === true, 'Escape opens the pause modal mid-wave');
    await page.locator('[data-action="restart"]').click();
    await sleep(600);
    const afterMidRestart = await readState(page);
    const midOverlays = await overlayCount(page);
    assert(afterMidRestart.phase === 'build' && afterMidRestart.wave === 1, 'mid-wave Restart returns to build wave 1');
    assert(afterMidRestart.windows === 20, 'mid-wave Restart restores 20 windows');
    assert(afterMidRestart.towers === 0 && afterMidRestart.enemies === 0 && afterMidRestart.projectiles === 0, 'mid-wave Restart clears every sprite-backed entity');
    assert(midOverlays === 1, `overlay mounted once after the mid-wave restart (got ${midOverlays})`);
    assert(afterMidRestart.best.wave === 20, 'best wave 20 survives the mid-wave restart');
    report.data.afterMidRestart = { ...afterMidRestart, overlays: midOverlays };
    report.steps.push('mid-wave-restart:clean');

    // 7. Menu round-trip ------------------------------------------------------------------
    await page.keyboard.press('Escape');
    await sleep(350);
    await page.locator('[data-action="menu"]').click();
    await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, {
      timeout: 20000,
    });
    await sleep(500);
    const menuReturn = await page.evaluate(() => ({
      menuActive: window.game.scene.isActive('menu'),
      handleGone: window.__td === undefined,
      overlays: document.querySelectorAll('#ui .hl-ui').length,
      saved: JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}'),
    }));
    assert(menuReturn.menuActive, 'the menu scene is active after leaving the run');
    assert(menuReturn.handleGone, 'window.__td is removed on the menu');
    assert(menuReturn.overlays === 0, `the overlay is cleaned up on the menu (got ${menuReturn.overlays})`);
    assert(menuReturn.saved.best?.wave === 20, `the best wave persists in storage (got ${menuReturn.saved.best?.wave})`);
    report.data.menuReturn = menuReturn;
    report.steps.push('menu-round-trip:clean');

    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => Boolean(window.__td) && window.__td.game.scene.isActive('play'),
      null,
      { timeout: 20000 },
    );
    await sleep(500);
    const reentry = await readState(page);
    const reentryOverlays = await overlayCount(page);
    assert(reentry.phase === 'build' && reentry.wave === 1, 're-entry starts a fresh build at wave 1');
    assert(reentry.windows === 20, 're-entry restores 20 windows');
    assert(reentryOverlays === 1, `re-entry mounts the overlay once (got ${reentryOverlays})`);
    report.data.reentry = { ...reentry, overlays: reentryOverlays };
    report.steps.push('reentry:clean');

    report.checks.fullLoop = true;
    report.checks.victory = true;
    report.checks.defeat = true;
    report.checks.restartVictory = true;
    report.checks.restartDefeat = true;
    report.checks.restartMidWave = true;
    report.checks.menuRoundTrip = true;
    report.checks.storyBeats1_10_20 = true;
    report.steps.push('pass');
    await context.close();
  });
}

await runScriptMain();
