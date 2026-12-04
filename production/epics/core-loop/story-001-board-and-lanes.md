# Story 001: Board and lane geometry

> **Epic**: Core Loop & Waves
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/pathing.md`
> **Requirement**: TR-PA-01, TR-PA-02, TR-PA-03, TR-PA-12
> **ADR**: ADR-0002 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want a 30 x 20 Emberwick board with two readable roads merging at the
gate, so that I can judge tower coverage by looking at the lanes.

## Acceptance Criteria

- [ ] The board renders 30 columns x 20 rows at 32 px from world origin `(0, 80)`.
- [ ] Cell `(c, r)` centres at `((c + 0.5) * 32, 80 + (r + 0.5) * 32)`.
- [ ] The north waypoint polyline ends `(-1,3) -> ... -> (24,11) -> (28,11)`.
- [ ] The south waypoint polyline ends `(-1,17) -> ... -> (24,11) -> (28,11)`.
- [ ] The north lane traverses 47 cells; the south lane traverses 45.
- [ ] Both lanes share the final four cells after the merge at `(24,11)`.
- [ ] `lane_length()` and `progress_at()` clamp to `0..lane_length` and return 0 for an unknown lane.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-PA-01 | 30 x 20 cells at 32 px from `(0,80)` |
| TR-PA-02 | Both polylines match the waypoint tables and merge at `(24,11)` |
| TR-PA-03 | North 47 cells, south 45 |
| TR-PA-12 | Cell centre formula |

## Control Manifest Rules

- Required: design data lives in `godot/src/data/*.gd`; `MapData` is the single source for map values.
- Forbidden: never load `.tres`/`Resource` data for the map.
- Layer rule: rules are pure `RefCounted`; presentation draws from data.

## Allowed Paths

- `godot/src/data/map_data.gd`
- `godot/src/rules/path.gd`
- `godot/scenes/play.gd` (board draw only)
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
godot --headless --path godot --quit
```

Manual: run `godot --path godot`, start a run, and compare the board against
`design/gdd/pathing.md` section 2.

## Evidence

`godot/tests/test_runner.gd` passes `test_path_cell_to_world`, `test_path_lane_lengths`
and `test_path_progress` (347 assertions total, 0 failed on 2026-12-03).

## Dependencies

- Depends on: None
- Unlocks: `story-003-spawn-scheduler.md`, `production/epics/towers-combat/story-002-placement-validation.md`
