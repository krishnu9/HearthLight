# Story 003: Five targeting modes and tie-break

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/targeting.md`
> **Requirement**: TR-TG-01, TR-TG-02, TR-TG-03, TR-TG-04, TR-TG-05, TR-TG-06, TR-TG-07, TR-TG-09, TR-TG-10, TR-TG-11, TR-TG-12
> **ADR**: ADR-0001 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want five clear target modes with a deterministic tie-break, so that
switching from First to Last or Strongest has the effect I expect.

## Acceptance Criteria

- [ ] A newly built tower starts in First mode.
- [ ] First picks greatest progress; Last picks least; Closest picks smallest distance.
- [ ] Strongest picks greatest HP; Weakest picks least HP.
- [ ] Equal primary scores break toward greater progress, then smaller entity ID.
- [ ] A ground-only tower removes flying candidates before selection and returns `{}` for a flying-only set.
- [ ] The picker does not mutate its candidate array.
- [ ] Target choice is re-evaluated on each shot; a mode change affects the next shot, not a projectile in flight.
- [ ] The selected mode is displayed by name.
- [ ] `T` cycles First -> Last -> Closest -> Strongest -> Weakest.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-TG-01 | New tower starts First |
| TR-TG-02, TR-TG-03, TR-TG-04, TR-TG-05 | Five primary comparisons |
| TR-TG-06 | Tie-break progress then smaller ID |
| TR-TG-07 | Ground-only filters flying |
| TR-TG-09 | No permanent lock |
| TR-TG-10 | Mode displayed by name |
| TR-TG-11 | Mode change affects next shot |
| TR-TG-12 | Picker does not mutate input |

## Control Manifest Rules

- Required: targeting modes are `TargetingRules.Mode` integers; presentation passes the integer.
- Forbidden: never re-implement the targeting tie-break in a scene.
- Layer rule: targeting is a pure selection function.

## Allowed Paths

- `godot/src/rules/targeting.gd`
- `godot/scenes/tower.gd`
- `godot/scenes/play.gd`
- `godot/scenes/hud.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: place two enemies at known progress and distance; cycle all five modes and
read `Target: {mode}`.

## Evidence

`test_targeting_all_modes`, `test_targeting_tie_breaks` and
`test_targeting_air_filter` pass (347 assertions, 0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-002-placement-validation.md`
- Unlocks: `story-004-damage-armour-and-chain.md`, `production/epics/ui-ux/story-004-tower-panel.md`
