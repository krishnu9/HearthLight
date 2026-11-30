/**
 * A3: the leftover-carry path walk.
 *
 * A fast enemy must reach the goal in `pathLength / speed` plus at most one tick, must not
 * lose distance at a corner, and a leak must cost windows with no bounty.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { cellToWorld } from '../../src/game/config';
import { startWave, stepRun, snapshot } from '../../src/game/rules';
import {
  eventsOfType,
  laneWorldLength,
  makeEnemy,
  makeRun,
  makeWave,
  singleLaneMap,
} from './fixtures';

const TICK = 1 / 120;

beforeEach(() => {
  localStorage.clear();
});

function runnerRun(enemySpeed: number, windowsCost = 1) {
  const runner = makeEnemy({
    id: 'runner',
    speed: enemySpeed,
    hp: 100,
    windowsCost,
  });
  const run = makeRun({
    enemies: [runner],
    towers: [],
    waves: [
      makeWave(1, [{ enemy: 'runner', count: 1, spacing: 0.5 }], 0),
      makeWave(2, [{ enemy: 'runner', count: 1, spacing: 0.5 }], 0),
    ],
  });
  return { run, runner };
}

describe('A3 path progress with leftover carry', () => {
  it('arrives within one tick of length / speed at speed x10', () => {
    const { run } = runnerRun(600);
    const length = laneWorldLength(singleLaneMap, 0);
    startWave(run);
    let ticks = 0;
    let leaked = false;
    while (ticks < 1000 && !leaked) {
      const events = stepRun(run, TICK);
      ticks += 1;
      leaked = eventsOfType(events, 'leak').length > 0;
    }
    expect(leaked).toBe(true);
    const travelTime = ticks * TICK;
    const expected = length / 600;
    expect(Math.abs(travelTime - expected)).toBeLessThanOrEqual(TICK + 1e-9);
  });

  it('spends the whole step and carries the remainder past a corner', () => {
    const { run } = runnerRun(600);
    startWave(run);
    const ticks = 40;
    for (let i = 0; i < ticks; i += 1) {
      stepRun(run, TICK);
    }
    const enemy = snapshot(run).enemies[0];
    expect(enemy).toBeDefined();
    const expected = ticks * 600 * TICK;
    expect(enemy?.progress).toBeCloseTo(expected, 5);
    // The first corner sits at progress 192. Stopping there would read 195 or less.
    expect(enemy?.progress ?? 0).toBeGreaterThan(192);
  });

  it('starts at progress 0 on the off-board waypoint', () => {
    const still = makeEnemy({ id: 'still', speed: 0, hp: 10 });
    const run = makeRun({
      enemies: [still],
      towers: [],
      waves: [makeWave(1, [{ enemy: 'still', count: 1, spacing: 0 }], 0)],
    });
    startWave(run);
    const events = stepRun(run, TICK);
    const spawn = eventsOfType(events, 'spawn')[0];
    expect(spawn).toBeDefined();
    expect(spawn?.x).toBe(cellToWorld({ c: -1, r: 1 }).x);
    expect(spawn?.y).toBe(cellToWorld({ c: -1, r: 1 }).y);
    expect(spawn?.laneId).toBe('north');
    const enemy = snapshot(run).enemies[0];
    expect(enemy?.progress).toBe(0);
    expect(enemy?.x).toBe(cellToWorld({ c: -1, r: 1 }).x);
  });

  it('leaks at the exit: removes the enemy, costs windows, pays no bounty', () => {
    const { run } = runnerRun(2000);
    startWave(run);
    let leak = null;
    for (let i = 0; i < 500 && !leak; i += 1) {
      const events = stepRun(run, TICK);
      leak = eventsOfType(events, 'leak')[0] ?? null;
    }
    expect(leak).not.toBeNull();
    expect(leak?.windowsCost).toBe(1);
    expect(leak?.windowsLeft).toBe(19);
    expect(leak?.x).toBe(cellToWorld({ c: 10, r: 1 }).x);
    expect(leak?.y).toBe(cellToWorld({ c: 10, r: 1 }).y);
    const after = snapshot(run);
    expect(after.enemies).toHaveLength(0);
    expect(after.windows).toBe(19);
    expect(after.gold).toBe(220);
    expect(after.stats.leaks).toBe(1);
    expect(after.stats.leakedThisWave).toBe(1);
  });
});
