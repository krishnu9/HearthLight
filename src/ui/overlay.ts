/**
 * The Hearthlight DOM overlay.
 *
 * `mountUI` calls `createOverlay`. The overlay renders only from `services.snapshot()` and
 * `services.ui()`. It never reads a `RunState`, never calls `stepRun`, and never writes game
 * state directly: every change goes through `services.actions`.
 *
 * Architecture
 *  - one shell, built once; the game state is diffed into stable nodes so focus survives.
 *  - a 100 ms poll plus an immediate render after every UI action.
 *  - desktop HUD is anchored to the letterboxed canvas box; at <= 700 px it reflows to a
 *    top bar and a bottom sheet with Build / Tower / Wave tabs.
 *  - modals are a stack; only the top dialog is in the DOM, Tab is trapped and Esc pops.
 *  - every icon button has an accessible name; every toggle exposes `aria-pressed`.
 */

import {
  COLS,
  FONT_STACK,
  GAME_WIDTH,
  PALETTE,
  ROWS,
  TILE,
  cellToWorld,
} from '../game/config';
import { MAP, loadTowers, loadWaves } from '../game/data';
import { KEEPERS } from '../game/fiction';
import { buildableAt } from '../game/map';
import { loadSave } from '../game/rules/save';
import type {
  Cell,
  GameSnapshot,
  Result,
  Settings,
  Speed,
  TargetingMode,
  TowerDef,
  TowerSnapshot,
  UIState,
  WaveDef,
} from '../game/types';
import type { UIServices } from './index';
import { clearNode, el, oneDecimal, roman, setText } from './dom';
import { UI_TOKENS } from './tokens';

const META = import.meta as ImportMeta & { env?: { BASE_URL?: string } };
const ASSET_BASE = META.env?.BASE_URL ?? '/';

const TARGETING_INFO: Record<TargetingMode, { label: string; description: string }> = {
  first: { label: 'First', description: 'Shoots the enemy furthest along the road.' },
  last: { label: 'Last', description: 'Shoots the enemy furthest from the gate.' },
  closest: { label: 'Closest', description: 'Shoots the enemy nearest this tower.' },
  strongest: { label: 'Strongest', description: 'Shoots the enemy with the most hit points.' },
  weakest: { label: 'Weakest', description: 'Shoots the enemy with the fewest hit points.' },
};

const TARGETING_ORDER: readonly TargetingMode[] = [
  'first',
  'last',
  'closest',
  'strongest',
  'weakest',
];

const CSS_VARS: Readonly<Record<string, string>> = {
  '--hl-night-indigo': PALETTE.nightIndigo,
  '--hl-night-deep': PALETTE.nightDeep,
  '--hl-snow': PALETTE.snow,
  '--hl-snow-shade': PALETTE.snowShade,
  '--hl-amber': PALETTE.hearthAmber,
  '--hl-lantern': PALETTE.lanternGold,
  '--hl-frost': PALETTE.frostCyan,
  '--hl-iron': PALETTE.ironGrey,
  '--hl-ember': PALETTE.bloodEmber,
  '--hl-moss': PALETTE.mossGreen,
  '--hl-window-dark': PALETTE.windowDark,
  '--hl-ink': PALETTE.ink,
  '--hl-panel': UI_TOKENS.panel,
  '--hl-card': UI_TOKENS.card,
  '--hl-toast-bg': UI_TOKENS.toast,
  '--hl-ember-text': UI_TOKENS.emberText,
  '--hl-ember-deep': UI_TOKENS.emberDeep,
  '--hl-backdrop': UI_TOKENS.backdrop,
  '--hl-font': FONT_STACK,
};

type ModalId = 'pause' | 'settings' | 'defeat' | 'victory';
type TabId = 'build' | 'tower' | 'wave';

interface CardRefs {
  def: TowerDef;
  hotkey: number;
  button: HTMLButtonElement;
  img: HTMLImageElement;
  costValue: HTMLElement;
  reason: HTMLElement;
}

interface StatsRefs {
  damage: HTMLElement;
  dps: HTMLElement;
  range: HTMLElement;
  kills: HTMLElement;
}


/** Everything the overlay accepts beyond the frozen contract. Both fields are optional. */
interface OverlayServices extends UIServices {
  /** Tower catalog override; the game falls back to `loadTowers()`. */
  towers?: readonly TowerDef[];
  /** Current persisted settings; the overlay falls back to `loadSave().settings`. */
  settings?: () => Settings;
  /** Wave content override; the game falls back to `loadWaves()`. */
  waves?: readonly WaveDef[];
  /**
   * Dev-only: probe an asset with HEAD before setting `img.src`, so a missing generated
   * portrait does not raise a console error in the demo. The game sets sources directly.
   */
  probeAssets?: boolean;
}

/** Read a persisted settings object without assuming the rules module is ready. */
function initialSettings(services: OverlayServices): Settings {
  const fromHost = services.settings?.();
  if (fromHost) return { ...fromHost };
  try {
    return { ...loadSave().settings };
  } catch {
    return {
      masterVolume: 1,
      sfxVolume: 1,
      musicVolume: 0.7,
      muted: false,
      reducedMotion: false,
      colourblind: false,
    };
  }
}

/**
 * Mount the overlay inside `root` and return a cleanup.
 * Safe to call with an empty snapshot shape during tests and the demo.
 */
export function createOverlay(root: HTMLElement, servicesIn: UIServices): () => void {
  const services = servicesIn as OverlayServices;
  const doc = root.ownerDocument;
  const win = doc.defaultView ?? window;
  const cleanupTasks: Array<() => void> = [];

  const catalog: readonly TowerDef[] = [...(services.towers ?? loadTowers())];
  const defById = new Map(catalog.map((def) => [def.id, def]));
  const firstWaveByEnemy = new Map<string, number>();
  const waves: readonly WaveDef[] = services.waves ?? loadWaves();
  for (const wave of waves) {
    for (const group of wave.groups) {
      if (!firstWaveByEnemy.has(group.enemy)) firstWaveByEnemy.set(group.enemy, wave.index);
    }
  }

  const settings: Settings = initialSettings(services);
  const portraitProbes = new Map<string, Promise<boolean>>();

  function setPortrait(img: HTMLImageElement, url: string): void {
    if (!services.probeAssets || typeof win.fetch !== 'function') {
      img.src = url;
      return;
    }
    let probe = portraitProbes.get(url);
    if (!probe) {
      probe = win
        .fetch(url, { method: 'HEAD' })
        .then((response) => response.ok)
        .catch(() => false);
      portraitProbes.set(url, probe);
    }
    void probe.then((ok) => {
      if (ok && !destroyed) img.src = url;
    });
  }

  let selectedTowerId: string | null = services.ui().selectedTowerId;
  let lastHostSelection: string | null = selectedTowerId;
  let activeTab: TabId = services.ui().selectedTowerId ? 'tower' : 'build';
  let keyboardCell: Cell | null = null;
  let keyboardPlacing = false;
  let dismissedBeat: string | null = null;
  let lastSignature = '';
  let destroyed = false;
  let toastTimer = 0;
  let pollId = 0;
  let lastPreviewKey = '';
  let pendingFocusAction: string | null = null;
  let canvasRect: DOMRect | null = null;
  let canvasScale = 1;

  // ---------------------------------------------------------------------------------------
  // Shell
  // ---------------------------------------------------------------------------------------

  const shell = el(doc, 'div', 'hl-ui');
  shell.dataset.layout = 'desktop';
  shell.dataset.phase = 'build';
  shell.style.pointerEvents = 'none';
  for (const [name, value] of Object.entries(CSS_VARS)) shell.style.setProperty(name, value);
  shell.classList.toggle('colourblind', settings.colourblind);
  shell.classList.toggle('reduced-motion', settings.reducedMotion);

  const srText = (text: string): HTMLElement => el(doc, 'span', 'hl-sr', text);

  const coin = (): HTMLElement => el(doc, 'span', 'hl-coin');

  // Top bar -------------------------------------------------------------------------------

  const topbar = el(doc, 'header', 'hl-topbar');
  topbar.setAttribute('role', 'banner');

  const brand = el(doc, 'div', 'hl-brand', 'Hearthlight');
  brand.setAttribute('aria-hidden', 'true');

  const goldGroup = el(doc, 'div', 'hl-gold');
  goldGroup.setAttribute('role', 'group');
  goldGroup.setAttribute('aria-label', 'Gold');
  const goldValue = el(doc, 'span', 'hl-gold__value', '0');
  goldGroup.append(coin(), goldValue, srText('gold'));

  const windowsGroup = el(doc, 'div', 'hl-windows');
  windowsGroup.setAttribute('role', 'img');
  const windowsText = el(doc, 'span', 'hl-windows__text');
  const windowsMarks = el(doc, 'div', 'hl-windows__marks');
  windowsMarks.setAttribute('aria-hidden', 'true');
  windowsGroup.append(windowsText, windowsMarks);

  const waveGroup = el(doc, 'div', 'hl-wave-counter');
  const waveText = el(doc, 'span', 'hl-wave-counter__value', 'Wave 1 / 20');
  waveGroup.append(waveText);

  const speedGroup = el(doc, 'div', 'hl-speed');
  speedGroup.setAttribute('role', 'group');
  speedGroup.setAttribute('aria-label', 'Game speed');
  const speedButtons: HTMLButtonElement[] = [1, 2, 3].map((speed) => {
    const button = el(doc, 'button', 'hl-btn hl-speed__button', `${speed}×`);
    button.type = 'button';
    button.dataset.speed = String(speed);
    button.setAttribute('aria-pressed', speed === 1 ? 'true' : 'false');
    button.setAttribute('aria-label', `Set game speed to ${speed} times`);
    button.dataset.tooltip = `Game speed ${speed}×. Press F to cycle.`;
    button.addEventListener('click', () => {
      services.actions.setSpeed(speed as Speed);
      renderNow();
    });
    return button;
  });
  speedGroup.append(...speedButtons);

  const pauseButton = el(doc, 'button', 'hl-btn hl-icon-btn hl-pause');
  pauseButton.type = 'button';
  pauseButton.dataset.action = 'pause';
  pauseButton.setAttribute('aria-label', 'Pause');
  pauseButton.setAttribute('aria-pressed', 'false');
  pauseButton.dataset.tooltip = 'Pause or resume. Escape also pauses when nothing is armed.';
  const pauseIcon = el(doc, 'span', 'hl-icon hl-icon--pause');
  pauseIcon.setAttribute('aria-hidden', 'true');
  pauseButton.append(pauseIcon);
  pauseButton.addEventListener('click', () => {
    services.actions.togglePause();
    renderNow();
  });

  topbar.append(brand, goldGroup, windowsGroup, waveGroup, speedGroup, pauseButton);

  // Sidebar -------------------------------------------------------------------------------

  const sidebar = el(doc, 'aside', 'hl-sidebar');
  sidebar.setAttribute('aria-label', 'Build and tower controls');

  const tabs = el(doc, 'div', 'hl-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'HUD sections');
  const TAB_DEFS: ReadonlyArray<{ id: TabId; label: string }> = [
    { id: 'build', label: 'Build' },
    { id: 'tower', label: 'Tower' },
    { id: 'wave', label: 'Wave' },
  ];
  const tabButtons = TAB_DEFS.map(({ id, label }) => {
    const button = el(doc, 'button', 'hl-tab', label);
    button.type = 'button';
    button.dataset.tab = id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', id === activeTab ? 'true' : 'false');
    button.setAttribute('aria-controls', `hl-section-${id}`);
    button.addEventListener('click', () => {
      activeTab = id;
      renderTabs();
    });
    return button;
  });
  tabs.append(...tabButtons);

  const collapseButton = el(doc, 'button', 'hl-btn hl-collapse', 'Hide');
  collapseButton.type = 'button';
  collapseButton.setAttribute('aria-expanded', 'true');
  collapseButton.setAttribute('aria-label', 'Collapse the bottom panel');
  collapseButton.addEventListener('click', () => {
    const collapsed = sidebar.dataset.collapsed !== 'true';
    sidebar.dataset.collapsed = collapsed ? 'true' : 'false';
    collapseButton.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    setText(collapseButton, collapsed ? 'Show' : 'Hide');
    collapseButton.setAttribute(
      'aria-label',
      collapsed ? 'Expand the bottom panel' : 'Collapse the bottom panel',
    );
  });

  const sheetHead = el(doc, 'div', 'hl-sheet-head');
  sheetHead.append(tabs, collapseButton);

  const sheetBody = el(doc, 'div', 'hl-sheet-body');

  // Build ---------------------------------------------------------------------------------

  const buildSection = el(doc, 'section', 'hl-panel hl-build is-active');
  buildSection.id = 'hl-section-build';
  buildSection.setAttribute('aria-labelledby', 'hl-build-title');
  const buildHead = el(doc, 'div', 'hl-panel__head');
  const buildTitle = el(doc, 'h2', 'hl-panel__title', 'Build');
  buildTitle.id = 'hl-build-title';
  const buildHintText = el(doc, 'p', 'hl-hint hl-build__hint', 'Choose a tower, then a cell.');
  buildHead.append(buildTitle, buildHintText);
  const cardsWrap = el(doc, 'div', 'hl-cards');
  buildSection.append(buildHead, cardsWrap);

  const cards: CardRefs[] = catalog.map((def, index) => {
    const hotkey = index + 1;
    const button = el(doc, 'button', 'hl-card');
    button.type = 'button';
    button.dataset.type = def.id;
    button.setAttribute('aria-pressed', 'false');

    const portraitWrap = el(doc, 'span', 'hl-card__portrait');
    const fallback = el(doc, 'span', 'hl-card__portrait-fallback');
    const keeper = KEEPERS.find((entry) => entry.id === def.keeper);
    setText(fallback, (keeper?.name ?? def.keeper).slice(0, 1).toUpperCase());
    const img = el(doc, 'img', 'hl-card__img');
    img.alt = '';
    img.decoding = 'async';
    setPortrait(img, `${ASSET_BASE}portrait.${def.keeper}.png`);
    img.addEventListener('error', () => {
      img.hidden = true;
    });
    portraitWrap.append(fallback, img);

    const body = el(doc, 'span', 'hl-card__body');
    const nameRow = el(doc, 'span', 'hl-card__name-row');
    const name = el(doc, 'span', 'hl-card__name', def.name);
    const kbd = el(doc, 'span', 'hl-kbd', String(hotkey));
    kbd.setAttribute('aria-hidden', 'true');
    nameRow.append(name, kbd);
    const role = el(doc, 'span', 'hl-card__role', def.role);
    const costRow = el(doc, 'span', 'hl-card__cost');
    const costValue = el(doc, 'span', 'hl-card__cost-value', String(def.cost));
    costRow.append(coin(), costValue, srText('gold'));
    const reason = el(doc, 'span', 'hl-card__reason');
    reason.hidden = true;
    body.append(nameRow, role, costRow, reason);

    button.append(portraitWrap, body);
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') {
        showToast(`Needs ${def.cost} gold. You have ${services.snapshot().gold}.`, 'warn');
        return;
      }
      const current = services.ui().placingType;
      const next = current === def.id ? null : def.id;
      services.actions.selectTowerType(next);
      keyboardPlacing = false;
      if (next) keyboardCell = firstBuildableCell(services.snapshot());
      renderNow();
    });

    cardsWrap.append(button);
    return { def, hotkey, button, img, costValue, reason };
  });

  // Tower panel ---------------------------------------------------------------------------

  const towerSection = el(doc, 'section', 'hl-panel hl-tower');
  towerSection.id = 'hl-section-tower';
  towerSection.setAttribute('aria-labelledby', 'hl-tower-title');
  const towerHead = el(doc, 'div', 'hl-panel__head');
  const towerTitleId = el(doc, 'h2', 'hl-panel__title', 'Tower');
  towerTitleId.id = 'hl-tower-title';
  const towerClose = el(doc, 'button', 'hl-btn hl-icon-btn hl-close', '×');
  towerClose.type = 'button';
  towerClose.dataset.action = 'close-tower';
  towerClose.setAttribute('aria-label', 'Close the tower panel');
  towerClose.dataset.tooltip = 'Close the tower panel.';
  towerHead.append(towerTitleId, towerClose);

  const towerEmpty = el(
    doc,
    'p',
    'hl-hint hl-tower__empty',
    'Select a tower on the board to see its stats.',
  );

  const towerBody = el(doc, 'div', 'hl-tower__body');
  const towerTitle = el(doc, 'p', 'hl-tower__title');
  const towerTier = el(doc, 'span', 'hl-tier', 'Tier I');
  const towerName = el(doc, 'span', 'hl-tower__name');
  const towerKeeper = el(doc, 'span', 'hl-tower__keeper');
  towerTitle.append(towerTier, towerName, towerKeeper);

  const statsList = el(doc, 'dl', 'hl-stats');
  const statDefs: ReadonlyArray<{ key: keyof StatsRefs; label: string }> = [
    { key: 'damage', label: 'Damage' },
    { key: 'dps', label: 'DPS' },
    { key: 'range', label: 'Range' },
    { key: 'kills', label: 'Kills' },
  ];
  const statValues = {} as StatsRefs;
  for (const { key, label } of statDefs) {
    const row = el(doc, 'div', 'hl-stat');
    const dt = el(doc, 'dt', undefined, label);
    const dd = el(doc, 'dd');
    row.append(dt, dd);
    statsList.append(row);
    statValues[key] = dd;
  }

  const targetingWrap = el(doc, 'div', 'hl-targeting');
  const targetingLabel = el(doc, 'label', 'hl-targeting__label', 'Targeting');
  const targeting = el(doc, 'select', 'hl-select');
  targeting.setAttribute('aria-label', 'Targeting priority');
  for (const mode of TARGETING_ORDER) {
    const option = el(doc, 'option', undefined, TARGETING_INFO[mode].label);
    option.value = mode;
    targeting.append(option);
  }
  targetingLabel.append(targeting);
  const targetingHint = el(doc, 'p', 'hl-hint hl-targeting__hint');
  targetingWrap.append(targetingLabel, targetingHint);
  targeting.addEventListener('change', () => {
    if (!selectedTowerId) return;
    const result = services.actions.setTargeting(
      selectedTowerId,
      targeting.value as TargetingMode,
    );
    applyResult(result);
  });

  const upgradeButton = el(doc, 'button', 'hl-btn hl-btn--primary hl-upgrade');
  upgradeButton.type = 'button';
  upgradeButton.dataset.action = 'upgrade';
  const upgradeLabel = el(doc, 'span', 'hl-btn__label', 'Upgrade');
  const upgradeHint = el(doc, 'span', 'hl-btn__hint');
  upgradeButton.append(upgradeLabel, upgradeHint);
  upgradeButton.addEventListener('click', () => {
    if (!selectedTowerId) return;
    if (upgradeButton.getAttribute('aria-disabled') === 'true') {
      showToast(upgradeButton.dataset.reason ?? 'This tower cannot be upgraded.', 'warn');
      return;
    }
    applyResult(services.actions.upgrade(selectedTowerId));
  });

  const sellButton = el(doc, 'button', 'hl-btn hl-btn--danger hl-sell');
  sellButton.type = 'button';
  sellButton.dataset.action = 'sell';
  sellButton.addEventListener('click', () => {
    if (!selectedTowerId) return;
    applyResult(services.actions.sell(selectedTowerId), () => {
      selectedTowerId = null;
    });
  });

  const voice = el(doc, 'p', 'hl-voice');

  towerBody.append(
    towerTitle,
    statsList,
    targetingWrap,
    upgradeButton,
    sellButton,
    voice,
  );
  towerSection.append(towerHead, towerEmpty, towerBody);
  towerClose.addEventListener('click', () => {
    selectedTowerId = null;
    renderNow();
  });

  // Wave panel ----------------------------------------------------------------------------

  const waveSection = el(doc, 'section', 'hl-panel hl-wave');
  waveSection.id = 'hl-section-wave';
  waveSection.setAttribute('aria-labelledby', 'hl-wave-title');
  const waveHead = el(doc, 'div', 'hl-panel__head');
  const waveTitleId = el(doc, 'h2', 'hl-panel__title', 'Next wave');
  waveTitleId.id = 'hl-wave-title';
  waveHead.append(waveTitleId);

  const previewRow = el(doc, 'p', 'hl-preview__row');
  const previewTitle = el(doc, 'span', 'hl-preview__title', 'Next wave');
  const previewTag = el(doc, 'span', 'hl-tag');
  const bossBadge = el(doc, 'span', 'hl-boss-badge', 'Boss');
  bossBadge.hidden = true;
  previewRow.append(previewTitle, previewTag, bossBadge);

  const previewGroups = el(doc, 'div', 'hl-preview__groups');
  const previewNew = el(doc, 'p', 'hl-preview__new');
  previewNew.hidden = true;
  const previewBlock = el(doc, 'div', 'hl-preview');
  previewBlock.append(previewRow, previewGroups, previewNew);

  const waveStatus = el(doc, 'p', 'hl-wave__status');
  const waveButtons = el(doc, 'div', 'hl-wave__buttons');
  const startButton = el(doc, 'button', 'hl-btn hl-btn--primary hl-start', 'Start wave');
  startButton.type = 'button';
  startButton.dataset.action = 'start-wave';
  startButton.addEventListener('click', () => {
    applyResult(services.actions.startWave());
  });
  const earlyButton = el(doc, 'button', 'hl-btn hl-btn--secondary hl-early', 'Call early');
  earlyButton.type = 'button';
  earlyButton.dataset.action = 'call-early';
  earlyButton.dataset.tooltip = 'Calls the next wave now. Awards up to 60 gold.';
  earlyButton.addEventListener('click', () => {
    applyResult(services.actions.callWaveEarly());
  });
  waveButtons.append(startButton, earlyButton);

  waveSection.append(waveHead, previewBlock, waveStatus, waveButtons);

  sheetBody.append(buildSection, towerSection, waveSection);
  sidebar.append(sheetHead, sheetBody);

  // Story banner --------------------------------------------------------------------------

  const story = el(doc, 'div', 'hl-story');
  story.setAttribute('role', 'status');
  story.hidden = true;
  const storyText = el(doc, 'p', 'hl-story__text');
  const storyDismiss = el(doc, 'button', 'hl-btn hl-story__dismiss', 'Dismiss');
  storyDismiss.type = 'button';
  storyDismiss.setAttribute('aria-label', 'Dismiss the story line');
  storyDismiss.dataset.tooltip = 'Dismiss this story line.';
  storyDismiss.addEventListener('click', () => {
    dismissedBeat = storyText.textContent;
    story.hidden = true;
  });
  story.append(storyText, storyDismiss);

  // Tooltip, cursor and modal layer -------------------------------------------------------

  const tooltip = el(doc, 'div', 'hl-tooltip');
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;

  const cursor = el(doc, 'div', 'hl-cell-cursor');
  cursor.setAttribute('aria-hidden', 'true');
  cursor.hidden = true;

  const modalLayer = el(doc, 'div', 'hl-modal-layer');
  modalLayer.hidden = true;

  shell.append(topbar, sidebar, story, cursor, tooltip, modalLayer);

  // Toast ---------------------------------------------------------------------------------

  let maybeToast = doc.getElementById('toast');
  let toastOwned = false;
  if (!maybeToast) {
    const created = el(doc, 'div', 'hl-toast');
    created.id = 'toast';
    doc.body.append(created);
    maybeToast = created;
    toastOwned = true;
  }
  const toast: HTMLElement = maybeToast;
  toast.classList.add('hl-toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.dataset.visible = 'false';



  // ---------------------------------------------------------------------------------------
  // State helpers
  // ---------------------------------------------------------------------------------------

  let prevTowerTiers = new Map<string, number>();
  let trackingReady = false;
  let prevMessageKey = '';
  let modalStack: ModalId[] = [];
  let lastBase: ModalId | null = null;
  let lastModalTop: ModalId | null = null;
  let activeDialog: HTMLElement | null = null;
  let modalRestore: HTMLElement | null = null;

  function isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof win.HTMLElement)) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      target.isContentEditable
    );
  }

  function isNativeButton(target: EventTarget | null): boolean {
    return target instanceof win.HTMLElement && target.closest('button, a, [role="button"]') !== null;
  }

  function firstBuildableCell(snapshot: GameSnapshot): Cell {
    const occupied = new Set(snapshot.towers.map((tower) => `${tower.cell.c},${tower.cell.r}`));
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const cell = { c, r };
        if (buildableAt(MAP, cell) && !occupied.has(`${c},${r}`)) return cell;
      }
    }
    return { c: 0, r: 0 };
  }

  function resolveTower(snapshot: GameSnapshot): TowerSnapshot | null {
    const host = services.ui().selectedTowerId;
    if (host !== lastHostSelection) {
      lastHostSelection = host;
      selectedTowerId = host;
    }
    if (!selectedTowerId) return null;
    const tower = snapshot.towers.find((entry) => entry.id === selectedTowerId) ?? null;
    selectedTowerId = tower ? tower.id : null;
    return tower;
  }

  function keeperName(id: string): string {
    return KEEPERS.find((entry) => entry.id === id)?.name ?? id;
  }

  // ---------------------------------------------------------------------------------------
  // Toast
  // ---------------------------------------------------------------------------------------

  function showToast(text: string, tone: 'info' | 'warn' | 'good'): void {
    if (destroyed) return;
    setText(toast, text);
    toast.dataset.tone = tone;
    toast.dataset.visible = 'true';
    if (toastTimer) win.clearTimeout(toastTimer);
    toastTimer = win.setTimeout(() => {
      toast.dataset.visible = 'false';
      toastTimer = 0;
    }, 2500);
  }

  function clearWarnToast(): void {
    if (toast.dataset.visible === 'true' && toast.dataset.tone === 'warn') {
      toast.dataset.visible = 'false';
      if (toastTimer) win.clearTimeout(toastTimer);
      toastTimer = 0;
    }
  }

  function applyResult(result: Result, onOk?: () => void): void {
    if (!result.ok) {
      showToast(result.reason, 'warn');
    } else {
      clearWarnToast();
      onOk?.();
    }
    renderNow();
  }

  // ---------------------------------------------------------------------------------------
  // Keyboard
  // ---------------------------------------------------------------------------------------

  function onKeyDown(event: KeyboardEvent): void {
    if (destroyed || event.defaultPrevented) return;

    if (modalStack.length > 0) {
      handleModalKey(event);
      return;
    }
    if (isTypingTarget(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const snapshot = services.snapshot();
    const ui = services.ui();
    const key = event.key;
    const repeat = event.repeat;

    if (key === 'Escape') {
      event.preventDefault();
      if (keyboardPlacing || ui.placingType) {
        services.actions.selectTowerType(null);
        keyboardPlacing = false;
        keyboardCell = null;
      } else {
        services.actions.togglePause();
      }
      renderNow();
      return;
    }

    if (key === ' ' || key === 'Spacebar' || key === 'Space') {
      if (isNativeButton(event.target)) return;
      if (snapshot.phase !== 'build' || repeat) return;
      event.preventDefault();
      const early = services.actions.callWaveEarly();
      if (early.ok) applyResult(early);
      else applyResult(services.actions.startWave());
      return;
    }

    if (ui.placingType && (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault();
      const base = keyboardCell ?? firstBuildableCell(snapshot);
      const delta =
        key === 'ArrowLeft'
          ? { c: -1, r: 0 }
          : key === 'ArrowRight'
            ? { c: 1, r: 0 }
            : key === 'ArrowUp'
              ? { c: 0, r: -1 }
              : { c: 0, r: 1 };
      keyboardCell = {
        c: Math.min(COLS - 1, Math.max(0, base.c + delta.c)),
        r: Math.min(ROWS - 1, Math.max(0, base.r + delta.r)),
      };
      keyboardPlacing = true;
      updateCursor();
      return;
    }

    if (ui.placingType && (key === 'Enter' || key === 'Return')) {
      if (isNativeButton(event.target)) return;
      event.preventDefault();
      if (repeat) return;
      const cell = keyboardCell ?? firstBuildableCell(snapshot);
      keyboardCell = cell;
      keyboardPlacing = true;
      applyResult(services.actions.placeAtCell(cell));
      return;
    }

    if (repeat) return;

    if (key === '[' || key === ']') {
      event.preventDefault();
      root.dispatchEvent(
        new CustomEvent('hearthlight:cycle-tower', {
          detail: { direction: key === ']' ? 1 : -1 },
        }),
      );
      return;
    }

    if (key >= '1' && key <= '4' && key.length === 1) {
      const def = catalog[Number(key) - 1];
      if (!def) return;
      event.preventDefault();
      const current = ui.placingType;
      const next = current === def.id ? null : def.id;
      services.actions.selectTowerType(next);
      if (next) {
        keyboardCell = firstBuildableCell(snapshot);
        keyboardPlacing = true;
      } else {
        keyboardPlacing = false;
        keyboardCell = null;
      }
      renderNow();
      return;
    }

    const lower = key.toLowerCase();
    if (lower === 'u') {
      event.preventDefault();
      const tower = resolveTower(snapshot);
      if (!tower) {
        showToast('Select a tower first.', 'info');
        return;
      }
      applyResult(services.actions.upgrade(tower.id));
      return;
    }
    if (lower === 's') {
      event.preventDefault();
      const tower = resolveTower(snapshot);
      if (!tower) {
        showToast('Select a tower first.', 'info');
        return;
      }
      applyResult(services.actions.sell(tower.id), () => {
        selectedTowerId = null;
      });
      return;
    }
    if (lower === 't') {
      event.preventDefault();
      const tower = resolveTower(snapshot);
      if (!tower) {
        showToast('Select a tower first.', 'info');
        return;
      }
      const index = TARGETING_ORDER.indexOf(tower.targeting);
      const next = TARGETING_ORDER[(index + 1) % TARGETING_ORDER.length];
      if (next) applyResult(services.actions.setTargeting(tower.id, next));
      return;
    }
    if (lower === 'f') {
      event.preventDefault();
      const currentSpeed = snapshot.speed;
      const next = (currentSpeed === 3 ? 1 : currentSpeed + 1) as Speed;
      services.actions.setSpeed(next);
      renderNow();
    }
  }

  function handleModalKey(event: KeyboardEvent): void {
    const top = modalStack[modalStack.length - 1];
    if (!top) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (top === 'settings') {
        popModal();
      } else if (top === 'pause') {
        services.actions.togglePause();
        renderNow();
      }
      return;
    }
    if (event.key === 'Tab') {
      trapTab(event);
    }
  }

  function focusableIn(container: HTMLElement): HTMLElement[] {
    const nodes = container.querySelectorAll<HTMLElement>(
      'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    return Array.from(nodes).filter(
      (node) => !node.hasAttribute('disabled') && node.getAttribute('aria-hidden') !== 'true',
    );
  }

  function trapTab(event: KeyboardEvent): void {
    if (!activeDialog) return;
    const focusables = focusableIn(activeDialog);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) return;
    const active = doc.activeElement;
    if (event.shiftKey) {
      if (active === first || !activeDialog.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !activeDialog.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  // ---------------------------------------------------------------------------------------
  // Modals
  // ---------------------------------------------------------------------------------------

  function baseModal(snapshot: GameSnapshot): ModalId | null {
    if (snapshot.phase === 'defeat') return 'defeat';
    if (snapshot.phase === 'victory') return 'victory';
    if (snapshot.paused) return 'pause';
    return null;
  }

  function syncModalBase(snapshot: GameSnapshot): void {
    const base = baseModal(snapshot);
    if (base === lastBase) {
      renderModalLayer(snapshot, false);
      return;
    }
    lastBase = base;
    modalStack = base ? [base] : [];
    renderModalLayer(snapshot, true);
    if (!base) restoreModalFocus();
  }

  function restoreModalFocus(): void {
    const target = modalRestore;
    modalRestore = null;
    if (target && target.isConnected) target.focus();
  }

  function pushModal(id: ModalId, snapshot: GameSnapshot): void {
    if (modalStack[modalStack.length - 1] === id) return;
    modalStack = [...modalStack, id];
    pendingFocusAction = null;
    renderModalLayer(snapshot, true);
  }

  function popModal(): void {
    if (modalStack.length === 0) return;
    const top = modalStack[modalStack.length - 1];
    modalStack = modalStack.slice(0, -1);
    pendingFocusAction = top === 'settings' ? 'settings' : null;
    renderModalLayer(services.snapshot(), true);
    if (modalStack.length === 0) restoreModalFocus();
  }

  function renderModalLayer(snapshot: GameSnapshot, rebuild: boolean): void {
    if (modalStack.length === 0) {
      if (!modalLayer.hidden) {
        clearNode(modalLayer);
        modalLayer.hidden = true;
      }
      activeDialog = null;
      lastModalTop = null;
      return;
    }
    const top = modalStack[modalStack.length - 1];
    if (!top) return;
    modalLayer.hidden = false;
    if (!rebuild && top === lastModalTop && activeDialog) {
      updateModal(top, snapshot, activeDialog);
      return;
    }
    if (lastModalTop === null) {
      const active = doc.activeElement;
      modalRestore =
        active instanceof win.HTMLElement && active !== doc.body ? active : null;
    }
    lastModalTop = top;
    clearNode(modalLayer);
    const dialog = buildModal(top, snapshot);
    modalLayer.append(dialog);
    activeDialog = dialog;
    const wanted = pendingFocusAction
      ? dialog.querySelector<HTMLElement>(`[data-action="${pendingFocusAction}"]`)
      : null;
    pendingFocusAction = null;
    const target = wanted ?? focusableIn(dialog)[0] ?? null;
    target?.focus();
  }

  function modalButton(
    label: string,
    action: string,
    onClick: () => void,
    variant = '',
  ): HTMLButtonElement {
    const button = el(doc, 'button', `hl-btn ${variant}`.trim(), label);
    button.type = 'button';
    button.dataset.action = action;
    button.addEventListener('click', onClick);
    return button;
  }

  function buildModal(id: ModalId, snapshot: GameSnapshot): HTMLElement {
    const dialog = el(doc, 'div', 'hl-modal');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.dataset.modal = id;

    if (id === 'pause') {
      dialog.setAttribute('aria-label', 'Paused');
      const title = el(doc, 'h2', 'hl-modal__title', 'Paused');
      const summary = el(
        doc,
        'p',
        'hl-modal__text',
        `Wave ${snapshot.waveIndex} of ${snapshot.totalWaves}. ${snapshot.gold} gold.`,
      );
      const actions = el(doc, 'div', 'hl-modal__actions');
      actions.append(
        modalButton('Resume', 'resume', () => {
          services.actions.togglePause();
          renderNow();
        }, 'hl-btn--primary'),
        modalButton('Settings', 'settings', () => {
          pushModal('settings', services.snapshot());
        }),
        modalButton('Restart', 'restart', () => {
          services.actions.restart();
          renderNow();
        }),
        modalButton('Menu', 'menu', () => {
          services.actions.toMenu();
        }),
      );
      dialog.append(title, summary, actions);
      return dialog;
    }

    if (id === 'settings') {
      dialog.setAttribute('aria-label', 'Settings');
      const title = el(doc, 'h2', 'hl-modal__title', 'Settings');
      const body = el(doc, 'div', 'hl-settings');

      const slider = (
        key: 'masterVolume' | 'sfxVolume' | 'musicVolume',
        label: string,
      ): HTMLElement => {
        const row = el(doc, 'label', 'hl-setting');
        const text = el(doc, 'span', 'hl-setting__label', label);
        const input = el(doc, 'input', 'hl-slider');
        input.type = 'range';
        input.min = '0';
        input.max = '100';
        input.step = '1';
        input.value = String(Math.round(settings[key] * 100));
        input.setAttribute('aria-label', label);
        const output = el(doc, 'output', 'hl-setting__value', `${input.value}%`);
        input.addEventListener('input', () => {
          const value = Number(input.value) / 100;
          settings[key] = value;
          setText(output, `${input.value}%`);
          services.actions.setSetting(key, value);
        });
        row.append(text, input, output);
        return row;
      };

      const toggle = (key: 'muted' | 'reducedMotion' | 'colourblind', label: string): HTMLElement => {
        const row = el(doc, 'div', 'hl-setting');
        const button = el(doc, 'button', 'hl-btn hl-toggle', label);
        button.type = 'button';
        button.dataset.setting = key;
        button.setAttribute('aria-pressed', settings[key] ? 'true' : 'false');
        button.addEventListener('click', () => {
          const value = !settings[key];
          settings[key] = value;
          button.setAttribute('aria-pressed', value ? 'true' : 'false');
          if (key === 'reducedMotion') shell.classList.toggle('reduced-motion', value);
          if (key === 'colourblind') shell.classList.toggle('colourblind', value);
          services.actions.setSetting(key, value);
        });
        row.append(button);
        return row;
      };

      body.append(
        slider('masterVolume', 'Master volume'),
        slider('sfxVolume', 'Effects volume'),
        slider('musicVolume', 'Music volume'),
        toggle('muted', 'Mute all audio'),
        toggle('reducedMotion', 'Reduce motion'),
        toggle('colourblind', 'Colourblind mode'),
      );

      const back = modalButton('Back', 'settings-back', () => {
        popModal();
      }, 'hl-btn--primary');
      dialog.append(title, body, back);
      return dialog;
    }

    if (id === 'defeat') {
      dialog.setAttribute('aria-label', 'Defeat');
      const title = el(doc, 'h2', 'hl-modal__title', 'Defeat');
      const text = el(
        doc,
        'p',
        'hl-modal__text',
        'The last window goes dark. The Wild Hunt takes the village.',
      );
      const best = el(doc, 'p', 'hl-modal__best');
      best.dataset.role = 'best';
      const actions = el(doc, 'div', 'hl-modal__actions');
      actions.append(
        modalButton('Restart', 'restart', () => {
          services.actions.restart();
          renderNow();
        }, 'hl-btn--primary'),
        modalButton('Menu', 'menu', () => {
          services.actions.toMenu();
        }),
      );
      dialog.append(title, text, best, actions);
      updateBestLine(best, snapshot);
      return dialog;
    }

    dialog.setAttribute('aria-label', 'Victory');
    const title = el(doc, 'h2', 'hl-modal__title', 'Dawn');
    const text = el(
      doc,
      'p',
      'hl-modal__text',
      'Dawn breaks over Emberwick. Every window still burns.',
    );
    const best = el(doc, 'p', 'hl-modal__best');
    best.dataset.role = 'best';
    const actions = el(doc, 'div', 'hl-modal__actions');
    actions.append(
      modalButton('Restart', 'restart', () => {
        services.actions.restart();
        renderNow();
      }, 'hl-btn--primary'),
      modalButton('Menu', 'menu', () => {
        services.actions.toMenu();
      }),
    );
    dialog.append(title, text, best, actions);
    updateBestLine(best, snapshot);
    return dialog;
  }

  function updateBestLine(node: HTMLElement, snapshot: GameSnapshot): void {
    const best = snapshot.best;
    setText(
      node,
      best.wave > 0
        ? `Best run: wave ${best.wave}, ${best.windows} windows lit.`
        : 'This is your first run.',
    );
  }

  function updateModal(id: ModalId, snapshot: GameSnapshot, dialog: HTMLElement): void {
    const best = dialog.querySelector<HTMLElement>('[data-role="best"]');
    if (best) updateBestLine(best, snapshot);
    if (id === 'pause') {
      const text = dialog.querySelector<HTMLElement>('.hl-modal__text');
      if (text) {
        setText(
          text,
          `Wave ${snapshot.waveIndex} of ${snapshot.totalWaves}. ${snapshot.gold} gold.`,
        );
      }
    }
  }

  // ---------------------------------------------------------------------------------------
  // Layout measurement
  // ---------------------------------------------------------------------------------------

  let lastLayoutKey = '';

  function measure(): void {
    const viewportWidth = win.innerWidth || GAME_WIDTH;
    const compact = viewportWidth <= 700;
    const canvas =
      doc.querySelector<HTMLCanvasElement>('#game canvas') ?? doc.querySelector('canvas');
    let key: string;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      canvasRect = rect;
      canvasScale = rect.width > 0 ? rect.width / GAME_WIDTH : 1;
      key = `desktop:${compact}:${rect.left}:${rect.top}:${rect.width}:${rect.height}`;
      if (key !== lastLayoutKey) {
        shell.style.setProperty('--canvas-left', `${rect.left}px`);
        shell.style.setProperty('--canvas-top', `${rect.top}px`);
        shell.style.setProperty('--canvas-width', `${rect.width}px`);
        shell.style.setProperty('--canvas-height', `${rect.height}px`);
        shell.style.setProperty('--canvas-scale', String(canvasScale));
      }
    } else {
      canvasRect = null;
      canvasScale = 1;
      key = `none:${compact}`;
      if (key !== lastLayoutKey) {
        shell.style.setProperty('--canvas-left', '0px');
        shell.style.setProperty('--canvas-top', '0px');
        shell.style.setProperty('--canvas-width', '100%');
        shell.style.setProperty('--canvas-height', '100%');
        shell.style.setProperty('--canvas-scale', '1');
      }
    }

    if (key === lastLayoutKey) return;
    lastLayoutKey = key;
    shell.dataset.layout = compact ? 'compact' : 'desktop';
    toast.dataset.layout = compact ? 'compact' : 'desktop';
    updateCursor();
    render(true);
  }

  function updateCursor(): void {
    const ui = services.ui();
    if (!ui.placingType || !keyboardPlacing || !keyboardCell || !canvasRect) {
      cursor.hidden = true;
      return;
    }
    const snapshot = services.snapshot();
    const world = cellToWorld(keyboardCell);
    const size = TILE * canvasScale;
    cursor.hidden = false;
    cursor.style.width = `${size}px`;
    cursor.style.height = `${size}px`;
    cursor.style.left = `${canvasRect.left + (world.x - TILE / 2) * canvasScale}px`;
    cursor.style.top = `${canvasRect.top + (world.y - TILE / 2) * canvasScale}px`;
    cursor.dataset.cell = `${keyboardCell.c},${keyboardCell.r}`;
    const occupied = snapshot.towers.some(
      (tower) => tower.cell.c === keyboardCell?.c && tower.cell.r === keyboardCell?.r,
    );
    const valid = buildableAt(MAP, keyboardCell) && !occupied;
    cursor.classList.toggle('is-invalid', !valid);
  }

  // ---------------------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------------------

  function signature(snapshot: GameSnapshot, ui: UIState): string {
    const preview = snapshot.preview
      ? [
          snapshot.preview.index,
          snapshot.preview.tag ?? '',
          snapshot.preview.boss ? 1 : 0,
          snapshot.preview.groups
            .map((group) => `${group.enemy}:${group.count}:${group.flying ? 1 : 0}`)
            .join(','),
        ].join('~')
      : 'none';
    const towers = snapshot.towers
      .map((tower) =>
        [
          tower.id,
          tower.typeId,
          tower.tier,
          tower.targeting,
          tower.canUpgrade ? 1 : 0,
          tower.upgradeCost ?? '-',
          tower.sellValue,
          tower.kills,
          tower.damage,
          tower.range,
          tower.fireRate,
        ].join(':'),
      )
      .join(';');
    return [
      snapshot.phase,
      snapshot.paused ? 1 : 0,
      snapshot.gold,
      snapshot.windows,
      snapshot.maxWindows,
      snapshot.waveIndex,
      snapshot.speed,
      snapshot.enemies.length,
      snapshot.best.wave,
      snapshot.best.windows,
      snapshot.storyBeat ?? '',
      snapshot.message ? `${snapshot.message.tone}:${snapshot.message.text}` : '',
      ui.placingType ?? '',
      selectedTowerId ?? '',
      ui.selectedTowerId ?? '',
      preview,
      towers,
    ].join('|');
  }

  function render(force = false): void {
    if (destroyed) return;
    const snapshot = services.snapshot();
    const ui = services.ui();
    const nextSignature = signature(snapshot, ui);
    if (!force && nextSignature === lastSignature) {
      syncModalBase(snapshot);
      return;
    }
    lastSignature = nextSignature;

    trackTowerEvents(snapshot);
    trackMessage(snapshot);

    shell.hidden = snapshot.phase === 'menu';
    shell.dataset.phase = snapshot.phase;
    shell.dataset.paused = snapshot.paused ? 'true' : 'false';

    renderTopbar(snapshot);
    renderBuild(snapshot, ui);
    renderTowerPanel(snapshot);
    renderWave(snapshot);
    renderStory(snapshot);
    renderTabs();
    updateCursor();
    syncModalBase(snapshot);
  }

  function renderNow(): void {
    render(true);
  }

  function trackTowerEvents(snapshot: GameSnapshot): void {
    const nextTiers = new Map<string, number>();
    for (const tower of snapshot.towers) nextTiers.set(tower.id, tower.tier);

    if (trackingReady) {
      for (const tower of snapshot.towers) {
        const previous = prevTowerTiers.get(tower.id);
        const def = defById.get(tower.typeId);
        if (previous === undefined) {
          if (def) showToast(`${keeperName(def.keeper)}: “${def.keeperLine}”`, 'info');
          selectedTowerId = tower.id;
          lastHostSelection = services.ui().selectedTowerId;
          if (shell.dataset.layout === 'compact') activeTab = 'tower';
        } else if (tower.tier > previous) {
          if (def) showToast(`${keeperName(def.keeper)}: “${def.keeperLine}”`, 'info');
        }
      }
    }
    prevTowerTiers = nextTiers;
    trackingReady = true;

    if (selectedTowerId && !snapshot.towers.some((tower) => tower.id === selectedTowerId)) {
      selectedTowerId = null;
    }
  }

  function trackMessage(snapshot: GameSnapshot): void {
    const message = snapshot.message;
    const key = message ? `${message.tone}:${message.text}` : '';
    if (message && key !== prevMessageKey) showToast(message.text, message.tone);
    prevMessageKey = key;
  }

  function renderTopbar(snapshot: GameSnapshot): void {
    setText(goldValue, String(snapshot.gold));
    setText(
      windowsText,
      `Windows lit ${snapshot.windows}/${snapshot.maxWindows}`,
    );
    windowsGroup.setAttribute(
      'aria-label',
      `Windows lit: ${snapshot.windows} of ${snapshot.maxWindows}`,
    );
    if (windowsMarks.children.length !== snapshot.maxWindows) {
      clearNode(windowsMarks);
      for (let index = 0; index < snapshot.maxWindows; index += 1) {
        const mark = el(doc, 'span', 'hl-window');
        mark.setAttribute('aria-hidden', 'true');
        windowsMarks.append(mark);
      }
    }
    const marks = windowsMarks.children;
    for (let index = 0; index < marks.length; index += 1) {
      const mark = marks[index];
      if (!mark) continue;
      const dark = index >= snapshot.windows;
      mark.classList.toggle('is-dark', dark);
      mark.classList.toggle('is-lit', !dark);
    }

    setText(waveText, `Wave ${snapshot.waveIndex} / ${snapshot.totalWaves}`);
    for (const button of speedButtons) {
      const value = Number(button.dataset.speed) as Speed;
      const active = value === snapshot.speed;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.classList.toggle('is-active', active);
    }
    pauseButton.setAttribute('aria-pressed', snapshot.paused ? 'true' : 'false');
    pauseButton.classList.toggle('is-active', snapshot.paused);
    pauseButton.setAttribute('aria-label', snapshot.paused ? 'Resume' : 'Pause');
    pauseIcon.className = `hl-icon hl-icon--${snapshot.paused ? 'play' : 'pause'}`;
  }

  function renderBuild(snapshot: GameSnapshot, ui: UIState): void {
    const placing = ui.placingType ? defById.get(ui.placingType) : null;
    setText(
      buildHintText,
      placing
        ? `Placing ${placing.name}. Click a cell, or use arrow keys and Enter. Esc cancels.`
        : 'Choose a tower, then a cell.',
    );

    for (const card of cards) {
      const affordable = snapshot.gold >= card.def.cost;
      const armed = ui.placingType === card.def.id;
      card.button.setAttribute('aria-disabled', affordable ? 'false' : 'true');
      card.button.classList.toggle('is-disabled', !affordable);
      card.button.setAttribute('aria-pressed', armed ? 'true' : 'false');
      card.button.classList.toggle('is-armed', armed);
      setText(card.costValue, String(card.def.cost));
      card.reason.hidden = affordable;
      if (!affordable) {
        setText(
          card.reason,
          `Needs ${card.def.cost} gold; you have ${snapshot.gold}.`,
        );
      }
      card.button.dataset.tooltip = affordable
        ? `${card.def.name}. ${card.def.role} Cost ${card.def.cost} gold. Hotkey ${card.hotkey}.`
        : `${card.def.name}. ${card.def.role} Needs ${card.def.cost} gold; you have ${snapshot.gold}.`;
    }
  }

  function nextTierHint(def: TowerDef | undefined, tower: TowerSnapshot): string {
    if (!def || tower.tier >= 3) return '';
    const current = def.tiers[tower.tier - 1];
    const next = def.tiers[tower.tier];
    if (!current || !next) return '';
    const parts: string[] = [];
    if (next.damage !== current.damage) {
      parts.push(`${next.damage > current.damage ? '+' : ''}${oneDecimal(next.damage - current.damage)} damage`);
    }
    if (next.range !== current.range) {
      parts.push(`${next.range > current.range ? '+' : ''}${next.range - current.range} range`);
    }
    if (next.fireRate !== current.fireRate) {
      parts.push(
        `${next.fireRate > current.fireRate ? '+' : ''}${oneDecimal(next.fireRate - current.fireRate)}/s`,
      );
    }
    return parts.join(', ');
  }

  function renderTowerPanel(snapshot: GameSnapshot): void {
    const tower = resolveTower(snapshot);
    const desktop = shell.dataset.layout !== 'compact';
    const placing = Boolean(services.ui().placingType);
    towerSection.hidden = desktop && (!tower || placing);
    buildSection.hidden = desktop && Boolean(tower) && !placing;
    if (!tower) {
      towerBody.hidden = true;
      towerEmpty.hidden = false;
      towerSection.classList.add('is-empty');
      if (activeTab === 'tower' && !desktop) activeTab = 'build';
      return;
    }
    towerBody.hidden = false;
    towerEmpty.hidden = true;
    towerSection.classList.remove('is-empty');

    const def = defById.get(tower.typeId);
    const keeper = def ? keeperName(def.keeper) : '';
    setText(towerName, def?.name ?? tower.name);
    setText(towerTier, `Tier ${roman(tower.tier)}`);
    setText(towerKeeper, keeper ? `Kept by ${keeper}` : '');

    setText(statValues.damage, oneDecimal(tower.damage));
    setText(statValues.dps, oneDecimal(tower.damage * tower.fireRate));
    setText(statValues.range, `${Math.round(tower.range)} px`);
    setText(statValues.kills, String(tower.kills));

    if (targeting.value !== tower.targeting) targeting.value = tower.targeting;
    setText(targetingHint, TARGETING_INFO[tower.targeting].description);

    const cost = tower.upgradeCost;
    let reason: string | null = null;
    if (cost === null) {
      setText(upgradeLabel, 'Fully upgraded');
      reason = 'This tower is at the highest tier.';
    } else {
      setText(upgradeLabel, `Upgrade to ${roman(tower.tier + 1)} · ${cost} gold`);
      if (!tower.canUpgrade) reason = `Needs ${cost} gold. You have ${snapshot.gold}.`;
    }
    upgradeButton.setAttribute('aria-disabled', reason ? 'true' : 'false');
    upgradeButton.classList.toggle('is-disabled', Boolean(reason));
    if (reason) upgradeButton.dataset.reason = reason;
    else delete upgradeButton.dataset.reason;
    setText(upgradeHint, nextTierHint(def, tower));

    setText(sellButton, `Sell · ${tower.sellValue} gold refund`);
    setText(voice, def ? `“${def.keeperLine}” — ${keeper}` : '');
    voice.hidden = !def;
  }

  function renderWave(snapshot: GameSnapshot): void {
    const preview = snapshot.preview;
    previewBlock.hidden =
      !preview && (snapshot.phase === 'victory' || snapshot.phase === 'defeat');
    const groupsKey = preview
      ? `${preview.index}:${preview.groups
          .map((group) => `${group.enemy}:${group.count}:${group.flying ? 1 : 0}`)
          .join(',')}`
      : 'none';

    if (preview) {
      setText(previewTitle, `Next: wave ${preview.index}`);
      setText(previewTag, preview.tag ?? '');
      previewTag.hidden = !preview.tag;
      bossBadge.hidden = !preview.boss;
    } else {
      setText(previewTitle, snapshot.phase === 'wave' ? 'Final wave' : 'No preview');
      setText(previewTag, '');
      previewTag.hidden = true;
      bossBadge.hidden = true;
    }

    if (groupsKey !== lastPreviewKey) {
      lastPreviewKey = groupsKey;
      clearNode(previewGroups);
      if (preview) {
        for (const group of preview.groups) {
          const chip = el(doc, 'span', 'hl-chip');
          chip.setAttribute(
            'aria-label',
            `${group.name}, ${group.count}${group.flying ? ', flying' : ''}`,
          );
          if (group.flying) {
            const flyIcon = el(doc, 'span', 'hl-icon hl-icon--fly');
            flyIcon.setAttribute('aria-hidden', 'true');
            chip.append(flyIcon);
          }
          if (preview.boss && group.enemy === 'horned-hunter') {
            const bossIcon = el(doc, 'span', 'hl-icon hl-icon--boss');
            bossIcon.setAttribute('aria-hidden', 'true');
            chip.append(bossIcon);
          }
          const label = el(doc, 'span', 'hl-chip__label', `${group.name} ×${group.count}`);
          chip.append(label);
          previewGroups.append(chip);
        }
      }
    }

    const newEnemies = preview
      ? preview.groups
          .map((group) => group.enemy)
          .filter((enemy, index, list) => list.indexOf(enemy) === index)
          .filter((enemy) => firstWaveByEnemy.get(enemy) === preview.index)
      : [];
    if (newEnemies.length > 0 && preview) {
      const names = newEnemies.map((enemy) => {
        const group = preview.groups.find((entry) => entry.enemy === enemy);
        return group?.name ?? enemy;
      });
      previewNew.hidden = false;
      setText(previewNew, `New this wave: ${names.join(', ')}.`);
    } else {
      previewNew.hidden = true;
    }

    if (snapshot.phase === 'build') {
      setText(waveStatus, 'Build phase. Place towers, then start the wave.');
      waveButtons.hidden = false;
    } else if (snapshot.phase === 'wave') {
      setText(
        waveStatus,
        `Wave ${snapshot.waveIndex} of ${snapshot.totalWaves} · ${snapshot.enemies.length} on the road.`,
      );
      waveButtons.hidden = true;
    } else if (snapshot.phase === 'victory') {
      setText(waveStatus, 'Dawn has come.');
      waveButtons.hidden = true;
    } else if (snapshot.phase === 'defeat') {
      setText(waveStatus, 'The village has fallen.');
      waveButtons.hidden = true;
    } else {
      setText(waveStatus, '');
      waveButtons.hidden = true;
    }
  }

  function renderStory(snapshot: GameSnapshot): void {
    const beat = snapshot.storyBeat;
    if (!beat) {
      dismissedBeat = null;
      story.hidden = true;
      return;
    }
    if (beat === dismissedBeat) {
      story.hidden = true;
      return;
    }
    setText(storyText, beat);
    story.hidden = false;
  }

  function renderTabs(): void {
    for (const button of tabButtons) {
      const selected = button.dataset.tab === activeTab;
      button.setAttribute('aria-selected', selected ? 'true' : 'false');
      button.classList.toggle('is-active', selected);
    }
    buildSection.classList.toggle('is-active', activeTab === 'build');
    towerSection.classList.toggle('is-active', activeTab === 'tower');
    waveSection.classList.toggle('is-active', activeTab === 'wave');
  }

  // ---------------------------------------------------------------------------------------
  // Tooltips
  // ---------------------------------------------------------------------------------------

  function showTooltip(anchor: HTMLElement): void {
    const text = anchor.dataset.tooltip;
    if (!text) return;
    setText(tooltip, text);
    tooltip.hidden = false;
    const rect = anchor.getBoundingClientRect();
    const width = 260;
    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, (win.innerWidth || width) - width - 8),
    );
    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(rect.bottom + 6)}px`;
    tooltip.style.maxWidth = `${width}px`;
  }

  function hideTooltip(): void {
    tooltip.hidden = true;
  }

  function onPointerOver(event: Event): void {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    const anchor = target.closest<HTMLElement>('[data-tooltip]');
    if (anchor) showTooltip(anchor);
  }

  function onPointerOut(event: Event): void {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    const anchor = target.closest<HTMLElement>('[data-tooltip]');
    if (!anchor) return;
    const related = event instanceof win.MouseEvent ? event.relatedTarget : null;
    if (related instanceof win.Node && anchor.contains(related)) return;
    hideTooltip();
  }

  function onFocusIn(event: Event): void {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    const anchor = target.closest<HTMLElement>('[data-tooltip]');
    if (anchor) showTooltip(anchor);
  }

  function onFocusOut(event: Event): void {
    const target = event.target;
    if (!(target instanceof win.Element)) return;
    const anchor = target.closest<HTMLElement>('[data-tooltip]');
    if (!anchor) return;
    const related = event instanceof win.FocusEvent ? event.relatedTarget : null;
    if (related instanceof win.Node && anchor.contains(related)) return;
    hideTooltip();
  }

  function onSelectTowerEvent(event: Event): void {
    const detail = (event as CustomEvent<{ towerId?: string | null }>).detail;
    selectedTowerId = detail?.towerId ?? null;
    lastHostSelection = services.ui().selectedTowerId;
    if (selectedTowerId && shell.dataset.layout === 'compact') activeTab = 'tower';
    renderNow();
  }

  root.addEventListener('hearthlight:select-tower', onSelectTowerEvent);

  shell.addEventListener('pointerover', onPointerOver);
  shell.addEventListener('pointerout', onPointerOut);
  shell.addEventListener('focusin', onFocusIn);
  shell.addEventListener('focusout', onFocusOut);

  // ---------------------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------------------

  const previousRootLive = root.getAttribute('aria-live');
  if (previousRootLive !== null) root.removeAttribute('aria-live');

  root.append(shell);
  doc.addEventListener('keydown', onKeyDown);
  win.addEventListener('resize', measure);
  win.addEventListener('orientationchange', measure);

  const ResizeObserverCtor = (
    win as unknown as { ResizeObserver?: typeof ResizeObserver }
  ).ResizeObserver;
  if (ResizeObserverCtor) {
    const observer = new ResizeObserverCtor(() => measure());
    observer.observe(doc.documentElement);
    const canvas = doc.querySelector('#game canvas');
    if (canvas) observer.observe(canvas);
    cleanupTasks.push(() => observer.disconnect());
  }

  measure();
  const lateMeasure = win.setTimeout(() => measure(), 0);
  cleanupTasks.push(() => win.clearTimeout(lateMeasure));

  render(true);
  pollId = win.setInterval(() => {
    measure();
    render(false);
  }, 100);

  return () => {
    if (destroyed) return;
    destroyed = true;
    win.clearInterval(pollId);
    if (toastTimer) win.clearTimeout(toastTimer);
    doc.removeEventListener('keydown', onKeyDown);
    root.removeEventListener('hearthlight:select-tower', onSelectTowerEvent);
    win.removeEventListener('resize', measure);
    win.removeEventListener('orientationchange', measure);
    for (const task of cleanupTasks) task();
    shell.remove();
    if (previousRootLive !== null) root.setAttribute('aria-live', previousRootLive);
    toast.classList.remove('hl-toast');
    delete toast.dataset.layout;
    delete toast.dataset.tone;
    toast.dataset.visible = 'false';
    if (toastOwned) toast.remove();
  };
}
