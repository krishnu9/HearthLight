/**
 * Runtime texture keys, texture lookups and small helpers shared by the render modules.
 *
 * The Phaser loader loads every key in `RUNTIME_TEXTURES`. Portraits and enemy cards are
 * loaded by the HTML overlay with plain `<img>` URLs, so they are deliberately absent here.
 * A rules projectile kind is `TowerDef.projectileKey` without the `proj.` prefix; the lookup
 * below maps each kind to its runtime texture key.
 */

import type { Cell } from '../../game/types';

/** Canonical tower type ids. */
export const TOWER_TYPE_IDS = ['lantern', 'cider', 'frost', 'spear'] as const;

/** Canonical enemy ids. */
export const ENEMY_IDS = [
  'barghest',
  'night-rider',
  'barrow-knight',
  'banshee',
  'goblin',
  'horned-hunter',
] as const;

/** Effect texture keys. */
export const FX_KEYS = ['fx.hit', 'fx.explosion', 'fx.slow', 'fx.leak'] as const;

/** UI icon texture keys. The overlay draws its own icons; these are for canvas effects. */
export const UI_ICON_KEYS = [
  'ui.pause',
  'ui.play',
  'ui.speed',
  'ui.gold',
  'ui.window',
  'ui.target',
  'ui.sell',
  'ui.upgrade',
] as const;

/** Tile texture keys. */
export const TERRAIN_KEYS = ['terrain.snow', 'terrain.path', 'terrain.village'] as const;

/** Every runtime PNG the world draws itself. */
export const RUNTIME_TEXTURES: readonly string[] = [
  'backdrop.snow',
  ...TERRAIN_KEYS,
  'village.square',
  ...TOWER_TYPE_IDS.flatMap((typeId) =>
    (['1', '2', '3'] as const).map((tier) => `tower.${typeId}.t${tier}`),
  ),
  ...ENEMY_IDS.map((id) => `enemy.${id}`),
  'proj.lantern',
  'proj.cider',
  'proj.bell',
  'proj.spear',
  ...FX_KEYS,
  ...UI_ICON_KEYS,
];

/** Projectile kind to runtime texture key. The Frost Bell fires the `bell` kind. */
const PROJECTILE_TEXTURE: Readonly<Record<string, string>> = {
  lantern: 'proj.lantern',
  cider: 'proj.cider',
  bell: 'proj.bell',
  spear: 'proj.spear',
};

/** Resolve a projectile texture key from a rules kind. */
export function projectileTexture(kind: string): string {
  return PROJECTILE_TEXTURE[kind] ?? 'proj.lantern';
}

/** Resolve a tower texture key from a type and a 1-based tier. */
export function towerTexture(typeId: string, tier: number): string {
  const clamped = Math.min(3, Math.max(1, Math.trunc(tier)));
  return `tower.${typeId}.t${clamped}`;
}

/** Resolve an enemy texture key from an enemy type. */
export function enemyTexture(typeId: string): string {
  return `enemy.${typeId}`;
}

/** Parse a `#rrggbb` palette string into the integer Phaser graphics want. */
export function hexToInt(hex: string): number {
  return Number.parseInt(hex.replace('#', ''), 16);
}

/** True when two cells are the same board cell. */
export function sameCell(a: Cell, b: Cell): boolean {
  return a.c === b.c && a.r === b.r;
}
