// Re-verification for the reviewer minors D7 (keyboard-only select/edit with [ and ]) and D8
// (menu audio label before unlock, after unlock and when muted).
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/keyboard-audio.mjs
import { assert, attachLogs, launch, newReport, readState, runScript, sleep, warm } from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';

const INIT_SCRIPT = () => {
  const Original = window.AudioContext || window.webkitAudioContext;
  window.__audioStats = { contexts: 0 };
  if (!Original) return;
  const wrapped = function (...args) {
    window.__audioStats.contexts += 1;
    return new Original(...args);
  };
  wrapped.prototype = Original.prototype;
  window.AudioContext = wrapped;
  if (window.webkitAudioContext) window.webkitAudioContext = wrapped;
};

async function menuTexts(page) {
  return page.evaluate(() =>
    window.game.scene
      .getScene('menu')
      .children.list.filter((child) => child.type === 'Text')
      .map((child) => child.text ?? ''),
  );
}

async function audioLabel(page) {
  const texts = await menuTexts(page);
  return texts.find((text) => text.startsWith('Audio:')) ?? null;
}

async function waitMenu(page) {
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
  await sleep(550);
}

async function startPlay(page) {
  await waitMenu(page);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
  await sleep(500);
}

async function keyboardState(page) {
  return page.evaluate(() => {
    const td = window.__td;
    const snap = td.snapshot();
    const selected = td.uiState().selectedTowerId;
    const tower = snap.towers.find((entry) => entry.id === selected) ?? null;
    return {
      towers: snap.towers.length,
      ids: snap.towers.map((entry) => entry.id),
      selected,
      placing: td.uiState().placingType,
      speed: snap.speed,
      gold: snap.gold,
      paused: snap.paused,
      tier: tower?.tier ?? null,
      panelOpen: document.querySelector('.hl-tower')?.hidden === false,
      panelName: document.querySelector('.hl-tower__name')?.textContent ?? '',
      panelTier: document.querySelector('.hl-tier')?.textContent ?? '',
      modal: document.querySelector('.hl-modal')?.getAttribute('aria-label') ?? null,
    };
  });
}

await runScript(async ({ browser, report }) => {
  await warm(URL);
  const { context, page } = await launch(browser, { width: 1280, height: 900 }, { initScript: INIT_SCRIPT });
  attachLogs(page, report);

  // =======================================================================================
  // D8: menu audio label
  // =======================================================================================
  await page.goto(URL, { waitUntil: 'load' });
  await waitMenu(page);
  await page.evaluate(() => localStorage.removeItem('hearthlight.save'));

  const before = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioStats.contexts,
      label: window.game.scene
        .getScene('menu')
        .children.list.filter((child) => child.type === 'Text')
        .map((child) => child.text ?? '')
        .find((text) => text.startsWith('Audio:')),
      unlocked: audio.isUnlocked(),
      muted: audio.isMuted(),
    };
  });
  assert(before.contexts === 0, `D8: no AudioContext before the gesture (got ${before.contexts})`);
  assert(before.unlocked === false, 'D8: audio is locked before the gesture');
  assert(before.label === 'Audio: starts on your first click', `D8: the menu label before the gesture is "Audio: starts on your first click" (got "${before.label}")`);
  report.data.d8Before = before;

  // Unlock with Start, play, then return to the menu. The menu scene is recreated.
  await startPlay(page);
  await page.keyboard.press('Escape');
  await sleep(350);
  await page.locator('[data-action="menu"]').click();
  await waitMenu(page);
  const afterUnlock = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioStats.contexts,
      label: window.game.scene
        .getScene('menu')
        .children.list.filter((child) => child.type === 'Text')
        .map((child) => child.text ?? '')
        .find((text) => text.startsWith('Audio:')),
      unlocked: audio.isUnlocked(),
      muted: audio.isMuted(),
    };
  });
  assert(afterUnlock.contexts === 1, `D8: exactly one AudioContext after the gesture (got ${afterUnlock.contexts})`);
  assert(afterUnlock.unlocked === true, 'D8: audio is unlocked after the run');
  assert(afterUnlock.label === 'Audio: on', `D8: the menu label after unlock is "Audio: on" (got "${afterUnlock.label}")`);
  report.data.d8AfterUnlock = afterUnlock;

  // Mute through the real settings panel, then return to the menu.
  await startPlay(page);
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.locator('[data-action="settings"]').click();
  await sleep(300);
  await page.locator('[data-setting="muted"]').click();
  await sleep(300);
  await page.locator('[data-action="settings-back"]').click();
  await sleep(250);
  await page.locator('[data-action="menu"]').click();
  await waitMenu(page);
  const mutedLabel = await audioLabel(page);
  const mutedState = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return { unlocked: audio.isUnlocked(), muted: audio.isMuted(), saved: JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}').settings?.muted };
  });
  assert(mutedState.muted === true && mutedState.saved === true, 'D8: the mute is applied and saved');
  assert(mutedLabel === 'Audio: muted', `D8: the menu label when muted is "Audio: muted" (got "${mutedLabel}")`);
  report.data.d8Muted = { label: mutedLabel, ...mutedState };

  // A reload with the saved mute shows the muted label before any new gesture.
  await page.reload({ waitUntil: 'load' });
  await waitMenu(page);
  const mutedReload = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioStats.contexts,
      label: window.game.scene
        .getScene('menu')
        .children.list.filter((child) => child.type === 'Text')
        .map((child) => child.text ?? '')
        .find((text) => text.startsWith('Audio:')),
      unlocked: audio.isUnlocked(),
      muted: audio.isMuted(),
    };
  });
  assert(mutedReload.contexts === 0 && mutedReload.unlocked === false, 'D8: the reload is still locked before the gesture');
  assert(mutedReload.muted === true, 'D8: the saved mute loads');
  assert(mutedReload.label === 'Audio: muted', `D8: the reloaded menu label is "Audio: muted" (got "${mutedReload.label}")`);
  report.data.d8MutedReload = mutedReload;
  report.checks.d8BeforeUnlock = true;
  report.checks.d8AfterUnlock = true;
  report.checks.d8Muted = true;

  // =======================================================================================
  // D7: keyboard-only selection and edit with [ and ]
  // =======================================================================================
  // Start a fresh run with defaults and clear the saved mute so the run is typical.
  await page.evaluate(() => localStorage.removeItem('hearthlight.save'));
  await page.reload({ waitUntil: 'load' });
  await startPlay(page);
  await page.evaluate(() => {
    window.__td.reset();
    document.activeElement?.blur?.();
  });
  await sleep(300);

  const steps = [];
  await page.keyboard.press('1');
  await sleep(150);
  steps.push({ step: 'press 1', ...(await keyboardState(page)) });
  assert(steps[0].placing === 'lantern', 'D7: 1 arms Lantern Post');

  await page.keyboard.press('Enter');
  await sleep(300);
  steps.push({ step: 'Enter place A', ...(await keyboardState(page)) });
  assert(steps[1].towers === 1, `D7: Enter places the first tower (got ${steps[1].towers})`);

  // Re-arm to reset the keyboard cell, then place a second tower.
  await page.keyboard.press('1');
  await page.keyboard.press('1');
  await sleep(120);
  await page.keyboard.press('Enter');
  await sleep(300);
  steps.push({ step: 'Enter place B', ...(await keyboardState(page)) });
  assert(steps[2].towers === 2, `D7: Enter places the second tower (got ${steps[2].towers})`);

  // ] cycles forward, [ cycles back, both wrap. Placements leave no host selection.
  await page.keyboard.press(']');
  await sleep(250);
  steps.push({ step: '] first', ...(await keyboardState(page)) });
  const sorted = [...steps[2].ids].sort((a, b) => a.localeCompare(b));
  assert(steps[3].selected === sorted[0], `D7: ] selects the first tower in id order (got ${steps[3].selected}, expected ${sorted[0]})`);
  assert(steps[3].panelOpen, 'D7: ] opens the tower panel');
  assert(steps[3].placing === null, 'D7: ] clears the armed placement');

  await page.keyboard.press(']');
  await sleep(250);
  steps.push({ step: '] second', ...(await keyboardState(page)) });
  assert(steps[4].selected === sorted[1], `D7: ] cycles to the second tower (got ${steps[4].selected})`);

  await page.keyboard.press('[');
  await sleep(250);
  steps.push({ step: '[ back', ...(await keyboardState(page)) });
  assert(steps[5].selected === sorted[0], `D7: [ cycles back (got ${steps[5].selected})`);

  await page.keyboard.press('[');
  await sleep(250);
  steps.push({ step: '[ wrap', ...(await keyboardState(page)) });
  assert(steps[6].selected === sorted[1], `D7: [ wraps to the last tower (got ${steps[6].selected})`);

  // U upgrades the selected tower, S sells it for 70 percent of total spend.
  await page.keyboard.press('u');
  await sleep(300);
  steps.push({ step: 'U upgrade', ...(await keyboardState(page)) });
  assert(steps[7].tier === 2, `D7: U upgrades the selected tower to tier 2 (got ${steps[7].tier})`);
  assert(/Tier II/.test(steps[7].panelTier ?? ''), `D7: the panel shows Tier II (got ${steps[7].panelTier})`);

  const beforeSell = steps[7];
  await page.keyboard.press('s');
  await sleep(350);
  steps.push({ step: 'S sell', ...(await keyboardState(page)) });
  const refund = steps[8].gold - beforeSell.gold;
  assert(steps[8].towers === 1, `D7: S sells the selected tower (got ${steps[8].towers})`);
  assert(refund === 80, `D7: S refunds 80 gold (60 build + 55 upgrade, 70 percent) (got ${refund})`);
  report.data.d7Steps = steps;
  report.checks.d7Place = true;
  report.checks.d7Cycle = true;
  report.checks.d7Upgrade = true;
  report.checks.d7Sell = true;

  // =======================================================================================
  // D7 guards: modal, typing target, key repeat
  // =======================================================================================
  // Ensure a tower is selected for the guard checks.
  await page.keyboard.press(']');
  await sleep(200);

  // 1. Modal open: every shortcut is ignored. After `]` clears an armed placement, the
  // overlay's internal keyboard-placement flag can stay set, so the first Esc is consumed as
  // a placement cancel. Press Esc until the pause modal is open and record the count.
  let modalOpen = await keyboardState(page);
  let escPresses = 0;
  while (modalOpen.modal !== 'Paused' && escPresses < 3) {
    await page.keyboard.press('Escape');
    escPresses += 1;
    await sleep(320);
    modalOpen = await keyboardState(page);
  }
  assert(modalOpen.modal === 'Paused', `D7 guard: the pause modal opens (Esc presses ${escPresses})`);
  const modalBefore = await keyboardState(page);
  for (const key of [']', '[', 'u', 's', '1', 'f']) {
    await page.keyboard.press(key);
    await sleep(60);
  }
  const modalAfter = await keyboardState(page);
  assert(modalAfter.selected === modalBefore.selected, `D7 guard: shortcuts do not change selection in a modal (${modalBefore.selected} -> ${modalAfter.selected})`);
  assert(modalAfter.towers === modalBefore.towers, 'D7 guard: shortcuts do not sell or place in a modal');
  assert(modalAfter.speed === modalBefore.speed, 'D7 guard: F does not change speed in a modal');
  report.data.d7ModalGuard = { escPresses, before: modalBefore, after: modalAfter };
  await page.keyboard.press('Escape');
  await sleep(300);

  // 2. Typing target: a focused text input absorbs the shortcuts.
  const inputBase = await keyboardState(page);
  await page.evaluate(() => {
    const input = document.createElement('input');
    input.id = 'qa-typing-probe';
    input.type = 'text';
    document.body.append(input);
    input.focus();
  });
  for (const key of [']', '[', 'u', 's', '1', 'f']) {
    await page.keyboard.press(key);
    await sleep(50);
  }
  const inputAfter = await keyboardState(page);
  assert(inputAfter.selected === inputBase.selected, `D7 guard: shortcuts are ignored in a text input (${inputBase.selected} -> ${inputAfter.selected})`);
  assert(inputAfter.towers === inputBase.towers && inputAfter.speed === inputBase.speed, 'D7 guard: text input blocks sell and speed');
  await page.evaluate(() => {
    document.getElementById('qa-typing-probe')?.remove();
    document.activeElement?.blur?.();
  });
  report.data.d7InputGuard = { before: inputBase, after: inputAfter };

  // 3. Key repeat: a repeat event is ignored for ] and U.
  await sleep(150);
  const repeatBase = await keyboardState(page);
  await page.evaluate(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ']', repeat: true, bubbles: true, cancelable: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'u', repeat: true, bubbles: true, cancelable: true }));
  });
  await sleep(250);
  const repeatAfter = await keyboardState(page);
  assert(repeatAfter.selected === repeatBase.selected, `D7 guard: a repeat ] does not cycle (${repeatBase.selected} -> ${repeatAfter.selected})`);
  assert(repeatAfter.tier === repeatBase.tier, 'D7 guard: a repeat U does not upgrade');
  report.data.d7RepeatGuard = { before: repeatBase, after: repeatAfter };

  // 4. [ with no towers selects nothing and does not throw.
  await page.evaluate(() => window.__td.reset());
  await sleep(250);
  await page.keyboard.press('[');
  await sleep(250);
  const empty = await keyboardState(page);
  assert(empty.towers === 0 && empty.selected === null, `D7 guard: [ with no towers selects nothing (got ${empty.selected})`);
  report.data.d7Empty = empty;
  report.checks.d7Guards = true;

  report.checks.noConsoleErrors = report.consoleErrors.length === 0;
  report.checks.noPageErrors = report.pageErrors.length === 0;
  report.checks.noFailedRequests = report.failedRequests.length === 0;
  report.checks.noHttpErrors = report.httpErrors.length === 0;
  await context.close();
});
