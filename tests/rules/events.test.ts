/**
 * Events, deterministic timing and snapshot isolation.
 *
 * The documented event order, payloads, story beats at waves 1, 10 and 20, repeatability from
 * a seed, and the rule that an old snapshot never changes.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  placeTower,
  saveBest,
  sellTower,
  setPaused,
  setSpeed,
  snapshot,
  startWave,
  stepRun,
  upgradeTower,
} from '../../src/game/rules';
import { skipToWave } from '../../src/game/rules/debug';
import { STORY_BEATS, VICTORY_LINE } from '../../src/game/fiction';
import type { RunState, WaveDef } from '../../src/game/types';
import {
  advance,
  advanceUntil,
  eventsOfType,
  firstTowerId,
  makeEnemy,
  makeRun,
  makeTower,
  makeWave,
  snapshotOf,
  twinLaneMap,
} from './fixtures';

beforeEach(() => {
  localStorage.clear();
});

function killRun(): RunState {
  const target = makeEnemy({ id: 'target', hp: 10, speed: 20, bounty: 7 });
  const bolt = makeTower({
    id: 'bolt',
    damage: 1000,
    fireRate: 2,
    projectileKey: 'proj.bolt',
    cost: 50,
  });
  const run = makeRun({
    enemies: [target],
    towers: [bolt],
    waves: [makeWave(1, [{ enemy: 'target', count: 1, spacing: 0 }], 5)],
  });
  expect(placeTower(run, 'bolt', { c: 0, r: 0 }).ok).toBe(true);
  startWave(run);
  return run;
}

describe('event order and payloads', () => {
  it('emits waveStart, spawn, towerFired, hit, kill, waveClear, victory in order', () => {
    const run = killRun();
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'victory').length > 0,
      2,
    );
    const rank = (type: string): number => {
      const order = [
        'waveStart',
        'storyBeat',
        'spawn',
        'towerFired',
        'hit',
        'kill',
        'leak',
        'waveClear',
        'victory',
        'defeat',
      ];
      return order.indexOf(type);
    };
    let last = -1;
    for (const event of events) {
      const next = rank(event.type);
      expect(next).toBeGreaterThanOrEqual(last);
      last = next;
    }
    expect(eventsOfType(events, 'waveStart')).toHaveLength(1);
    expect(eventsOfType(events, 'spawn')).toHaveLength(1);
    expect(eventsOfType(events, 'towerFired').length).toBeGreaterThan(0);
    expect(eventsOfType(events, 'hit')).toHaveLength(1);
    expect(eventsOfType(events, 'kill')).toHaveLength(1);
    expect(eventsOfType(events, 'waveClear')).toHaveLength(1);
    expect(eventsOfType(events, 'victory')).toHaveLength(1);
  });

  it('fills every payload with the documented fields', () => {
    const run = killRun();
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'victory').length > 0,
      2,
    );
    const towerId = firstTowerId(run);
    const spawn = eventsOfType(events, 'spawn')[0];
    expect(spawn).toEqual({
      type: 'spawn',
      enemyId: 'e000001',
      typeId: 'target',
      laneId: 'north',
      x: -16,
      y: 128,
    });
    const fired = eventsOfType(events, 'towerFired')[0];
    expect(fired?.towerId).toBe(towerId);
    expect(fired?.typeId).toBe('bolt');
    expect(fired?.projectileKind).toBe('bolt');
    expect(fired?.x).toBe(16);
    expect(fired?.y).toBe(96);
    expect(fired?.targetId).toBe('e000001');
    expect(Number.isFinite(fired?.angle)).toBe(true);
    const hit = eventsOfType(events, 'hit')[0];
    expect(hit?.projectileKind).toBe('bolt');
    expect(hit?.enemyId).toBe('e000001');
    expect(hit?.damage).toBeCloseTo(1000, 6);
    const kill = eventsOfType(events, 'kill')[0];
    expect(kill?.enemyId).toBe('e000001');
    expect(kill?.typeId).toBe('target');
    expect(kill?.bounty).toBe(7);
    expect(eventsOfType(events, 'waveClear')[0]).toEqual({
      type: 'waveClear',
      waveIndex: 1,
      bonus: 5,
    });
    expect(eventsOfType(events, 'victory')[0]).toEqual({
      type: 'victory',
      waveIndex: 1,
    });
    const state = snapshot(run);
    expect(state.gold).toBe(182);
    expect(state.stats.kills).toBe(1);
    expect(state.message?.tone).toBe('good');
    expect(state.message?.text).toBe(VICTORY_LINE);
  });

  it('queues build, upgrade and sell events for the next stepRun', () => {
    const dummy = makeEnemy({ id: 'dummy', hp: 10, speed: 60 });
    const tower = makeTower({ id: 'cheap', cost: 50, upgradeCosts: [40, 60] });
    const run = makeRun({
      enemies: [dummy],
      towers: [tower],
      waves: [makeWave(1, [], 0), makeWave(2, [], 0)],
    });
    expect(placeTower(run, 'cheap', { c: 1, r: 0 }).ok).toBe(true);
    const towerId = firstTowerId(run);
    expect(upgradeTower(run, towerId).ok).toBe(true);
    expect(sellTower(run, towerId).ok).toBe(true);
    const events = stepRun(run, 1 / 120);
    const kinds = events.map((event) => event.type);
    expect(kinds).toEqual(['build', 'upgrade', 'sell']);
    const build = eventsOfType(events, 'build')[0];
    expect(build?.cost).toBe(50);
    const upgrade = eventsOfType(events, 'upgrade')[0];
    expect(upgrade?.tier).toBe(2);
    expect(upgrade?.cost).toBe(40);
    const sell = eventsOfType(events, 'sell')[0];
    expect(sell?.refund).toBe(63);
  });
});

describe('story beats', () => {
  function beatRun(): RunState {
    const walker = makeEnemy({ id: 'walker', hp: 10, speed: 10 });
    const waves: WaveDef[] = [];
    for (let index = 1; index <= 20; index += 1) {
      waves.push(makeWave(index, [{ enemy: 'walker', count: 1, spacing: 0 }], 0));
    }
    const run = makeRun({ enemies: [walker], towers: [], waves });
    return run;
  }

  it('emits the wave 1, 10 and 20 beats once at wave start', () => {
    for (const wave of [1, 10, 20] as const) {
      const run = beatRun();
      skipToWave(run, wave);
      startWave(run);
      const events = stepRun(run, 1 / 120);
      const beat = eventsOfType(events, 'storyBeat');
      expect(beat).toHaveLength(1);
      expect(beat[0]?.waveIndex).toBe(wave);
      expect(beat[0]?.text).toBe(STORY_BEATS[wave]);
      expect(snapshot(run).storyBeat).toBe(STORY_BEATS[wave]);
    }
  });

  it('has no beat on a wave without one', () => {
    const run = beatRun();
    skipToWave(run, 2);
    startWave(run);
    const events = stepRun(run, 1 / 120);
    expect(eventsOfType(events, 'storyBeat')).toHaveLength(0);
    expect(snapshot(run).storyBeat).toBeNull();
  });

  it('prefers a per-wave beat override', () => {
    const walker = makeEnemy({ id: 'walker', hp: 10, speed: 10 });
    const wave = makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 0);
    wave.storyBeat = 'Custom beat';
    const run = makeRun({ enemies: [walker], towers: [], waves: [wave] });
    startWave(run);
    const events = stepRun(run, 1 / 120);
    expect(eventsOfType(events, 'storyBeat')[0]?.text).toBe('Custom beat');
    expect(snapshot(run).storyBeat).toBe('Custom beat');
  });
});

describe('status messages', () => {
  it('shows a placement line and clears it after 2.5 game seconds', () => {
    const tower = makeTower({ id: 'cheap', cost: 50 });
    const run = makeRun({ enemies: [], towers: [tower], waves: [] });
    expect(placeTower(run, 'cheap', { c: 1, r: 0 }).ok).toBe(true);
    const shown = snapshot(run).message;
    expect(shown?.tone).toBe('info');
    expect(shown?.text).toBe(tower.keeperLine);
    advance(run, 2.4);
    expect(snapshot(run).message).not.toBeNull();
    advance(run, 0.2);
    expect(snapshot(run).message).toBeNull();
  });
});

describe('determinism and snapshots', () => {
  function rngRun(seed: number): RunState {
    const walker = makeEnemy({ id: 'walker', hp: 10, speed: 10 });
    return makeRun({
      enemies: [walker],
      towers: [],
      waves: [
        makeWave(
          1,
          [{ enemy: 'walker', count: 20, spacing: 0.05 }],
          0,
        ),
        makeWave(2, [], 0),
      ],
      map: twinLaneMap,
      seed,
    });
  }

  it('produces identical events from the same seed', () => {
    const first = rngRun(42);
    const second = rngRun(42);
    startWave(first);
    startWave(second);
    const eventsFirst = advance(first, 1);
    const eventsSecond = advance(second, 1);
    expect(JSON.stringify(eventsSecond)).toBe(JSON.stringify(eventsFirst));
    expect(JSON.stringify(snapshot(second))).toBe(JSON.stringify(snapshot(first)));
  });

  it('never mutates an old snapshot', () => {
    const run = rngRun(7);
    startWave(run);
    advance(run, 0.2);
    const held = snapshot(run);
    const before = JSON.stringify(held);
    advance(run, 1);
    expect(JSON.stringify(held)).toBe(before);
    const fresh = snapshot(run);
    expect(fresh).not.toBe(held);
    expect(fresh.enemies).not.toBe(held.enemies);
    expect(fresh.stats).not.toBe(held.stats);
    expect(fresh.best).not.toBe(held.best);
  });
});

describe('best record', () => {
  it('loads the stored best into a new run', () => {
    saveBest({ wave: 5, windows: 2 });
    const run = makeRun({ enemies: [], towers: [], waves: [] });
    expect(snapshot(run).best).toEqual({ wave: 5, windows: 2 });
  });

  it('does not downgrade a better stored run at defeat', () => {
    saveBest({ wave: 4, windows: 20 });
    const horned = makeEnemy({
      id: 'horned',
      hp: 100,
      speed: 100000,
      windowsCost: 20,
    });
    const run = makeRun({
      enemies: [horned],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'horned', count: 1, spacing: 0 }], 0),
        makeWave(2, [], 0),
      ],
    });
    startWave(run);
    advanceUntil(run, (all) => eventsOfType(all, 'defeat').length > 0, 2);
    expect(snapshot(run).best).toEqual({ wave: 4, windows: 20 });
  });
});

describe('pause and speed', () => {
  it('paused blocks the clock and returns no events', () => {
    const walker = makeEnemy({ id: 'walker', hp: 100, speed: 100 });
    const run = makeRun({
      enemies: [walker],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
        makeWave(2, [], 0),
      ],
    });
    startWave(run);
    advance(run, 0.1);
    const before = snapshot(run).enemies[0]?.progress ?? 0;
    setPaused(run, true);
    expect(snapshot(run).paused).toBe(true);
    expect(stepRun(run, 1)).toEqual([]);
    advance(run, 1);
    expect(snapshot(run).enemies[0]?.progress).toBe(before);
    setPaused(run, false);
    advance(run, 0.1);
    expect(snapshot(run).enemies[0]?.progress ?? 0).toBeGreaterThan(before);
  });

  it('2x speed doubles game time for the same real seconds', () => {
    const walker = makeEnemy({ id: 'walker', hp: 100, speed: 100 });
    const build = (): RunState =>
      makeRun({
        enemies: [walker],
        towers: [],
        waves: [
          makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
          makeWave(2, [], 0),
        ],
      });
    const oneX = build();
    startWave(oneX);
    advance(oneX, 1);
    const twoX = build();
    setSpeed(twoX, 2);
    startWave(twoX);
    advance(twoX, 1);
    const slowProgress = snapshotOf(oneX).enemies[0]?.progress ?? 0;
    const fastProgress = snapshotOf(twoX).enemies[0]?.progress ?? 0;
    expect(slowProgress).toBeGreaterThan(0);
    expect(snapshot(twoX).speed).toBe(2);
    expect(fastProgress / slowProgress).toBeGreaterThan(1.9);
    expect(fastProgress / slowProgress).toBeLessThan(2.1);
  });

  it('clamps a huge frame delta to 0.25 real seconds', () => {
    const walker = makeEnemy({ id: 'walker', hp: 1000, speed: 100 });
    const run = makeRun({
      enemies: [walker],
      towers: [],
      waves: [
        makeWave(1, [{ enemy: 'walker', count: 1, spacing: 0 }], 0),
        makeWave(2, [], 0),
      ],
    });
    startWave(run);
    stepRun(run, 1 / 120);
    const before = snapshot(run).enemies[0]?.progress ?? 0;
    stepRun(run, 10);
    const after = snapshot(run).enemies[0]?.progress ?? 0;
    expect(after - before).toBeGreaterThan(20);
    expect(after - before).toBeLessThanOrEqual(25.0001);
  });
});
