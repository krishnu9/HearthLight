# Story 001: Top bar and status copy

> **Epic**: UI / UX
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/hud.md`
> **Requirement**: TR-UI-01, TR-UXH-01, TR-UXH-02, TR-UXH-11
> **ADR**: ADR-0002 (Proposed), ADR-0003 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want gold, windows, wave, clock, speed and pause in one permanent rail,
so that I can read the run without hunting the screen.

## Acceptance Criteria

- [ ] At 1280x720 the top bar occupies x 8..952, y 8..72 and does not overlap the 960x640 board.
- [ ] Copy matches `Gold {gold}`, `Windows lit {lit} / 20`, `Wave {n} / 20`.
- [ ] The prep clock reads `Next wave in {seconds}s`; during a wave it reads `Wave {n} in progress`.
- [ ] Speed buttons read `1x`, `2x`, `3x` and expose pressed state.
- [ ] Pause reads `Pause` / `Resume` and is paired with text.
- [ ] Gold does not clip at four digits.
- [ ] 1920x1080 and 2560x1440 render without letterbox bars or clipping.
- [ ] A 4:3 window letterboxes without clipping; the physical target-size caveat is recorded.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-01 | Top bar shows gold, windows + 20 marks, wave, clock/state, speed, pause |
| TR-UXH-01 | Top bar/rail zones do not overlap the board |
| TR-UXH-02 | Exact gold/windows/wave/clock copy |
| TR-UXH-11 | 1080p/1440p no letterbox; 4:3 letterboxes without clipping; ⚠️ no responsive branch |

## Control Manifest Rules

- Required: UI reads a snapshot; `play.gd` remains authoritative.
- Forbidden: never poll for state beyond the existing 0.08 s refresh.
- Layer rule: palette tokens come from `HLUITheme`/`ThemeData`.

## Allowed Paths

- `godot/scenes/hud.gd`
- `godot/ui/ui_theme.gd`
- `godot/scenes/play.gd` (state hand-off only)

## Verification

```bash
godot --headless --path godot --quit
```

Manual: run `godot --path godot` at 1280x720, 1920x1080 and 1024x768; inspect the top
bar for overlap, clipping and copy.

## Evidence

Top bar copy and zones are implemented in `godot/scenes/hud.gd`. The window marks are
covered by `story-002-top-bar-and-window-marks-sizing.md`.

## Dependencies

- Depends on: None
- Unlocks: `story-005-wave-controls-and-preview.md`
