# Story 001: Starting gold and a single owner

> **Epic**: Economy
> **Status**: In Progress
> **Layer**: Core
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/economy.md`, `design/gdd/game-concept.md`
> **Requirement**: TR-EC-01, TR-EC-09, TR-GC-03
> **ADR**: ADR-0003 (Proposed), ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want every run to start at 220 gold and never go negative, so that the
opening defence is consistent and affordability is trustworthy.

## Acceptance Criteria

- [ ] Every run starts with 220 gold and 20 windows.
- [ ] Gold cannot go below zero; an unaffordable purchase is refused before clamping.
- [ ] Starting gold has exactly one authoritative owner; presentation reads it.
- [ ] `HLApp` fallbacks do not silently replace a missing `GameState`.
- [ ] A new run resets gold to 220 without touching the best-run record.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-EC-01 | Run starts with 220 gold |
| TR-EC-09 | Gold never negative |
| TR-GC-03 | Starts with 20 windows and 220 gold; ⚠️ duplicated constants |

## Control Manifest Rules

- Required: starting gold, window total and wave count have one owner.
- Forbidden: never duplicate a gameplay constant across `GameState`, `EconomyRules` and `HLApp`.
- Layer rule: `GameState` owns run-scoped values.

## Allowed Paths

- `godot/src/autoload/game_state.gd`
- `godot/src/rules/economy.gd`
- `godot/scenes/app_bridge.gd`
- `godot/scenes/play.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: start two runs and inspect the HUD at wave 1; attempt repeated unaffordable
purchases.

## Evidence

220 gold is implemented in `GameState` and mirrored in `EconomyRules`; the registry
records TR-GC-03 as `partial` because the value is duplicated and `HLApp` supplies a
silent fallback.

## Residual Risk

M-3 (duplicated constants) remains open: a tuning change can drift between modules.

## Dependencies

- Depends on: None
- Unlocks: `story-002-bounty-and-clear-bonus.md`, `story-005-affordability-and-run-reset.md`
