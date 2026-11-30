/**
 * Combat: air/ground filtering, armour and pierce, splash, chain jumps and slow effects.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  placeTower,
  sellTower,
  snapshot,
  startWave,
} from '../../src/game/rules';
import { combineSlow } from '../../src/game/rules/combat';
import type { EnemyDef, TowerDef, WaveGroup } from '../../src/game/types';
import {
  advance,
  advanceUntil,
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

function combatRun(
  enemies: EnemyDef[],
  tower: TowerDef,
  groups: WaveGroup[],
) {
  const run = makeRun({
    enemies,
    towers: [tower],
    waves: [makeWave(1, groups, 0)],
  });
  const placed = placeTower(run, tower.id, { c: 0, r: 0 });
  expect(placed.ok).toBe(true);
  return run;
}

describe('air and ground filtering', () => {
  const wisp = makeEnemy({ id: 'wisp', hp: 1000, flying: true, speed: 20 });
  const grunt = makeEnemy({ id: 'grunt', hp: 1000, speed: 20 });

  it('a ground-only tower never fires at a flying enemy', () => {
    const tower = makeTower({ id: 'cider', targetsAir: false, damage: 10 });
    const run = combatRun([wisp], tower, [
      { enemy: 'wisp', count: 2, spacing: 0 },
    ]);
    startWave(run);
    const events = advance(run, 0.5);
    expect(eventsOfType(events, 'towerFired')).toHaveLength(0);
  });

  it('an air-capable tower does fire at a flying enemy', () => {
    const tower = makeTower({ id: 'lantern', targetsAir: true, damage: 10 });
    const run = combatRun([wisp], tower, [
      { enemy: 'wisp', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advance(run, 0.5);
    expect(eventsOfType(events, 'towerFired').length).toBeGreaterThan(0);
  });

  it('a ground-only tower picks a ground enemy from a mixed group', () => {
    const tower = makeTower({ id: 'cider', targetsAir: false, damage: 1 });
    const run = combatRun([wisp, grunt], tower, [
      { enemy: 'wisp', count: 1, spacing: 0 },
      { enemy: 'grunt', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'towerFired').length > 0,
      0.5,
    );
    const fired = eventsOfType(events, 'towerFired')[0];
    const wispId = snapshotOf(run).enemies.find(
      (enemy) => enemy.typeId === 'wisp',
    )?.id;
    expect(fired?.targetId).not.toBe(wispId);
  });
});

describe('armour and armour pierce', () => {
  it('reduces damage by the armour fraction', () => {
    const knight = makeEnemy({ id: 'knight', hp: 1000, armor: 0.25, speed: 20 });
    const tower = makeTower({ id: 'lantern', damage: 20 });
    const run = combatRun([knight], tower, [
      { enemy: 'knight', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length > 0,
      0.5,
    );
    const hit = eventsOfType(events, 'hit')[0];
    expect(hit?.damage).toBeCloseTo(15, 6);
  });

  it('armourPierce ignores the armour fraction', () => {
    const knight = makeEnemy({ id: 'knight', hp: 1000, armor: 0.25, speed: 20 });
    const tower = makeTower({ id: 'spear', damage: 20, armorPierce: true });
    const run = combatRun([knight], tower, [
      { enemy: 'knight', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length > 0,
      0.5,
    );
    expect(eventsOfType(events, 'hit')[0]?.damage).toBeCloseTo(20, 6);
  });

  it('clamps full armour to zero damage', () => {
    const ghost = makeEnemy({ id: 'ghost', hp: 100, armor: 1, speed: 20 });
    const tower = makeTower({ id: 'lantern', damage: 20 });
    const run = combatRun([ghost], tower, [
      { enemy: 'ghost', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length > 0,
      0.5,
    );
    expect(eventsOfType(events, 'hit')[0]?.damage).toBe(0);
  });
});

describe('splash', () => {
  const grunt = makeEnemy({ id: 'grunt', hp: 1000, speed: 20 });
  const wisp = makeEnemy({ id: 'wisp', hp: 1000, flying: true, speed: 20 });

  it('damages every ground enemy in the radius and skips flying', () => {
    const tower = makeTower({
      id: 'cider',
      damage: 10,
      splashRadius: 50,
      targetsAir: false,
    });
    const run = combatRun([grunt, wisp], tower, [
      { enemy: 'grunt', count: 2, spacing: 0 },
      { enemy: 'wisp', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length >= 2,
      0.5,
    );
    const hits = eventsOfType(events, 'hit');
    const live = snapshotOf(run).enemies;
    const wispId = live.find((enemy) => enemy.typeId === 'wisp')?.id;
    expect(hits).toHaveLength(2);
    expect(hits.map((hit) => hit.enemyId)).not.toContain(wispId);
    expect(live.find((enemy) => enemy.typeId === 'wisp')?.hp).toBe(1000);
    for (const enemy of live.filter((entry) => entry.typeId === 'grunt')) {
      expect(enemy.hp).toBeCloseTo(990, 6);
    }
  });

  it('a single-target tower damages only its target', () => {
    const tower = makeTower({ id: 'lantern', damage: 10 });
    const run = combatRun([grunt], tower, [
      { enemy: 'grunt', count: 2, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length > 0,
      0.5,
    );
    expect(eventsOfType(events, 'hit')).toHaveLength(1);
  });

  it('a projectile whose target dies carries on to the last known point', () => {
    const doomed = makeEnemy({ id: 'doomed', hp: 5, speed: 20 });
    const late = makeEnemy({ id: 'late', hp: 1000, speed: 20 });
    const killer = makeTower({
      id: 'killer',
      damage: 1000,
      projectileSpeed: 10000,
      fireRate: 1,
    });
    const crawler = makeTower({
      id: 'crawler',
      damage: 1,
      projectileSpeed: 30,
      fireRate: 1,
    });
    const run = makeRun({
      enemies: [doomed, late],
      towers: [killer, crawler],
      waves: [
        makeWave(1, [
          { enemy: 'doomed', count: 1, spacing: 0 },
          { enemy: 'late', count: 1, spacing: 0, delay: 100 },
        ], 0),
      ],
    });
    expect(placeTower(run, 'killer', { c: 0, r: 0 }).ok).toBe(true);
    expect(placeTower(run, 'crawler', { c: 1, r: 0 }).ok).toBe(true);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'kill').length > 0,
      1,
    );
    expect(eventsOfType(events, 'kill')).toHaveLength(1);
    expect(snapshotOf(run).enemies).toHaveLength(0);
    // The crawler's slow shot is still in flight, aimed at the last known point.
    expect(snapshotOf(run).projectiles.length).toBeGreaterThan(0);
    advance(run, 4);
    expect(eventsOfType(events, 'hit')).toHaveLength(1);
    expect(snapshotOf(run).projectiles).toHaveLength(0);
  });
});

describe('chain', () => {
  const brute = makeEnemy({ id: 'brute', hp: 1000, speed: 20 });

  it('jumps to the nearest unhit enemy with falloff per jump', () => {
    const tower = makeTower({
      id: 'spear',
      damage: 100,
      chain: { jumps: 2, falloff: 0.5 },
    });
    const run = combatRun([brute], tower, [
      { enemy: 'brute', count: 3, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length >= 3,
      0.5,
    );
    const hits = eventsOfType(events, 'hit');
    expect(hits).toHaveLength(3);
    const damages = hits.map((hit) => hit.damage).sort((a, b) => a - b);
    expect(damages[0]).toBeCloseTo(25, 6);
    expect(damages[1]).toBeCloseTo(50, 6);
    expect(damages[2]).toBeCloseTo(100, 6);
    const live = snapshotOf(run).enemies;
    const hps = live.map((enemy) => enemy.hp).sort((a, b) => a - b);
    expect(hps[0]).toBeCloseTo(900, 6);
    expect(hps[1]).toBeCloseTo(950, 6);
    expect(hps[2]).toBeCloseTo(975, 6);
  });

  it('stops after the configured number of extra targets', () => {
    const tower = makeTower({
      id: 'spear',
      damage: 100,
      chain: { jumps: 2, falloff: 0.5 },
    });
    const run = combatRun([brute], tower, [
      { enemy: 'brute', count: 5, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length >= 3,
      0.5,
    );
    expect(eventsOfType(events, 'hit')).toHaveLength(3);
  });

  it('does not chain to a flying enemy from a ground-only tower', () => {
    const wisp = makeEnemy({ id: 'wisp', hp: 1000, flying: true, speed: 20 });
    const tower = makeTower({
      id: 'spear',
      damage: 100,
      targetsAir: false,
      chain: { jumps: 2, falloff: 0.5 },
    });
    const run = combatRun([brute, wisp], tower, [
      { enemy: 'brute', count: 1, spacing: 0 },
      { enemy: 'wisp', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const events = advanceUntil(
      run,
      (all) => eventsOfType(all, 'hit').length > 0,
      0.5,
    );
    const hits = eventsOfType(events, 'hit');
    expect(hits).toHaveLength(1);
    const wispId = snapshotOf(run).enemies.find(
      (enemy) => enemy.typeId === 'wisp',
    )?.id;
    expect(hits[0]?.enemyId).not.toBe(wispId);
  });
});

describe('slow', () => {
  it('keeps the strongest factor and the longest remaining time', () => {
    const first = combineSlow({ factor: 1, remaining: 0 }, {
      factor: 0.6,
      duration: 2,
    });
    expect(first.emit).toBe(true);
    expect(first.next.factor).toBeCloseTo(0.6, 6);
    expect(first.next.remaining).toBeCloseTo(2, 6);

    const stronger = combineSlow(first.next, { factor: 0.4, duration: 1 });
    expect(stronger.emit).toBe(true);
    expect(stronger.next.factor).toBeCloseTo(0.4, 6);
    expect(stronger.next.remaining).toBeCloseTo(2, 6);

    const longer = combineSlow(stronger.next, { factor: 0.8, duration: 5 });
    expect(longer.emit).toBe(true);
    expect(longer.next.factor).toBeCloseTo(0.4, 6);
    expect(longer.next.remaining).toBeCloseTo(5, 6);

    const weakerAndShorter = combineSlow(longer.next, {
      factor: 0.9,
      duration: 1,
    });
    expect(weakerAndShorter.emit).toBe(false);
    expect(weakerAndShorter.next.factor).toBeCloseTo(0.4, 6);
    expect(weakerAndShorter.next.remaining).toBeCloseTo(5, 6);
  });

  it('ignores a zero-duration effect', () => {
    const merged = combineSlow({ factor: 0.5, remaining: 2 }, {
      factor: 0.2,
      duration: 0,
    });
    expect(merged.emit).toBe(false);
    expect(merged.next.factor).toBeCloseTo(0.5, 6);
    expect(merged.next.remaining).toBeCloseTo(2, 6);
  });

  it('slows movement and restores full speed on expiry', () => {
    const snared = makeEnemy({ id: 'snared', hp: 1000, speed: 100 });
    const bell = makeTower({
      id: 'bell',
      damage: 0,
      slow: { factor: 0.5, duration: 1 },
    });
    const run = combatRun([snared], bell, [
      { enemy: 'snared', count: 1, spacing: 0 },
    ]);
    startWave(run);
    const opening = advance(run, 0.2);
    const slowEvent = eventsOfType(opening, 'slow')[0];
    expect(slowEvent).toBeDefined();
    expect(slowEvent?.factor).toBeCloseTo(0.5, 6);
    expect(slowEvent?.duration).toBeCloseTo(1, 6);
    expect(snapshotOf(run).enemies[0]?.slowed).toBe(true);

    const towerId = snapshotOf(run).towers[0]?.id ?? '';
    expect(sellTower(run, towerId).ok).toBe(true);

    const beforeSlow = snapshot(run).enemies[0]?.progress ?? 0;
    advance(run, 0.5);
    const duringSlow = (snapshot(run).enemies[0]?.progress ?? 0) - beforeSlow;
    expect(duringSlow).toBeCloseTo(25, 0);
    expect(snapshotOf(run).enemies[0]?.slowed).toBe(true);

    advance(run, 1);
    expect(snapshotOf(run).enemies[0]?.slowed).toBe(false);
    const beforeFull = snapshot(run).enemies[0]?.progress ?? 0;
    advance(run, 0.5);
    const atFullSpeed = (snapshot(run).enemies[0]?.progress ?? 0) - beforeFull;
    expect(atFullSpeed).toBeCloseTo(50, 0);
  });
});
