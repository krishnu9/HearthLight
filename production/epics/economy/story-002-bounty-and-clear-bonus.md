# Story 002: Kill bounty and clear bonus

> **Epic**: Economy
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/economy.md`, `design/gdd/combat.md`
> **Requirement**: TR-EC-04, TR-EC-05, TR-CB-11
> **ADR**: ADR-0001 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want bounty on kills and a clear bonus after a survived wave, so that
holding the gate funds the next defence.

## Acceptance Criteria

- [ ] A killed enemy pays its bounty exactly once.
- [ ] A leaked enemy pays zero.
- [ ] Clear bonuses match the 20-wave table.
- [ ] The clear bonus is paid only while the run is still active.
- [ ] Defeat takes precedence when the last window is lost.
- [ ] The Horned Hunter pays 100 once on kill.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-EC-04 | Kill bounty once; leak zero |
| TR-EC-05 | Clear bonuses match table, active run only |
| TR-CB-11 | One bounty per kill |

## Control Manifest Rules

- Required: clear bonus comes from `WaveData`/`EconomyRules`.
- Forbidden: never hard-code a clear bonus in `play.gd`.
- Layer rule: kill/leak events originate in `play.gd`; values come from data.

## Allowed Paths

- `godot/scenes/play.gd`
- `godot/src/rules/economy.gd`
- `godot/src/data/{waves,enemies}.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: clear each wave and compare the gold delta; force a last-window loss before
the clear bonus.

## Evidence

`test_economy` covers bounty and clear-bonus lookup; the runner passes (347
assertions, 0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-001-starting-gold-and-single-owner.md`
- Unlocks: `story-003-early-call.md`
