# Story 002: 20-wave data and previews

> **Epic**: Core Loop & Waves
> **Status**: Implemented
> **Layer**: Core
> **Type**: Config/Data
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/waves.md`
> **Requirement**: TR-WV-01, TR-WV-02, TR-WV-06, TR-WV-08, TR-WV-09, TR-WV-12
> **ADR**: ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a designer, I want all 20 waves to be exact data, so that counts, spacing, clear
bonuses and previews cannot drift from the normative table.

## Acceptance Criteria

- [ ] All 20 waves match ordered groups, counts, spacings, totals, spawn spans, clear bonuses and preview tags.
- [ ] Wave 20 contains 8 Barghest, 8 Night Rider, 8 Barrow Knight and 1 Horned Hunter.
- [ ] Wave 13 spawns 54 enemies and remains the designed rush.
- [ ] Every spawn span equals `sum((count - 1) * spacing)` at one-decimal precision; wave 18 is `20.16 -> 20.2`.
- [ ] The 20 waves contain 314 enemies in total.
- [ ] Base HP does not change across waves for the same enemy.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-WV-01 | All 20 wave rows match groups, counts, spacings, totals, spans, bonuses, tags |
| TR-WV-02 | Wave 20 composition |
| TR-WV-06 | Spawn spans equal the formula |
| TR-WV-08 | Wave 13 is the 54-enemy rush |
| TR-WV-09 | Base HP fixed across waves |
| TR-WV-12 | 314 enemies total |

## Control Manifest Rules

- Required: wave totals and clear bonuses come from `WaveData`/`WaveRules`, never literals.
- Forbidden: never mutate a data record or return a shared mutable array.
- Layer rule: data modules are static and return fresh arrays.

## Allowed Paths

- `godot/src/data/waves.gd`
- `godot/src/data/enemies.gd`
- `godot/src/rules/waves.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Data audit: compare `WaveData.all()` against `production/godot-v0.1.0-scope.md`
section 5.3 and `design/gdd/waves.md` section 2.

## Evidence

`test_waves_metadata` passes in the headless runner (16 tests, 347 assertions,
0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-001-board-and-lanes.md`
- Unlocks: `story-003-spawn-scheduler.md`, `production/epics/ui-ux/story-005-wave-controls-and-preview.md`
