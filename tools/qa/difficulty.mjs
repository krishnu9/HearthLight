// A2/A7 difficulty probe. Normal economy only: start at 220 gold, never call giveGold.
// A simple sensible policy buys towers beside both roads, then upgrades, and calls each wave
// early for the bonus. This is the honest difficulty check, not the debug-gold loop test.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/difficulty.mjs
import { assert, attachLogs, launch, readState, runScript, shot, sleep, startPlay, warm } from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';
// The default probe calls each wave early (a sensible player does). TD_EARLY=0 runs the same
// placement and spending policy but starts each wave immediately for no bonus, to bracket how
// much the early-call income matters.
const USE_EARLY_CALL = (process.env.TD_EARLY ?? '1') !== '0';

// Buildable cells beside both roads, alternating north and south. Ordered by expected value.
// The policy skips a cell the rules refuse and moves to the next.
const PLAN = [
  ['lantern', { c: 4, r: 2 }],
  ['lantern', { c: 4, r: 16 }],
  ['lantern', { c: 10, r: 6 }],
  ['lantern', { c: 10, r: 15 }],
  ['frost', { c: 8, r: 4 }],
  ['frost', { c: 8, r: 14 }],
  ['cider', { c: 16, r: 6 }],
  ['cider', { c: 16, r: 15 }],
  ['spear', { c: 20, r: 5 }],
  ['spear', { c: 20, r: 15 }],
  ['lantern', { c: 22, r: 8 }],
  ['lantern', { c: 22, r: 13 }],
  ['frost', { c: 22, r: 10 }],
  ['cider', { c: 22, r: 11 }],
  ['spear', { c: 14, r: 3 }],
  ['spear', { c: 14, r: 16 }],
  ['lantern', { c: 6, r: 5 }],
  ['lantern', { c: 6, r: 15 }],
  ['frost', { c: 12, r: 4 }],
  ['frost', { c: 12, r: 14 }],
];

await runScript(async ({ browser, report }) => {
  await warm(URL);
  const { context, page } = await launch(browser, { width: 1280, height: 900 });
  attachLogs(page, report);
  await startPlay(page, URL);

  const boot = await readState(page);
  assert(boot.gold === 220, `the probe starts at 220 gold (got ${boot.gold})`);
  assert(boot.towers === 0, 'the probe starts with no towers');
  assert(boot.wave === 1 && boot.phase === 'build', 'the probe starts at build wave 1');
  report.data.boot = boot;

  // Spend policy, evaluated inside the page so the decision and the action are atomic.
  const spend = () =>
    page.evaluate((plan) => {
      const td = window.__td;
      const log = { bought: [], upgraded: [], refused: [] };
      let snapshot = td.snapshot();
      const built = new Set(snapshot.towers.map((t) => `${t.typeId}:${t.cell.c},${t.cell.r}`));

      // 1. Buy the next planned towers while gold allows. The rules refuse short gold.
      for (const [typeId, cell] of plan) {
        const key = `${typeId}:${cell.c},${cell.r}`;
        if (built.has(key)) continue;
        const current = td.snapshot();
        const defCost = { lantern: 60, cider: 75, frost: 70, spear: 100 }[typeId];
        if (current.gold < defCost) break;
        const result = td.placeTower(typeId, cell);
        if (result.ok) {
          built.add(key);
          log.bought.push({ typeId, cell, goldAfter: td.snapshot().gold });
        } else {
          log.refused.push({ typeId, cell, reason: result.reason });
        }
      }

      // 2. Spend what is left on upgrades, cheapest next tier first. This keeps value flowing
      //    when no new planned cell is affordable.
      for (let pass = 0; pass < 4; pass += 1) {
        snapshot = td.snapshot();
        const candidates = snapshot.towers
          .filter((t) => t.tier < 3)
          .sort((a, b) => (a.upgradeCost ?? 1e9) - (b.upgradeCost ?? 1e9));
        let did = false;
        for (const tower of candidates) {
          if (snapshot.gold < (tower.upgradeCost ?? 1e9)) continue;
          const result = td.upgrade(tower.id);
          if (result.ok) {
            log.upgraded.push({ typeId: tower.typeId, cell: tower.cell, goldAfter: td.snapshot().gold });
            did = true;
            break;
          }
        }
        if (!did) break;
      }

      const after = td.snapshot();
      return {
        ...log,
        gold: after.gold,
        towers: after.towers.map((t) => ({ typeId: t.typeId, tier: t.tier, cell: t.cell })),
      };
    }, PLAN);

  await page.evaluate(() => window.__td.setSpeed(3));

  const waves = [];
  let end = null;
  let guard = 0;
  while (guard < 1500) {
    guard += 1;
    const state = await readState(page);
    assert(state, 'the snapshot is readable');
    if (state.phase === 'victory' || state.phase === 'defeat') {
      end = state;
      break;
    }
    if (state.phase === 'build') {
      const spendLog = await spend();
      const before = await readState(page);
      const startResult = await page.evaluate((useEarly) => {
        if (useEarly) {
          const early = window.__td.callWaveEarly();
          if (early.ok) return early;
        }
        return window.__td.startWave();
      }, USE_EARLY_CALL);
      waves.push({
        wave: before.wave,
        windows: before.windows,
        goldBeforeSpend: state.gold,
        goldAfterSpend: spendLog.gold,
        towers: spendLog.towers.length,
        bought: spendLog.bought.length,
        upgraded: spendLog.upgraded.length,
        startOk: startResult.ok,
        calledEarly: USE_EARLY_CALL,
      });
      report.data.lastSpend = spendLog;
      if (before.wave === 1) {
        await page.evaluate(() => window.__td.fastForward(4));
        await sleep(350);
        await shot(page, 'qa-difficulty-wave1.png');
      }
    }
    await page.evaluate(() => window.__td.fastForward(2));
  }

  assert(end, 'the probe ended (victory or defeat)');
  report.data.waves = waves;
  report.data.end = {
    phase: end.phase,
    waveReached: end.wave,
    windowsLeft: end.windows,
    gold: end.gold,
    towers: end.towers,
    stats: end.stats,
    best: end.best,
  };
  report.checks.usedDebugGold = false;
  report.checks.reachedWave = end.wave;
  report.checks.windowsLeft = end.windows;
  report.steps.push(`probe-end:${end.phase}:wave-${end.wave}:windows-${end.windows}:towers-${end.towers}`);

  await sleep(500);
  await shot(page, 'qa-difficulty-end.png');
  await context.close();
});
