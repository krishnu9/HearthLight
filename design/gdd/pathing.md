# Pathing

> **Status**: Designed
> **Layer**: Foundation · **Priority**: MVP
> **Depends On**: None
> **Last Updated**: 2026-12-03

## Overview

Pathing owns the board and the two roads. Emberwick is a 30 × 20 grid of 32 px
cells. The north and south roads enter from off-board spawn cells on the west,
run orthogonally between waypoint cells, merge at `(24,11)`, and share the final
approach to the village exit at `(28,11)`. Every enemy, ground or flying, follows
one of these lane centrelines. Towers may be placed only on open board cells, and
the game validates a placement by rejecting lane, village, blocked, and occupied
cells.

Pathing is the geometric contract for the rest of the game. Targeting reads lane
progress and world distance; combat reads positions; waves read spawn lanes; the
UI draws the board, the range indicator, and the placement cursor from the same
data.

## Player Fantasy

The player reads two roads and one gate. The board is legible at a glance: light
snow, dark indigo roads, a warm village block at the east edge. Placement is a
spatial argument about where the roads overlap and where a tower can cover the
most ground. The player should feel that a good tower cell is earned by reading
the bend, not by guessing at hidden rules.

## Detailed Rules

### 1. Board geometry

| Property | Value |
|---|---|
| Grid | 30 columns × 20 rows |
| Cell size | 32 × 32 px |
| World origin | `(0, 80)` |
| Board extent | x `0–959`, y `80–719` |
| Village block | columns 26–29, rows 9–14 (4 × 6 cells) |
| Village windows | 20 |
| Lane merge | cell `(24,11)` |
| Village gate threshold | cell `(26,11)` |
| Village exit | cell `(28,11)` |
| Blocked cells | 10 |

Columns increase to the right; rows increase downward. Cell `(c, r)` centres at:

```
world = ORIGIN + Vector2((c + 0.5) × TILE, (r + 0.5) × TILE)
      = ( (c + 0.5) × 32, 80 + (r + 0.5) × 32 )
```

### 2. Lane waypoints

The listed cells are waypoints. Straight orthogonal runs connect them. The spawn
cell at column `-1` lies outside the playable board.

| Lane | Name | Spawn side | Waypoint cell path |
|---|---|---|---|
| North | North Road | North | `(-1,3) → (0,3) → (6,3) → (6,7) → (12,7) → (12,2) → (17,2) → (17,7) → (24,7) → (24,11) → (28,11)` |
| South | South Road | South | `(-1,17) → (0,17) → (6,17) → (6,12) → (12,12) → (12,17) → (18,17) → (18,12) → (24,12) → (24,11) → (28,11)` |

Rules:

- The north route traverses 47 cells from its off-board entry.
- The south route traverses 45 cells.
- Both routes share the final four cells after the merge at `(24,11)`.
- All enemies follow the lane centreline.
- Flying is a targeting property only. A flying enemy does not take a different
  route, speed, or bounty.
- Successive enemy spawns alternate deterministically between lanes, beginning
  with the north lane. Spawn index 0 is north, index 1 is south, index 2 is
  north, and so on.

### 3. Village and windows

The village occupies columns 26–29 and rows 9–14. The gate approach and exit use
row 11. The village floor and gate are not buildable.

| Row | Cells at columns 26–29 |
|---:|---|
| 9 | `(26,9)`, `(27,9)`, `(28,9)`, `(29,9)` |
| 10 | `(26,10)`, `(27,10)`, `(28,10)`, `(29,10)` |
| 11 | `(26,11)`, `(27,11)`, `(28,11)`, `(29,11)` |
| 12 | `(26,12)`, `(27,12)`, `(28,12)`, `(29,12)` |
| 13 | `(26,13)`, `(27,13)`, `(28,13)`, `(29,13)` |
| 14 | `(26,14)`, `(27,14)`, `(28,14)`, `(29,14)` |

The 20 lit windows are drawn across this 24-cell block. The block's visual state
is the life display: each lost window darkens one pane.

### 4. Blocked cells

The ten blocked decoration/obstacle cells are:

```
(3,10) (3,11) (9,14) (15,6) (21,4)
(27,4) (2,5) (20,10) (10,1) (5,19)
```

### 5. Buildability

A tower may be placed only on a board cell that is:

- inside the 30 × 20 board;
- not a lane cell;
- not inside the village block;
- not one of the ten blocked cells;
- not already occupied by a tower.

The eight cells surrounding a valid cell are not implicitly blocked. Only the
listed lane, village, blocked, and occupied cells are invalid. An invalid
placement is refused with a visible reason; it does not spend gold.

### 6. Lane progress

Lane progress is distance in pixels from the first waypoint along the polyline,
clamped to `0 .. lane_length(lane)`. Targeting uses progress to answer "who is
farther down the road". A known, empty lane returns progress `0`.

```
progress_at(lane, pos) = clamp(nearest_distance_along_polyline(lane, pos),
                               0, lane_length(lane))
```

`lane_length` sums the straight segment lengths between consecutive waypoints.

## Formulas

| Quantity | Formula |
|---|---|
| Cell centre | `ORIGIN + ((c + 0.5) × 32, (r + 0.5) × 32)` |
| Lane length | `Σ length(waypoint[i], waypoint[i+1])` |
| Lane progress | `clamp(nearest distance from first waypoint along the polyline, 0, lane_length)` |
| Spawn lane | north when spawn index is even; south when odd |

The grid is 30 × 20 = 600 cells. The village block is 4 × 6 = 24 cells. The
blocked list is 10 cells. The north lane is documented at 47 traversed cells and
the south lane at 45.

## Edge Cases

- **Unknown lane.** `lane_cells()` returns `[]`; `lane_length()` and
  `progress_at()` return `0.0`.
- **Off-board spawn.** Column `-1` is intentional. It is the spawn origin and is
  never a buildable or walkable board cell.
- **Merged tail.** Both lanes include `(24,11)` and `(28,11)`. Progress on the
  shared tail is measured along the lane's own polyline, not a shared tracker.
- **Point off the polyline.** Progress uses the nearest point on the polyline and
  clamps to the lane bounds.
- **Flying enemy.** Uses the same lane cells and progress as a ground enemy.
- **Placement on the village.** Rejected even if the cell is not a lane cell.
- **Placement on a blocked cell.** Rejected with a visible reason.
- **Placement on an occupied cell.** Rejected; the existing tower is unchanged.
- **Out-of-bounds cell.** Rejected; no gold is spent.
- **Adjacent cell to a lane.** Valid unless it is itself a lane, village, blocked,
  or occupied cell.
- **Cell after the merge.** A tower may not be placed on the shared tail; the tail
  is lane.
- **Gate threshold.** `(26,11)` is the village edge and is not buildable.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| `MapData` (`res://src/data/map_data.gd`) | Upstream | Owns grid constants, lane waypoints, village cells, blocked cells. |
| `PathRules` (`res://src/rules/*.gd`) | Downstream | Converts cells to world positions and points to lane progress. |
| Targeting | Downstream | Reads progress and world distance. |
| Combat | Downstream | Reads enemy positions for range and splash. |
| Waves | Downstream | Reads lane IDs and spawn cells. |
| UI | Downstream | Draws the board, range indicator, and placement cursor. |

Pathing does not read combat, economy, wave, or UI state.

## Tuning Knobs

Pathing values are structural, not balance levers. Changing any of them changes
every system at once.

| Knob | Current value | Constraint |
|---|---|---|
| Columns × rows | 30 × 20 | Must contain the village block and both lane extents. |
| Tile size | 32 px | Range and projectile speeds are expressed against this scale. |
| World origin | `(0, 80)` | Leaves an 80 px band above the board for the HUD. |
| Lane waypoints | 11 per lane | Endpoints must be `(-1, <row>)` and `(28,11)`. |
| Merge cell | `(24,11)` | Both lanes must include it. |
| Village block | columns 26–29, rows 9–14 | 24 cells; 20 windows drawn across it. |
| Blocked cells | 10 listed cells | Adding one must not sever a lane. |
| Buildable area | 600 cells minus lane, village, blocked, occupied | Placement never blocks a lane. |

There is no maze building. A placement can never redirect a lane or cut a spawn
off from the exit.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| PA-01 | The board renders 30 columns × 20 rows at 32 px with origin `(0, 80)`. | Inspect cell centres at `(0,0)` and `(29,19)`; compare to the formula. |
| PA-02 | Both lane polylines match the waypoint tables and merge at `(24,11)`. | Trace both lanes visually and by cell list. |
| PA-03 | The north lane reports 47 traversed cells and the south lane 45. | Count the lane cell arrays against the documented runs. |
| PA-04 | The village block is columns 26–29, rows 9–14; the exit is `(28,11)`; 20 window marks render. | Inspect the block and count marks. |
| PA-05 | Exactly the ten listed blocked cells reject placement. | Attempt placement on each; assert refusal. |
| PA-06 | A lane cell, village cell, blocked cell, occupied cell, and out-of-bounds cell each reject placement with a visible reason and no gold loss. | One case each; compare gold before and after. |
| PA-07 | A valid open cell accepts a tower and spends its build cost once. | Place on a known open cell; assert gold delta. |
| PA-08 | Successive spawns alternate north, south, north, beginning with north. | Record the first six spawn lanes. |
| PA-09 | A flying enemy follows the same lane cells and progress as a ground enemy. | Compare a Banshee and a Barghest on the same lane. |
| PA-10 | `progress_at` clamps to `0 .. lane_length` and returns `0` for an unknown lane. | Unit test boundary and unknown-lane cases. |
| PA-11 | No placement can sever a lane or make the exit unreachable. | Attempt placements on every buildable cell adjacent to a lane; confirm every lane path remains intact. |
| PA-12 | Cell `(c, r)` centres at `((c + 0.5) × 32, 80 + (r + 0.5) × 32)`. | Compare `(0,0)`, `(15,10)`, and `(29,19)` to the formula. |

## Assumptions

- The documented "47 cells" and "45 cells" are the authoritative lane lengths;
  they are traversal counts, not Euclidean pixel lengths.
- The 4 × 6 village block contains 24 cells while the window count is 20. The
  extra cells are village floor, not extra lives.
