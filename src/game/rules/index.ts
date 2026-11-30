/**
 * The rules API.
 *
 * This is the only module the scenes and the UI call to change a run. The rules are plain
 * TypeScript: no Phaser import, no DOM access, no `Math.random`. Time is real seconds.
 * `stepRun` applies `run.speed`, returns no events while paused or after the run ends, and
 * simulates fixed 1/120 game-second ticks with a leftover accumulator.
 *
 * Event order per tick follows `docs/CONTRACTS.md` section 3. A successful action queues its
 * `build`, `upgrade` or `sell` event; the next `stepRun` returns it, so the UI must not
 * synthesize a duplicate.
 */

import { cellKey, pathCells } from '../map';
import type {
  Cell,
  GameSnapshot,
  Result,
  RunEvent,
  RunOptions,
  RunState,
  Speed,
  TargetingMode,
  TowerSnapshot,
  TowerState,
  WavePreview,
} from '../types';
import {
  EPSILON,
  MAX_REAL_DT,
  MAX_TICKS_PER_STEP,
  TICK_SECONDS,
  asRun,
  createTickEvents,
  flattenTickEvents,
  nextTowerId,
  type RunInternal,
} from './internal';
import {
  beginWave,
  checkDefeat,
  checkWaveClear,
  createRunState,
  earlyCallBonus,
  previewFor,
  sellValueFor,
  setMessage,
  updateEnemies,
  updateMessage,
  updateSpawns,
} from './world';
import { towerTier, updateProjectiles, updateTowers } from './combat';
import { isTargetingMode } from './targeting';

function refusal(reason: string): Result {
  return { ok: false, reason };
}

/** Create a new run in the build phase, at wave 1. */
export function createRun(opts: RunOptions): RunState {
  return createRunState(opts) as unknown as RunState;
}

/** Start the next wave during the build phase. Awards no early-call bonus. */
export function startWave(run: RunState): Result {
  return beginWave(asRun(run));
}

/** Start the next wave immediately and award the early-call bonus. */
export function callWaveEarly(run: RunState): Result {
  const state = asRun(run);
  if (state.phase !== 'build') {
    return refusal('The wave is already running.');
  }
  if (state.prepRemaining <= 0) {
    return refusal('The wave has already started.');
  }
  if (!state.waveDefs.has(state.waveIndex)) {
    return refusal('No wave data is loaded.');
  }
  const bonus = earlyCallBonus(state.prepRemaining);
  state.gold += bonus;
  const started = beginWave(state);
  if (!started.ok) {
    state.gold -= bonus;
    return started;
  }
  setMessage(state, `Early call: +${bonus} gold.`, 'good');
  return { ok: true };
}

/** Why a cell cannot hold a tower, or null when it can. */
function cellRefusal(run: RunInternal, cell: Cell): string | null {
  if (!Number.isInteger(cell.c) || !Number.isInteger(cell.r)) {
    return 'That cell is off the board.';
  }
  const { cols, rows } = run.map.grid;
  if (cell.c < 0 || cell.c >= cols || cell.r < 0 || cell.r >= rows) {
    return 'That cell is off the board.';
  }
  const key = cellKey(cell);
  if (pathCells(run.map).has(key)) {
    return 'You cannot build on the road.';
  }
  if (
    run.map.village.cells.some(
      (village) => village.c === cell.c && village.r === cell.r,
    )
  ) {
    return 'You cannot build in the village square.';
  }
  if (
    run.map.blocked.some(
      (blocked) => blocked.c === cell.c && blocked.r === cell.r,
    )
  ) {
    return 'That ground is blocked.';
  }
  if (
    run.towers.some(
      (tower) => tower.cell.c === cell.c && tower.cell.r === cell.r,
    )
  ) {
    return 'A tower already stands there.';
  }
  return null;
}

/** Place a tower of `typeId` on `cell`. Allowed during build and during a wave. */
export function placeTower(
  run: RunState,
  typeId: string,
  cell: Cell,
): Result {
  const state = asRun(run);
  const def = state.towerDefs.get(typeId);
  if (!def) {
    return refusal('Unknown tower type.');
  }
  if (state.gold < def.cost) {
    return refusal('Not enough gold.');
  }
  const reason = cellRefusal(state, cell);
  if (reason) {
    return refusal(reason);
  }
  state.gold -= def.cost;
  const tower: TowerState = {
    id: nextTowerId(state),
    typeId,
    cell: { c: cell.c, r: cell.r },
    tier: 1,
    targeting: 'first',
    cooldown: 0,
    kills: 0,
    totalSpent: def.cost,
  };
  state.towers.push(tower);
  state.pendingEvents.push({
    type: 'build',
    towerId: tower.id,
    typeId,
    cell: { ...tower.cell },
    cost: def.cost,
  });
  setMessage(state, def.keeperLine, 'info');
  return { ok: true };
}

/** Upgrade one tower by one tier. */
export function upgradeTower(run: RunState, towerId: string): Result {
  const state = asRun(run);
  const tower = state.towers.find((entry) => entry.id === towerId);
  if (!tower) {
    return refusal('That tower is gone.');
  }
  const def = state.towerDefs.get(tower.typeId);
  if (!def) {
    return refusal('Unknown tower type.');
  }
  if (tower.tier >= 3) {
    return refusal('This tower is already at the highest tier.');
  }
  const next = towerTier(def, tower.tier + 1);
  if (!next) {
    return refusal('This tower is already at the highest tier.');
  }
  if (state.gold < next.upgradeCost) {
    return refusal('Not enough gold.');
  }
  state.gold -= next.upgradeCost;
  tower.tier += 1;
  tower.totalSpent += next.upgradeCost;
  state.pendingEvents.push({
    type: 'upgrade',
    towerId,
    typeId: tower.typeId,
    tier: tower.tier,
    cost: next.upgradeCost,
  });
  setMessage(state, `${next.label} raised.`, 'info');
  return { ok: true };
}

/** Sell one tower and refund 70% of its total spend, rounded down. */
export function sellTower(run: RunState, towerId: string): Result {
  const state = asRun(run);
  const tower = state.towers.find((entry) => entry.id === towerId);
  if (!tower) {
    return refusal('That tower is gone.');
  }
  const refund = sellValueFor(tower.totalSpent);
  state.gold += refund;
  state.towers = state.towers.filter((entry) => entry.id !== towerId);
  state.pendingEvents.push({
    type: 'sell',
    towerId,
    typeId: tower.typeId,
    cell: { ...tower.cell },
    refund,
  });
  setMessage(state, `Tower sold for ${refund} gold.`, 'info');
  return { ok: true };
}

/** Change one tower's targeting priority. */
export function setTargeting(
  run: RunState,
  towerId: string,
  mode: TargetingMode,
): Result {
  const state = asRun(run);
  const tower = state.towers.find((entry) => entry.id === towerId);
  if (!tower) {
    return refusal('That tower is gone.');
  }
  if (!isTargetingMode(mode)) {
    return refusal('Unknown targeting mode.');
  }
  tower.targeting = mode;
  return { ok: true };
}

/** Set the game-clock multiplier. */
export function setSpeed(run: RunState, speed: Speed): void {
  const state = asRun(run);
  if (speed === 1 || speed === 2 || speed === 3) {
    state.speed = speed;
  }
}

/** Pause or resume the run. */
export function setPaused(run: RunState, paused: boolean): void {
  asRun(run).paused = Boolean(paused);
}

/** Move queued action or phase events into the output. */
function flushPending(run: RunInternal, out: RunEvent[]): void {
  if (run.pendingEvents.length === 0) {
    return;
  }
  for (const event of run.pendingEvents) {
    out.push(event);
  }
  run.pendingEvents = [];
}

/** Simulate one fixed tick and return its events in the documented order. */
function simulateTick(run: RunInternal): RunEvent[] {
  const out = createTickEvents();
  updateMessage(run, TICK_SECONDS);
  if (run.phase === 'build') {
    run.prepRemaining = Math.max(0, run.prepRemaining - TICK_SECONDS);
    if (run.prepRemaining <= EPSILON && run.waveDefs.has(run.waveIndex)) {
      run.prepRemaining = 0;
      beginWave(run);
    }
  }
  flushPending(run, out.start);
  if (run.phase === 'wave') {
    updateSpawns(run, out);
    updateEnemies(run, TICK_SECONDS, out);
    if (run.windows <= 0) {
      checkDefeat(run, out);
      return flattenTickEvents(out);
    }
  }
  updateTowers(run, TICK_SECONDS, out);
  if (run.phase === 'wave') {
    updateProjectiles(run, TICK_SECONDS, out);
    if (run.windows <= 0) {
      checkDefeat(run, out);
    } else {
      checkWaveClear(run, out);
    }
  }
  return flattenTickEvents(out);
}

/** True when the run has ended and the tick loop must stop. */
function runEnded(run: RunInternal): boolean {
  return run.phase === 'victory' || run.phase === 'defeat';
}

/** Advance the run by real seconds. Returns every event produced by this slice. */
export function stepRun(run: RunState, realDtSeconds: number): RunEvent[] {
  const state = asRun(run);
  if (
    state.paused ||
    state.phase === 'victory' ||
    state.phase === 'defeat' ||
    state.phase === 'menu'
  ) {
    return [];
  }
  if (!Number.isFinite(realDtSeconds) || realDtSeconds <= 0) {
    return [];
  }
  const out: RunEvent[] = [];
  flushPending(state, out);
  const realDt = Math.min(realDtSeconds, MAX_REAL_DT);
  state.tickAccumulator += realDt * state.speed;
  let ticks = Math.floor(state.tickAccumulator / TICK_SECONDS + 1e-9);
  if (ticks <= 0) {
    return out;
  }
  if (ticks > MAX_TICKS_PER_STEP) {
    ticks = MAX_TICKS_PER_STEP;
    state.tickAccumulator = 0;
  } else {
    state.tickAccumulator -= ticks * TICK_SECONDS;
    if (state.tickAccumulator < 0) {
      state.tickAccumulator = 0;
    }
  }
  for (let index = 0; index < ticks; index += 1) {
    if (runEnded(state)) {
      break;
    }
    for (const event of simulateTick(state)) {
      out.push(event);
    }
  }
  return out;
}

function towerSnapshot(run: RunInternal, tower: TowerState): TowerSnapshot {
  const def = run.towerDefs.get(tower.typeId);
  const line = def ? towerTier(def, tower.tier) : null;
  const next = def ? towerTier(def, tower.tier + 1) : null;
  const upgradeCost =
    tower.tier < 3 && next ? next.upgradeCost : null;
  return {
    id: tower.id,
    typeId: tower.typeId,
    name: def?.name ?? tower.typeId,
    tier: tower.tier,
    cell: { c: tower.cell.c, r: tower.cell.r },
    range: line?.range ?? 0,
    targeting: tower.targeting,
    damage: line?.damage ?? 0,
    fireRate: line?.fireRate ?? 0,
    sellValue: sellValueFor(tower.totalSpent),
    upgradeCost,
    canUpgrade: upgradeCost !== null && run.gold >= upgradeCost,
    kills: tower.kills,
  };
}

/**
 * Read the complete public state. Every call returns a fresh plain object; earlier snapshots
 * are never mutated. Enemy hit points and event damage stay floats; display code rounds.
 */
export function snapshot(run: RunState): GameSnapshot {
  const state = asRun(run);
  return {
    phase: state.phase,
    paused: state.paused,
    gold: state.gold,
    windows: state.windows,
    maxWindows: state.maxWindows,
    waveIndex: state.waveIndex,
    totalWaves: state.totalWaves,
    speed: state.speed,
    towers: state.towers.map((tower) => towerSnapshot(state, tower)),
    enemies: state.enemies.map((enemy) => ({
      id: enemy.id,
      typeId: enemy.typeId,
      name: state.enemyDefs.get(enemy.typeId)?.name ?? enemy.typeId,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      x: enemy.pos.x,
      y: enemy.pos.y,
      progress: enemy.progress,
      flying: enemy.flying,
      slowed: enemy.slowRemaining > 0,
    })),
    projectiles: state.projectiles.map((projectile) => ({
      id: projectile.id,
      kind: projectile.kind,
      x: projectile.pos.x,
      y: projectile.pos.y,
      angle: projectile.angle,
    })),
    preview: previewFor(state),
    storyBeat: state.storyBeat,
    message: state.message
      ? { text: state.message.text, tone: state.message.tone }
      : null,
    stats: { ...state.stats },
    best: { ...state.best },
  };
}

/** Return the next-wave preview during the build phase, or null. */
export function getPreview(run: RunState): WavePreview | null {
  return previewFor(asRun(run));
}

export {
  DEFAULT_SAVE,
  DEFAULT_SETTINGS,
  loadSave,
  migrateSave,
  saveBest,
  saveSettings,
} from './save';
export type { StorageLike } from './save';
