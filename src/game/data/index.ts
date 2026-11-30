/**
 * Typed access to the JSON game data.
 *
 * `map.json` is validated at module load. `tests/data.test.ts` validates the tower, enemy
 * and wave content. This module only provides typed access to the JSON files.
 */

import enemiesJson from './enemies.json';
import mapData from './map.json';
import towersJson from './towers.json';
import wavesJson from './waves.json';
import { parseMap } from '../map';
import type { EnemyDef, MapDef, TowerDef, WaveDef } from '../types';

/** The parsed and validated Emberwick map. Treat it as immutable. */
export const MAP: MapDef = parseMap(mapData);

/** Tower definitions. Treat as immutable. */
export const TOWERS: readonly TowerDef[] =
  towersJson as unknown as readonly TowerDef[];

/** Enemy definitions. Treat as immutable. */
export const ENEMIES: readonly EnemyDef[] =
  enemiesJson as unknown as readonly EnemyDef[];

/** Wave definitions. Treat as immutable. */
export const WAVES: readonly WaveDef[] =
  wavesJson as unknown as readonly WaveDef[];

/** Return the parsed map. */
export function loadMap(): MapDef {
  return MAP;
}

/** Return the tower definitions. */
export function loadTowers(): readonly TowerDef[] {
  return TOWERS;
}

/** Return the enemy definitions. */
export function loadEnemies(): readonly EnemyDef[] {
  return ENEMIES;
}

/** Return the wave definitions. */
export function loadWaves(): readonly WaveDef[] {
  return WAVES;
}
