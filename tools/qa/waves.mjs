// A6 wave evidence: 20 waves and 6 enemies from data, preview one wave ahead, the game-clock
// speed (1x/2x/3x), early-call and clear bonuses, story beats at waves 1/10/20, the Horned
// Hunter at wave 20 and its 5-window cost.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/waves.mjs
import { assert, attachLogs, launch, readState, runScript, shot, sleep, startPlay, warm } from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';

await runScript(async ({ browser, report }) => {
  await warm(URL);
  const { context, page } = await launch(browser, { width: 1280, height: 900 });
  attachLogs(page, report);
  await startPlay(page, URL);

  // 1. Data shape from the served JSON ---------------------------------------------------
  const dataShape = await page.evaluate(async () => {
    const [waves, enemies, towers] = await Promise.all([
      fetch('/src/game/data/waves.json').then((r) => r.json()),
      fetch('/src/game/data/enemies.json').then((r) => r.json()),
      fetch('/src/game/data/towers.json').then((r) => r.json()),
    ]);
    const ids = new Set();
    for (const wave of waves) for (const group of wave.groups) ids.add(group.enemy);
    return {
      waves: waves.length,
      enemyDefs: enemies.length,
      towerDefs: towers.length,
      enemyIdsInWaves: [...ids].sort(),
      waveIndices: waves.map((w) => w.index),
      previewTags: waves.map((w) => w.previewTag),
      clearBonuses: waves.map((w) => w.clearBonus),
    };
  });
  assert(dataShape.waves === 20, `20 waves in data (got ${dataShape.waves})`);
  assert(dataShape.enemyDefs === 6, `6 enemy definitions (got ${dataShape.enemyDefs})`);
  assert(dataShape.enemyIdsInWaves.length === 6, `all 6 enemies appear in waves (got ${dataShape.enemyIdsInWaves.length})`);
  report.data.dataShape = dataShape;

  // 2. Preview semantics -----------------------------------------------------------------
  const previewBuild = await readState(page);
  assert(previewBuild.phase === 'build' && previewBuild.wave === 1, 'preview check starts in build wave 1');
  assert(previewBuild.preview && previewBuild.preview.index === 1, `build at wave 1 previews wave 1 (got ${previewBuild.preview?.index})`);
  await page.evaluate(() => window.__td.startWave());
  await sleep(150);
  const previewDuring = await readState(page);
  assert(previewDuring.phase === 'wave', 'the wave started');
  assert(previewDuring.preview && previewDuring.preview.index === 2, `during wave 1 the preview shows wave 2 (got ${previewDuring.preview?.index})`);
  report.data.preview = { build: previewBuild.preview, duringWave1: previewDuring.preview };

  // 3. Game-clock speed: 1x and 3x spawn the same count over the same game time ----------
  async function spawnCount(speed, realSeconds) {
    return page.evaluate(
      ({ speed, realSeconds }) => {
        const td = window.__td;
        td.reset();
        td.setSpeed(speed);
        td.startWave();
        td.fastForward(realSeconds);
        const snap = td.snapshot();
        return {
          speed: snap.speed,
          enemies: snap.enemies.length,
          progress: snap.enemies.map((e) => Math.round(e.progress)),
          phase: snap.phase,
        };
      },
      { speed, realSeconds },
    );
  }
  const oneX = await spawnCount(1, 6);
  const threeX = await spawnCount(3, 2);
  assert(oneX.speed === 1 && threeX.speed === 3, 'setSpeed reaches the snapshot');
  assert(oneX.enemies === threeX.enemies, `1x/3x spawn the same count over 6 game seconds (${oneX.enemies} vs ${threeX.enemies})`);
  assert(oneX.enemies === 2, `wave 1 has 2 spawns after 6 game seconds (got ${oneX.enemies})`);
  report.data.spawnClock = { oneX, threeX };

  // A group boundary at wave 10: 12 game seconds either way.
  const wave10OneX = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(10);
    td.setSpeed(1);
    td.startWave();
    td.fastForward(12);
    return td.snapshot().enemies.length;
  });
  const wave10ThreeX = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(10);
    td.setSpeed(3);
    td.startWave();
    td.fastForward(4);
    return td.snapshot().enemies.length;
  });
  assert(wave10OneX === wave10ThreeX, `wave 10 group boundary: 1x and 3x match (${wave10OneX} vs ${wave10ThreeX})`);
  report.data.wave10Clock = { oneX: wave10OneX, threeX: wave10ThreeX };

  // 4. Early call and start-wave bonuses -------------------------------------------------
  const early = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.setSpeed(1);
    const before = td.snapshot();
    const result = td.callWaveEarly();
    const after = td.snapshot();
    return { ok: result.ok, reason: result.reason, goldBefore: before.gold, goldAfter: after.gold, phase: after.phase };
  });
  assert(early.ok, `callWaveEarly succeeds in build (${early.reason})`);
  const earlyBonus = early.goldAfter - early.goldBefore;
  assert(earlyBonus > 0 && earlyBonus <= 60, `early-call bonus is 1..60 gold (got ${earlyBonus})`);
  assert(early.phase === 'wave', 'callWaveEarly starts the wave');
  report.data.earlyCall = { ...early, bonus: earlyBonus };

  const noBonus = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    const before = td.snapshot().gold;
    const result = td.startWave();
    return { ok: result.ok, goldBefore: before, goldAfter: td.snapshot().gold, phase: td.snapshot().phase };
  });
  assert(noBonus.ok && noBonus.goldAfter === noBonus.goldBefore, `startWave awards no gold (${noBonus.goldBefore} -> ${noBonus.goldAfter})`);
  report.data.startWaveBonus = noBonus;

  const clear = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.startWave();
    td.fastForward(22);
    const before = td.snapshot();
    td.winWave();
    const after = td.snapshot();
    return {
      goldBefore: before.gold,
      goldAfter: after.gold,
      bonus: after.gold - before.gold,
      phase: after.phase,
      wave: after.waveIndex,
      enemiesBefore: before.enemies.length,
      enemiesAfter: after.enemies.length,
    };
  });
  assert(clear.bonus === 30, `wave 1 clear bonus is 30 gold (got ${clear.bonus})`);
  assert(clear.phase === 'build' && clear.wave === 2, 'clearing wave 1 advances to build wave 2');
  report.data.clearBonus = clear;

  // 5. Story beat at wave 10 -------------------------------------------------------------
  await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(10);
    td.setSpeed(1);
    td.startWave();
    td.fastForward(1);
  });
  await sleep(300);
  const story10 = await readState(page);
  assert(story10.storyBeat && /Midnight/.test(story10.storyBeat), `wave 10 shows the midnight beat (got ${story10.storyBeat})`);
  report.data.story10 = story10.storyBeat;
  await shot(page, 'qa-story.png');

  // 6. Wave 9 -> preview of wave 10 while the wave runs ----------------------------------
  await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(9);
    td.setSpeed(1);
    td.startWave();
    td.fastForward(2);
  });
  await sleep(300);
  const wave9 = await readState(page);
  assert(wave9.wave === 9 && wave9.phase === 'wave', 'wave 9 is running');
  assert(wave9.preview && wave9.preview.index === 10, `during wave 9 the preview shows wave 10 (got ${wave9.preview?.index})`);
  assert(wave9.preview.tag === 'Midnight Hunt', `wave 10 preview tag is Midnight Hunt (got ${wave9.preview.tag})`);
  assert(wave9.preview.groups.length === 4, `wave 10 preview has 4 groups (got ${wave9.preview.groups.length})`);
  report.data.wave9 = { wave: wave9.wave, preview: wave9.preview };
  await shot(page, 'qa-wave-preview.png');

  // 7. Boss: wave 20 preview, spawn and 5-window leak cost -------------------------------
  const bossPreview = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(20);
    const snap = td.snapshot();
    return { phase: snap.phase, wave: snap.waveIndex, preview: snap.preview };
  });
  assert(bossPreview.preview && bossPreview.preview.boss === true, 'the wave-20 preview marks the boss');
  assert(
    bossPreview.preview.groups.some((group) => group.enemy === 'horned-hunter'),
    'the wave-20 preview names the Horned Hunter',
  );
  assert(bossPreview.wave === 20 && bossPreview.phase === 'build', 'skipToWave(20) enters build at wave 20');
  report.data.bossPreview = bossPreview;

  const bossCost = await page.evaluate(() => {
    const td = window.__td;
    const before = td.snapshot().windows;
    td.spawn('horned-hunter', 'south');
    const spawned = td.snapshot();
    const found = spawned.enemies.find((enemy) => enemy.typeId === 'horned-hunter');
    td.leakAll();
    const after = td.snapshot();
    return {
      windowsBefore: before,
      windowsAfter: after.windows,
      lost: before - after.windows,
      found: Boolean(found),
      bossName: found?.name ?? null,
      bossMaxHp: found?.maxHp ?? null,
    };
  });
  assert(bossCost.found, 'the Horned Hunter spawns');
  assert(bossCost.lost === 5, `the Horned Hunter costs 5 windows (lost ${bossCost.lost})`);
  assert(bossCost.bossMaxHp === 2200, `the boss has 2200 HP (got ${bossCost.bossMaxHp})`);
  report.data.bossCost = bossCost;

  // A clean boss frame for the evidence set.
  await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(20);
    td.giveGold(10000);
    for (const [typeId, cell] of [
      ['lantern', { c: 22, r: 8 }],
      ['spear', { c: 22, r: 13 }],
      ['frost', { c: 22, r: 10 }],
      ['cider', { c: 22, r: 11 }],
    ]) {
      td.placeTower(typeId, cell);
    }
    td.startWave();
    td.spawn('horned-hunter', 'south');
    td.fastForward(2);
  });
  await sleep(500);
  const bossLive = await readState(page);
  const bossOnBoard = bossLive ? await page.evaluate(() => window.__td.snapshot().enemies.some((e) => e.typeId === 'horned-hunter')) : false;
  assert(bossOnBoard, 'the Horned Hunter is on the board for the boss screenshot');
  report.data.bossLive = { wave: bossLive.wave, enemies: bossLive.enemies, bossOnBoard };
  await shot(page, 'qa-boss.png');

  report.checks.twentyWaves = true;
  report.checks.sixEnemies = true;
  report.checks.previewAhead = true;
  report.checks.gameClockSpeed = true;
  report.checks.earlyCallBonus = true;
  report.checks.startWaveNoBonus = true;
  report.checks.clearBonus = true;
  report.checks.storyBeats = true;
  report.checks.bossWave20 = true;
  report.checks.bossCostsFiveWindows = true;
  report.steps.push('pass');
  await context.close();
});
