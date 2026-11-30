#!/usr/bin/env node
/**
 * Bridge Hearthlight game data to the upstream `td_curve_check.py` spec.
 *
 * The upstream checker (copied verbatim to `tools/td_curve_check.py`) reads a
 * self-contained spec: per-group hp / count / speed / spacing / bounty / armor, plus one
 * reference tower, a kill zone and an efficiency. The game data is content-shaped, so this
 * script converts it honestly:
 *
 *  - speeds: world px/s -> tiles/s (divide by TILE, read from src/game/config.ts);
 *  - the path / kill zone: 14 tiles of lane coverage (see docs/BALANCE.md);
 *  - the reference tower: the mean tier-1 tower. cost = mean build cost of the four towers;
 *    dps = mean of tier-1 damage * fireRate. This is the checker's one generic DPS buyer.
 *
 * Output: tools/td_spec.json, in the exact format the checker accepts.
 * Run: node tools/build-td-spec.mjs && python3 tools/td_curve_check.py tools/td_spec.json
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

/** Read and parse a JSON file. */
async function readJson(relPath) {
  return JSON.parse(await readFile(path.join(root, relPath), 'utf8'));
}

const towers = await readJson('src/game/data/towers.json');
const enemies = await readJson('src/game/data/enemies.json');
const waves = await readJson('src/game/data/waves.json');

// Read TILE from the game config so the tile conversion cannot drift from the game.
const configSource = await readFile(path.join(root, 'src/game/config.ts'), 'utf8');
const tileMatch = configSource.match(/export const TILE = (\d+(?:\.\d+)?);/);
if (!tileMatch) {
  throw new Error('could not read TILE from src/game/config.ts');
}
const TILE = Number(tileMatch[1]);

/** Arithmetic mean of a number list. */
function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Round to a stable number of decimals so the spec file is reproducible. */
function round(value, places) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

// The reference tower is the mean tier-1 tower. See docs/BALANCE.md for the derivation.
const referenceCost = round(mean(towers.map((tower) => tower.cost)), 2);
const referenceDps = round(
  mean(towers.map((tower) => tower.tiers[0].damage * tower.tiers[0].fireRate)),
  2,
);

const KILL_ZONE_TILES = 14;
const START_GOLD = 220;
const EFFICIENCY = 0.6;

const enemyById = new Map(enemies.map((enemy) => [enemy.id, enemy]));

const specWaves = waves.map((wave) => ({
  groups: wave.groups.map((group) => {
    const enemy = enemyById.get(group.enemy);
    if (!enemy) {
      throw new Error(`wave ${wave.index}: unknown enemy id ${group.enemy}`);
    }
    return {
      hp: enemy.hp,
      count: group.count,
      speed: round(enemy.speed / TILE, 4), // world px/s -> tiles/s
      spacing: group.spacing,
      bounty: enemy.bounty,
      armor: enemy.armor,
    };
  }),
  clear_bonus: wave.clearBonus,
}));

const spec = {
  start_gold: START_GOLD,
  tower: { cost: referenceCost, dps: referenceDps },
  kill_zone: KILL_ZONE_TILES,
  efficiency: EFFICIENCY,
  waves: specWaves,
};

// Fail loudly on any non-finite value before writing the spec.
function assertFinite(value, label) {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error(`non-finite value at ${label}`);
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertFinite(item, `${label}[${index}]`));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      assertFinite(item, `${label}.${key}`);
    }
  }
}
assertFinite(spec, 'spec');

if (specWaves.length !== 20) {
  throw new Error(`expected 20 waves, got ${specWaves.length}`);
}

await writeFile(path.join(here, 'td_spec.json'), `${JSON.stringify(spec, null, 2)}\n`);

console.log('tools/td_spec.json written');
console.log(`  reference tower: cost ${referenceCost} gold, dps ${referenceDps}`);
console.log(`  kill_zone ${KILL_ZONE_TILES} tiles, efficiency ${EFFICIENCY}, start_gold ${START_GOLD}`);
console.log(`  waves: ${specWaves.length}`);
