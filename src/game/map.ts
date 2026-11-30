/**
 * Map parsing and validation.
 *
 * `map.json` stores lane *waypoints*, not every traversed cell. Enemies walk in a straight
 * line between consecutive waypoints, so a lane may jump from (0, 3) to (6, 3). `pathCells`
 * expands those jumps into every board cell the road crosses.
 *
 * A map is valid when:
 *  - each lane starts off-board at c = -1 or r = -1 and enters at c = 0 or r = 0;
 *  - consecutive waypoints share a row or a column;
 *  - no lane crosses itself;
 *  - each lane ends at the village exit or on a cell next to it;
 *  - lanes that touch share one common tail that ends at the village exit (the merge);
 *  - lane lengths are within 20% of the longest lane;
 *  - no blocked cell lies on a lane or inside the village.
 */

import type { Cell, LaneDef, MapDef, SpawnSide, Vec2 } from './types';

const SPAWN_SIDES: readonly SpawnSide[] = ['north', 'south', 'west', 'east'];

function fail(message: string): never {
  throw new Error(`Invalid map: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readInt(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    fail(`${label} must be an integer`);
  }
  return value;
}

function readPositiveInt(value: unknown, label: string): number {
  const parsed = readInt(value, label);
  if (parsed < 1) {
    fail(`${label} must be at least 1`);
  }
  return parsed;
}

function readFinite(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(`${label} must be a finite number`);
  }
  return value;
}

function readString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${label} must be a non-empty string`);
  }
  return value;
}

function readCell(value: unknown, label: string): Cell {
  if (!isRecord(value)) {
    fail(`${label} must be an object with c and r`);
  }
  return {
    c: readInt(value.c, `${label}.c`),
    r: readInt(value.r, `${label}.r`),
  };
}

function readCellArray(value: unknown, label: string): Cell[] {
  if (!Array.isArray(value)) {
    fail(`${label} must be an array`);
  }
  return value.map((entry, index) => readCell(entry, `${label}[${index}]`));
}

/** Stable string key for a cell. Used by sets in this module and by the UI. */
export function cellKey(cell: Cell): string {
  return `${cell.c},${cell.r}`;
}

function sameCell(a: Cell, b: Cell): boolean {
  return a.c === b.c && a.r === b.r;
}

function manhattan(a: Cell, b: Cell): number {
  return Math.abs(a.c - b.c) + Math.abs(a.r - b.r);
}

/**
 * Walk one lane's waypoints and return every board cell the road crosses, in travel order.
 * Off-board cells are skipped. Consecutive waypoints must be axis-aligned and distinct.
 */
function walkLane(cells: readonly Cell[], cols: number, rows: number): Cell[] {
  const walked: Cell[] = [];
  for (let i = 0; i < cells.length - 1; i += 1) {
    const from = cells[i];
    const to = cells[i + 1];
    if (!from || !to) {
      continue;
    }
    const dc = Math.sign(to.c - from.c);
    const dr = Math.sign(to.r - from.r);
    if (dc !== 0 && dr !== 0) {
      throw new Error('Invalid map: lane waypoints must share a row or a column');
    }
    let c = from.c;
    let r = from.r;
    let guard = 0;
    while (c !== to.c || r !== to.r) {
      c += dc;
      r += dr;
      guard += 1;
      if (guard > cols * rows + cols + rows) {
        throw new Error('Invalid map: lane waypoint walk did not terminate');
      }
      if (c >= 0 && c < cols && r >= 0 && r < rows) {
        walked.push({ c, r });
      }
    }
  }
  return walked;
}

function parseLane(
  raw: unknown,
  label: string,
  cols: number,
  rows: number,
): LaneDef {
  if (!isRecord(raw)) {
    fail(`${label} must be an object`);
  }
  const id = readString(raw.id, `${label}.id`);
  const name = readString(raw.name, `${label}.name`);
  const spawnSide = readString(raw.spawnSide, `${label}.spawnSide`);
  if (!SPAWN_SIDES.includes(spawnSide as SpawnSide)) {
    fail(`${label}.spawnSide must be one of ${SPAWN_SIDES.join(', ')}`);
  }

  const cells = readCellArray(raw.cells, `${label}.cells`);
  if (cells.length < 2) {
    fail(`${label}.cells needs at least two waypoints`);
  }

  const first = cells[0];
  const second = cells[1];
  if (!first || !second) {
    fail(`${label}.cells needs at least two waypoints`);
  }

  const startsAtC = first.c === -1;
  const startsAtR = first.r === -1;
  if (!startsAtC && !startsAtR) {
    fail(`${label} must start off-board at c = -1 or r = -1`);
  }
  if (startsAtC && (first.r < 0 || first.r >= rows)) {
    fail(`${label}.cells[0].r must be inside the board`);
  }
  if (startsAtR && (first.c < 0 || first.c >= cols)) {
    fail(`${label}.cells[0].c must be inside the board`);
  }
  if (startsAtC && (second.c !== 0 || second.r !== first.r)) {
    fail(`${label} must enter the board at c = 0 on its spawn row`);
  }
  if (startsAtR && (second.r !== 0 || second.c !== first.c)) {
    fail(`${label} must enter the board at r = 0 on its spawn column`);
  }

  for (let i = 1; i < cells.length; i += 1) {
    const current = cells[i];
    const previous = cells[i - 1];
    if (!current || !previous) {
      fail(`${label}.cells[${i}] is missing`);
    }
    if (
      current.c < 0 ||
      current.c >= cols ||
      current.r < 0 ||
      current.r >= rows
    ) {
      fail(`${label}.cells[${i}] is outside the board`);
    }
    if (current.c === previous.c && current.r === previous.r) {
      fail(`${label}.cells[${i}] repeats the previous waypoint`);
    }
    if (current.c !== previous.c && current.r !== previous.r) {
      fail(`${label}.cells[${i}] must share a row or a column with the previous waypoint`);
    }
  }

  return {
    id,
    name,
    spawnSide: spawnSide as SpawnSide,
    cells: cells.map((cell) => ({ ...cell })),
  };
}

function parseVillage(
  raw: unknown,
  cols: number,
  rows: number,
): MapDef['village'] {
  if (!isRecord(raw)) {
    fail('village must be an object');
  }
  const cells = readCellArray(raw.cells, 'village.cells');
  if (cells.length === 0) {
    fail('village.cells must not be empty');
  }
  const seen = new Set<string>();
  for (const cell of cells) {
    if (cell.c < 0 || cell.c >= cols || cell.r < 0 || cell.r >= rows) {
      fail(`village cell ${cellKey(cell)} is outside the board`);
    }
    const key = cellKey(cell);
    if (seen.has(key)) {
      fail(`village cell ${key} is listed twice`);
    }
    seen.add(key);
  }
  if (!isRecord(raw.exit)) {
    fail('village.exit must be an object with c and r');
  }
  const exit = readCell(raw.exit, 'village.exit');
  if (!seen.has(cellKey(exit))) {
    fail('village.exit must be one of the village cells');
  }
  const windows = readPositiveInt(raw.windows, 'village.windows');
  return {
    cells: cells.map((cell) => ({ ...cell })),
    windows,
    exit: { ...exit },
  };
}

function readOrigin(raw: unknown): Vec2 {
  if (!isRecord(raw)) {
    fail('origin must be an object with x and y');
  }
  return {
    x: readFinite(raw.x, 'origin.x'),
    y: readFinite(raw.y, 'origin.y'),
  };
}

function readBlocked(raw: unknown, cols: number, rows: number): Cell[] {
  const cells = readCellArray(raw, 'blocked');
  const seen = new Set<string>();
  for (const cell of cells) {
    if (cell.c < 0 || cell.c >= cols || cell.r < 0 || cell.r >= rows) {
      fail(`blocked cell ${cellKey(cell)} is outside the board`);
    }
    const key = cellKey(cell);
    if (seen.has(key)) {
      fail(`blocked cell ${key} is listed twice`);
    }
    seen.add(key);
  }
  return cells.map((cell) => ({ ...cell }));
}

/**
 * Parse and validate a raw `map.json` value. Throws `Error` with a message that starts
 * with `Invalid map:` when the data is not a valid map. The returned map is a deep copy.
 */
export function parseMap(mapJson: unknown): MapDef {
  if (!isRecord(mapJson)) {
    fail('root must be an object');
  }
  const version = readPositiveInt(mapJson.version, 'version');

  if (!isRecord(mapJson.grid)) {
    fail('grid must be an object');
  }
  const cols = readPositiveInt(mapJson.grid.cols, 'grid.cols');
  const rows = readPositiveInt(mapJson.grid.rows, 'grid.rows');
  const tile = readPositiveInt(mapJson.grid.tile, 'grid.tile');
  const origin = readOrigin(mapJson.origin);

  if (!Array.isArray(mapJson.lanes) || mapJson.lanes.length === 0) {
    fail('lanes must be a non-empty array');
  }
  const lanes = mapJson.lanes.map((lane, index) =>
    parseLane(lane, `lanes[${index}]`, cols, rows),
  );

  const laneIds = new Set<string>();
  for (const lane of lanes) {
    if (laneIds.has(lane.id)) {
      fail(`lane id "${lane.id}" is repeated`);
    }
    laneIds.add(lane.id);
  }

  const village = parseVillage(mapJson.village, cols, rows);
  const blocked = readBlocked(mapJson.blocked, cols, rows);

  const walkedByLane = new Map<string, Cell[]>();
  const walkedKeysByLane = new Map<string, Set<string>>();
  for (const lane of lanes) {
    const walked = walkLane(lane.cells, cols, rows);
    if (walked.length === 0) {
      fail(`lane "${lane.id}" does not cross the board`);
    }
    const keys = walked.map(cellKey);
    if (new Set(keys).size !== keys.length) {
      fail(`lane "${lane.id}" crosses itself`);
    }
    const last = walked[walked.length - 1];
    if (!last) {
      fail(`lane "${lane.id}" has no last cell`);
    }
    if (manhattan(last, village.exit) > 1) {
      fail(`lane "${lane.id}" must end at the village exit or next to it`);
    }
    walkedByLane.set(lane.id, walked);
    walkedKeysByLane.set(lane.id, new Set(keys));
  }

  const lengths = lanes.map((lane) => walkedByLane.get(lane.id)?.length ?? 0);
  const shortest = Math.min(...lengths);
  const longest = Math.max(...lengths);
  if (longest > 0 && shortest / longest < 0.8) {
    fail(
      `lane lengths differ by more than 20% (shortest ${shortest}, longest ${longest})`,
    );
  }

  // Lanes may touch only on one common tail. That tail is the merged exit lane and it
  // must end at the village exit.
  for (let a = 0; a < lanes.length; a += 1) {
    const laneA = lanes[a];
    if (!laneA) {
      continue;
    }
    const walkedA = walkedByLane.get(laneA.id) ?? [];
    for (let b = a + 1; b < lanes.length; b += 1) {
      const laneB = lanes[b];
      if (!laneB) {
        continue;
      }
      const keysB = walkedKeysByLane.get(laneB.id) ?? new Set<string>();
      const firstSharedIndex = walkedA.findIndex((cell) => keysB.has(cellKey(cell)));
      if (firstSharedIndex === -1) {
        continue;
      }
      const walkedB = walkedByLane.get(laneB.id) ?? [];
      const firstShared = walkedA[firstSharedIndex];
      if (!firstShared) {
        continue;
      }
      const firstSharedInB = walkedB.findIndex((cell) =>
        sameCell(cell, firstShared),
      );
      if (firstSharedInB === -1) {
        fail(`lane "${laneA.id}" and "${laneB.id}" share cells without a common tail`);
      }
      const tailA = walkedA.slice(firstSharedIndex);
      const tailB = walkedB.slice(firstSharedInB);
      if (tailA.length !== tailB.length) {
        fail(
          `lane "${laneA.id}" and "${laneB.id}" share cells without one common exit tail`,
        );
      }
      for (let i = 0; i < tailA.length; i += 1) {
        const cellA = tailA[i];
        const cellB = tailB[i];
        if (!cellA || !cellB || !sameCell(cellA, cellB)) {
          fail(
            `lane "${laneA.id}" and "${laneB.id}" share cells without one common exit tail`,
          );
        }
      }
      const tailEnd = tailA[tailA.length - 1];
      if (!tailEnd || !sameCell(tailEnd, village.exit)) {
        fail(
          `lane "${laneA.id}" and "${laneB.id}" share a tail that does not reach the village exit`,
        );
      }
      if (tailA.length === walkedA.length || tailA.length === walkedB.length) {
        fail(`lane "${laneA.id}" and "${laneB.id}" must each keep a unique approach`);
      }
    }
  }

  const villageKeys = new Set(village.cells.map(cellKey));
  const allPathKeys = new Set<string>();
  for (const keys of walkedKeysByLane.values()) {
    for (const key of keys) {
      allPathKeys.add(key);
    }
  }
  for (const cell of blocked) {
    const key = cellKey(cell);
    if (allPathKeys.has(key)) {
      fail(`blocked cell ${key} lies on a lane`);
    }
    if (villageKeys.has(key)) {
      fail(`blocked cell ${key} lies inside the village`);
    }
  }

  return {
    version,
    grid: { cols, rows, tile },
    origin,
    lanes,
    village,
    blocked,
  };
}

/**
 * Every board cell crossed by a lane, in lane order, with duplicates removed.
 * The shared exit tail appears once. Off-board seed cells are not included.
 */
export function pathCellList(map: MapDef): Cell[] {
  const seen = new Set<string>();
  const result: Cell[] = [];
  for (const lane of map.lanes) {
    for (const cell of walkLane(lane.cells, map.grid.cols, map.grid.rows)) {
      const key = cellKey(cell);
      if (!seen.has(key)) {
        seen.add(key);
        result.push(cell);
      }
    }
  }
  return result;
}

/**
 * Every board cell crossed by at least one lane, as `"c,r"` keys.
 * The off-board seed cells are not included.
 */
export function pathCells(map: MapDef): Set<string> {
  return new Set(pathCellList(map).map(cellKey));
}

/**
 * Buildable when the cell is inside the board, is not on a lane, is not in the village
 * and is not a decorative blocked cell.
 */
export function buildableAt(map: MapDef, cell: Cell): boolean {
  if (!Number.isInteger(cell.c) || !Number.isInteger(cell.r)) {
    return false;
  }
  if (
    cell.c < 0 ||
    cell.c >= map.grid.cols ||
    cell.r < 0 ||
    cell.r >= map.grid.rows
  ) {
    return false;
  }
  const key = cellKey(cell);
  if (pathCells(map).has(key)) {
    return false;
  }
  if (map.village.cells.some((villageCell) => sameCell(villageCell, cell))) {
    return false;
  }
  if (map.blocked.some((blockedCell) => sameCell(blockedCell, cell))) {
    return false;
  }
  return true;
}

/** Per-lane length in board cells, keyed by lane id. */
export function laneLengths(map: MapDef): Record<string, number> {
  const lengths: Record<string, number> = {};
  for (const lane of map.lanes) {
    lengths[lane.id] = walkLane(
      lane.cells,
      map.grid.cols,
      map.grid.rows,
    ).length;
  }
  return lengths;
}

/**
 * The shortest spawn lane, in board cells. Used for pacing and for the map test.
 * Returns 0 when the map has no lanes.
 */
export function laneLength(map: MapDef): number {
  const lengths = Object.values(laneLengths(map));
  if (lengths.length === 0) {
    return 0;
  }
  return Math.min(...lengths);
}
