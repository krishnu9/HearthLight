# Story 007: Leaks, defeat and victory

> **Epic**: Core Loop & Waves
> **Status**: Implemented
> **Layer**: Core
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/game-concept.md`, `design/gdd/combat.md`
> **Requirement**: TR-GC-04, TR-GC-05, TR-GC-06, TR-GC-07, TR-CB-10, TR-CB-11, TR-CB-12, TR-WV-10
> **ADR**: ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want each leak to darken a window and the run to end cleanly, so that
the night's stakes are immediate and unambiguous.

## Acceptance Criteria

- [ ] A normal leak removes exactly 1 window and pays no bounty.
- [ ] A Horned Hunter leak removes exactly 5 windows and clamps the total at zero.
- [ ] A kill pays its bounty exactly once.
- [ ] Zero windows ends the run immediately in defeat, even mid-wave.
- [ ] Clearing wave 20 with at least one lit window ends in victory.
- [ ] A wave ends only when every enemy is killed or leaked.
- [ ] Defeat takes precedence over a wave-clear bonus when the last window is lost.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-04 | Normal leak 1, boss leak 5 |
| TR-GC-05 | Zero windows defeats immediately |
| TR-GC-06 | Victory copy with at least one window |
| TR-GC-07 | Defeat copy on zero windows |
| TR-CB-10 | Leak costs and no bounty |
| TR-CB-11 | One bounty per kill |
| TR-CB-12 | Immediate defeat at zero |
| TR-WV-10 | Wave ends when all enemies resolved |

## Control Manifest Rules

- Required: leak cost comes from `EnemyData`; bounty comes from enemy data, not scenes.
- Forbidden: never continue spawning or paying bounty after defeat.
- Layer rule: `play.gd` owns leak resolution and the ending trigger.

## Allowed Paths

- `godot/scenes/play.gd`
- `godot/src/data/enemies.gd`
- `godot/src/autoload/game_state.gd`
- `godot/scenes/ending.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: force one normal leak and one boss leak; leak the last window with enemies
remaining; clear wave 20 with one window.

## Evidence

Leak/defeat/victory flow is implemented in `play.gd`; combat tests cover window cost
and bounty data. AC-11 and AC-17 manual evidence not yet captured.

## Dependencies

- Depends on: `story-003-spawn-scheduler.md`, `production/epics/towers-combat/story-007-enemy-roster-and-fire-control.md`
- Unlocks: `production/epics/ui-ux/story-007-endings.md`
