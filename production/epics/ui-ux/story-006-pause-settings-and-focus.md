# Story 006: Pause, settings and focus return

> **Epic**: UI / UX
> **Status**: In Progress
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/{hud,settings}.md`
> **Requirement**: TR-UI-08, TR-UI-12, TR-UXH-07, TR-UXH-08, TR-UXS-01, TR-UXS-02, TR-UXS-03, TR-UXS-04, TR-UXS-07, TR-UXS-09
> **ADR**: ADR-0003 (Proposed), ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want pause and settings to take focus cleanly and return it on close,
so that I never get stuck or lose my place.

## Acceptance Criteria

- [ ] Pause hides the main HUD, shows `Paused`, `Resume`, `Settings`, `Menu`, and focuses `Resume`.
- [ ] Closing pause restores focus to the top-bar `Pause` button.
- [ ] Settings from pause keeps the run paused; `Back`/`Escape` returns to the pause `Settings` button.
- [ ] Settings from the menu hides the menu content and returns focus to the menu `Settings` button.
- [ ] Settings opens with the volume slider focused; Tab order is volume -> Mute -> Reduced motion -> Colourblind -> Back.
- [ ] Every control is at least 44 px tall and all text pairs meet 4.5:1.
- [ ] Escape pops the top modal; it never dismisses an ending.
- [ ] Background controls are not focusable while a modal is open.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-08 | Pause copy and frozen clock |
| TR-UI-12 | Dialog focus, trap and return; ⚠️ trap relies on hiding |
| TR-UXH-07 | Pause hides HUD, focuses Resume, restores Pause |
| TR-UXH-08 | Settings from pause hides pause content, Back returns |
| TR-UXS-01 | Menu settings panel, slider focus, Back returns |
| TR-UXS-02 | Pause settings keeps run paused |
| TR-UXS-03 | Volume range/step/immediate apply |
| TR-UXS-04 | Mute preserves volume, silences master |
| TR-UXS-07 | Tab order, visible focus, 44 px |
| TR-UXS-09 | 4.5:1 at 1280x720 |

## Control Manifest Rules

- Required: hide the surface below or trap Tab explicitly.
- Forbidden: never leave background controls focusable under a modal.
- Layer rule: settings write only version-1 fields.

## Allowed Paths

- `godot/scenes/{hud,menu}.gd`
- `godot/ui/settings_panel.gd`
- `godot/ui/ui_theme.gd`
- `godot/src/autoload/audio_bus.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: open/close pause and settings from both origins; Tab through twice and check
focus return.

## Evidence

Pause/settings and focus return are implemented. TR-UI-12 remains `partial`: the Tab
trap relies on hiding the background rather than an explicit trap.

## Dependencies

- Depends on: `story-005-wave-controls-and-preview.md`
- Unlocks: `production/epics/accessibility/story-003-focus-visibility-and-return.md`
