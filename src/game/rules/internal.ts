/**
 * Internal state, constants and small helpers for the rules engine.
 *
 * Nothing here is part of the public API. `RunState` is an opaque brand in
 * `src/game/types.ts`; the engine casts its own `RunInternal` object into it. Scenes and the
 * UI must never import this module.
 *
 * The rules layer is plain TypeScript. No Phaser import, no DOM access, no `Math.random`.
 */

import { cellToWorld } from '../config';
import type {
  BestRecord,
  EnemyDef,
  GamePhase,
  LaneDef,
  MapDef,
  RunEvent,
  RunStats,
  SnapshotMessage,
  Speed,
  TowerDef,
  TowerState,
  Vec2,
  WaveDef,
} from '../types';

/** Fixed simulation tick in game seconds. 120 ticks make one game second. */
export const TICK_SECONDS = 1 / 120;

/** Hard ceiling on ticks per `stepRun` call. A resumed tab cannot spiral past this. */
export const MAX_TICKS_PER_STEP = 240;

/** Clamp for an incoming frame delta in real seconds. */
export const MAX_REAL_DT = 0.25;

/** Prep clock at the start of each build phase, in game seconds. */
export const PREP_SECONDS = 20;

/** How long a snapshot status message lives, in game seconds. */
export const MESSAGE_SECONDS = 2.5;

/** Tolerance for float comparisons at tick boundaries. */
export const EPSILON = 1e-9;

/** A lane converted to world-space waypoints with its total length. */
export interface LaneRuntime {
  id: string;
  name: string;
  /** Waypoint centres in world pixels, travel order. */
  points: Vec2[];
  /** Total walked length in world pixels. */
  length: number;
}

/** A live enemy. Mirrors `EnemyState` in `types.ts` plus nothing private. */
export interface EnemyInternal {
  id: string;
  typeId: string;
  laneId: string;
  hp: number;
  maxHp: number;
  /** Index of the next waypoint to walk toward. */
  pathIndex: number;
  pos: Vec2;
  /** Distance walked along the lane in world pixels. */
  progress: number;
  /** Base speed in world pixels per second. */
  speed: number;
  slowFactor: number;
  slowRemaining: number;
  flying: boolean;
}

/** A live projectile. The public `ProjectileState` shape is not rich enough for combat. */
export interface ProjectileInternal {
  id: string;
  kind: string;
  towerId: string;
  typeId: string;
  /** Current target id, or null when committed to `lastKnown`. */
  targetId: string | null;
  pos: Vec2;
  angle: number;
  speed: number;
  damage: number;
  splashRadius: number;
  armorPierce: boolean;
  chainJumps: number;
  chainFalloff: number;
  /** The firing tower's range at fire time, used for chain jumps. */
  chainRange: number;
  /** False for ground-only towers, so a splash never touches a flying enemy. */
  targetsAir: boolean;
  slow: { factor: number; duration: number } | null;
  /** Last position of the target, or the impact point for an already-gone target. */
  lastKnown: Vec2;
}

/** Spawn progress for the wave that is running. */
export interface WaveRuntime {
  /** True until the first spawn check, which runs with dt 0. */
  first: boolean;
  done: boolean;
  groupIndex: number;
  spawnedInGroup: number;
  /** Seconds until the next spawn or the next group start. */
  timer: number;
}

/** Events collected per tick, bucketed so the documented order is enforced. */
export interface TickEvents {
  start: RunEvent[];
  spawn: RunEvent[];
  fired: RunEvent[];
  hit: RunEvent[];
  slow: RunEvent[];
  kill: RunEvent[];
  leak: RunEvent[];
  clear: RunEvent[];
  beat: RunEvent[];
  victory: RunEvent[];
  defeat: RunEvent[];
}

/** The complete mutable run. Cast to the opaque `RunState` before it leaves the module. */
export interface RunInternal {
  phase: GamePhase;
  paused: boolean;
  gold: number;
  windows: number;
  maxWindows: number;
  /** 1-based index of the current wave, or the next wave in build. */
  waveIndex: number;
  totalWaves: number;
  speed: Speed;
  /** Prep clock in game seconds. */
  prepRemaining: number;
  /** Leftover game seconds not yet simulated as whole ticks. */
  tickAccumulator: number;
  towers: TowerState[];
  enemies: EnemyInternal[];
  projectiles: ProjectileInternal[];
  wave: WaveRuntime | null;
  stats: RunStats;
  best: BestRecord;
  message: SnapshotMessage | null;
  messageRemaining: number;
  storyBeat: string | null;
  /** Events produced by an action, flushed by the next `stepRun`. */
  pendingEvents: RunEvent[];
  map: MapDef;
  lanes: LaneRuntime[];
  laneById: Map<string, LaneRuntime>;
  towerDefs: Map<string, TowerDef>;
  enemyDefs: Map<string, EnemyDef>;
  waveDefs: Map<number, WaveDef>;
  waves: WaveDef[];
  rng: Rng;
  nextTowerId: number;
  nextEnemyId: number;
  nextProjectileId: number;
  /** Spawns produced by the current run. Used for the alternating lane fallback. */
  spawnCount: number;
}

/** A small deterministic random source. Tests repeat from the same seed. */
export interface Rng {
  next(): number;
}

/** Mulberry32. Deterministic, fast and adequate for lane selection. */
export function createRng(seed: number): Rng {
  let state = (Number.isFinite(seed) ? Math.floor(seed) : 1) >>> 0;
  if (state === 0) {
    state = 0x9e3779b9;
  }
  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Zero-padded ids keep lexicographic order equal to spawn order. */
function padded(prefix: string, value: number): string {
  return `${prefix}${String(value).padStart(6, '0')}`;
}

export function nextEnemyId(run: RunInternal): string {
  run.nextEnemyId += 1;
  return padded('e', run.nextEnemyId);
}

export function nextTowerId(run: RunInternal): string {
  run.nextTowerId += 1;
  return padded('t', run.nextTowerId);
}

export function nextProjectileId(run: RunInternal): string {
  run.nextProjectileId += 1;
  return padded('p', run.nextProjectileId);
}

/** Build one lane's world geometry from its sparse waypoints. */
export function buildLane(def: LaneDef): LaneRuntime {
  const points = def.cells.map(cellToWorld);
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    if (from && to) {
      total += Math.hypot(to.x - from.x, to.y - from.y);
    }
  }
  return { id: def.id, name: def.name, points, length: total };
}

/** Euclidean distance in world pixels. */
export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Move from `from` toward `to` by `amount` pixels, never past `to`. */
export function moveToward(from: Vec2, to: Vec2, amount: number): Vec2 {
  const span = distance(from, to);
  if (span <= amount || span === 0) {
    return { x: to.x, y: to.y };
  }
  const ratio = amount / span;
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
  };
}

/** Clamp a number into `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/** Clamp into `[0, 1]`. */
export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/** Cast the opaque public run into the internal run. Never exported to scenes. */
export function asRun(run: unknown): RunInternal {
  return run as RunInternal;
}

/** A fresh set of per-tick event buckets. */
export function createTickEvents(): TickEvents {
  return {
    start: [],
    spawn: [],
    fired: [],
    hit: [],
    slow: [],
    kill: [],
    leak: [],
    clear: [],
    beat: [],
    victory: [],
    defeat: [],
  };
}

/**
 * Flatten the buckets in the order fixed by `docs/CONTRACTS.md` section 3:
 * start (waveStart plus its story beat), spawn, towerFired, hit, slow, kill, leak,
 * waveClear, storyBeat, victory, defeat.
 */
export function flattenTickEvents(events: TickEvents): RunEvent[] {
  return [
    ...events.start,
    ...events.spawn,
    ...events.fired,
    ...events.hit,
    ...events.slow,
    ...events.kill,
    ...events.leak,
    ...events.clear,
    ...events.beat,
    ...events.victory,
    ...events.defeat,
  ];
}
