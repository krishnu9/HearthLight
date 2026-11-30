/**
 * Fixed game constants and the shared palette.
 *
 * The board is 30 x 20 cells of 32 px at world (0, 80). The top bar owns y 0..80.
 * The board occupies x 0..960; the HTML sidebar occupies x 960..1280.
 */

import type { Cell, MapDef, Speed, Vec2 } from './types';

/** Logical canvas width in pixels. */
export const GAME_WIDTH = 1280;

/** Logical canvas height in pixels. */
export const GAME_HEIGHT = 800;

/** World position of the board's top-left corner. Leaves the top bar free. */
export const BOARD_ORIGIN: Readonly<Vec2> = { x: 0, y: 80 };

/** Edge length of one grid cell in world pixels. */
export const TILE = 32;

/** Board columns. */
export const COLS = 30;

/** Board rows. */
export const ROWS = 20;

/** Starting gold for a normal run. */
export const START_GOLD = 220;

/** Starting lit windows, which are also the life total. */
export const START_WINDOWS = 20;

/** Fraction of total spend returned when a tower is sold. */
export const SELL_REFUND = 0.7;

/** Gold awarded per whole second skipped by calling a wave early. */
export const EARLY_CALL_GOLD_PER_SEC = 2;

/** Maximum early-call bonus per wave. */
export const EARLY_CALL_CAP = 60;

/** Available game-clock speeds. */
export const SPEEDS: readonly Speed[] = [1, 2, 3];

/**
 * Palette roles from the product definition. Art, canvas and CSS must use these values
 * so the canvas and the HTML overlay read as one surface.
 */
export const PALETTE = {
  /** Background night sky. */
  nightIndigo: '#141a2e',
  /** Deeper night used for letterboxing and panels. */
  nightDeep: '#0d1120',
  /** Snow and primary body text. */
  snow: '#e8f0ff',
  /** Shaded snow for ground detail. */
  snowShade: '#c6d6f2',
  /** Player colour, gold and lit windows. */
  hearthAmber: '#f2a33c',
  /** Lantern Post highlights and the warmest light. */
  lanternGold: '#ffd166',
  /** Frost Bell and slow effects. */
  frostCyan: '#7fdbff',
  /** Barrow Knights, UI frames and blocked cells. */
  ironGrey: '#8a93a6',
  /** Danger, leaks and defeat. */
  bloodEmber: '#d1495b',
  /** Village roofs. */
  mossGreen: '#4f7942',
  /** An unlit window. */
  windowDark: '#2a3048',
  /** Near-black ink for outlines and text on light surfaces. */
  ink: '#070a12',
} as const;

/** System font stack. No network font is loaded. */
export const FONT_STACK =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/** localStorage key for the save file. */
export const STORAGE_KEY = 'hearthlight.save';

/** Current save schema version. See `docs/CONTRACTS.md` section 9. */
export const SAVE_VERSION = 1;

/**
 * Convert a cell to the world position of its centre.
 * Off-board cells are supported; c = -1 maps to x = -16.
 */
export function cellToWorld(cell: Cell): Vec2 {
  return {
    x: BOARD_ORIGIN.x + (cell.c + 0.5) * TILE,
    y: BOARD_ORIGIN.y + (cell.r + 0.5) * TILE,
  };
}

/** Convert a world point to the cell that contains it. Values may be negative. */
export function worldToCell(point: Vec2): Cell {
  return {
    c: Math.floor((point.x - BOARD_ORIGIN.x) / TILE),
    r: Math.floor((point.y - BOARD_ORIGIN.y) / TILE),
  };
}

/** A lane converted to world points at cell centres. */
export interface WorldLane {
  id: string;
  name: string;
  points: Vec2[];
}

/** Convert every lane waypoint in a map to its world-space centre point. */
export function worldLanes(map: MapDef): WorldLane[] {
  return map.lanes.map((lane) => ({
    id: lane.id,
    name: lane.name,
    points: lane.cells.map(cellToWorld),
  }));
}
