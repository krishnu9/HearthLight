/**
 * Optional debug helpers for the `window.__td` handle. Extra exports only: the frozen API in
 * `index.ts` and `save.ts` is unchanged.
 *
 * Wave 3 attaches these to `window.__td`. Each helper returns the events it produced so the
 * scene can forward them to audio and effects; callers may ignore the return value.
 */

import type { RunEvent, RunState } from '../types';
import {
  PREP_SECONDS,
  TICK_SECONDS,
  asRun,
  createTickEvents,
  flattenTickEvents,
  type RunInternal,
} from './internal';
import {
  checkDefeat,
  checkWaveClear,
  spawnEnemyOnLane,
} from './world';
import { stepRun } from './index';

/** Add (or subtract) gold. The total never goes below zero. */
export function giveGold(run: RunState, amount: number): void {
  const state = asRun(run);
  if (!Number.isFinite(amount)) {
    return;
  }
  state.gold = Math.max(0, state.gold + Math.floor(amount));
}

/** Spawn one enemy on a named lane, or on the first lane when `laneId` is absent. */
export function spawnEnemy(
  run: RunState,
  enemyId: string,
  laneId?: string,
): RunEvent[] {
  const state = asRun(run);
  let laneIndex = 0;
  if (laneId !== undefined) {
    const found = state.lanes.findIndex((lane) => lane.id === laneId);
    if (found >= 0) {
      laneIndex = found;
    }
  }
  const out = createTickEvents();
  spawnEnemyOnLane(state, enemyId, laneIndex, out);
  return flattenTickEvents(out);
}

/** Remove one projectile's target link while keeping its last known point. */
function orphanProjectiles(run: RunInternal, enemyId: string): void {
  for (const projectile of run.projectiles) {
    if (projectile.targetId === enemyId) {
      projectile.targetId = null;
    }
  }
}

/** Kill every live enemy with no bounty. */
export function killAllEnemies(run: RunState): RunEvent[] {
  const state = asRun(run);
  const out = createTickEvents();
  for (const enemy of state.enemies) {
    orphanProjectiles(state, enemy.id);
    state.stats.kills += 1;
    out.kill.push({
      type: 'kill',
      enemyId: enemy.id,
      typeId: enemy.typeId,
      x: enemy.pos.x,
      y: enemy.pos.y,
      bounty: 0,
    });
  }
  state.enemies = [];
  return flattenTickEvents(out);
}

/** Leak every live enemy through the normal leak path. Can end the run. */
export function leakAllEnemies(run: RunState): RunEvent[] {
  const state = asRun(run);
  const out = createTickEvents();
  for (const enemy of state.enemies) {
    const def = state.enemyDefs.get(enemy.typeId);
    const cost = Math.max(0, def?.windowsCost ?? 1);
    state.windows = Math.max(0, state.windows - cost);
    state.stats.leaks += 1;
    state.stats.leakedThisWave += 1;
    out.leak.push({
      type: 'leak',
      enemyId: enemy.id,
      typeId: enemy.typeId,
      x: enemy.pos.x,
      y: enemy.pos.y,
      windowsCost: cost,
      windowsLeft: state.windows,
    });
  }
  state.enemies = [];
  state.projectiles = [];
  if (state.windows <= 0) {
    checkDefeat(state, out);
  }
  return flattenTickEvents(out);
}

/** Remove every live enemy without a leak and let the normal wave-clear path run. */
export function winWave(run: RunState): RunEvent[] {
  const state = asRun(run);
  if (state.phase !== 'wave' || !state.wave) {
    return [];
  }
  state.wave.done = true;
  state.enemies = [];
  state.projectiles = [];
  const out = createTickEvents();
  checkWaveClear(state, out);
  return flattenTickEvents(out);
}

/** Jump to a wave in the build phase. The field and the clock are reset. */
export function skipToWave(run: RunState, waveIndex: number): void {
  const state = asRun(run);
  const highest = Math.max(1, state.totalWaves);
  const requested = Number.isFinite(waveIndex) ? Math.floor(waveIndex) : 1;
  state.waveIndex = Math.min(highest, Math.max(1, requested));
  state.phase = 'build';
  state.wave = null;
  state.prepRemaining = PREP_SECONDS;
  state.enemies = [];
  state.projectiles = [];
  state.storyBeat = null;
  state.message = null;
  state.messageRemaining = 0;
  state.stats.leakedThisWave = 0;
  state.pendingEvents = [];
}

/**
 * Simulate time without waiting. `seconds` are real seconds fed to `stepRun`, so the current
 * speed multiplier applies. The 0.25 second frame clamp is honoured by chunking.
 */
export function fastForwardRun(run: RunState, seconds: number): RunEvent[] {
  const events: RunEvent[] = [];
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return events;
  }
  let remaining = seconds;
  let guard = 0;
  while (remaining > TICK_SECONDS && guard < 100000) {
    const chunk = Math.min(0.25, remaining);
    for (const event of stepRun(run, chunk)) {
      events.push(event);
    }
    remaining -= chunk;
    guard += 1;
  }
  return events;
}

// Aliases that match the `window.__td` names in `docs/CONTRACTS.md` section 10.
export {
  spawnEnemy as spawn,
  killAllEnemies as killAll,
  leakAllEnemies as leakAll,
  fastForwardRun as fastForward,
};
