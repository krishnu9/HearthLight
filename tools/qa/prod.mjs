// A1 production evidence. Serves the built dist/ through vite preview on 6175 and proves the
// relative `base: './'` asset URLs, the menu, the canvas, every runtime texture, a started
// run and a clean console/failed-request log.
//
// Usage: TD_PROD_URL=http://localhost:6175/ node tools/qa/prod.mjs
import sharp from 'sharp';
import { assert, attachLogs, launch, readState, runScript, shot, sleep, startPlay, warm } from './lib.mjs';

const URL = process.env.TD_PROD_URL ?? 'http://localhost:6175/';

await runScript(async ({ browser, report }) => {
  await warm(URL);
  const { context, page } = await launch(browser, { width: 1280, height: 900 });
  attachLogs(page, report);

  const pngResponses = [];
  page.on('response', (response) => {
    const url = response.url();
    if (/\.(png|css|js)(\?|$)/.test(url)) pngResponses.push({ url, status: response.status() });
  });

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
  await sleep(900);

  const menu = await page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    const box = canvas?.getBoundingClientRect();
    return {
      title: document.title,
      menuActive: window.game.scene.isActive('menu'),
      hasCanvas: Boolean(canvas),
      canvasBox: box ? { left: box.left, top: box.top, width: box.width, height: box.height } : null,
      canvasRole: canvas?.getAttribute('role') ?? null,
      canvasLabel: canvas?.getAttribute('aria-label') ?? null,
      uiMounted: document.querySelectorAll('#ui .hl-ui').length,
      textureCount: Object.keys(window.game.textures.list).length,
      booted: window.game.isBooted,
    };
  });
  assert(menu.menuActive, 'the production menu scene is active');
  assert(menu.hasCanvas && menu.canvasBox.width > 1000, 'the production canvas is laid out');
  assert(menu.uiMounted === 0, `the overlay is not mounted on the menu (got ${menu.uiMounted})`);
  assert(menu.booted, 'the production game is booted');
  report.data.menu = menu;
  await shot(page, 'qa-production-menu.png');

  // No load-error screen: every runtime texture key is loaded from the relative URLs.
  const textures = await page.evaluate(() => {
    const expected = [];
    for (const id of ['lantern', 'cider', 'frost', 'spear']) for (const t of [1, 2, 3]) expected.push(`tower.${id}.t${t}`);
    for (const id of ['barghest', 'night-rider', 'barrow-knight', 'banshee', 'goblin', 'horned-hunter']) expected.push(`enemy.${id}`);
    for (const key of ['proj.lantern', 'proj.cider', 'proj.bell', 'proj.spear', 'fx.hit', 'fx.explosion', 'fx.slow', 'fx.leak', 'terrain.snow', 'terrain.path', 'terrain.village', 'village.square', 'backdrop.snow', 'ui.pause', 'ui.play', 'ui.speed', 'ui.gold', 'ui.window', 'ui.target', 'ui.sell', 'ui.upgrade']) expected.push(key);
    const loaded = Object.keys(window.game.textures.list);
    const pending = window.game.textures.getTextureKeys ? null : null;
    return { expected: expected.length, missing: expected.filter((key) => !loaded.includes(key)), loadedCount: loaded.length };
  });
  assert(textures.missing.length === 0, `every runtime texture key loads in production (missing ${textures.missing.join(', ')})`);
  report.data.textures = textures;

  // Play a short run in production.
  await startPlay(page, URL);
  const boot = await readState(page);
  assert(boot.phase === 'build' && boot.wave === 1 && boot.gold === 220, `the production run starts correctly (${JSON.stringify({ phase: boot.phase, wave: boot.wave, gold: boot.gold })})`);
  const playOverlays = await page.evaluate(() => document.querySelectorAll('#ui .hl-ui').length);
  assert(playOverlays === 1, `the overlay mounts once in the production run (got ${playOverlays})`);
  await page.evaluate(() => {
    const td = window.__td;
    td.giveGold(1000);
    td.placeTower('lantern', { c: 7, r: 4 });
    td.placeTower('frost', { c: 17, r: 13 });
    td.startWave();
    td.fastForward(6);
  });
  await sleep(500);
  const playing = await readState(page);
  assert(playing.phase === 'wave', `the production build runs a wave (got ${playing.phase})`);
  assert(playing.enemies > 0, 'enemies are on the board in production');
  report.data.playing = { phase: playing.phase, wave: playing.wave, enemies: playing.enemies, towers: playing.towers };

  const alive = await page.screenshot();
  const meta = await sharp(alive).metadata();
  const stats = await sharp(alive).stats();
  const stddev = stats.channels.slice(0, 3).map((c) => Math.round(c.stdev));
  assert(Math.max(...stddev) > 6, `the production frame is not blank (stddev ${stddev})`);
  report.data.frame = { width: meta.width, height: meta.height, stddev };
  await shot(page, 'qa-production-play.png');

  const pngStatuses = pngResponses.filter((row) => /\.png(\?|$)/.test(row.url));
  const badPngs = pngStatuses.filter((row) => row.status >= 400);
  assert(badPngs.length === 0, `every production PNG request succeeds (${JSON.stringify(badPngs.slice(0, 5))})`);
  assert(pngStatuses.length >= 39, `at least 39 PNGs load in production (got ${pngStatuses.length})`);
  report.data.requests = {
    pngs: pngStatuses.length,
    scripts: pngResponses.filter((row) => /\.js(\?|$)/.test(row.url)).length,
    styles: pngResponses.filter((row) => /\.css(\?|$)/.test(row.url)).length,
    sample: pngStatuses.slice(0, 6),
  };

  report.checks.productionMenu = true;
  report.checks.productionRun = true;
  report.checks.relativeAssets = true;
  report.checks.canvasDrawn = true;
  report.steps.push('pass');
  await context.close();
});
