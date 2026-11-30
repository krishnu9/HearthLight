// A9/A13 UI and accessibility evidence. Desktop 1280x900, mobile 375x667, ultrawide
// 2560x1080. Covers placement refusals, the tower panel, all five targeting modes, sell,
// the keyboard-only path, ARIA and focus, contrast, reduced motion, colourblind mode,
// touch, clipping, resize and the debug API surface.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/ui.mjs
import sharp from 'sharp';
import {
  assert,
  attachLogs,
  canvasPoint,
  launch,
  readState,
  runScript,
  shot,
  sleep,
  startPlay,
  warm,
} from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';
const LOOP_PLAN = [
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

async function canvasAlive(page) {
  const rect = await page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  });
  if (!rect) return { ok: false, reason: 'no canvas' };
  const buffer = await page.screenshot();
  const meta = await sharp(buffer).metadata();
  const x = Math.max(0, Math.round(rect.left));
  const y = Math.max(0, Math.round(rect.top));
  const w = Math.min(meta.width - x, Math.round(rect.width));
  const h = Math.min(meta.height - y, Math.round(rect.height));
  const stats = await sharp(buffer).extract({ left: x, top: y, width: w, height: h }).stats();
  const stddev = stats.channels.slice(0, 3).map((c) => Math.round(c.stdev));
  const mean = stats.channels.slice(0, 3).map((c) => Math.round(c.mean));
  return { ok: true, rect, stddev, mean, nonUniform: Math.max(...stddev) > 6, notBlack: Math.max(...mean) > 8 };
}

async function contrastSamples(page, selectors) {
  return page.evaluate((list) => {
    const parse = (value) => {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      const parts = match[1].split(',').map((n) => Number(n.trim()));
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    };
    const composite = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    const effectiveBg = (node) => {
      let acc = { r: 13, g: 17, b: 32, a: 1 };
      const stack = [];
      let current = node;
      while (current) {
        const parsed = parse(getComputedStyle(current).backgroundColor);
        if (parsed && parsed.a > 0) stack.push(parsed);
        if (parsed && parsed.a >= 0.999) break;
        current = current.parentElement;
      }
      for (let i = stack.length - 1; i >= 0; i -= 1) acc = composite(stack[i], acc);
      return acc;
    };
    const channel = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
    const ratio = (a, b) => {
      const l1 = luminance(a);
      const l2 = luminance(b);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    };
    return list.map((selector) => {
      const node = document.querySelector(selector);
      if (!node) return { selector, found: false };
      const style = getComputedStyle(node);
      const fgRaw = parse(style.color);
      const bg = effectiveBg(node);
      const fg = fgRaw.a < 1 ? composite(fgRaw, bg) : fgRaw;
      return {
        selector,
        found: true,
        text: (node.textContent ?? '').trim().slice(0, 40),
        color: style.color,
        background: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
        ratio: Math.round(ratio(fg, bg) * 100) / 100,
      };
    });
  }, selectors);
}

function boxWithin(rect, width, height, tolerance = 1) {
  return (
    rect &&
    rect.left >= -tolerance &&
    rect.top >= -tolerance &&
    rect.right <= width + tolerance &&
    rect.bottom <= height + tolerance
  );
}

await runScript(async ({ browser, report }) => {
  await warm(URL);

  // =======================================================================================
  // Desktop 1280x900
  // =======================================================================================
  const { context, page } = await launch(browser, { width: 1280, height: 900 });
  attachLogs(page, report);
  await startPlay(page, URL);

  const alive = await canvasAlive(page);
  assert(alive.ok && alive.nonUniform && alive.notBlack, `the desktop canvas is drawn (${JSON.stringify(alive)})`);
  report.data.canvasDesktop = alive;

  const textures = await page.evaluate(() => {
    const expected = [];
    for (const id of ['lantern', 'cider', 'frost', 'spear']) for (const t of [1, 2, 3]) expected.push(`tower.${id}.t${t}`);
    for (const id of ['barghest', 'night-rider', 'barrow-knight', 'banshee', 'goblin', 'horned-hunter']) expected.push(`enemy.${id}`);
    for (const key of ['proj.lantern', 'proj.cider', 'proj.bell', 'proj.spear', 'fx.hit', 'fx.explosion', 'fx.slow', 'fx.leak', 'terrain.snow', 'terrain.path', 'terrain.village', 'village.square', 'backdrop.snow', 'ui.pause', 'ui.play', 'ui.speed', 'ui.gold', 'ui.window', 'ui.target', 'ui.sell', 'ui.upgrade']) expected.push(key);
    const loaded = Object.keys(window.game.textures.list);
    return { expected: expected.length, missing: expected.filter((key) => !loaded.includes(key)), totalTextures: loaded.length };
  });
  assert(textures.missing.length === 0, `every runtime texture loaded (missing ${textures.missing.join(', ')})`);
  report.data.textures = textures;

  // Top bar, cards and window marks.
  const chrome = await page.evaluate(() => {
    const q = (selector) => document.querySelector(selector);
    const marks = document.querySelectorAll('.hl-windows__marks .hl-window');
    const cards = [...document.querySelectorAll('.hl-card')].map((card) => ({
      type: card.dataset.type,
      name: card.querySelector('.hl-card__name')?.textContent ?? '',
      cost: card.querySelector('.hl-card__cost-value')?.textContent ?? '',
      hotkey: card.querySelector('.hl-kbd')?.textContent ?? '',
      portrait: card.querySelector('.hl-card__img')?.getAttribute('src') ?? '',
      pressed: card.getAttribute('aria-pressed'),
      disabled: card.getAttribute('aria-disabled'),
    }));
    return {
      goldLabel: q('.hl-gold')?.getAttribute('aria-label'),
      windowsLabel: q('.hl-windows')?.getAttribute('aria-label'),
      windowsRole: q('.hl-windows')?.getAttribute('role'),
      windowMarks: marks.length,
      litMarks: document.querySelectorAll('.hl-windows__marks .hl-window.is-lit').length,
      darkMarks: document.querySelectorAll('.hl-windows__marks .hl-window.is-dark').length,
      waveText: q('.hl-wave-counter__value')?.textContent,
      speedButtons: [...document.querySelectorAll('[data-speed]')].map((b) => ({ speed: b.dataset.speed, pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label') })),
      pauseLabel: q('[data-action="pause"]')?.getAttribute('aria-label'),
      cards,
      sidebarLabel: q('.hl-sidebar')?.getAttribute('aria-label'),
      tabsLabel: q('.hl-tabs')?.getAttribute('aria-label'),
      tabCount: document.querySelectorAll('.hl-tab').length,
      toastRole: document.getElementById('toast')?.getAttribute('role'),
      toastLive: document.getElementById('toast')?.getAttribute('aria-live'),
      uiLive: document.getElementById('ui')?.getAttribute('aria-live'),
      canvasRole: document.querySelector('#game canvas')?.getAttribute('role'),
      canvasLabel: document.querySelector('#game canvas')?.getAttribute('aria-label'),
    };
  });

  assert(chrome.windowMarks === 20, `20 window marks in the HUD (got ${chrome.windowMarks})`);
  assert(chrome.cards.length === 4, `4 build cards (got ${chrome.cards.length})`);
  assert(new Set(chrome.cards.map((c) => c.hotkey)).size === 4, 'build cards show hotkeys 1-4');
  assert(chrome.cards.every((c) => c.name && c.cost), 'every card shows a name and a cost');
  assert(chrome.speedButtons.length === 3, 'three speed buttons');
  assert(chrome.tabsLabel, 'the tab list has an accessible name');
  assert(chrome.windowsRole === 'img', `the window group is role img (got ${chrome.windowsRole})`);
  assert(chrome.toastRole === 'status' && chrome.toastLive === 'polite', 'the toast is a polite live region');
  assert(chrome.canvasRole === 'img' && Boolean(chrome.canvasLabel), 'the canvas has role img and a label');
  report.data.chrome = chrome;
  await shot(page, 'qa-build-1280.png');

  // Place on the path: refused with a reason.
  await page.locator('.hl-card[data-type="lantern"]').click();
  await sleep(200);
  const armed = await page.evaluate(() => window.__td.uiState().placingType);
  assert(armed === 'lantern', 'the build card arms a tower');
  const pathPoint = await canvasPoint(page, 5.5 * 32, 80 + 3.5 * 32);
  await page.mouse.click(pathPoint.x, pathPoint.y);
  await sleep(250);
  const refusal = await page.evaluate(() => {
    const toast = document.getElementById('toast');
    return { text: toast?.textContent ?? '', tone: toast?.dataset.tone ?? '', visible: toast?.dataset.visible ?? 'false' };
  });
  assert(refusal.visible === 'true' && /road|lane|path/i.test(refusal.text), `a path placement is refused with a reason (got "${refusal.text}")`);
  report.data.pathRefusal = refusal;

  // Place on ground: accepted.
  const groundPoint = await canvasPoint(page, 1.5 * 32, 80 + 1.5 * 32);
  await page.mouse.click(groundPoint.x, groundPoint.y);
  await sleep(350);
  const placed = await readState(page);
  assert(placed.towers === 1, `a ground click places the armed tower (got ${placed.towers})`);
  assert(placed.gold === 160, `placing a Lantern Post spends 60 gold (got ${placed.gold})`);
  // The card stays armed for repeated placement. Esc disarms and opens the tower panel.
  await page.keyboard.press('Escape');
  await sleep(250);
  const panelAfterPlace = await page.evaluate(() => ({
    hostSelection: window.__td.uiState().selectedTowerId,
    placing: window.__td.uiState().placingType,
    towerSectionHidden: document.querySelector('.hl-tower')?.hidden ?? null,
    panelName: document.querySelector('.hl-tower__name')?.textContent ?? '',
    panelTier: document.querySelector('.hl-tier')?.textContent ?? '',
  }));
  // The overlay tracks its own selection; the host UIState is only written by a canvas click.
  assert(panelAfterPlace.towerSectionHidden === false, 'the tower panel opens for the new tower');
  assert(/Lantern Post/.test(panelAfterPlace.panelName), `the panel names the new tower (got ${panelAfterPlace.panelName})`);
  report.data.placed = { towers: placed.towers, gold: placed.gold, panel: panelAfterPlace };

  // Tower panel + upgrade to tier 3.
  const tiers = [];
  const panel = () =>
    page.evaluate(() => {
      const tower = window.__td.snapshot().towers[0];
      return {
        tier: tower.tier,
        damage: tower.damage,
        range: tower.range,
        fireRate: tower.fireRate,
        dps: Math.round(tower.damage * tower.fireRate * 10) / 10,
        sellValue: tower.sellValue,
        upgradeCost: tower.upgradeCost,
        canUpgrade: tower.canUpgrade,
        targeting: tower.targeting,
        panelTier: document.querySelector('.hl-tier')?.textContent,
        panelUpgrade: document.querySelector('.hl-upgrade .hl-btn__label')?.textContent ?? document.querySelector('.hl-upgrade')?.textContent,
        panelSell: document.querySelector('.hl-sell')?.textContent,
        panelVoice: document.querySelector('.hl-voice')?.textContent,
        targetingHint: document.querySelector('.hl-targeting__hint')?.textContent,
        targetingValue: document.querySelector('.hl-select')?.value,
      };
    });
  tiers.push(await panel());
  await page.keyboard.press('u');
  await sleep(250);
  tiers.push(await panel());
  await page.keyboard.press('u');
  await sleep(250);
  tiers.push(await panel());
  assert(tiers[0].tier === 1 && tiers[1].tier === 2 && tiers[2].tier === 3, `U upgrades 1 -> 2 -> 3 (got ${tiers.map((t) => t.tier).join(',')})`);
  assert(tiers[2].damage > tiers[1].damage && tiers[1].damage > tiers[0].damage, 'damage rises with each tier');
  assert(tiers[2].range > tiers[0].range, 'range rises with tiers');
  assert(/Tier III/.test(tiers[2].panelTier ?? ''), `the panel shows Tier III (got ${tiers[2].panelTier})`);
  assert(/Fully upgraded/i.test(tiers[2].panelUpgrade ?? ''), `the panel shows Fully upgraded at tier 3 (got ${tiers[2].panelUpgrade})`);
  assert(tiers[0].panelVoice && tiers[0].panelVoice.length > 5, 'the panel quotes the keeper');
  report.data.towerTiers = tiers;
  await sleep(200);
  await shot(page, 'qa-tower-panel.png');

  // All five targeting modes through the select, panel values stay coherent.
  const modes = ['first', 'last', 'closest', 'strongest', 'weakest'];
  const targeting = [];
  for (const mode of modes) {
    await page.selectOption('.hl-select', mode);
    await sleep(150);
    const row = await panel();
    targeting.push({ mode, snapshotTargeting: row.targeting, selectValue: row.targetingValue, hint: row.targetingHint });
  }
  assert(targeting.every((row) => row.snapshotTargeting === row.mode), `all five targeting modes reach the rules (${JSON.stringify(targeting.map((r) => r.snapshotTargeting))})`);
  assert(targeting.every((row) => row.selectValue === row.mode), 'the select reflects every mode');
  assert(new Set(targeting.map((row) => row.hint)).size === 5, 'each targeting mode has its own hint text');
  report.data.targeting = targeting;

  // Sell refunds 70% of total spend (60 + 55 + 100 = 215 -> 150).
  const sell = await page.evaluate(() => {
    const before = window.__td.snapshot();
    const tower = before.towers[0];
    const result = window.__td.sell(tower.id);
    const after = window.__td.snapshot();
    return { ok: result.ok, goldBefore: before.gold, goldAfter: after.gold, refund: after.gold - before.gold, sellValue: tower.sellValue, towers: after.towers.length };
  });
  assert(sell.ok, `selling succeeds (${sell.ok})`);
  assert(sell.refund === 150 && sell.sellValue === 150, `tier-3 Lantern Post sells for 150 (got ${sell.refund}, panel said ${sell.sellValue})`);
  assert(sell.towers === 0, 'selling removes the tower');
  report.data.sell = sell;

  // =======================================================================================
  // Keyboard-only path
  // =======================================================================================
  await page.evaluate(() => window.__td.reset());
  await sleep(300);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  const keyboard = [];
  const kbState = () => page.evaluate(() => {
    const td = window.__td;
    const snap = td.snapshot();
    return {
      placing: td.uiState().placingType,
      selected: td.uiState().selectedTowerId,
      panelOpen: document.querySelector('.hl-tower')?.hidden === false,
      panelName: document.querySelector('.hl-tower__name')?.textContent ?? '',
      towers: snap.towers.length,
      tier: snap.towers[0]?.tier ?? null,
      tierType: snap.towers[0]?.typeId ?? null,
      targeting: snap.towers[0]?.targeting ?? null,
      speed: snap.speed,
      paused: snap.paused,
      gold: snap.gold,
      cursor: document.querySelector('.hl-cell-cursor')?.dataset.cell ?? null,
    };
  });

  await page.keyboard.press('1');
  await sleep(150);
  keyboard.push({ step: 'press 1', ...(await kbState()) });
  const cursor0 = keyboard.at(-1).cursor;
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await sleep(150);
  keyboard.push({ step: 'arrow right/down', ...(await kbState()) });
  assert(keyboard[0].placing === 'lantern', '1 arms Lantern Post');
  assert(keyboard.at(-1).cursor && keyboard.at(-1).cursor !== cursor0, `arrows move the keyboard cell (${cursor0} -> ${keyboard.at(-1).cursor})`);

  await page.keyboard.press('Enter');
  await sleep(250);
  keyboard.push({ step: 'Enter', ...(await kbState()) });
  assert(keyboard.at(-1).towers === 1, 'Enter places the armed tower');
  await page.keyboard.press('Escape');
  await sleep(250);
  keyboard.push({ step: 'Esc disarm', ...(await kbState()) });
  assert(keyboard.at(-1).placing === null, 'Esc cancels placement');
  assert(keyboard.at(-1).panelOpen, 'the tower panel opens after keyboard placement');

  await page.keyboard.press('u');
  await sleep(200);
  await page.keyboard.press('u');
  await sleep(200);
  keyboard.push({ step: 'U U', ...(await kbState()) });
  assert(keyboard.at(-1).tier === 3, `U upgrades to tier 3 (got ${keyboard.at(-1).tier})`);

  await page.keyboard.press('t');
  await sleep(200);
  keyboard.push({ step: 'T', ...(await kbState()) });
  assert(keyboard.at(-1).targeting && keyboard.at(-1).targeting !== 'first', `T cycles targeting (got ${keyboard.at(-1).targeting})`);

  await page.keyboard.press('s');
  await sleep(250);
  keyboard.push({ step: 'S', ...(await kbState()) });
  assert(keyboard.at(-1).towers === 0, 'S sells the selected tower');

  await page.keyboard.press('f');
  await sleep(200);
  keyboard.push({ step: 'F', ...(await kbState()) });
  assert(keyboard.at(-1).speed === 2, `F cycles speed to 2 (got ${keyboard.at(-1).speed})`);

  await page.keyboard.press('Escape');
  await sleep(300);
  keyboard.push({ step: 'Esc', ...(await kbState()) });
  assert(keyboard.at(-1).paused === true, 'Esc with nothing armed pauses');
  await page.keyboard.press('Escape');
  await sleep(250);
  keyboard.push({ step: 'Esc again', ...(await kbState()) });
  assert(keyboard.at(-1).paused === false, 'Esc again resumes');

  assert(keyboard.every((row) => row.placing !== 'lantern' || row.step === 'press 1' || row.step === 'arrow right/down' || row.step === 'Enter'), 'keyboard path is coherent');
  report.data.keyboard = keyboard;
  report.checks.keyboardOnly = true;

  // =======================================================================================
  // ARIA, focus trap and focus restore
  // =======================================================================================
  await page.evaluate(() => window.__td.reset());
  await sleep(300);
  // Re-open focus on the pause button, then open the pause modal.
  await page.locator('[data-action="pause"]').focus();
  await page.keyboard.press('Escape');
  await sleep(350);
  const modal = await page.evaluate(() => {
    const dialog = document.querySelector('.hl-modal');
    return {
      role: dialog?.getAttribute('role'),
      ariaModal: dialog?.getAttribute('aria-modal'),
      label: dialog?.getAttribute('aria-label'),
      focusInside: Boolean(dialog && dialog.contains(document.activeElement)),
      active: document.activeElement?.textContent?.trim().slice(0, 30) ?? '',
      actions: [...document.querySelectorAll('.hl-modal [data-action]')].map((b) => b.dataset.action),
    };
  });
  assert(modal.role === 'dialog' && modal.ariaModal === 'true' && modal.label === 'Paused', `the pause modal is an accessible dialog (${JSON.stringify(modal)})`);
  assert(modal.focusInside, 'focus moves inside the dialog');
  const trap = [];
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press('Tab');
    trap.push(await page.evaluate(() => {
      const dialog = document.querySelector('.hl-modal');
      return {
        inside: Boolean(dialog && dialog.contains(document.activeElement)),
        label: document.activeElement?.textContent?.trim().slice(0, 20) ?? '',
      };
    }));
  }
  assert(trap.every((row) => row.inside), 'Tab stays trapped inside the dialog');
  await page.keyboard.press('Escape');
  await sleep(300);
  const restored = await page.evaluate(() => ({
    modalGone: document.querySelector('.hl-modal') === null,
    activeAction: document.activeElement?.dataset?.action ?? null,
  }));
  assert(restored.modalGone, 'Escape closes the pause modal');
  assert(restored.activeAction === 'pause', `focus returns to the pause button (got ${restored.activeAction})`);
  report.data.modal = { ...modal, trap, restored };

  // Settings modal through the pause modal.
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.locator('[data-action="settings"]').click();
  await sleep(300);
  const settingsModal = await page.evaluate(() => {
    const dialog = document.querySelector('.hl-modal');
    return {
      label: dialog?.getAttribute('aria-label'),
      focusInside: Boolean(dialog && dialog.contains(document.activeElement)),
      sliders: [...document.querySelectorAll('.hl-slider')].map((s) => ({ label: s.getAttribute('aria-label'), value: s.value })),
      toggles: [...document.querySelectorAll('[data-setting]')].map((b) => ({ key: b.dataset.setting, pressed: b.getAttribute('aria-pressed'), text: b.textContent })),
    };
  });
  assert(settingsModal.label === 'Settings', 'the settings dialog is labelled');
  assert(settingsModal.sliders.length === 3, `three volume sliders (got ${settingsModal.sliders.length})`);
  assert(settingsModal.toggles.length === 3, `three toggles (got ${settingsModal.toggles.length})`);
  report.data.settingsModal = settingsModal;

  // =======================================================================================
  // Contrast spot-check (settings modal open adds modal text samples)
  // =======================================================================================
  const contrast = await contrastSamples(page, [
    '.hl-gold__value',
    '.hl-windows__text',
    '.hl-wave-counter__value',
    '.hl-card__name',
    '.hl-card__role',
    '.hl-card__cost-value',
    '.hl-setting__label',
    '.hl-modal__title',
    '.hl-toggle',
    '.hl-setting__value',
  ]);
  const missingSamples = contrast.filter((row) => !row.found);
  const lowContrast = contrast.filter((row) => row.found && row.ratio < 4.5);
  assert(missingSamples.length === 0, `every contrast sample exists (missing ${missingSamples.map((r) => r.selector).join(', ')})`);
  assert(lowContrast.length === 0, `every sampled text pair is at least 4.5:1 (low ${JSON.stringify(lowContrast)})`);
  report.data.contrast = contrast;

  await shot(page, 'qa-settings.png');

  // =======================================================================================
  // Reduced motion
  // =======================================================================================
  const beforeMotion = await page.evaluate(() => {
    const card = document.querySelector('.hl-card');
    const scene = window.__td.game.scene.getScene('play');
    return {
      html: document.documentElement.className,
      overlay: document.querySelector('.hl-ui')?.className ?? '',
      transition: getComputedStyle(card).transitionDuration,
      animation: getComputedStyle(card).animationDuration,
      sceneReduced: scene.reducedMotion,
      snowEnabled: scene.snow?.enabled ?? null,
    };
  });
  await page.locator('[data-setting="reducedMotion"]').click();
  await sleep(350);
  const afterMotion = await page.evaluate(() => {
    const card = document.querySelector('.hl-card');
    const scene = window.__td.game.scene.getScene('play');
    return {
      html: document.documentElement.className,
      overlay: document.querySelector('.hl-ui')?.className ?? '',
      transition: getComputedStyle(card).transitionDuration,
      animation: getComputedStyle(card).animationDuration,
      cardTransform: getComputedStyle(card).transform,
      sceneReduced: scene.reducedMotion,
      snowEnabled: scene.snow?.enabled ?? null,
      flakeVisible: scene.snow?.flakes?.[0]?.arc?.visible ?? null,
    };
  });
  assert(/\breduced-motion\b/.test(afterMotion.html), `reduced motion reaches <html> (got "${afterMotion.html}")`);
  assert(/\breduced-motion\b/.test(afterMotion.overlay), 'reduced motion reaches the overlay');
  assert(afterMotion.transition === '0s' || afterMotion.transition === 'none' || afterMotion.transition.startsWith('0s'), `transitions are disabled (got ${afterMotion.transition})`);
  assert(afterMotion.animation === '0s' || afterMotion.animation === 'none' || afterMotion.animation.startsWith('0s'), `animations are disabled (got ${afterMotion.animation})`);
  assert(afterMotion.sceneReduced === true, 'the scene reads reduced motion');
  assert(afterMotion.snowEnabled === false && afterMotion.flakeVisible === false, `snow motion stops under reduced motion (${JSON.stringify(afterMotion)})`);
  report.data.reducedMotion = { before: beforeMotion, after: afterMotion };
  await shot(page, 'qa-reduced-motion.png');
  await page.locator('[data-setting="reducedMotion"]').click();
  await sleep(250);

  // =======================================================================================
  // Colourblind mode
  // =======================================================================================
  // Darken one window so the lit and dark colourblind marks can be compared.
  await page.evaluate(() => {
    const td = window.__td;
    td.spawn('barghest');
    td.leakAll();
  });
  await sleep(300);
  const beforeCb = await page.evaluate(() => {
    const card = document.querySelector('.hl-card[data-type="lantern"]');
    const windowMark = document.querySelector('.hl-window');
    return {
      html: document.documentElement.className,
      overlay: document.querySelector('.hl-ui')?.className ?? '',
      cardImage: getComputedStyle(card).backgroundImage,
      cardBorder: getComputedStyle(card).borderStyle,
      markImage: windowMark ? getComputedStyle(windowMark).backgroundImage : '',
    };
  });
  await page.locator('[data-setting="colourblind"]').click();
  await sleep(350);
  const afterCb = await page.evaluate(() => {
    const card = document.querySelector('.hl-card[data-type="lantern"]');
    const windowMark = document.querySelector('.hl-window');
    const lit = document.querySelector('.hl-window.is-lit');
    const dark = document.querySelector('.hl-window.is-dark');
    return {
      html: document.documentElement.className,
      overlay: document.querySelector('.hl-ui')?.className ?? '',
      cardImage: getComputedStyle(card).backgroundImage,
      cardBorder: getComputedStyle(card).borderStyle,
      markImage: windowMark ? getComputedStyle(windowMark).backgroundImage : '',
      litImage: lit ? getComputedStyle(lit).backgroundImage : '',
      darkImage: dark ? getComputedStyle(dark).backgroundImage : '',
      litAfter: lit ? getComputedStyle(lit, '::after').backgroundImage : '',
      darkAfter: dark ? getComputedStyle(dark, '::after').backgroundImage : '',
    };
  });
  assert(/\bcolourblind\b/.test(afterCb.html), `colourblind mode reaches <html> (got "${afterCb.html}")`);
  assert(/\bcolourblind\b/.test(afterCb.overlay), 'colourblind mode reaches the overlay');
  assert(afterCb.cardImage !== beforeCb.cardImage || afterCb.cardBorder !== beforeCb.cardBorder, 'colourblind mode changes the card pattern or border');
  assert(afterCb.litAfter !== afterCb.darkAfter, 'lit and dark windows use different non-hue marks');
  report.data.colourblind = { before: beforeCb, after: afterCb };
  await shot(page, 'qa-colourblind.png');
  await page.locator('[data-setting="colourblind"]').click();
  await sleep(250);

  // Close settings and the pause modal.
  await page.locator('[data-action="settings-back"]').click();
  await sleep(250);
  await page.locator('[data-action="resume"]').click();
  await sleep(250);

  // =======================================================================================
  // Debug API surface (A13)
  // =======================================================================================
  const api = await page.evaluate(() => {
    const td = window.__td;
    const methods = ['snapshot', 'uiState', 'startWave', 'callWaveEarly', 'setSpeed', 'giveGold', 'placeTower', 'upgrade', 'sell', 'selectType', 'spawn', 'killAll', 'leakAll', 'winWave', 'skipToWave', 'fastForward', 'reset'];
    const missing = methods.filter((key) => typeof td[key] !== 'function');
    const results = {};
    td.reset();
    td.giveGold(500);
    results.goldAfterGive = td.snapshot().gold;
    results.placed = td.placeTower('lantern', { c: 1, r: 1 }).ok;
    results.upgraded = td.upgrade(td.snapshot().towers[0].id).ok;
    results.sold = td.sell(td.snapshot().towers[0].id).ok;
    td.selectType('frost');
    results.selectType = td.uiState().placingType;
    td.selectType(null);
    td.spawn('barghest');
    results.spawn = td.snapshot().enemies.length;
    td.killAll();
    results.killAll = td.snapshot().enemies.length;
    td.spawn('barghest');
    td.leakAll();
    results.leakWindows = td.snapshot().windows;
    td.reset();
    td.skipToWave(5);
    results.skipWave = td.snapshot().waveIndex;
    td.setSpeed(3);
    results.speed = td.snapshot().speed;
    td.startWave();
    td.fastForward(1);
    results.fastForwardPhase = td.snapshot().phase;
    td.winWave();
    results.winWave = td.snapshot().waveIndex;
    td.reset();
    results.resetWave = td.snapshot().waveIndex;
    return { missing, results, actions: typeof td.actions, game: Boolean(td.game), run: Boolean(td.run) };
  });
  assert(api.missing.length === 0, `every debug method exists (missing ${api.missing.join(', ')})`);
  assert(api.game && api.run && api.actions === 'object', 'game, run and actions are exposed');
  report.data.debugApi = api;

  // =======================================================================================
  // Resize: 1280x900 -> 800x600 -> 375x667 -> back
  // =======================================================================================
  const resize = [];
  for (const [width, height] of [[1280, 900], [800, 600], [375, 667], [1280, 900]]) {
    await page.setViewportSize({ width, height });
    await sleep(500);
    resize.push(await page.evaluate(() => {
      const canvas = document.querySelector('#game canvas')?.getBoundingClientRect();
      const topbar = document.querySelector('.hl-topbar')?.getBoundingClientRect();
      const sidebar = document.querySelector('.hl-sidebar')?.getBoundingClientRect();
      return {
        width: window.innerWidth,
        height: window.innerHeight,
        overlays: document.querySelectorAll('#ui .hl-ui').length,
        canvas: canvas ? { left: canvas.left, top: canvas.top, width: canvas.width, height: canvas.height } : null,
        topbar: topbar ? { left: topbar.left, top: topbar.top, right: topbar.right, bottom: topbar.bottom } : null,
        sidebar: sidebar ? { left: sidebar.left, top: sidebar.top, right: sidebar.right, bottom: sidebar.bottom } : null,
        layout: document.querySelector('.hl-ui')?.dataset.layout ?? null,
        scrollWidth: document.documentElement.scrollWidth,
      };
    }));
  }
  assert(resize.every((row) => row.overlays === 1), 'the overlay is never duplicated on resize');
  assert(resize.every((row) => row.topbar && boxWithin(row.topbar, row.width, row.height, 2)), `the top bar stays inside the viewport at every size (${JSON.stringify(resize.map((r) => r.topbar))})`);
  assert(resize.at(-1).canvas.width > 1000, 'the canvas returns to desktop size after the round-trip');
  report.data.resize = resize;
  await shot(page, 'qa-resize-1280.png');
  await context.close();

  // =======================================================================================
  // Mobile 375x667 (touch)
  // =======================================================================================
  const mobileContext = await browser.newContext({
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: false,
    colorScheme: 'dark',
  });
  const mobile = await mobileContext.newPage();
  attachLogs(mobile, report, '[mobile] ');
  await startPlay(mobile, URL);

  const mobileAlive = await canvasAlive(mobile);
  assert(mobileAlive.ok && mobileAlive.nonUniform && mobileAlive.notBlack, `the mobile canvas is drawn (${JSON.stringify(mobileAlive)})`);
  const mobileCanvas = await mobile.evaluate(() => {
    const canvas = document.querySelector('#game canvas').getBoundingClientRect();
    const boardW = (960 / 1280) * canvas.width;
    const boardH = (640 / 800) * canvas.height;
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      canvas: { left: canvas.left, top: canvas.top, width: canvas.width, height: canvas.height },
      board: { width: Math.round(boardW), height: Math.round(boardH) },
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      layout: document.querySelector('.hl-ui')?.dataset.layout,
      tabs: [...document.querySelectorAll('.hl-tab')].map((t) => t.textContent),
      cards: [...document.querySelectorAll('.hl-card')].map((c) => {
        const r = c.getBoundingClientRect();
        return { type: c.dataset.type, left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      }),
      topbar: (() => { const r = document.querySelector('.hl-topbar').getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })(),
      sheet: (() => { const r = document.querySelector('.hl-sidebar').getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })(),
      collapse: (() => { const b = document.querySelector('.hl-collapse'); const r = b.getBoundingClientRect(); return { text: b.textContent, left: r.left, top: r.top, right: r.right, bottom: r.bottom }; })(),
    };
  });
  assert(mobileCanvas.layout === 'compact', `375x667 uses the compact layout (got ${mobileCanvas.layout})`);
  assert(mobileCanvas.scrollWidth <= 375 + 1 && mobileCanvas.bodyScrollWidth <= 375 + 1, `no horizontal overflow at 375px (${mobileCanvas.scrollWidth}/${mobileCanvas.bodyScrollWidth})`);
  assert(mobileCanvas.cards.length === 4, 'four build cards on mobile');
  assert(mobileCanvas.cards.every((c) => c.width > 0 && c.height >= 44), `every mobile card is at least 44px tall (${mobileCanvas.cards.map((c) => Math.round(c.height))})`);
  const cardOverlap = mobileCanvas.cards.some((a, i) => mobileCanvas.cards.slice(i + 1).some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
  assert(!cardOverlap, 'mobile build cards do not overlap');
  assert(boxWithin(mobileCanvas.topbar, 375, 667, 2), 'the mobile top bar is inside the viewport');
  assert(boxWithin(mobileCanvas.sheet, 375, 667, 2), 'the mobile sheet is inside the viewport');
  assert(/Collapse the bottom panel/.test(await mobile.locator('.hl-collapse').getAttribute('aria-label')), 'the sheet has a Hide control');
  report.data.mobile = mobileCanvas;
  await shot(mobile, 'qa-mobile-build.png');

  // Touch: tap a card, tap a cell, open and hide the sheet.
  const beforeTouch = await mobile.evaluate(() => window.__td.snapshot().towers.length);
  const cardBox = await mobile.locator('.hl-card[data-type="lantern"]').boundingBox();
  await mobile.touchscreen.tap(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2);
  await sleep(250);
  const armedTouch = await mobile.evaluate(() => window.__td.uiState().placingType);
  assert(armedTouch === 'lantern', 'a touch tap arms a build card');
  const tapPoint = await canvasPoint(mobile, 2.5 * 32, 80 + 1.5 * 32);
  await mobile.touchscreen.tap(tapPoint.x, tapPoint.y);
  await sleep(350);
  const afterTouch = await mobile.evaluate(() => window.__td.snapshot().towers.length);
  assert(afterTouch === beforeTouch + 1, `a touch tap places a tower (${beforeTouch} -> ${afterTouch})`);

  // Hide the sheet with the Hide control, then open it again with the same control.
  const collapseBox = await mobile.locator('.hl-collapse').boundingBox();
  await mobile.touchscreen.tap(collapseBox.x + collapseBox.width / 2, collapseBox.y + collapseBox.height / 2);
  await sleep(350);
  const hidden = await mobile.evaluate(() => {
    const body = document.querySelector('.hl-sheet-body');
    return { collapsed: document.querySelector('.hl-ui')?.dataset.sheet ?? null, bodyDisplay: body ? getComputedStyle(body).display : null, collapseText: document.querySelector('.hl-collapse')?.textContent };
  });
  const collapseBox2 = await mobile.locator('.hl-collapse').boundingBox();
  await mobile.touchscreen.tap(collapseBox2.x + collapseBox2.width / 2, collapseBox2.y + collapseBox2.height / 2);
  await sleep(350);
  const reopened = await mobile.evaluate(() => {
    const body = document.querySelector('.hl-sheet-body');
    return { collapsed: document.querySelector('.hl-ui')?.dataset.sheet ?? null, bodyDisplay: body ? getComputedStyle(body).display : null, collapseText: document.querySelector('.hl-collapse')?.textContent };
  });
  report.data.touch = { armedTouch, beforeTouch, afterTouch, hidden, reopened };
  assert(hidden.bodyDisplay === 'none' || hidden.collapsed === 'collapsed', `the Hide control collapses the sheet (${JSON.stringify(hidden)})`);
  assert(reopened.bodyDisplay !== 'none', `the Show control reopens the sheet (${JSON.stringify(reopened)})`);

  // Wave tab and preview on mobile.
  await mobile.locator('.hl-tab[data-tab="wave"]').click();
  await sleep(300);
  const mobileWaveTab = await mobile.evaluate(() => ({
    previewVisible: !document.querySelector('.hl-preview')?.hidden,
    startVisible: !document.querySelector('.hl-start')?.hidden,
    startText: document.querySelector('.hl-start')?.textContent,
    earlyText: document.querySelector('.hl-early')?.textContent,
  }));
  assert(mobileWaveTab.previewVisible && mobileWaveTab.startVisible, `the wave tab shows the preview and Start wave (${JSON.stringify(mobileWaveTab)})`);
  report.data.mobileWaveTab = mobileWaveTab;
  await shot(mobile, 'qa-mobile-preview.png');

  // Settings on mobile.
  await mobile.locator('[data-action="pause"]').click();
  await sleep(300);
  await mobile.locator('[data-action="settings"]').click();
  await sleep(350);
  await shot(mobile, 'qa-mobile-settings.png');
  const mobileSettings = await mobile.evaluate(() => {
    const dialog = document.querySelector('.hl-modal');
    const r = dialog?.getBoundingClientRect();
    return { label: dialog?.getAttribute('aria-label'), rect: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null, sliders: document.querySelectorAll('.hl-slider').length };
  });
  assert(mobileSettings.label === 'Settings', 'mobile settings dialog opens');
  assert(mobileSettings.rect && boxWithin(mobileSettings.rect, 375, 667, 2), 'the mobile settings dialog is inside the viewport');
  await mobile.locator('[data-action="settings-back"]').click();
  await sleep(250);
  await mobile.locator('[data-action="resume"]').click();
  await sleep(250);

  // Mobile defeat.
  const mobileDefeat = await mobile.evaluate(() => {
    const td = window.__td;
    td.reset();
    for (let i = 0; i < 20; i += 1) td.spawn('barghest');
    td.leakAll();
    return { phase: td.snapshot().phase, windows: td.snapshot().windows };
  });
  assert(mobileDefeat.phase === 'defeat' && mobileDefeat.windows === 0, 'mobile defeat shows zero windows');
  await sleep(600);
  await shot(mobile, 'qa-mobile-defeat.png');

  // Mobile victory: wave 20 with the strong defence.
  const mobileVictory = await mobile.evaluate(async (plan) => {
    const td = window.__td;
    td.reset();
    td.giveGold(100000);
    td.skipToWave(20);
    for (const [typeId, cell] of plan) td.placeTower(typeId, cell);
    for (const tower of td.snapshot().towers) {
      td.upgrade(tower.id);
      td.upgrade(tower.id);
    }
    td.setSpeed(3);
    td.startWave();
    let phase = td.snapshot().phase;
    for (let i = 0; i < 300 && phase === 'wave'; i += 1) {
      td.fastForward(2);
      phase = td.snapshot().phase;
    }
    return { phase, wave: td.snapshot().waveIndex, windows: td.snapshot().windows, towers: td.snapshot().towers.length };
  }, LOOP_PLAN);
  assert(mobileVictory.phase === 'victory', `mobile victory at wave 20 (got ${mobileVictory.phase}, windows ${mobileVictory.windows})`);
  await sleep(600);
  await shot(mobile, 'qa-mobile-victory.png');
  report.data.mobileVictory = mobileVictory;
  await mobileContext.close();

  // =======================================================================================
  // Ultrawide 2560x1080
  // =======================================================================================
  const ultraContext = await browser.newContext({ viewport: { width: 2560, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'dark' });
  const ultra = await ultraContext.newPage();
  attachLogs(ultra, report, '[ultrawide] ');
  await startPlay(ultra, URL);
  const ultraLayout = await ultra.evaluate(() => {
    const canvas = document.querySelector('#game canvas').getBoundingClientRect();
    const topbar = document.querySelector('.hl-topbar').getBoundingClientRect();
    const sidebar = document.querySelector('.hl-sidebar').getBoundingClientRect();
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      canvas: { left: canvas.left, top: canvas.top, width: canvas.width, height: canvas.height },
      topbar: { left: topbar.left, top: topbar.top, right: topbar.right, bottom: topbar.bottom },
      sidebar: { left: sidebar.left, top: sidebar.top, right: sidebar.right, bottom: sidebar.bottom },
      layout: document.querySelector('.hl-ui')?.dataset.layout,
    };
  });
  assert(ultraLayout.layout === 'desktop', `2560x1080 uses the desktop layout (got ${ultraLayout.layout})`);
  assert(boxWithin(ultraLayout.topbar, 2560, 1080, 2), 'the top bar is inside the ultrawide viewport');
  assert(ultraLayout.sidebar.right <= ultraLayout.canvas.left + ultraLayout.canvas.width + 2, 'the sidebar sits at the canvas right edge');
  report.data.ultrawide = ultraLayout;
  await shot(ultra, 'qa-ultrawide.png');
  await ultraContext.close();

  report.checks.uiDesktop = true;
  report.checks.uiMobile = true;
  report.checks.uiUltrawide = true;
  report.checks.keyboardOnly = true;
  report.checks.aria = true;
  report.checks.focusTrap = true;
  report.checks.contrast = true;
  report.checks.reducedMotion = true;
  report.checks.colourblind = true;
  report.checks.touch = true;
  report.checks.resize = true;
  report.checks.noClippedMobileUi = true;
  report.steps.push('pass');
});
