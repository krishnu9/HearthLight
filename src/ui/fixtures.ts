/**
 * Deterministic fixtures and a mock `UIServices` for the demo page and the UI tests.
 *
 * The real game data is owned by wave-balance-2 and may still be empty while the overlay is
 * built. The overlay accepts an optional `towers` catalog through `services`; the demo and the
 * tests pass these fixtures, and the game falls back to `loadTowers()` at runtime.
 */

import type {
  BestRecord,
  Cell,
  EnemySnapshot,
  GameSnapshot,
  Result,
  Settings,
  Speed,
  TargetingMode,
  TowerDef,
  TowerSnapshot,
  UIState,
  WaveDef,
  WavePreview,
} from '../game/types';
import type { UIActions, UIServices } from './index';

/** Tower catalog with the same shape as `towers.json`. Costs match the contract examples. */
export const FIXTURE_TOWERS: readonly TowerDef[] = [
  {
    id: 'lantern',
    name: 'Lantern Post',
    keeper: 'wren',
    keeperLine: 'I will set the lantern where the road turns.',
    role: 'Cheap single-target light bolts. Good against every enemy.',
    cost: 60,
    range: 112,
    damage: 12,
    fireRate: 1.6,
    projectileSpeed: 520,
    targetsAir: true,
    armorPierce: false,
    projectileKey: 'proj.lantern',
    tier: ['Lantern Post', 'Lantern Post II', 'Lantern Post III'],
    tiers: [
      { upgradeCost: 0, damage: 12, range: 112, fireRate: 1.6, label: 'Lantern Post' },
      { upgradeCost: 55, damage: 20, range: 128, fireRate: 1.8, label: 'Lantern Post II' },
      { upgradeCost: 90, damage: 32, range: 144, fireRate: 2.0, label: 'Lantern Post III' },
    ],
  },
  {
    id: 'cider',
    name: 'Cider Barrel',
    keeper: 'osric',
    keeperLine: 'The cider is hot. The barrel is ready.',
    role: 'Hot splash damage. Ground enemies only.',
    cost: 80,
    range: 96,
    damage: 22,
    fireRate: 0.8,
    projectileSpeed: 360,
    targetsAir: false,
    armorPierce: false,
    splashRadius: 56,
    projectileKey: 'proj.cider',
    tier: ['Cider Barrel', 'Cider Barrel II', 'Cider Barrel III'],
    tiers: [
      { upgradeCost: 0, damage: 22, range: 96, fireRate: 0.8, label: 'Cider Barrel' },
      { upgradeCost: 70, damage: 34, range: 108, fireRate: 0.9, label: 'Cider Barrel II' },
      { upgradeCost: 110, damage: 52, range: 120, fireRate: 1.0, label: 'Cider Barrel III' },
    ],
  },
  {
    id: 'frost',
    name: 'Frost Bell',
    keeper: 'maren',
    keeperLine: 'One bell for the frost. One bell for the gate.',
    role: 'A slow ring with low damage. Stops fast riders.',
    cost: 90,
    range: 104,
    damage: 6,
    fireRate: 1.2,
    projectileSpeed: 420,
    targetsAir: true,
    armorPierce: false,
    slow: { factor: 0.55, duration: 2.2 },
    projectileKey: 'proj.frost',
    tier: ['Frost Bell', 'Frost Bell II', 'Frost Bell III'],
    tiers: [
      { upgradeCost: 0, damage: 6, range: 104, fireRate: 1.2, label: 'Frost Bell' },
      { upgradeCost: 80, damage: 10, range: 120, fireRate: 1.3, label: 'Frost Bell II' },
      { upgradeCost: 120, damage: 16, range: 136, fireRate: 1.4, label: 'Frost Bell III' },
    ],
  },
  {
    id: 'spear',
    name: 'Silver Spear',
    keeper: 'aldous',
    keeperLine: 'Sharpen the silver. I will hold the line.',
    role: 'Chain pierce that ignores armour. Made for knights.',
    cost: 110,
    range: 128,
    damage: 18,
    fireRate: 1.0,
    projectileSpeed: 640,
    targetsAir: true,
    armorPierce: true,
    chain: { jumps: 2, falloff: 0.7 },
    projectileKey: 'proj.spear',
    tier: ['Silver Spear', 'Silver Spear II', 'Silver Spear III'],
    tiers: [
      { upgradeCost: 0, damage: 18, range: 128, fireRate: 1.0, label: 'Silver Spear' },
      { upgradeCost: 95, damage: 28, range: 144, fireRate: 1.1, label: 'Silver Spear II' },
      { upgradeCost: 140, damage: 42, range: 160, fireRate: 1.2, label: 'Silver Spear III' },
    ],
  },
];

/** A short wave table for the demo and tests. Real content comes from `waves.json`. */
export const FIXTURE_WAVES: readonly WaveDef[] = [
  {
    index: 1,
    groups: [{ enemy: 'barghest', count: 8, spacing: 0.9 }],
    clearBonus: 30,
    previewTag: 'Hounds',
  },
  {
    index: 2,
    groups: [{ enemy: 'night-rider', count: 4, spacing: 0.8 }],
    clearBonus: 32,
    previewTag: 'Riders',
  },
  {
    index: 3,
    groups: [
      { enemy: 'banshee', count: 3, spacing: 1.1 },
      { enemy: 'goblin', count: 12, spacing: 0.4 },
    ],
    clearBonus: 36,
    previewTag: 'Flying swarm',
  },
  {
    index: 4,
    groups: [{ enemy: 'barrow-knight', count: 3, spacing: 1.4 }],
    clearBonus: 40,
    previewTag: 'Armour',
  },
  {
    index: 10,
    groups: [{ enemy: 'barrow-knight', count: 8, spacing: 0.9 }],
    clearBonus: 80,
    previewTag: 'The Hunt circles',
  },
  {
    index: 20,
    groups: [
      { enemy: 'horned-hunter', count: 1, spacing: 1 },
      { enemy: 'banshee', count: 6, spacing: 0.8 },
    ],
    clearBonus: 220,
    previewTag: 'The Hunt',
  },
];

/** Settings a mock host starts with. Mirrors `DEFAULT_SETTINGS`. */
export const FIXTURE_SETTINGS: Settings = {
  masterVolume: 1,
  sfxVolume: 1,
  musicVolume: 0.7,
  muted: false,
  reducedMotion: false,
  colourblind: false,
};

/** Build a preview object with sensible defaults. */
export function makePreview(
  index: number,
  overrides: Partial<WavePreview> = {},
): WavePreview {
  return {
    index,
    groups: [
      { enemy: 'barghest', name: 'Barghest', count: 8, flying: false },
      { enemy: 'night-rider', name: 'Night Rider', count: 3, flying: false },
    ],
    tag: 'Hounds',
    boss: false,
    ...overrides,
  };
}

/** Build a snapshot for the build phase, then apply overrides. */
export function makeSnapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    phase: 'build',
    paused: false,
    gold: 220,
    windows: 20,
    maxWindows: 20,
    waveIndex: 3,
    totalWaves: 20,
    speed: 1,
    towers: [],
    enemies: [],
    projectiles: [],
    preview: makePreview(3),
    storyBeat: null,
    message: null,
    stats: { kills: 0, leaks: 0, leakedThisWave: 0 },
    best: { wave: 0, windows: 0 },
    ...overrides,
  };
}

/** Build one tower view. */
export function makeTowerSnapshot(overrides: Partial<TowerSnapshot> = {}): TowerSnapshot {
  return {
    id: 'tower-1',
    typeId: 'lantern',
    name: 'Lantern Post',
    tier: 1,
    cell: { c: 5, r: 5 },
    range: 112,
    targeting: 'first',
    damage: 12,
    fireRate: 1.6,
    sellValue: 42,
    upgradeCost: 55,
    canUpgrade: true,
    kills: 3,
    ...overrides,
  };
}

/** Build one enemy view. */
export function makeEnemySnapshot(overrides: Partial<EnemySnapshot> = {}): EnemySnapshot {
  return {
    id: 'enemy-1',
    typeId: 'barghest',
    name: 'Barghest',
    hp: 40,
    maxHp: 60,
    x: 200,
    y: 300,
    progress: 120,
    flying: false,
    slowed: false,
    ...overrides,
  };
}

/** An action name that the mock records and can refuse. */
export type MockActionName = keyof UIActions;

/** One recorded action call. */
export interface MockCall {
  name: MockActionName;
  args: unknown[];
}

/** Options for `createMockServices`. */
export interface MockOptions {
  snapshot?: Partial<GameSnapshot>;
  settings?: Partial<Settings>;
  towers?: readonly TowerDef[];
  /** Action name -> player-facing reason. The mock returns `{ ok: false, reason }`. */
  failures?: Partial<Record<MockActionName, string>>;
  /** Initial transient UI state. */
  ui?: Partial<UIState>;
  /** Wave table override. */
  waves?: readonly WaveDef[];
  /** Probe portrait URLs before loading them (demo only; keeps the console silent). */
  probeAssets?: boolean;
}

/** The mock host plus test controls. */
export interface MockController {
  services: UIServices;
  calls: MockCall[];
  settings: Settings;
  snapshot(): GameSnapshot;
  setSnapshot(snapshot: GameSnapshot): void;
  /** Shallow-merge into the current snapshot. */
  patch(partial: Partial<GameSnapshot>): void;
  setUi(partial: Partial<UIState>): void;
}

const DEFAULT_UI: UIState = {
  selectedTowerId: null,
  placingType: null,
  hoverCell: null,
  tooltip: null,
};

function fail(reason: string): Result {
  return { ok: false, reason };
}

/**
 * Create a mock `UIServices` that behaves like a small host.
 * Actions mutate the snapshot so the overlay can be clicked without a real run.
 */
export function createMockServices(options: MockOptions = {}): MockController {
  const catalog = options.towers ?? FIXTURE_TOWERS;
  const calls: MockCall[] = [];
  const settings: Settings = { ...FIXTURE_SETTINGS, ...options.settings };
  const uiState: UIState = { ...DEFAULT_UI, ...options.ui };
  let snap = makeSnapshot(options.snapshot);
  const failures = options.failures ?? {};

  function record(name: MockActionName, ...args: unknown[]): string | null {
    calls.push({ name, args });
    return failures[name] ?? null;
  }

  function towerById(id: string): TowerSnapshot | undefined {
    return snap.towers.find((tower) => tower.id === id);
  }

  function applySetting(key: keyof Settings, value: Settings[keyof Settings]): void {
    if (key === 'masterVolume' || key === 'sfxVolume' || key === 'musicVolume') {
      if (typeof value === 'number') settings[key] = value;
      return;
    }
    if (typeof value === 'boolean') {
      if (key === 'muted') settings.muted = value;
      if (key === 'reducedMotion') settings.reducedMotion = value;
      if (key === 'colourblind') settings.colourblind = value;
    }
  }

  const actions: UIActions = {
    selectTowerType(typeId) {
      const reason = record('selectTowerType', typeId);
      if (reason) return;
      uiState.placingType = typeId;
    },
    placeAtCell(cell: Cell): Result {
      const reason = record('placeAtCell', cell);
      if (reason) return fail(reason);
      const typeId = uiState.placingType;
      const def = catalog.find((tower) => tower.id === typeId);
      if (!def) return fail('Select a tower type first.');
      if (snap.gold < def.cost) return fail(`Needs ${def.cost} gold.`);
      snap = {
        ...snap,
        gold: snap.gold - def.cost,
        towers: [
          ...snap.towers,
          makeTowerSnapshot({
            id: `tower-${snap.towers.length + 1}`,
            typeId: def.id,
            name: def.name,
            cell,
            range: def.range,
            damage: def.damage,
            fireRate: def.fireRate,
            upgradeCost: def.tiers[1]?.upgradeCost ?? null,
            sellValue: Math.floor(def.cost * 0.7),
            kills: 0,
          }),
        ],
      };
      return { ok: true };
    },
    upgrade(towerId: string): Result {
      const reason = record('upgrade', towerId);
      if (reason) return fail(reason);
      const tower = towerById(towerId);
      if (!tower) return fail('Unknown tower.');
      const def = catalog.find((entry) => entry.id === tower.typeId);
      const next = def?.tiers[tower.tier];
      const cost = tower.upgradeCost;
      if (cost === null || !next) return fail('This tower is at the highest tier.');
      if (snap.gold < cost) return fail(`Needs ${cost} gold.`);
      const nextUpgrade = def?.tiers[tower.tier + 1]?.upgradeCost ?? null;
      snap = {
        ...snap,
        gold: snap.gold - cost,
        towers: snap.towers.map((entry) =>
          entry.id === towerId
            ? {
                ...entry,
                tier: entry.tier + 1,
                damage: next.damage,
                range: next.range,
                fireRate: next.fireRate,
                upgradeCost: nextUpgrade,
                canUpgrade: nextUpgrade !== null && snap.gold - cost >= nextUpgrade,
                sellValue: entry.sellValue + Math.floor(cost * 0.7),
              }
            : entry,
        ),
      };
      return { ok: true };
    },
    sell(towerId: string): Result {
      const reason = record('sell', towerId);
      if (reason) return fail(reason);
      const tower = towerById(towerId);
      if (!tower) return fail('Unknown tower.');
      snap = {
        ...snap,
        gold: snap.gold + tower.sellValue,
        towers: snap.towers.filter((entry) => entry.id !== towerId),
      };
      return { ok: true };
    },
    setTargeting(towerId: string, mode: TargetingMode): Result {
      const reason = record('setTargeting', towerId, mode);
      if (reason) return fail(reason);
      const tower = towerById(towerId);
      if (!tower) return fail('Unknown tower.');
      snap = {
        ...snap,
        towers: snap.towers.map((entry) =>
          entry.id === towerId ? { ...entry, targeting: mode } : entry,
        ),
      };
      return { ok: true };
    },
    startWave(): Result {
      const reason = record('startWave');
      if (reason) return fail(reason);
      if (snap.phase !== 'build') return fail('A wave is already running.');
      snap = { ...snap, phase: 'wave', storyBeat: null };
      return { ok: true };
    },
    callWaveEarly(): Result {
      const reason = record('callWaveEarly');
      if (reason) return fail(reason);
      if (snap.phase !== 'build') return fail('A wave is already running.');
      snap = { ...snap, phase: 'wave', gold: snap.gold + 24 };
      return { ok: true };
    },
    setSpeed(speed: Speed) {
      record('setSpeed', speed);
      snap = { ...snap, speed };
    },
    togglePause() {
      record('togglePause');
      snap = { ...snap, paused: !snap.paused };
    },
    restart() {
      record('restart');
      snap = makeSnapshot();
      uiState.selectedTowerId = null;
      uiState.placingType = null;
    },
    setSetting(key, value) {
      record('setSetting', key, value);
      applySetting(key, value);
    },
    toMenu() {
      record('toMenu');
    },
  };

  const services: UIServices = Object.assign(
    { snapshot: () => snap, ui: () => uiState, actions },
    {
      towers: catalog,
      settings: () => settings,
      waves: options.waves ?? FIXTURE_WAVES,
      probeAssets: options.probeAssets ?? false,
    },
  );

  return {
    services,
    calls,
    settings,
    snapshot: () => snap,
    setSnapshot(next) {
      snap = next;
    },
    patch(partial) {
      snap = { ...snap, ...partial };
    },
    setUi(partial) {
      Object.assign(uiState, partial);
    },
  };
}

/** Best record fixture used by the defeat and victory demo states. */
export function makeBest(overrides: Partial<BestRecord> = {}): BestRecord {
  return { wave: 0, windows: 0, ...overrides };
}
