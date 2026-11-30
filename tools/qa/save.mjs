// A11 save evidence: settings persist across a reload, the best run persists, and corrupt
// JSON, a newer schema version and a non-object each fall back to defaults with no console
// error and without overwriting the bad record.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/save.mjs
import { assert, attachLogs, launch, readState, runScript, shot, sleep, startPlay, warm } from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';
const KEY = 'hearthlight.save';

async function waitMenu(page) {
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
  await sleep(500);
}

async function openSettings(page) {
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.locator('[data-action="settings"]').click();
  await sleep(300);
}

async function readSettingsPanel(page) {
  return page.evaluate(() => ({
    sliders: [...document.querySelectorAll('.hl-slider')].map((s) => ({ label: s.getAttribute('aria-label'), value: s.value })),
    toggles: [...document.querySelectorAll('[data-setting]')].map((b) => ({ key: b.dataset.setting, pressed: b.getAttribute('aria-pressed') })),
  }));
}

await runScript(async ({ browser, report }) => {
  await warm(URL);
  const { context, page } = await launch(browser, { width: 1280, height: 900 });
  attachLogs(page, report);

  // 1. Set every setting through the real panel and reload -------------------------------
  await startPlay(page, URL);
  await openSettings(page);
  const setters = [
    { index: 0, value: '40' },
    { index: 1, value: '30' },
    { index: 2, value: '60' },
  ];
  for (const { index, value } of setters) {
    await page.locator('.hl-slider').nth(index).evaluate((element, next) => {
      element.value = next;
      element.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  }
  for (const key of ['muted', 'reducedMotion', 'colourblind']) {
    await page.locator(`[data-setting="${key}"]`).click();
  }
  await sleep(400);
  const savedAfterEdit = await page.evaluate((storageKey) => JSON.parse(localStorage.getItem(storageKey) ?? '{}'), KEY);
  assert(savedAfterEdit.settings?.masterVolume === 0.4, `master 0.4 saved (got ${savedAfterEdit.settings?.masterVolume})`);
  assert(savedAfterEdit.settings?.sfxVolume === 0.3, `sfx 0.3 saved (got ${savedAfterEdit.settings?.sfxVolume})`);
  assert(savedAfterEdit.settings?.musicVolume === 0.6, `music 0.6 saved (got ${savedAfterEdit.settings?.musicVolume})`);
  assert(savedAfterEdit.settings?.muted === true, 'muted saved');
  assert(savedAfterEdit.settings?.reducedMotion === true, 'reduced motion saved');
  assert(savedAfterEdit.settings?.colourblind === true, 'colourblind saved');
  report.data.savedAfterEdit = savedAfterEdit.settings;
  await shot(page, 'qa-save-settings.png');

  await page.reload({ waitUntil: 'load' });
  await waitMenu(page);
  const afterReload = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      htmlClass: document.documentElement.className,
      audio: audio.getMixGains(),
      saved: JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}').settings,
    };
  });
  assert(/\breduced-motion\b/.test(afterReload.htmlClass), `reduced motion re-applies on boot (got "${afterReload.htmlClass}")`);
  assert(/\bcolourblind\b/.test(afterReload.htmlClass), `colourblind re-applies on boot (got "${afterReload.htmlClass}")`);
  assert(afterReload.audio.muted === true, 'the loaded mix is muted');
  assert(Math.abs(afterReload.audio.sfx - 0.09) < 0.001, `sfx 0.3 loads as gain 0.09 (got ${afterReload.audio.sfx})`);
  assert(Math.abs(afterReload.audio.music - 0.36) < 0.001, `music 0.6 loads as gain 0.36 (got ${afterReload.audio.music})`);

  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
  await sleep(500);
  await openSettings(page);
  const reloadedPanel = await readSettingsPanel(page);
  assert(reloadedPanel.sliders[0].value === '40' && reloadedPanel.sliders[1].value === '30' && reloadedPanel.sliders[2].value === '60', `sliders reload 40/30/60 (got ${reloadedPanel.sliders.map((s) => s.value).join('/')})`);
  assert(reloadedPanel.toggles.every((t) => t.pressed === 'true'), `all three toggles reload on (${JSON.stringify(reloadedPanel.toggles)})`);
  report.data.afterReload = { ...afterReload, panel: reloadedPanel };
  // Return the settings to defaults for the rest of the run.
  for (const key of ['muted', 'reducedMotion', 'colourblind']) {
    await page.locator(`[data-setting="${key}"]`).click();
  }
  await page.locator('.hl-slider').nth(0).evaluate((element) => {
    element.value = '100';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('.hl-slider').nth(1).evaluate((element) => {
    element.value = '100';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('.hl-slider').nth(2).evaluate((element) => {
    element.value = '70';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await sleep(300);
  await page.locator('[data-action="settings-back"]').click();
  await sleep(200);
  await page.locator('[data-action="resume"]').click();
  await sleep(300);

  // 2. Best wave persists after a defeat -------------------------------------------------
  const defeat = await page.evaluate(() => {
    const td = window.__td;
    td.reset();
    td.skipToWave(10);
    td.setSpeed(3);
    td.startWave();
    td.fastForward(6);
    for (let i = 0; i < 20; i += 1) td.spawn('barghest');
    td.leakAll();
    const snap = td.snapshot();
    return { phase: snap.phase, wave: snap.waveIndex, windows: snap.windows, best: snap.best };
  });
  assert(defeat.phase === 'defeat' && defeat.best.wave === 10, `defeat at wave 10 records best wave 10 (got ${defeat.best.wave})`);
  const savedBest = await page.evaluate(() => JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}').best);
  assert(savedBest?.wave === 10, `best wave 10 is written to storage (got ${savedBest?.wave})`);
  report.data.defeatBest = { defeat, savedBest };

  await page.reload({ waitUntil: 'load' });
  await waitMenu(page);
  const savedAfterReload = await page.evaluate(() => JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
  await sleep(500);
  const reloadedBest = await readState(page);
  assert(reloadedBest.best.wave === 10, `best wave 10 survives the reload (got ${reloadedBest.best.wave})`);
  assert(savedAfterReload.best?.wave === 10, `storage still holds best wave 10 (got ${savedAfterReload.best?.wave})`);
  report.data.reloadedBest = { snapshot: reloadedBest.best, saved: savedAfterReload.best };

  // 3. Corrupt records ----------------------------------------------------------------
  const cases = [
    { name: 'bad JSON', raw: '{"version":1,"settings":' },
    { name: 'newer version', raw: JSON.stringify({ version: 99, best: { wave: 20, windows: 20 }, settings: { masterVolume: 0, muted: true, reducedMotion: true, colourblind: true } }) },
    { name: 'non-object', raw: JSON.stringify('a string, not a save') },
  ];
  const corruptResults = [];

  for (const testCase of cases) {
    await page.evaluate(({ storageKey, raw }) => localStorage.setItem(storageKey, raw), { storageKey: KEY, raw: testCase.raw });
    await page.reload({ waitUntil: 'load' });
    await waitMenu(page);
    const boot = await page.evaluate((storageKey) => {
      const audio = window.game.registry.get('hearthlight.audio');
      return {
        menuActive: window.game.scene.isActive('menu'),
        storageRaw: localStorage.getItem(storageKey),
        htmlClass: document.documentElement.className,
        gains: audio.getMixGains(),
        unlocked: audio.isUnlocked(),
        state: audio.contextState(),
      };
    }, KEY);
    assert(boot.menuActive, `${testCase.name}: the game boots to the menu`);
    assert(boot.storageRaw === testCase.raw, `${testCase.name}: the corrupt record is not overwritten`);
    assert(boot.unlocked === false && boot.state === 'uninitialized', `${testCase.name}: the engine stays locked`);
    assert(boot.gains.muted === false && Math.abs(boot.gains.master - 0.8) < 0.001, `${testCase.name}: default audio settings load (${JSON.stringify(boot.gains)})`);
    assert(!/reduced-motion|colourblind/.test(boot.htmlClass), `${testCase.name}: default motion and colour settings load (got "${boot.htmlClass}")`);

    await page.keyboard.press('Enter');
    await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
    await sleep(450);
    const snap = await readState(page);
    await openSettings(page);
    const panel = await readSettingsPanel(page);
    assert(snap.best.wave === 0, `${testCase.name}: the best record resets to 0 (got ${snap.best.wave})`);
    assert(panel.sliders.map((s) => s.value).join('/') === '100/100/70', `${testCase.name}: default sliders 100/100/70 (got ${panel.sliders.map((s) => s.value).join('/')})`);
    assert(panel.toggles.every((t) => t.pressed === 'false'), `${testCase.name}: default toggles all off`);
    await page.locator('[data-action="settings-back"]').click();
    await sleep(200);
    await page.locator('[data-action="resume"]').click();
    await sleep(200);
    corruptResults.push({ name: testCase.name, boot, best: snap.best, panel });
    report.steps.push(`corrupt:${testCase.name}:defaults`);
  }

  const corruptConsole = report.consoleErrors.filter((text) => !/favicon/i.test(text));
  assert(corruptConsole.length === 0, `corrupt saves print no console error (${corruptConsole.join(' | ')})`);
  report.data.corrupt = corruptResults;

  // Clean up the storage for the next script.
  await page.evaluate((storageKey) => localStorage.removeItem(storageKey), KEY);

  report.checks.settingsPersist = true;
  report.checks.bestPersists = true;
  report.checks.corruptBadJson = true;
  report.checks.corruptNewerVersion = true;
  report.checks.corruptNonObject = true;
  report.checks.noConsoleErrorOnCorrupt = true;
  report.steps.push('pass');
});
