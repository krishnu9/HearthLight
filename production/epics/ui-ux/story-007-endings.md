# Story 007: Victory and defeat overlay

> **Epic**: UI / UX
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/endings.md`
> **Requirement**: TR-UI-10, TR-UXE-01, TR-UXE-02, TR-UXE-03, TR-UXE-04, TR-UXE-05, TR-UXE-06, TR-UXE-07, TR-UXE-08, TR-UXE-09, TR-UXE-10
> **ADR**: ADR-0001 (Proposed), ADR-0003 (Proposed), ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want the ending to state the outcome and offer only Restart or Menu, so
that the night closes cleanly and the next run is one action away.

## Acceptance Criteria

- [ ] Victory shows `Victory`, `Dawn breaks over Emberwick. Every window still burns.` and `Wave 20 / 20 · {windows} windows lit`.
- [ ] Defeat shows `Defeat`, `The last window goes dark. The Wild Hunt takes the village.` and `Wave {n} / 20 · 0 windows lit`.
- [ ] Both endings show exactly `Restart` and `Menu`; no other control is focusable.
- [ ] `Restart` is focused on open; Tab moves to `Menu` and back; Enter/Space activates.
- [ ] `Escape` and clicking the dim area do nothing.
- [ ] `Restart` starts a fresh run at wave 1 prep with 220 gold and 20 windows.
- [ ] `Menu` returns to the menu and clears run state.
- [ ] The best record updates before the overlay appears.
- [ ] The 660x410 panel is centred, readable and unclipped at 1280x720.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-10 | Exact copy, only Restart/Menu, Escape ignored |
| TR-UXE-01 | Victory title/body/result |
| TR-UXE-02 | Defeat title/body/result |
| TR-UXE-03 | Exactly two buttons, no other focus |
| TR-UXE-04 | Restart focus, Tab cycle, Enter/Space |
| TR-UXE-05 | Escape and dim click do nothing |
| TR-UXE-06 | Restart fresh run |
| TR-UXE-07 | Menu clears run state |
| TR-UXE-08 | Best record update |
| TR-UXE-09 | 660x410 centred/unclipped |
| TR-UXE-10 | 4.5:1 and 44 px buttons |

## Control Manifest Rules

- Required: the ending is terminal; hide the HUD before showing it.
- Forbidden: never allow Escape to dismiss victory or defeat.
- Layer rule: ending owns display only; `play.gd` owns the trigger.

## Allowed Paths

- `godot/scenes/{ending,play,menu}.gd`
- `godot/scenes/{victory,defeat}.tscn`
- `godot/ui/ui_theme.gd`
- `godot/scenes/save_service.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: complete a run and lose a run; compare copy, focus, Escape and dim click.

## Evidence

Ending copy, focus and exits are implemented in `ending.gd`/`play.gd`. Compact
TR-UXE-11 is cut (`story-011-compact-layout-cut.md`).

## Dependencies

- Depends on: `production/epics/core-loop/story-007-leaks-defeat-victory.md`
- Unlocks: `production/epics/integration-verification/story-001-victory-run.md`
