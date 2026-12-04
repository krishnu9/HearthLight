# Story 004: Preparation and early call

> **Epic**: Core Loop & Waves
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/economy.md`, `design/ux/waves.md`
> **Requirement**: TR-GC-09, TR-EC-07, TR-EC-08, TR-UXW-01, TR-UXW-02, TR-UXW-03, TR-UXW-04
> **ADR**: ADR-0001 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want a 20-second preparation window with a clear start or early call,
so that I can spend gold and convert skipped time into a small bonus.

## Acceptance Criteria

- [ ] Preparation lasts 20 game-seconds and auto-starts the wave at zero.
- [ ] `Start wave` begins immediately and grants no bonus.
- [ ] `Call early` grants `min(floor(skipped_game_seconds * 2), 60)`.
- [ ] At 0.4 s skipped the bonus is 0; at 0.6 s it is 1; at 1.4 s it is 2.
- [ ] At 30+ skipped seconds the bonus clamps at 60.
- [ ] `Call early +{bonus}g` follows the remaining clock and both wave buttons are enabled only during preparation.
- [ ] Starting normally at zero skipped time pays nothing.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-09 | 20 game-second prep auto-starts at zero |
| TR-EC-07 | Early call `min(floor(seconds * 2), 60)` |
| TR-EC-08 | Normal start at zero skipped pays nothing |
| TR-UXW-01 | Prep copy and both buttons enabled |
| TR-UXW-02 | Start begins immediately with no bonus |
| TR-UXW-03 | Early call grants and toasts the bonus |
| TR-UXW-04 | Clock zero auto-starts with no bonus |

## Control Manifest Rules

- Required: early call is a pure `EconomyRules` calculation; `play.gd` applies it.
- Forbidden: never use wall-clock seconds under a speed multiplier.
- Guardrail: HUD refresh stays at 0.08 s or better; no per-frame economy writes.

## Allowed Paths

- `godot/scenes/play.gd`
- `godot/src/rules/economy.gd`
- `godot/scenes/hud.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: call at 0.4 s, 0.6 s, 1 s, 10 s, 30 s and 40 s skipped at 1x and 3x; compare
gold deltas to the formula.

## Evidence

`test_economy` covers the early-call/clamp cases and passes (347 assertions,
0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-003-spawn-scheduler.md`, `production/epics/economy/story-003-early-call.md`
- Unlocks: `story-005-speed-and-pause.md`
