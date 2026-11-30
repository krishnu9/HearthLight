// D7/D8 gate: a mouse-free tower flow (1, arrows, Enter, ], U, S) plus the three menu audio
// label states. Proves the cycle-tower listener, the tower panel, upgrade/sell by keyboard,
// and the engine-derived menu label.
//
// Usage: node tools/integration/keyboard.mjs
// Requires a dev server on http://localhost:5174/.
import { chromium } from 'playwright';

const URL = process.env.TD_URL ?? 'http://localhost:5174/';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });

const consoleErrors = [];
const pageErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => pageErrors.push(String(error)));

function assert(condition, message) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readMenuAudioLabel() {
  return page.evaluate(() => {
    const menu = window.game.scene.getScene('menu');
    if (!menu) return null;
    const texts = menu.children.list.filter((child) => typeof child.text === 'string');
    const found = texts.find((child) => child.text.startsWith('Audio:'));
    return found ? found.text : null;
  });
}

const report = {
  url: URL,
  menuAudio: { before: null, unlocked: null, muted: null },
  keyboard: {},
  consoleErrors,
  pageErrors,
};

try {
  // --- Before any gesture: menu label, no context --------------------------------------
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(
    () => Boolean(window.game) && window.game.isBooted && window.game.scene.isActive('menu'),
    null,
    { timeout: 15000 },
  );
  await sleep(700);
  report.menuAudio.before = await readMenuAudioLabel();

  // --- Enter play by keyboard and place a tower with 1, arrows, Enter -------------------
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(600);

  await page.keyboard.press('1');
  await sleep(200);
  const armed = await page.evaluate(() => window.__td.uiState().placingType);
  assert(armed === 'lantern', `1 arms the Lantern Post (got ${armed})`);

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await sleep(500);

  const placed = await page.evaluate(() => {
    const td = window.__td;
    const snap = td.snapshot();
    return {
      towers: snap.towers.map((tower) => ({
        id: tower.id,
        typeId: tower.typeId,
        tier: tower.tier,
        cell: tower.cell,
      })),
      gold: snap.gold,
      placing: td.uiState().placingType,
      selected: td.uiState().selectedTowerId,
    };
  });
  assert(placed.towers.length === 1, 'keyboard Enter places one tower');
  assert(placed.towers[0]?.cell.c === 1 && placed.towers[0]?.cell.r === 1, 'the tower is at 1,1');
  assert(placed.gold === 160, `placing spent 60 gold (got ${placed.gold})`);
  report.keyboard.placed = placed;

  // --- ] cycles the selection from nothing to the first tower ---------------------------
  await page.keyboard.press(']');
  await sleep(400);
  const cycled = await page.evaluate(() => {
    const td = window.__td;
    const panel = document.querySelector('#hl-section-tower');
    return {
      selected: td.uiState().selectedTowerId,
      placing: td.uiState().placingType,
      panelHidden: panel ? panel.hidden : null,
      panelText: panel ? panel.textContent : '',
    };
  });
  assert(cycled.selected === placed.towers[0]?.id, '] selects the first tower');
  assert(cycled.placing === null, '] clears the armed placement');
  assert(cycled.panelHidden === false, 'the tower panel is visible');
  assert(
    cycled.panelText.includes('Lantern Post'),
    `the tower panel shows Lantern Post (text: ${JSON.stringify(cycled.panelText.slice(0, 80))})`,
  );
  report.keyboard.cycled = cycled;

  // --- U upgrades, S sells; still no mouse ----------------------------------------------
  await page.keyboard.press('u');
  await sleep(400);
  const upgraded = await page.evaluate(() => {
    const td = window.__td;
    const snap = td.snapshot();
    const tower = snap.towers[0];
    const panel = document.querySelector('#hl-section-tower');
    return {
      tier: tower?.tier ?? null,
      gold: snap.gold,
      panelText: panel ? panel.textContent : '',
    };
  });
  assert(upgraded.tier === 2, `U upgrades to tier 2 (got ${upgraded.tier})`);
  assert(upgraded.gold === 105, `the tier-2 upgrade costs 55 (got ${upgraded.gold})`);
  assert(upgraded.panelText.includes('Tier II'), 'the panel shows tier II');
  report.keyboard.upgraded = upgraded;

  await page.keyboard.press('s');
  await sleep(400);
  const sold = await page.evaluate(() => {
    const td = window.__td;
    const snap = td.snapshot();
    return {
      towers: snap.towers.length,
      gold: snap.gold,
      selected: td.uiState().selectedTowerId,
    };
  });
  assert(sold.towers === 0, 'S sells the selected tower');
  assert(sold.gold === 185, `selling refunds 80 gold (got ${sold.gold})`);
  assert(sold.selected === null, 'selling clears the selection');
  report.keyboard.sold = sold;

  // --- Menu label after unlock: Audio: on ----------------------------------------------
  await page.evaluate(() => window.__td.actions.toMenu());
  await page.waitForFunction(() => window.game.scene.isActive('menu'), null, { timeout: 15000 });
  await sleep(500);
  report.menuAudio.unlocked = await readMenuAudioLabel();

  // --- Mute through the public action, return to menu: Audio: muted --------------------
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => Boolean(window.__td) && window.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(500);
  await page.evaluate(() => window.__td.actions.setSetting('muted', true));
  await sleep(300);
  await page.evaluate(() => window.__td.actions.toMenu());
  await page.waitForFunction(() => window.game.scene.isActive('menu'), null, { timeout: 15000 });
  await sleep(500);
  report.menuAudio.muted = await readMenuAudioLabel();

  assert(
    report.menuAudio.before === 'Audio: starts on your first click',
    `before a gesture the menu says the audio starts on click (got ${report.menuAudio.before})`,
  );
  assert(
    report.menuAudio.unlocked === 'Audio: on',
    `after unlock the menu says Audio: on (got ${report.menuAudio.unlocked})`,
  );
  assert(
    report.menuAudio.muted === 'Audio: muted',
    `when muted the menu says Audio: muted (got ${report.menuAudio.muted})`,
  );
  assert(consoleErrors.length === 0, 'no console errors');
  assert(pageErrors.length === 0, 'no page errors');

  report.verdict = 'pass';
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 0;
} catch (error) {
  report.verdict = 'fail';
  report.error = String(error && error.stack ? error.stack : error);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
