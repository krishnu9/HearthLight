# Story 003: Spawn scheduler and lane alternation

> **Epic**: Core Loop & Waves
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/waves.md`, `design/gdd/pathing.md`
> **Requirement**: TR-WV-04, TR-WV-05, TR-WV-10, TR-WV-11, TR-PA-08, TR-PA-09
> **ADR**: ADR-0001 (Proposed), ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want both roads active and each new group to follow immediately, so
that the wave composition and pressure arrive exactly as previewed.

## Acceptance Criteria

- [ ] A new group starts immediately after the previous group's final spawn; there is no hidden gap.
- [ ] Spawns alternate north, south, north across group boundaries, beginning north each wave.
- [ ] A wave ends only when every enemy is killed or leaked.
- [ ] 2x and 3x shorten wall-clock spawn time without changing game-time spacing.
- [ ] Flying enemies follow the same lane cells and progress as ground enemies.
- [ ] The boss group starts after the previous group's last spawn and has zero internal span.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-WV-04 | New group starts after the previous group's final spawn |
| TR-WV-05 | Lane alternation across group boundaries |
| TR-WV-10 | Wave ends only when every enemy is killed or leaked |
| TR-WV-11 | Speed changes wall-clock only |
| TR-PA-08 | North-first deterministic alternation |
| TR-PA-09 | Flying keeps lane geometry |

## Control Manifest Rules

- Required: game-time values scale by `HLApp.speed()`; wall-clock is never used for game timing.
- Forbidden: never run the simulation with a hard-coded wave cap when `WaveRules` owns the total.
- Layer rule: `play.gd` owns the spawn schedule; it must not own HUD layout.

## Allowed Paths

- `godot/scenes/play.gd`
- `godot/src/data/waves.gd`
- `godot/src/rules/waves.gd`
- `godot/scenes/enemy.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --fixed-fps 60 --quit-after 300
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: record the first six spawn lanes in a multi-group wave at 1x and compare to
`design/gdd/waves.md` WV-05.

## Evidence

Scheduler and lane assignment are implemented in `godot/scenes/play.gd`; the wave
metadata tests pass. The frame-delta caveat for TR-WV-11 remains open.

## Dependencies

- Depends on: `story-002-wave-data.md`
- Unlocks: `story-005-speed-and-pause.md`, `story-007-leaks-defeat-victory.md`
