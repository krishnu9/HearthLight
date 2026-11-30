import { describe, expect, it } from 'vitest';
import mapJson from '../src/game/data/map.json';
import {
  buildableAt,
  cellKey,
  laneLength,
  laneLengths,
  parseMap,
  pathCells,
} from '../src/game/map';
import type { Cell, LaneDef } from '../src/game/types';

const COLS = 30;
const ROWS = 20;

function cloneMapData(): typeof mapJson {
  return JSON.parse(JSON.stringify(mapJson)) as typeof mapJson;
}

function laneAt(raw: typeof mapJson, index: number): LaneDef {
  const lane = raw.lanes[index];
  if (!lane) {
    throw new Error(`test fixture has no lane ${index}`);
  }
  return lane as LaneDef;
}

/** Independent walk used by the test: expand waypoints into cell-by-cell steps. */
function walkLane(lane: LaneDef): Cell[] {
  const walked: Cell[] = [];
  for (let i = 0; i < lane.cells.length - 1; i += 1) {
    const from = lane.cells[i];
    const to = lane.cells[i + 1];
    if (!from || !to) {
      throw new Error('test fixture lane has a missing waypoint');
    }
    const dc = Math.sign(to.c - from.c);
    const dr = Math.sign(to.r - from.r);
    expect(dc === 0 || dr === 0).toBe(true);
    let c = from.c;
    let r = from.r;
    while (c !== to.c || r !== to.r) {
      c += dc;
      r += dr;
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
        walked.push({ c, r });
      }
    }
  }
  return walked;
}

describe('Emberwick map', () => {
  it('parses and keeps the expected grid, origin and village', () => {
    const map = parseMap(mapJson);
    expect(map.grid).toEqual({ cols: 30, rows: 20, tile: 32 });
    expect(map.origin).toEqual({ x: 0, y: 80 });
    expect(map.lanes.map((lane) => lane.id)).toEqual(['north', 'south']);
    expect(map.village.windows).toBe(20);
    expect(map.village.exit).toEqual({ c: 28, r: 11 });
    expect(map.blocked).toHaveLength(10);
  });

  it('starts every lane off-board and enters at c = 0 on the spawn row', () => {
    const map = parseMap(mapJson);
    expect(map.lanes).toHaveLength(2);
    for (const lane of map.lanes) {
      const first = lane.cells[0];
      const second = lane.cells[1];
      expect(first).toBeDefined();
      expect(second).toBeDefined();
      if (!first || !second) {
        throw new Error('lane is missing a waypoint');
      }
      expect(first.c).toBe(-1);
      expect(first.r).toBeGreaterThanOrEqual(0);
      expect(first.r).toBeLessThan(ROWS);
      expect(second.c).toBe(0);
      expect(second.r).toBe(first.r);
    }
  });

  it('keeps consecutive waypoints axis-aligned and the walked path 4-connected', () => {
    const map = parseMap(mapJson);
    for (const lane of map.lanes) {
      for (let i = 1; i < lane.cells.length; i += 1) {
        const previous = lane.cells[i - 1];
        const current = lane.cells[i];
        expect(previous).toBeDefined();
        expect(current).toBeDefined();
        if (!previous || !current) {
          throw new Error('lane is missing a waypoint');
        }
        const aligned = previous.c === current.c || previous.r === current.r;
        expect(aligned).toBe(true);
        expect(previous).not.toEqual(current);
      }

      const walked = walkLane(lane);
      expect(walked.length).toBeGreaterThan(0);
      for (let i = 1; i < walked.length; i += 1) {
        const previous = walked[i - 1];
        const current = walked[i];
        if (!previous || !current) {
          throw new Error('walked path is missing a cell');
        }
        const manhattan =
          Math.abs(previous.c - current.c) + Math.abs(previous.r - current.r);
        expect(manhattan).toBe(1);
      }
    }
  });

  it('shares only the junction in the approaches and one merged tail to the exit', () => {
    const map = parseMap(mapJson);
    const north = map.lanes[0];
    const south = map.lanes[1];
    if (!north || !south) {
      throw new Error('expected two lanes');
    }

    const southWaypoints = new Set(south.cells.map(cellKey));
    const sharedWaypoints = north.cells
      .map(cellKey)
      .filter((key) => southWaypoints.has(key));
    expect(sharedWaypoints).toEqual(['24,11', '28,11']);

    const exitKey = cellKey(map.village.exit);
    expect(sharedWaypoints.filter((key) => key !== exitKey)).toEqual([
      '24,11',
    ]);

    const northWalked = walkLane(north);
    const southWalked = walkLane(south);
    const southWalkedSet = new Set(southWalked.map(cellKey));
    const sharedWalked = northWalked
      .filter((cell) => southWalkedSet.has(cellKey(cell)))
      .map(cellKey);
    expect(sharedWalked).toEqual([
      '24,11',
      '25,11',
      '26,11',
      '27,11',
      '28,11',
    ]);
    expect(sharedWalked[sharedWalked.length - 1]).toBe(exitKey);
  });

  it('ends every lane at the village exit and keeps lane lengths within 20%', () => {
    const map = parseMap(mapJson);
    for (const lane of map.lanes) {
      const last = lane.cells[lane.cells.length - 1];
      expect(last).toEqual(map.village.exit);
    }

    const lengths = laneLengths(map);
    expect(lengths.north).toBe(47);
    expect(lengths.south).toBe(45);
    const values = Object.values(lengths);
    const shortest = Math.min(...values);
    const longest = Math.max(...values);
    expect(shortest / longest).toBeGreaterThanOrEqual(0.8);
    expect(laneLength(map)).toBe(45);
  });

  it('includes the entrances, junction and exit in the path and refuses path/village/blocked builds', () => {
    const map = parseMap(mapJson);
    const path = pathCells(map);
    expect(path.has('0,3')).toBe(true);
    expect(path.has('0,17')).toBe(true);
    expect(path.has('24,11')).toBe(true);
    expect(path.has('28,11')).toBe(true);

    for (const cell of map.blocked) {
      expect(path.has(cellKey(cell))).toBe(false);
    }

    const buildable = (c: number, r: number) => buildableAt(map, { c, r });

    expect(buildable(10, 10)).toBe(true);
    expect(buildable(0, 0)).toBe(true);
    expect(buildable(6, 3)).toBe(false); // lane
    expect(buildable(27, 12)).toBe(false); // village
    expect(buildable(15, 6)).toBe(false); // blocked
    expect(buildable(-1, 0)).toBe(false); // off-board
    expect(buildable(30, 0)).toBe(false); // off-board
  });

  it('rejects a lane that starts on-board', () => {
    const bad = cloneMapData();
    laneAt(bad, 0).cells[0] = { c: 0, r: 3 };
    expect(() => parseMap(bad)).toThrow(/start off-board/);
  });

  it('rejects a diagonal waypoint step', () => {
    const bad = cloneMapData();
    laneAt(bad, 0).cells[2] = { c: 7, r: 4 };
    expect(() => parseMap(bad)).toThrow(/share a row or a column/);
  });

  it('rejects a lane that ends away from the village exit', () => {
    const bad = cloneMapData();
    const south = laneAt(bad, 1);
    south.cells[south.cells.length - 1] = { c: 24, r: 0 };
    expect(() => parseMap(bad)).toThrow(/must end at the village exit/);
  });

  it('rejects lanes that overlap off the merged exit tail', () => {
    const bad = cloneMapData();
    laneAt(bad, 1).cells = [
      { c: -1, r: 17 },
      { c: 0, r: 17 },
      { c: 0, r: 3 },
      { c: 6, r: 3 },
      { c: 24, r: 3 },
      { c: 24, r: 11 },
      { c: 28, r: 11 },
    ];
    expect(() => parseMap(bad)).toThrow(
      /common exit tail|unique approach/,
    );
  });

  it('rejects a blocked cell on a lane', () => {
    const bad = cloneMapData();
    bad.blocked.push({ c: 6, r: 3 });
    expect(() => parseMap(bad)).toThrow(/lies on a lane/);
  });
});
