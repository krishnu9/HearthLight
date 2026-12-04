# Story 003: Early call

> **Epic**: Economy
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/economy.md`, `design/ux/waves.md`
> **Requirement**: TR-EC-07, TR-EC-08, TR-UXW-03
> **ADR**: ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want to convert skipped preparation time into gold, so that confident
play is rewarded without changing the wave.

## Acceptance Criteria

- [ ] Bonus is `min(floor(skipped_game_seconds * 2), 60)`.
- [ ] The bonus uses game-time seconds, not wall-clock under a speed multiplier.
- [ ] 0.4 s skipped pays 0; 0.6 s pays 1; 1.4 s pays 2.
- [ ] 30 s or more skipped clamps at 60.
- [ ] Starting normally at zero skipped time pays nothing.
- [ ] Early call does not change the upcoming wave's composition.
- [ ] The toast reads `Called early: +{bonus}g.`

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-EC-07 | `min(floor(seconds * 2), 60)` at whole and sub-second values |
| TR-EC-08 | Normal start at zero skipped pays nothing |
| TR-UXW-03 | Early call grants and toasts the bonus |

## Control Manifest Rules

- Required: early call is a pure `EconomyRules` function.
- Forbidden: never use render delta in the bonus formula.
- Layer rule: `play.gd` applies the result through `HLApp.gain`.

## Allowed Paths

- `godot/src/rules/economy.gd`
- `godot/scenes/play.gd`
- `godot/scenes/hud.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: call at 0.4, 0.6, 1, 10, 30 and 40 s skipped at 1x and 3x.

## Evidence

`test_economy` covers the sub-second, clamp and zero cases; the runner passes (347
assertions, 0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-002-bounty-and-clear-bonus.md`
- Unlocks: `production/epics/core-loop/story-004-preparation-and-early-call.md`
