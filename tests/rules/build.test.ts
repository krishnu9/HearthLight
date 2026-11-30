/**
 * A5: build, upgrade and sell.
 *
 * Placement is refused on the road, in the village, on blocked ground, off-board and on an
 * occupied cell, and when gold is short. Upgrades stop at tier 3 and sell refunds 70% of
 * the total spend, rounded down.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  placeTower,
  sellTower,
  setTargeting,
  snapshot,
  startWave,
  stepRun,
  upgradeTower,
} from '../../src/game/rules';
import { giveGold } from '../../src/game/rules/debug';
import type { Result, RunState, TargetingMode } from '../../src/game/types';
import {
  eventsOfType,
  makeEnemy,
  makeRun,
  makeTower,
  makeWave,
  snapshotOf,
} from './fixtures';

beforeEach(() => {
  localStorage.clear();
});

const dummy = makeEnemy({ id: 'dummy', hp: 10, speed: 60 });
const cheap = makeTower({ id: 'cheap', cost: 50, upgradeCosts: [40, 60] });
const pricey = makeTower({ id: 'pricey', cost: 500 });

function newRun(): RunState {
  return makeRun({
    enemies: [dummy],
    towers: [cheap, pricey],
    waves: [makeWave(1, [], 0), makeWave(2, [], 0)],
  });
}

function reason(result: Result): string {
  return result.ok ? '' : result.reason;
}

describe('A5 placement', () => {
  it('refuses an unknown tower type', () => {
    const run = newRun();
    const result = placeTower(run, 'nope', { c: 1, r: 0 });
    expect(result.ok).toBe(false);
    expect(reason(result)).toMatch(/unknown/i);
  });

  it('refuses when gold is short', () => {
    const run = newRun();
    const result = placeTower(run, 'pricey', { c: 1, r: 0 });
    expect(result.ok).toBe(false);
    expect(reason(result)).toMatch(/gold/i);
    expect(snapshot(run).gold).toBe(220);
  });

  it('refuses the road, village, blocked ground and off-board cells', () => {
    const run = newRun();
    expect(reason(placeTower(run, 'cheap', { c: 0, r: 2 }))).toMatch(/road/i);
    expect(reason(placeTower(run, 'cheap', { c: 11, r: 0 }))).toMatch(
      /village/i,
    );
    expect(reason(placeTower(run, 'cheap', { c: 3, r: 3 }))).toMatch(
      /blocked/i,
    );
    expect(reason(placeTower(run, 'cheap', { c: 99, r: 0 }))).toMatch(
      /off the board/i,
    );
    expect(reason(placeTower(run, 'cheap', { c: -1, r: 3 }))).toMatch(
      /off the board/i,
    );
    expect(snapshot(run).towers).toHaveLength(0);
  });

  it('refuses an occupied cell', () => {
    const run = newRun();
    expect(placeTower(run, 'cheap', { c: 1, r: 0 }).ok).toBe(true);
    const again = placeTower(run, 'cheap', { c: 1, r: 0 });
    expect(again.ok).toBe(false);
    expect(reason(again)).toMatch(/already/i);
    expect(snapshot(run).towers).toHaveLength(1);
  });

  it('places a tower, pays its cost and queues a build event', () => {
    const run = newRun();
    const result = placeTower(run, 'cheap', { c: 1, r: 0 });
    expect(result.ok).toBe(true);
    expect(snapshot(run).gold).toBe(170);
    const tower = snapshotOf(run).towers[0];
    expect(tower?.typeId).toBe('cheap');
    expect(tower?.tier).toBe(1);
    expect(tower?.targeting).toBe('first');
    expect(tower?.range).toBe(400);
    expect(tower?.damage).toBe(10);
    expect(tower?.kills).toBe(0);
    const events = stepRun(run, 1 / 120);
    const built = eventsOfType(events, 'build')[0];
    expect(built).toBeDefined();
    expect(built?.typeId).toBe('cheap');
    expect(built?.cost).toBe(50);
    expect(built?.cell).toEqual({ c: 1, r: 0 });
    expect(built?.towerId).toBe(tower?.id);
  });
});

describe('A5 upgrade', () => {
  it('walks tier 1 to tier 3 and refuses a fourth tier', () => {
    const run = newRun();
    placeTower(run, 'cheap', { c: 1, r: 0 });
    const towerId = snapshotOf(run).towers[0]?.id ?? '';
    expect(upgradeTower(run, towerId).ok).toBe(true);
    expect(snapshotOf(run).towers[0]?.tier).toBe(2);
    expect(snapshot(run).gold).toBe(130);
    expect(upgradeTower(run, towerId).ok).toBe(true);
    expect(snapshotOf(run).towers[0]?.tier).toBe(3);
    expect(snapshot(run).gold).toBe(70);
    const refused = upgradeTower(run, towerId);
    expect(refused.ok).toBe(false);
    expect(reason(refused)).toMatch(/highest tier/i);
  });

  it('refuses an unknown tower id', () => {
    const run = newRun();
    const refused = upgradeTower(run, 't999999');
    expect(refused.ok).toBe(false);
    expect(reason(refused)).toMatch(/gone/i);
  });

  it('refuses when gold is short', () => {
    const run = newRun();
    placeTower(run, 'cheap', { c: 1, r: 0 });
    const towerId = snapshotOf(run).towers[0]?.id ?? '';
    giveGold(run, -1000);
    expect(snapshot(run).gold).toBe(0);
    const refused = upgradeTower(run, towerId);
    expect(refused.ok).toBe(false);
    expect(reason(refused)).toMatch(/gold/i);
    expect(snapshotOf(run).towers[0]?.canUpgrade).toBe(false);
  });

  it('reports upgrade cost and affordability in the snapshot', () => {
    const run = newRun();
    placeTower(run, 'cheap', { c: 1, r: 0 });
    const tower = snapshotOf(run).towers[0];
    expect(tower?.upgradeCost).toBe(40);
    expect(tower?.canUpgrade).toBe(true);
    const towerId = tower?.id ?? '';
    upgradeTower(run, towerId);
    expect(snapshotOf(run).towers[0]?.upgradeCost).toBe(60);
    upgradeTower(run, towerId);
    expect(snapshotOf(run).towers[0]?.upgradeCost).toBeNull();
    expect(snapshotOf(run).towers[0]?.canUpgrade).toBe(false);
    expect(snapshotOf(run).towers[0]?.tier).toBe(3);
  });
});

describe('A5 sell', () => {
  it('refunds 70% of the total spend, rounded down', () => {
    const run = newRun();
    placeTower(run, 'cheap', { c: 1, r: 0 });
    const towerId = snapshotOf(run).towers[0]?.id ?? '';
    upgradeTower(run, towerId);
    upgradeTower(run, towerId);
    expect(snapshot(run).gold).toBe(70);
    expect(snapshotOf(run).towers[0]?.sellValue).toBe(105);
    const sold = sellTower(run, towerId);
    expect(sold.ok).toBe(true);
    expect(snapshot(run).gold).toBe(175);
    expect(snapshot(run).towers).toHaveLength(0);
    const events = stepRun(run, 1 / 120);
    const sellEvent = eventsOfType(events, 'sell')[0];
    expect(sellEvent?.refund).toBe(105);
    expect(sellEvent?.cell).toEqual({ c: 1, r: 0 });
  });

  it('refuses an unknown tower id', () => {
    const run = newRun();
    const refused = sellTower(run, 't999999');
    expect(refused.ok).toBe(false);
    expect(reason(refused)).toMatch(/gone/i);
  });
});

describe('A5 targeting action', () => {
  it('accepts every mode and refuses an unknown mode or tower', () => {
    const run = newRun();
    placeTower(run, 'cheap', { c: 1, r: 0 });
    const towerId = snapshotOf(run).towers[0]?.id ?? '';
    const modes: TargetingMode[] = [
      'first',
      'last',
      'closest',
      'strongest',
      'weakest',
    ];
    for (const mode of modes) {
      expect(setTargeting(run, towerId, mode).ok).toBe(true);
      expect(snapshotOf(run).towers[0]?.targeting).toBe(mode);
    }
    const badMode = setTargeting(run, towerId, 'sideways' as TargetingMode);
    expect(badMode.ok).toBe(false);
    expect(reason(badMode)).toMatch(/targeting/i);
    const badTower = setTargeting(run, 't999999', 'first');
    expect(badTower.ok).toBe(false);
  });
});

describe('A5 build during a wave', () => {
  it('allows a placement while a wave runs', () => {
    const run = newRun();
    startWave(run);
    const result = placeTower(run, 'cheap', { c: 1, r: 0 });
    expect(result.ok).toBe(true);
  });
});
