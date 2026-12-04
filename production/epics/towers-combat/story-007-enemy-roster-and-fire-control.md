# Story 007: Enemy roster and fire control

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/combat.md`, `design/gdd/targeting.md`
> **Requirement**: TR-CB-04, TR-CB-09, TR-CB-10, TR-CB-11, TR-CB-12, TR-TG-09, TR-TG-11, TR-EC-10
> **ADR**: ADR-0002 (Proposed), ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want six distinct enemies and towers that fire only at valid targets,
so that the preview's threat mix is exactly what arrives.

## Acceptance Criteria

- [ ] Six records match HP, speed, armour, bounty, flying, window cost, first wave and collision radius.
- [ ] A tower fires only with a valid target in range and does not fire when none exists.
- [ ] Target choice is re-evaluated each shot; no permanent lock.
- [ ] A projectile already fired continues to impact; it does not retarget.
- [ ] A kill pays bounty once; a leak pays nothing and removes its window cost.
- [ ] A normal leak removes 1 window; a boss leak removes 5.
- [ ] Zero windows ends the run immediately, even mid-wave.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-CB-04 | Six enemy records match |
| TR-CB-09 | Fire only with a valid target |
| TR-CB-10 | Leak costs and no bounty |
| TR-CB-11 | One bounty per kill |
| TR-CB-12 | Immediate defeat at zero |
| TR-TG-09 | Re-evaluate each shot |
| TR-TG-11 | In-flight shot keeps its target |
| TR-EC-10 | Sell does not retarget an in-flight projectile |

## Control Manifest Rules

- Required: enemy stats come from `EnemyData`; `play.gd` owns kill/leak resolution.
- Forbidden: never duplicate bounty or window cost in a scene.
- Layer rule: data is static and read-only.

## Allowed Paths

- `godot/src/data/enemies.gd`
- `godot/scenes/{tower,enemy,projectile,play}.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: empty a tower's range and inspect shot count; kill and leak one of each enemy.

## Evidence

`EnemyData` implements the six records; combat tests pass (347 assertions, 0 failed
on 2026-12-03).

## Dependencies

- Depends on: `story-005-splash-and-slow.md`
- Unlocks: `production/epics/core-loop/story-007-leaks-defeat-victory.md`
