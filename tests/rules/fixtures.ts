/**
 * Test fixtures for the rules engine.
 *
 * The rules never import the shipped content JSON in these tests: wave-balance-2 fills those
 * files in parallel. Every fixture here is small and local.
 */

import { cellToWorld } from '../../src/game/config';
import { createRun, snapshot, stepRun } from '../../src/game/rules';
import type {
  EnemyDef,
  GameSnapshot,
  MapDef,
  RunEvent,
  RunState,
  TowerDef,
  TowerTier,
  WaveDef,
  WaveGroup,
} from '../../src/game/types';

/** World length of one lane's waypoints, used by the path tests. */
export function laneWorldLength(map: MapDef, laneIndex: number): number {
  const lane = map.lanes[laneIndex];
  if (!lane) {
    return 0;
  }
  const points = lane.cells.map(cellToWorld);
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    if (from && to) {
      total += Math.hypot(to.x - from.x, to.y - from.y);
    }
  }
  return total;
}

/** One lane with four corners and a 672 px world length. */
export const singleLaneMap: MapDef = {
  version: 1,
  grid: { cols: 12, rows: 8, tile: 32 },
  origin: { x: 0, y: 80 },
  lanes: [
    {
      id: 'north',
      name: 'North Road',
      spawnSide: 'north',
      cells: [
        { c: -1, r: 1 },
        { c: 0, r: 1 },
        { c: 0, r: 6 },
        { c: 6, r: 6 },
        { c: 6, r: 1 },
        { c: 10, r: 1 },
      ],
    },
  ],
  village: {
    cells: [
      { c: 9, r: 0 },
      { c: 10, r: 0 },
      { c: 11, r: 0 },
      { c: 9, r: 1 },
      { c: 10, r: 1 },
      { c: 11, r: 1 },
    ],
    windows: 20,
    exit: { c: 10, r: 1 },
  },
  blocked: [{ c: 3, r: 3 }],
};

/** Two lanes that merge, used for lane selection and previews. */
export const twinLaneMap: MapDef = {
  version: 1,
  grid: { cols: 14, rows: 8, tile: 32 },
  origin: { x: 0, y: 80 },
  lanes: [
    {
      id: 'north',
      name: 'North Road',
      spawnSide: 'north',
      cells: [
        { c: -1, r: 1 },
        { c: 0, r: 1 },
        { c: 8, r: 1 },
        { c: 8, r: 3 },
        { c: 10, r: 3 },
      ],
    },
    {
      id: 'south',
      name: 'South Road',
      spawnSide: 'south',
      cells: [
        { c: -1, r: 6 },
        { c: 0, r: 6 },
        { c: 8, r: 6 },
        { c: 8, r: 3 },
        { c: 10, r: 3 },
      ],
    },
  ],
  village: {
    cells: [
      { c: 10, r: 2 },
      { c: 11, r: 2 },
      { c: 10, r: 3 },
      { c: 11, r: 3 },
      { c: 10, r: 4 },
      { c: 11, r: 4 },
    ],
    windows: 20,
    exit: { c: 10, r: 3 },
  },
  blocked: [
    { c: 2, r: 3 },
    { c: 5, r: 4 },
  ],
};

/** Builder options for a test tower. */
export interface TowerSpec {
  id: string;
  name?: string;
  cost?: number;
  damage?: number;
  range?: number;
  fireRate?: number;
  projectileSpeed?: number;
  targetsAir?: boolean;
  armorPierce?: boolean;
  splashRadius?: number;
  slow?: { factor: number; duration: number };
  chain?: { jumps: number; falloff: number };
  projectileKey?: string;
  upgradeCosts?: [number, number];
}

/** Build a three-tier tower for tests. Tier 1 stats come from `damage`, `range`, `fireRate`. */
export function makeTower(spec: TowerSpec): TowerDef {
  const damage = spec.damage ?? 10;
  const range = spec.range ?? 400;
  const fireRate = spec.fireRate ?? 1;
  const [second, third] = spec.upgradeCosts ?? [40, 60];
  const tiers: TowerTier[] = [
    { upgradeCost: 0, damage, range, fireRate, label: `${spec.id} I` },
    {
      upgradeCost: second,
      damage: damage * 2,
      range: range + 20,
      fireRate,
      label: `${spec.id} II`,
    },
    {
      upgradeCost: third,
      damage: damage * 3,
      range: range + 40,
      fireRate,
      label: `${spec.id} III`,
    },
  ];
  const def: TowerDef = {
    id: spec.id,
    name: spec.name ?? spec.id,
    keeper: 'wren',
    keeperLine: 'I will set the lantern where the road turns.',
    role: 'Test tower.',
    cost: spec.cost ?? 50,
    range,
    damage,
    fireRate,
    projectileSpeed: spec.projectileSpeed ?? 520,
    targetsAir: spec.targetsAir ?? true,
    armorPierce: spec.armorPierce ?? false,
    projectileKey: spec.projectileKey ?? `proj.${spec.id}`,
    tier: [`${spec.id} I`, `${spec.id} II`, `${spec.id} III`],
    tiers,
  };
  if (spec.splashRadius !== undefined) {
    def.splashRadius = spec.splashRadius;
  }
  if (spec.slow) {
    def.slow = { ...spec.slow };
  }
  if (spec.chain) {
    def.chain = { ...spec.chain };
  }
  return def;
}

/** Builder options for a test enemy. */
export interface EnemySpec {
  id: string;
  name?: string;
  hp?: number;
  speed?: number;
  armor?: number;
  bounty?: number;
  flying?: boolean;
  windowsCost?: number;
  radius?: number;
}

/** Build an enemy definition for tests. */
export function makeEnemy(spec: EnemySpec): EnemyDef {
  return {
    id: spec.id,
    name: spec.name ?? spec.id,
    hp: spec.hp ?? 60,
    speed: spec.speed ?? 60,
    armor: spec.armor ?? 0,
    bounty: spec.bounty ?? 5,
    flying: spec.flying ?? false,
    windowsCost: spec.windowsCost ?? 1,
    radius: spec.radius ?? 10,
    spriteKey: `enemy.${spec.id}`,
    cardKey: `card.${spec.id}`,
  };
}

/** Build a wave definition for tests. */
export function makeWave(
  index: number,
  groups: WaveGroup[],
  clearBonus = 30,
  previewTag?: string,
): WaveDef {
  const wave: WaveDef = { index, groups, clearBonus };
  if (previewTag !== undefined) {
    wave.previewTag = previewTag;
  }
  return wave;
}

/** Options for `makeRun`. */
export interface TestRunSpec {
  waves: WaveDef[];
  enemies: EnemyDef[];
  towers: TowerDef[];
  map?: MapDef;
  seed?: number;
}

/** Create a run from local fixtures. */
export function makeRun(spec: TestRunSpec): RunState {
  return createRun({
    waves: spec.waves,
    enemies: spec.enemies,
    towers: spec.towers,
    map: spec.map ?? singleLaneMap,
    seed: spec.seed ?? 1,
  });
}

/** Step in real-time chunks and collect every event. */
export function advance(
  run: RunState,
  realSeconds: number,
  dt = 1 / 60,
): RunEvent[] {
  const events: RunEvent[] = [];
  let remaining = realSeconds;
  let guard = 0;
  while (remaining > 1e-9 && guard < 1000000) {
    const chunk = Math.min(dt, remaining);
    for (const event of stepRun(run, chunk)) {
      events.push(event);
    }
    remaining -= chunk;
    guard += 1;
  }
  return events;
}

/** Step until `predicate` is true or the real-time budget runs out. */
export function advanceUntil(
  run: RunState,
  predicate: (events: RunEvent[]) => boolean,
  maxRealSeconds: number,
  dt = 1 / 120,
): RunEvent[] {
  const events: RunEvent[] = [];
  let elapsed = 0;
  let guard = 0;
  while (elapsed < maxRealSeconds && guard < 1000000) {
    for (const event of stepRun(run, dt)) {
      events.push(event);
    }
    elapsed += dt;
    guard += 1;
    if (predicate(events)) {
      break;
    }
  }
  return events;
}

/** Filter events by type with a narrow result. */
export function eventsOfType<T extends RunEvent['type']>(
  events: readonly RunEvent[],
  type: T,
): Extract<RunEvent, { type: T }>[] {
  return events.filter(
    (event): event is Extract<RunEvent, { type: T }> => event.type === type,
  );
}

/** The id of the first tower in the run, or an empty string. */
export function firstTowerId(run: RunState): string {
  return snapshot(run).towers[0]?.id ?? '';
}

/** Read the current snapshot. */
export function snapshotOf(run: RunState): GameSnapshot {
  return snapshot(run);
}
