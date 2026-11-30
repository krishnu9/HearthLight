/**
 * Run construction and the wave-phase machinery: spawner, movement, leaks, wave clear,
 * victory, defeat, best record, messages and previews.
 *
 * This module owns every transition between phases. `index.ts` owns the tick loop and the
 * public actions. No Phaser import, no DOM access, no `Math.random`.
 */

import {
  EARLY_CALL_CAP,
  EARLY_CALL_GOLD_PER_SEC,
  SELL_REFUND,
  START_GOLD,
} from '../config';
import { MAP, ENEMIES, TOWERS, WAVES } from '../data';
import {
  BOSS_ENEMY_ID,
  DEFEAT_LINE,
  ENEMY_NAMES,
  VICTORY_LINE,
  storyBeatForWave,
} from '../fiction';
import { loadSave, saveBest } from './save';
import {
  MESSAGE_SECONDS,
  PREP_SECONDS,
  buildLane,
  createRng,
  distance,
  moveToward,
  nextEnemyId,
  TICK_SECONDS,
  type EnemyInternal,
  type LaneRuntime,
  type RunInternal,
  type TickEvents,
  type WaveRuntime,
} from './internal';
import type {
  EnemyDef,
  MapDef,
  Result,
  RunOptions,
  TowerDef,
  WaveDef,
  WavePreview,
} from '../types';

/** Resolve the data overrides, falling back to the shipped content. */
function resolveContent(opts: RunOptions): {
  map: MapDef;
  towers: TowerDef[];
  enemies: EnemyDef[];
  waves: WaveDef[];
} {
  return {
    map: opts.map ?? MAP,
    towers: [...(opts.towers ?? TOWERS)],
    enemies: [...(opts.enemies ?? ENEMIES)],
    waves: [...(opts.waves ?? WAVES)].sort((a, b) => a.index - b.index),
  };
}

/** Build the full internal run. `createRun` in `index.ts` wraps this with the public type. */
export function createRunState(opts: RunOptions): RunInternal {
  const content = resolveContent(opts);
  const lanes = content.map.lanes.map(buildLane);
  const laneById = new Map<string, LaneRuntime>();
  for (const lane of lanes) {
    laneById.set(lane.id, lane);
  }
  const towerDefs = new Map<string, TowerDef>();
  for (const def of content.towers) {
    towerDefs.set(def.id, def);
  }
  const enemyDefs = new Map<string, EnemyDef>();
  for (const def of content.enemies) {
    enemyDefs.set(def.id, def);
  }
  const waveDefs = new Map<number, WaveDef>();
  for (const def of content.waves) {
    waveDefs.set(def.index, def);
  }
  const maxWindows = content.map.village.windows;
  const stored = loadSave();
  return {
    phase: 'build',
    paused: false,
    gold: START_GOLD,
    windows: maxWindows,
    maxWindows,
    waveIndex: 1,
    totalWaves: content.waves.length,
    speed: 1,
    prepRemaining: PREP_SECONDS,
    tickAccumulator: 0,
    towers: [],
    enemies: [],
    projectiles: [],
    wave: null,
    stats: { kills: 0, leaks: 0, leakedThisWave: 0 },
    best: { ...stored.best },
    message: null,
    messageRemaining: 0,
    storyBeat: null,
    pendingEvents: [],
    map: content.map,
    lanes,
    laneById,
    towerDefs,
    enemyDefs,
    waveDefs,
    waves: content.waves,
    rng: createRng(opts.seed ?? 1),
    nextTowerId: 0,
    nextEnemyId: 0,
    nextProjectileId: 0,
    spawnCount: 0,
  };
}

/** Write a status message for the toast area and restart its lifetime. */
export function setMessage(
  run: RunInternal,
  text: string,
  tone: 'info' | 'warn' | 'good',
): void {
  run.message = { text, tone };
  run.messageRemaining = MESSAGE_SECONDS;
}

/** Age the current message. Called once per tick. */
export function updateMessage(run: RunInternal, dt: number): void {
  if (!run.message) {
    return;
  }
  run.messageRemaining -= dt;
  if (run.messageRemaining <= 0) {
    run.message = null;
    run.messageRemaining = 0;
  }
}

/**
 * Start the current wave. Only valid in `build` with wave data present.
 *
 * The `waveStart` and optional `storyBeat` events go to `pendingEvents` so the next
 * `stepRun` returns them, whichever path started the wave.
 */
export function beginWave(run: RunInternal): Result {
  if (run.phase !== 'build') {
    return { ok: false, reason: 'The wave is already running.' };
  }
  const def = run.waveDefs.get(run.waveIndex);
  if (!def) {
    return { ok: false, reason: 'No wave data is loaded.' };
  }
  const firstGroup = def.groups[0];
  const wave: WaveRuntime = {
    first: true,
    done: false,
    groupIndex: 0,
    spawnedInGroup: 0,
    timer: Math.max(0, firstGroup?.delay ?? 0),
  };
  run.phase = 'wave';
  run.wave = wave;
  run.stats.leakedThisWave = 0;
  const beat = def.storyBeat ?? storyBeatForWave(run.waveIndex);
  run.storyBeat = beat;
  run.pendingEvents.push({
    type: 'waveStart',
    waveIndex: run.waveIndex,
    totalWaves: run.totalWaves,
  });
  if (beat) {
    run.pendingEvents.push({
      type: 'storyBeat',
      waveIndex: run.waveIndex,
      text: beat,
    });
  }
  return { ok: true };
}

/** Pick a spawn lane. One lane is fixed; several use the seeded RNG. */
export function pickLaneIndex(run: RunInternal): number {
  if (run.lanes.length === 0) {
    return -1;
  }
  if (run.lanes.length === 1) {
    return 0;
  }
  const rolled = Math.floor(run.rng.next() * run.lanes.length);
  return Math.min(run.lanes.length - 1, Math.max(0, rolled));
}

/** Spawn one enemy at a lane's off-board first waypoint. */
export function spawnEnemyOnLane(
  run: RunInternal,
  typeId: string,
  laneIndex: number,
  out: TickEvents,
): EnemyInternal | null {
  const def = run.enemyDefs.get(typeId);
  const lane = run.lanes[laneIndex];
  if (!def || !lane) {
    return null;
  }
  const start = lane.points[0];
  if (!start) {
    return null;
  }
  const enemy: EnemyInternal = {
    id: nextEnemyId(run),
    typeId,
    laneId: lane.id,
    hp: def.hp,
    maxHp: def.hp,
    pathIndex: 1,
    pos: { x: start.x, y: start.y },
    progress: 0,
    speed: def.speed,
    slowFactor: 1,
    slowRemaining: 0,
    flying: Boolean(def.flying),
  };
  run.enemies.push(enemy);
  run.spawnCount += 1;
  out.spawn.push({
    type: 'spawn',
    enemyId: enemy.id,
    typeId,
    laneId: lane.id,
    x: start.x,
    y: start.y,
  });
  return enemy;
}

/** Advance the wave spawner by `dt` game seconds. Never drops spawns. */
function advanceSpawner(
  run: RunInternal,
  def: WaveDef,
  wave: WaveRuntime,
  dt: number,
  out: TickEvents,
): void {
  wave.timer -= dt;
  let guard = 0;
  while (!wave.done && wave.timer <= 1e-9 && guard < 100000) {
    guard += 1;
    const group = def.groups[wave.groupIndex];
    if (!group) {
      wave.done = true;
      break;
    }
    const count = Math.max(0, Math.floor(group.count));
    if (wave.spawnedInGroup < count) {
      spawnEnemyOnLane(run, group.enemy, pickLaneIndex(run), out);
      wave.spawnedInGroup += 1;
      if (wave.spawnedInGroup < count) {
        wave.timer += Math.max(0, group.spacing);
        continue;
      }
    }
    wave.groupIndex += 1;
    wave.spawnedInGroup = 0;
    const next = def.groups[wave.groupIndex];
    if (!next) {
      wave.done = true;
      break;
    }
    wave.timer += Math.max(0, next.delay ?? 0);
  }
}

/** Run the spawner for this tick. The first check uses dt 0 so a spawn lands at once. */
export function updateSpawns(run: RunInternal, out: TickEvents): void {
  const wave = run.wave;
  if (!wave) {
    return;
  }
  const def = run.waveDefs.get(run.waveIndex);
  if (!def) {
    wave.done = true;
    return;
  }
  if (wave.first) {
    wave.first = false;
    advanceSpawner(run, def, wave, 0, out);
  } else {
    advanceSpawner(run, def, wave, TICK_SECONDS, out);
  }
}

/** Move every enemy, expire slows and process leaks. */
export function updateEnemies(
  run: RunInternal,
  dt: number,
  out: TickEvents,
): void {
  const survivors: EnemyInternal[] = [];
  for (const enemy of run.enemies) {
    if (enemy.slowRemaining > 0) {
      enemy.slowRemaining = Math.max(0, enemy.slowRemaining - dt);
      if (enemy.slowRemaining <= 0) {
        enemy.slowRemaining = 0;
        enemy.slowFactor = 1;
      }
    }
    const lane = run.laneById.get(enemy.laneId);
    let leaked = false;
    if (!lane) {
      leaked = true;
    } else {
      let remaining = enemy.speed * enemy.slowFactor * dt;
      let guard = 0;
      while (remaining > 0 && guard < 10000) {
        guard += 1;
        const target = lane.points[enemy.pathIndex];
        if (!target) {
          leaked = true;
          break;
        }
        const toGo = distance(enemy.pos, target);
        if (toGo > remaining) {
          enemy.pos = moveToward(enemy.pos, target, remaining);
          enemy.progress += remaining;
          remaining = 0;
        } else {
          enemy.pos = { x: target.x, y: target.y };
          enemy.progress += toGo;
          remaining -= toGo;
          enemy.pathIndex += 1;
        }
      }
      if (!lane.points[enemy.pathIndex]) {
        leaked = true;
      }
    }
    if (!leaked) {
      survivors.push(enemy);
      continue;
    }
    const def = run.enemyDefs.get(enemy.typeId);
    const cost = Math.max(0, def?.windowsCost ?? 1);
    const lastPoint = lane ? lane.points[lane.points.length - 1] : undefined;
    const x = lastPoint ? lastPoint.x : enemy.pos.x;
    const y = lastPoint ? lastPoint.y : enemy.pos.y;
    run.windows = Math.max(0, run.windows - cost);
    run.stats.leaks += 1;
    run.stats.leakedThisWave += 1;
    out.leak.push({
      type: 'leak',
      enemyId: enemy.id,
      typeId: enemy.typeId,
      x,
      y,
      windowsCost: cost,
      windowsLeft: run.windows,
    });
    for (const projectile of run.projectiles) {
      if (projectile.targetId === enemy.id) {
        projectile.targetId = null;
      }
    }
  }
  run.enemies = survivors;
}

/** Update the in-memory best and persist it. */
function recordBest(run: RunInternal, wave: number, windows: number): void {
  const current = run.best;
  if (wave > current.wave || (wave === current.wave && windows > current.windows)) {
    run.best = { wave, windows };
  } else {
    run.best = { ...current };
  }
  saveBest({ ...run.best });
}

/**
 * Clear the wave when every group has spawned and no enemy remains. Awards the clear
 * bonus even when the wave leaked, then advances to build or victory.
 */
export function checkWaveClear(run: RunInternal, out: TickEvents): void {
  if (run.phase !== 'wave' || !run.wave || !run.wave.done) {
    return;
  }
  if (run.enemies.length > 0) {
    return;
  }
  const clearedIndex = run.waveIndex;
  const def = run.waveDefs.get(clearedIndex);
  const bonus = Math.max(0, Math.floor(def?.clearBonus ?? 0));
  run.gold += bonus;
  run.projectiles = [];
  run.wave = null;
  run.storyBeat = null;
  setMessage(run, `Wave ${clearedIndex} cleared. +${bonus} gold.`, 'good');
  out.clear.push({ type: 'waveClear', waveIndex: clearedIndex, bonus });
  if (clearedIndex >= run.totalWaves) {
    run.phase = 'victory';
    recordBest(run, clearedIndex, run.windows);
    run.pendingEvents = [];
    setMessage(run, VICTORY_LINE, 'good');
    out.victory.push({ type: 'victory', waveIndex: clearedIndex });
    return;
  }
  run.waveIndex = clearedIndex + 1;
  run.phase = 'build';
  run.prepRemaining = PREP_SECONDS;
}

/** Enter defeat when the windows reach zero. Returns true when the phase changed. */
export function checkDefeat(run: RunInternal, out: TickEvents): boolean {
  if (run.windows > 0) {
    return false;
  }
  if (run.phase === 'victory' || run.phase === 'defeat' || run.phase === 'menu') {
    return false;
  }
  run.phase = 'defeat';
  run.projectiles = [];
  run.storyBeat = null;
  run.pendingEvents = [];
  recordBest(run, run.waveIndex, run.windows);
  setMessage(run, DEFEAT_LINE, 'warn');
  out.defeat.push({ type: 'defeat', waveIndex: run.waveIndex });
  return true;
}

/** Resolve the next or following wave into a preview. */
export function previewFor(run: RunInternal): WavePreview | null {
  if (run.phase === 'victory' || run.phase === 'defeat' || run.phase === 'menu') {
    return null;
  }
  const index = run.phase === 'build' ? run.waveIndex : run.waveIndex + 1;
  if (index < 1 || index > run.totalWaves) {
    return null;
  }
  const def = run.waveDefs.get(index);
  if (!def) {
    return null;
  }
  const preview: WavePreview = {
    index,
    groups: def.groups.map((group) => {
      const enemy = run.enemyDefs.get(group.enemy);
      const fallbackName =
        ENEMY_NAMES[group.enemy as keyof typeof ENEMY_NAMES] ?? group.enemy;
      return {
        enemy: group.enemy,
        name: enemy?.name ?? fallbackName,
        count: group.count,
        flying: Boolean(enemy?.flying),
      };
    }),
    boss: def.groups.some((group) => group.enemy === BOSS_ENEMY_ID),
  };
  if (def.previewTag !== undefined) {
    preview.tag = def.previewTag;
  }
  return preview;
}

/** Early-call bonus from the prep clock: `min(60, floor(2 * prepRemaining))`. */
export function earlyCallBonus(prepRemaining: number): number {
  return Math.min(
    EARLY_CALL_CAP,
    Math.floor(EARLY_CALL_GOLD_PER_SEC * Math.max(0, prepRemaining)),
  );
}

/** Sell value for a tower's total spend: `floor(totalSpent * 0.7)`. */
export function sellValueFor(totalSpent: number): number {
  // The epsilon keeps binary float noise from turning an exact product such as 90 * 0.7
  // into 62.99999999999999 and flooring one gold short.
  return Math.floor(Math.max(0, totalSpent) * SELL_REFUND + 1e-9);
}
