# Story 005: Wave controls and next-wave preview

> **Epic**: UI / UX
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/waves.md`
> **Requirement**: TR-UI-06, TR-UXW-01, TR-UXW-02, TR-UXW-03, TR-UXW-04, TR-UXW-05, TR-UXW-06, TR-UXW-07, TR-UXW-08, TR-UXW-10, TR-UXH-04, TR-GC-12, TR-WV-03
> **ADR**: ADR-0006 (Proposed), ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want the next threat and the time left in one place, so that I can
decide whether to wait, start, or call early.

## Acceptance Criteria

- [ ] Prep shows `Next wave in 20s` and `Call early +40g`; both wave buttons are enabled.
- [ ] `Start wave` begins immediately with no bonus.
- [ ] `Call early` grants the formula bonus and toasts `Called early: +{bonus}g.`
- [ ] The bonus label follows the remaining prep clock and clamps at 60.
- [ ] The clock reaching zero auto-starts with no bonus.
- [ ] During a wave the clock reads `Wave {n} in progress` and Start/Call are disabled.
- [ ] The preview shows the upcoming wave in prep and the following wave during a wave; after wave 20 it reads `Next: -`.
- [ ] Wave 7 shows the flying glyph; wave 20 shows the boss diamond, `Boss this wave` and the new-enemy callout.
- [ ] Start/Call are at least 44 px tall and their text meets 4.5:1.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-06 | Preview follows waves 1, 10, 19, 20 |
| TR-UXW-01 | Prep copy and both buttons enabled |
| TR-UXW-02 | Start no bonus |
| TR-UXW-03 | Early call bonus and toast |
| TR-UXW-04 | Auto-start at zero |
| TR-UXW-05 | Wave state copy, buttons disabled |
| TR-UXW-06 | Preview source and `Next: -` |
| TR-UXW-07 | Flying/boss markers and callout |
| TR-UXW-08 | Story banner only at 1/10/20 |
| TR-UXW-10 | 44 px and 4.5:1 |
| TR-UXH-04 | Start/Call enabled only in prep; bonus label follows clock, clamped to 60 |
| TR-GC-12 | Preview n+1, empty after 20 |
| TR-WV-03 | Preview wave n+1 |

## Control Manifest Rules

- Required: preview reads `WaveData`/`WaveRules`; no duplicated wave table.
- Forbidden: never mutate the wave during preview rendering.
- Layer rule: preview is a snapshot, not a simulation step.

## Allowed Paths

- `godot/scenes/{hud,play}.gd`
- `godot/src/data/waves.gd`
- `godot/src/rules/waves.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: inspect waves 1, 7, 10, 19 and 20; start normally, call early, and let the
clock expire.

## Evidence

Wave controls, preview and markers are implemented in `hud.gd`/`play.gd`. The frame-
delta speed caveat is tracked in `core-loop/story-005`.

## Dependencies

- Depends on: `production/epics/core-loop/story-002-wave-data.md`
- Unlocks: `story-006-pause-settings-and-focus.md`
