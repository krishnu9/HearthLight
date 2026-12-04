# Story 002: Placement validation

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/pathing.md`, `design/ux/build.md`
> **Requirement**: TR-PA-05, TR-PA-06, TR-PA-07, TR-PA-11, TR-UXB-06
> **ADR**: ADR-0001 (Proposed), ADR-0003 (Proposed), ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want invalid cells refused with a reason and no gold loss, so that a
misclick never costs me the night.

## Acceptance Criteria

- [ ] Only open board cells accept a tower: not lane, village, blocked, occupied or out of bounds.
- [ ] Exactly the ten listed blocked cells reject placement.
- [ ] Each invalid case shows a visible refusal and spends no gold.
- [ ] A valid placement spends the build cost once and selects the new tower.
- [ ] No placement can sever a lane or make the exit unreachable.
- [ ] The eight cells around a valid cell are not implicitly blocked.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-PA-05 | Ten blocked cells reject placement |
| TR-PA-06 | Lane/village/blocked/occupied/out-of-bounds refusal with reason, no gold |
| TR-PA-07 | Valid open cell accepts and spends once |
| TR-PA-11 | No placement severs a lane |
| TR-UXB-06 | Exact refusal copy, no gold |

## Control Manifest Rules

- Required: `play.gd` validates and dispatches; `MapData` owns cell sets.
- Forbidden: never pass a `Node` into a rules function.
- Layer rule: placement refusal is presentation-facing but gold is authoritative in `GameState`.

## Allowed Paths

- `godot/scenes/play.gd`
- `godot/src/data/map_data.gd`
- `godot/src/autoload/game_state.gd`
- `godot/scenes/tower.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: attempt placement on each blocked cell, a lane cell, a village cell, an
occupied cell and an out-of-bounds cell; compare gold before and after.

## Evidence

Placement validation is implemented in `play.gd`; path tests cover blocked cells and
lane geometry.

## Dependencies

- Depends on: `production/epics/core-loop/story-001-board-and-lanes.md`
- Unlocks: `story-003-targeting-modes.md`
