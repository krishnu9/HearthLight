/**
 * A4: targeting.
 *
 * `first` must pick the enemy with the most progress even when another enemy is closer. All
 * five modes and the tie-break (larger progress, then smaller id) are covered directly and
 * through the engine.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  placeTower,
  setTargeting,
  startWave,
} from '../../src/game/rules';
import { pickTarget } from '../../src/game/rules/targeting';
import type { RunState, TargetingMode } from '../../src/game/types';
import {
  advance,
  eventsOfType,
  makeEnemy,
  makeRun,
  makeTower,
  makeWave,
  snapshotOf,
} from './fixtures';

const TOWER = { x: 0, y: 0 };

beforeEach(() => {
  localStorage.clear();
});

interface Candidate {
  id: string;
  progress: number;
  hp: number;
  x: number;
  y: number;
}

function candidate(
  id: string,
  progress: number,
  hp: number,
  x: number,
  y: number,
): Candidate {
  return { id, progress, hp, x, y };
}

function place(run: RunState, typeId: string, c: number, r: number): boolean {
  return placeTower(run, typeId, { c, r }).ok;
}

describe('A4 targeting modes', () => {
  it('first picks the most progress even when another enemy is closer', () => {
    const near = candidate('e000001', 10, 50, 5, 0);
    const far = candidate('e000002', 300, 50, 200, 0);
    expect(pickTarget([near, far], 'first', TOWER)?.id).toBe('e000002');
    expect(pickTarget([near, far], 'closest', TOWER)?.id).toBe('e000001');
  });

  it('last picks the least progress', () => {
    const a = candidate('e000001', 10, 50, 5, 0);
    const b = candidate('e000002', 300, 50, 200, 0);
    expect(pickTarget([a, b], 'last', TOWER)?.id).toBe('e000001');
  });

  it('strongest and weakest read current hp', () => {
    const soft = candidate('e000001', 300, 20, 10, 0);
    const tough = candidate('e000002', 10, 500, 10, 0);
    expect(pickTarget([soft, tough], 'strongest', TOWER)?.id).toBe('e000002');
    expect(pickTarget([soft, tough], 'weakest', TOWER)?.id).toBe('e000001');
  });

  it('breaks an exact tie by larger progress, then smaller id', () => {
    const first = candidate('e000001', 100, 50, 10, 0);
    const second = candidate('e000002', 100, 50, 10, 0);
    expect(pickTarget([second, first], 'first', TOWER)?.id).toBe('e000001');
    expect(pickTarget([second, first], 'closest', TOWER)?.id).toBe('e000001');

    const behind = candidate('e000003', 90, 50, 10, 0);
    const ahead = candidate('e000004', 120, 50, 10, 0);
    expect(pickTarget([behind, ahead], 'closest', TOWER)?.id).toBe('e000004');
  });

  it('returns null for an empty candidate list', () => {
    expect(pickTarget([], 'first', TOWER)).toBeNull();
  });
});

describe('A4 targeting through the engine', () => {
  it('switches all five modes on a built tower', () => {
    const tank = makeEnemy({ id: 'tank', hp: 400, speed: 60 });
    const weak = makeEnemy({ id: 'weak', hp: 40, speed: 60 });
    const tower = makeTower({
      id: 'watcher',
      damage: 0,
      range: 400,
      fireRate: 2,
      cost: 50,
    });
    // Group 1 spawns at t = 0; group 2 starts two seconds later.
    const wave = makeWave(1, [
      { enemy: 'tank', count: 1, spacing: 0 },
      { enemy: 'weak', count: 1, spacing: 0, delay: 2 },
    ]);
    const run = makeRun({
      enemies: [tank, weak],
      towers: [tower],
      waves: [wave, makeWave(2, [], 0)],
    });
    expect(place(run, 'watcher', 0, 0)).toBe(true);
    startWave(run);
    advance(run, 2.2);
    const built = snapshotOf(run).towers[0];
    expect(built).toBeDefined();
    const towerId = built?.id ?? '';
    const live = snapshotOf(run).enemies;
    expect(live).toHaveLength(2);
    const tankId = live.find((enemy) => enemy.typeId === 'tank')?.id ?? '';
    const weakId = live.find((enemy) => enemy.typeId === 'weak')?.id ?? '';
    expect(tankId).not.toBe('');
    expect(weakId).not.toBe('');

    const expected: Record<TargetingMode, string> = {
      first: tankId,
      last: weakId,
      closest: weakId,
      strongest: tankId,
      weakest: weakId,
    };
    const modes: TargetingMode[] = [
      'first',
      'last',
      'closest',
      'strongest',
      'weakest',
    ];
    for (const mode of modes) {
      expect(setTargeting(run, towerId, mode).ok).toBe(true);
      const events = advance(run, 1.05);
      const fired = eventsOfType(events, 'towerFired');
      expect(fired.length).toBeGreaterThan(0);
      for (const shot of fired) {
        expect(shot.targetId).toBe(expected[mode]);
      }
    }
    expect(snapshotOf(run).towers[0]?.targeting).toBe('weakest');
  });
});
