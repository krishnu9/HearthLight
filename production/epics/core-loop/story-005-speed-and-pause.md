# Story 005: Speed multipliers and pause

> **Epic**: Core Loop & Waves
> **Status**: In Progress
> **Layer**: Core
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: Space-pause ambiguity (UXW-09)
> **GDD**: `design/gdd/game-concept.md`, `design/ux/hud.md`
> **Requirement**: TR-GC-10, TR-GC-11, TR-WV-11, TR-UI-08, TR-UXW-09
> **ADR**: ADR-0001 (Proposed), ADR-0003 (Proposed), ADR-0004 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want 1x/2x/3x and pause to change only how fast the night plays, so
that balance values and combat outcomes stay identical at every speed.

## Acceptance Criteria

- [ ] `F` cycles 1x -> 2x -> 3x -> 1x and the pressed speed button updates.
- [ ] 2x and 3x shorten wall-clock time without changing damage, fire rate, spawn spacing or the prep budget.
- [ ] Pause freezes preparation, spawning, movement, combat and projectiles.
- [ ] The HUD stays responsive while paused; `Escape` and `P` toggle pause when no modal is open.
- [ ] Pause shows `Paused`, `Resume`, `Settings`, `Menu` and freezes the game clock.
- [ ] Space never toggles pause during a wave; it calls early in preparation or activates a focused control.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-10 | 2x/3x shorten wall-clock only |
| TR-GC-11 | Pause freezes all simulation; HUD responsive |
| TR-WV-11 | Speed changes wall-clock spawn time only |
| TR-UI-08 | Pause copy and frozen clock |
| TR-UXW-09 | Space/F/Tab keyboard contract |

## Control Manifest Rules

- Required: game-time values scale by `HLApp.speed()`; pause gates the gameplay branch only.
- Forbidden: never stop HUD processing while paused.
- Layer rule: `GameState` owns speed and pause; `play.gd` reads them.

## Allowed Paths

- `godot/scenes/play.gd`
- `godot/src/autoload/game_state.gd`
- `godot/scenes/hud.gd`
- `godot/scenes/app_bridge.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --fixed-fps 60 --quit-after 300
```

Manual: pause mid-wave and inspect enemy/ projectile positions for 3 s; compare wave
duration and tower output at 1x and 3x.

## Evidence

Speed and pause are implemented; `play.gd` applies `delta * HLApp.speed()` and gates
the gameplay branch. TR-GC-10/WV-11 remain `partial` in the registry because the
simulation is frame-delta driven with no fixed-tick decision (architecture OQ-01).

## Out of Scope

- Fixed-tick accumulator decision: tracked by architecture OQ-01, not this story.
(No other story owns it; it is recorded as a residual risk.)

## Dependencies

- Depends on: `story-004-preparation-and-early-call.md`
- Unlocks: `production/epics/integration-verification/story-003-keyboard-only-path.md`
