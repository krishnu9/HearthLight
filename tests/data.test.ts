import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import enemiesJson from '../src/game/data/enemies.json';
import towersJson from '../src/game/data/towers.json';
import wavesJson from '../src/game/data/waves.json';
import { START_GOLD, TILE } from '../src/game/config';
import { KEEPERS } from '../src/game/fiction';
import type { EnemyDef, TowerDef, TowerTier, WaveDef } from '../src/game/types';

const TOWERS = towersJson as unknown as TowerDef[];
const ENEMIES = enemiesJson as unknown as EnemyDef[];
const WAVES = wavesJson as unknown as WaveDef[];

const TOWER_IDS = ['lantern', 'cider', 'frost', 'spear'];
const ENEMY_IDS = [
  'barghest',
  'night-rider',
  'barrow-knight',
  'banshee',
  'goblin',
  'horned-hunter',
];
const KEEPER_IDS = ['wren', 'osric', 'maren', 'aldous'];
const BOSS_ID = 'horned-hunter';
const TOTAL_WAVES = 20;

/** Return tower tier `index`, throwing when it is missing (keeps the strict indexer happy). */
function tierAt(tower: TowerDef, index: number): TowerTier {
  const tier = tower.tiers[index];
  if (!tier) {
    throw new Error(`${tower.id} is missing tier ${index}`);
  }
  return tier;
}

/** Find a tower by id, throwing when it is missing. */
function towerById(id: string): TowerDef {
  const tower = TOWERS.find((candidate) => candidate.id === id);
  if (!tower) {
    throw new Error(`missing tower ${id}`);
  }
  return tower;
}

/** Find an enemy by id, throwing when it is missing. */
function enemyById(id: string): EnemyDef {
  const enemy = ENEMIES.find((candidate) => candidate.id === id);
  if (!enemy) {
    throw new Error(`missing enemy ${id}`);
  }
  return enemy;
}

/** DPS of a tower tier (damage per shot times shots per second). */
function tierDps(tier: TowerTier): number {
  return tier.damage * tier.fireRate;
}

/** True when a tower deals splash damage. */
function hasSplash(tower: TowerDef): boolean {
  return typeof tower.splashRadius === 'number' && tower.splashRadius > 0;
}

/** True when a tower applies a slow. */
function hasSlow(tower: TowerDef): boolean {
  return tower.slow !== undefined;
}

/** True when a tower chains its shot. */
function hasChain(tower: TowerDef): boolean {
  return tower.chain !== undefined;
}

/** Total spawn span of a wave in seconds: sum of each group's (count - 1) * spacing. */
function spawnSpan(wave: WaveDef): number {
  return wave.groups.reduce(
    (total, group) => total + (group.count - 1) * group.spacing,
    0,
  );
}

/**
 * Derive the preview a UI would show for `waveIndex` using only the data files.
 * Mirrors docs/CONTRACTS.md section 5 (`WavePreview`).
 */
function derivePreview(waveIndex: number): {
  index: number;
  groups: { enemy: string; name: string; count: number; flying: boolean }[];
  tag?: string;
  boss: boolean;
} | null {
  const next = WAVES.find((wave) => wave.index === waveIndex + 1);
  if (!next) {
    return null;
  }
  const groups = next.groups.map((group) => {
    const enemy = enemyById(group.enemy);
    return {
      enemy: group.enemy,
      name: enemy.name,
      count: group.count,
      flying: enemy.flying,
    };
  });
  return { index: next.index, groups, tag: next.previewTag, boss: groups.some((group) => group.enemy === BOSS_ID) };
}

describe('data file shape', () => {
  it('has 4 towers, 6 enemies and exactly 20 waves in index order', () => {
    expect(TOWERS).toHaveLength(4);
    expect(ENEMIES).toHaveLength(6);
    expect(WAVES).toHaveLength(TOTAL_WAVES);
    expect(WAVES.map((wave) => wave.index)).toEqual(
      Array.from({ length: TOTAL_WAVES }, (_, index) => index + 1),
    );
  });

  it('uses the canonical ids from the contracts', () => {
    expect(TOWERS.map((tower) => tower.id).sort()).toEqual([...TOWER_IDS].sort());
    expect(ENEMIES.map((enemy) => enemy.id).sort()).toEqual([...ENEMY_IDS].sort());
    for (const tower of TOWERS) {
      expect(KEEPER_IDS).toContain(tower.keeper);
    }
  });
});

describe('towers', () => {
  it('defines exactly three tiers with tier 1 free to reach', () => {
    for (const tower of TOWERS) {
      expect(tower.tiers).toHaveLength(3);
      expect(tower.tier).toHaveLength(3);
      expect(tierAt(tower, 0).upgradeCost).toBe(0);
      expect(tierAt(tower, 1).upgradeCost).toBeGreaterThan(0);
      expect(tierAt(tower, 2).upgradeCost).toBeGreaterThan(0);
    }
  });

  it('keeps the top-level stats equal to tier 1', () => {
    for (const tower of TOWERS) {
      const first = tierAt(tower, 0);
      expect(tower.damage).toBe(first.damage);
      expect(tower.range).toBe(first.range);
      expect(tower.fireRate).toBe(first.fireRate);
    }
  });

  it('uses one of the four runtime projectile art keys', () => {
    const runtimeKeys = ['proj.lantern', 'proj.cider', 'proj.bell', 'proj.spear'];
    for (const tower of TOWERS) {
      expect(runtimeKeys).toContain(tower.projectileKey);
    }
  });

  it('keeps the station stats inside the design ranges', () => {
    for (const tower of TOWERS) {
      expect(tower.cost).toBeGreaterThan(0);
      for (let index = 0; index < 3; index += 1) {
        const tier = tierAt(tower, index);
        expect(tier.range).toBeGreaterThanOrEqual(96);
        expect(tier.range).toBeLessThanOrEqual(160);
        expect(tier.fireRate).toBeGreaterThanOrEqual(0.8);
        expect(tier.fireRate).toBeLessThanOrEqual(2.2);
      }
    }
  });

  it('makes upgrades cost more gold per added DPS each tier', () => {
    for (const tower of TOWERS) {
      const gain12 = tierDps(tierAt(tower, 1)) - tierDps(tierAt(tower, 0));
      const gain23 = tierDps(tierAt(tower, 2)) - tierDps(tierAt(tower, 1));
      expect(gain12).toBeGreaterThan(0);
      expect(gain23).toBeGreaterThan(0);
      const goldPerDps12 = tierAt(tower, 1).upgradeCost / gain12;
      const goldPerDps23 = tierAt(tower, 2).upgradeCost / gain23;
      expect(goldPerDps23).toBeGreaterThan(goldPerDps12);
    }
  });

  it('speaks each keeper line from the fiction file', () => {
    for (const tower of TOWERS) {
      const keeper = KEEPERS.find((candidate) => candidate.id === tower.keeper);
      expect(keeper, `${tower.id} keeper missing from fiction`).toBeDefined();
      expect(tower.keeperLine).toBe(keeper?.line);
      expect(tower.role.trim().length).toBeGreaterThan(0);
    }
  });

  it('gives every tower a distinct combat role', () => {
    const lantern = towerById('lantern');
    expect(lantern.targetsAir).toBe(true);
    expect(hasSplash(lantern)).toBe(false);
    expect(hasSlow(lantern)).toBe(false);
    expect(hasChain(lantern)).toBe(false);
    expect(lantern.armorPierce).toBe(false);

    const cider = towerById('cider');
    expect(hasSplash(cider)).toBe(true);
    expect(cider.targetsAir).toBe(false);

    const frost = towerById('frost');
    expect(hasSlow(frost)).toBe(true);
    expect(frost.targetsAir).toBe(true);
    expect(frost.damage).toBeLessThan(lantern.damage);

    const spear = towerById('spear');
    expect(hasChain(spear)).toBe(true);
    expect(spear.armorPierce).toBe(true);
    expect(spear.cost).toBe(Math.max(...TOWERS.map((tower) => tower.cost)));
  });
});

describe('enemies', () => {
  it('keeps every stat inside its schema range', () => {
    for (const enemy of ENEMIES) {
      expect(enemy.hp).toBeGreaterThan(0);
      expect(enemy.speed).toBeGreaterThan(0);
      expect(enemy.bounty).toBeGreaterThanOrEqual(0);
      expect(enemy.armor).toBeGreaterThanOrEqual(0);
      expect(enemy.armor).toBeLessThan(1);
      expect(enemy.windowsCost).toBeGreaterThanOrEqual(1);
      expect(enemy.radius).toBeGreaterThanOrEqual(9);
      expect(enemy.radius).toBeLessThanOrEqual(16);
      expect(enemy.spriteKey).toBe(`enemy.${enemy.id}`);
      expect(enemy.cardKey).toBe(`card.${enemy.id}`);
    }
  });

  it('keeps the stat bands the counters depend on', () => {
    const barghest = enemyById('barghest');
    expect(barghest.speed).toBeGreaterThanOrEqual(50);
    expect(barghest.speed).toBeLessThanOrEqual(60);
    expect(barghest.bounty).toBe(7);
    expect(barghest.flying).toBe(false);

    const nightRider = enemyById('night-rider');
    expect(nightRider.speed).toBeGreaterThanOrEqual(100);
    expect(nightRider.flying).toBe(false);

    const barrowKnight = enemyById('barrow-knight');
    expect(barrowKnight.armor).toBeGreaterThanOrEqual(0.4);
    expect(barrowKnight.armor).toBeLessThanOrEqual(0.5);
    expect(barrowKnight.speed).toBeLessThanOrEqual(45);

    const banshee = enemyById('banshee');
    expect(banshee.flying).toBe(true);
    expect(banshee.speed).toBeGreaterThanOrEqual(60);
    expect(banshee.speed).toBeLessThanOrEqual(80);

    const goblin = enemyById('goblin');
    expect(goblin.hp).toBeLessThanOrEqual(60);
    expect(goblin.bounty).toBeLessThanOrEqual(3);

    const boss = enemyById(BOSS_ID);
    expect(boss.windowsCost).toBe(5);
    expect(boss.hp).toBe(Math.max(...ENEMIES.map((enemy) => enemy.hp)));
    expect(boss.armor).toBeGreaterThanOrEqual(0.2);
    expect(boss.armor).toBeLessThanOrEqual(0.3);
    expect(boss.bounty).toBe(Math.max(...ENEMIES.map((enemy) => enemy.bounty)));
  });

  it('gives every enemy at least one counter tower', () => {
    for (const enemy of ENEMIES) {
      // Every enemy must be reachable by some tower.
      expect(
        TOWERS.some((tower) => !enemy.flying || tower.targetsAir),
        `${enemy.id} has no tower that can hit it`,
      ).toBe(true);

      if (enemy.flying) {
        expect(
          TOWERS.some((tower) => tower.targetsAir),
          `${enemy.id} is flying and needs anti-air`,
        ).toBe(true);
      }

      if (enemy.armor > 0) {
        const hasPierce = TOWERS.some((tower) => tower.armorPierce);
        const hasHeavySingle = TOWERS.some((tower) => tierAt(tower, 0).damage >= 25);
        expect(hasPierce || hasHeavySingle, `${enemy.id} armour needs a counter`).toBe(true);
      }

      if (enemy.hp <= 60 && enemy.bounty <= 2) {
        expect(
          TOWERS.some(hasSplash),
          `${enemy.id} swarm needs a splash tower`,
        ).toBe(true);
      }

      if (enemy.speed >= 100) {
        expect(
          TOWERS.some(hasSlow),
          `${enemy.id} is fast and needs a slow`,
        ).toBe(true);
      }

      if (enemy.windowsCost >= 5) {
        expect(
          TOWERS.some((tower) => tower.armorPierce),
          `${enemy.id} boss needs an armour-piercing counter`,
        ).toBe(true);
      }
    }
  });
});

describe('waves', () => {
  it('has valid groups that name a real enemy', () => {
    for (const wave of WAVES) {
      expect(wave.groups.length).toBeGreaterThan(0);
      for (const group of wave.groups) {
        expect(ENEMIES.some((enemy) => enemy.id === group.enemy)).toBe(true);
        expect(Number.isInteger(group.count)).toBe(true);
        expect(group.count).toBeGreaterThan(0);
        expect(group.spacing).toBeGreaterThan(0);
      }
      expect(wave.clearBonus).toBeGreaterThanOrEqual(0);
    }
  });

  it('never carries a storyBeat in the data', () => {
    for (const wave of WAVES) {
      expect(Object.prototype.hasOwnProperty.call(wave, 'storyBeat')).toBe(false);
    }
  });

  it('lasts between 20 and 50 seconds of spawn time', () => {
    for (const wave of WAVES) {
      const span = spawnSpan(wave);
      expect(span, `wave ${wave.index} spans ${span}s`).toBeGreaterThanOrEqual(20);
      expect(span, `wave ${wave.index} spans ${span}s`).toBeLessThanOrEqual(50);
    }
  });

  it('grows the clear bonus from about 30 to 150', () => {
    const first = WAVES[0];
    const last = WAVES[WAVES.length - 1];
    expect(first?.clearBonus).toBe(30);
    expect(last?.clearBonus).toBe(150);
    for (let index = 1; index < WAVES.length; index += 1) {
      const previous = WAVES[index - 1];
      const current = WAVES[index];
      expect(previous).toBeDefined();
      expect(current).toBeDefined();
      expect(current!.clearBonus).toBeGreaterThanOrEqual(previous!.clearBonus);
    }
  });

  it('introduces each non-boss enemy alone one wave before it mixes', () => {
    for (const id of ENEMY_IDS) {
      if (id === BOSS_ID) {
        continue;
      }
      const intro = WAVES.find((wave) => wave.groups.some((group) => group.enemy === id));
      expect(intro, `${id} never appears`).toBeDefined();
      const types = new Set(intro!.groups.map((group) => group.enemy));
      expect(types.size, `${id} is not introduced alone`).toBe(1);
      expect(types.has(id)).toBe(true);
    }
  });

  it('keeps the boss for wave 20 and gives it escorts', () => {
    for (const wave of WAVES) {
      const hasBoss = wave.groups.some((group) => group.enemy === BOSS_ID);
      if (wave.index === TOTAL_WAVES) {
        expect(hasBoss).toBe(true);
      } else {
        expect(hasBoss).toBe(false);
      }
    }
    const finalWave = WAVES[WAVES.length - 1];
    expect(finalWave?.groups.length).toBeGreaterThan(1);
  });

  it('lets the starting gold build at least three Lantern Posts', () => {
    const lantern = towerById('lantern');
    expect(START_GOLD).toBeGreaterThanOrEqual(lantern.cost * 3);
  });

  it('teaches wave 1 without the boss', () => {
    const first = WAVES[0];
    expect(first?.groups.some((group) => group.enemy === BOSS_ID)).toBe(false);
  });

  it('can derive a preview for every wave from 1 to 19', () => {
    for (let waveIndex = 1; waveIndex < TOTAL_WAVES; waveIndex += 1) {
      const preview = derivePreview(waveIndex);
      expect(preview, `no preview after wave ${waveIndex}`).not.toBeNull();
      expect(preview?.index).toBe(waveIndex + 1);
      expect(preview?.groups.length).toBeGreaterThan(0);
      for (const group of preview?.groups ?? []) {
        expect(group.name.trim().length).toBeGreaterThan(0);
        expect(typeof group.flying).toBe('boolean');
      }
      expect(typeof preview?.boss).toBe('boolean');
    }
    expect(derivePreview(TOTAL_WAVES)).toBeNull();
  });
});

describe('curve-check spec', () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const specPath = path.resolve(testDir, '..', 'tools', 'td_spec.json');
  const spec = JSON.parse(readFileSync(specPath, 'utf8')) as unknown;

  interface SpecGroup {
    hp: number;
    count: number;
    speed: number;
    spacing: number;
    bounty: number;
    armor: number;
  }

  interface SpecWave {
    groups: SpecGroup[];
    clear_bonus: number;
  }

  interface Spec {
    start_gold: number;
    tower: { cost: number; dps: number };
    kill_zone: number;
    efficiency: number;
    waves: SpecWave[];
  }

  /** Recursively assert no number in the tree is NaN or infinite. */
  function assertFinite(value: unknown, label: string): void {
    if (typeof value === 'number') {
      expect(Number.isFinite(value), `${label} must be finite`).toBe(true);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => assertFinite(item, `${label}[${index}]`));
      return;
    }
    if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        assertFinite(item, `${label}.${key}`);
      }
    }
  }

  it('has 20 waves and no NaN', () => {
    const typed = spec as Spec;
    expect(Array.isArray(typed.waves)).toBe(true);
    expect(typed.waves).toHaveLength(TOTAL_WAVES);
    assertFinite(spec, 'spec');
  });

  it('uses the mean tier-1 tower and the committed constants', () => {
    const typed = spec as Spec;
    const meanCost =
      TOWERS.reduce((sum, tower) => sum + tower.cost, 0) / TOWERS.length;
    const meanDps =
      TOWERS.reduce((sum, tower) => sum + tierDps(tierAt(tower, 0)), 0) / TOWERS.length;
    expect(typed.tower.cost).toBeCloseTo(meanCost, 2);
    expect(typed.tower.dps).toBeCloseTo(meanDps, 2);
    expect(typed.start_gold).toBe(START_GOLD);
    expect(typed.kill_zone).toBe(14);
    expect(typed.efficiency).toBe(0.6);
  });

  it('converts every speed from px/s to tiles/s and copies the wave data', () => {
    const typed = spec as Spec;
    for (let index = 0; index < typed.waves.length; index += 1) {
      const specWave = typed.waves[index];
      const gameWave = WAVES[index];
      expect(specWave).toBeDefined();
      expect(gameWave).toBeDefined();
      expect(specWave!.groups).toHaveLength(gameWave!.groups.length);
      expect(specWave!.clear_bonus).toBe(gameWave!.clearBonus);
      for (let groupIndex = 0; groupIndex < specWave!.groups.length; groupIndex += 1) {
        const specGroup = specWave!.groups[groupIndex];
        const gameGroup = gameWave!.groups[groupIndex];
        expect(specGroup).toBeDefined();
        expect(gameGroup).toBeDefined();
        const enemy = enemyById(gameGroup!.enemy);
        expect(specGroup!.count).toBe(gameGroup!.count);
        expect(specGroup!.hp).toBe(enemy.hp);
        expect(specGroup!.bounty).toBe(enemy.bounty);
        expect(specGroup!.armor).toBe(enemy.armor);
        expect(specGroup!.spacing).toBe(gameGroup!.spacing);
        expect(specGroup!.speed).toBeCloseTo(enemy.speed / TILE, 3);
      }
    }
  });
});
