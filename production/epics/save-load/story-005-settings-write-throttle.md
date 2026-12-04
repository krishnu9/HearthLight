# Story 005: Settings write throttling

> **Epic**: Save / Load
> **Status**: In Progress
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/save.md`, `design/ux/settings.md`
> **Requirement**: TR-SV-12, TR-SV-02, TR-UXS-08
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want volume changes to apply immediately but not write the save on
every tick, so that dragging the slider does not hammer the disk.

## Acceptance Criteria

- [ ] Volume applies to the master bus immediately while dragging.
- [ ] The save writes on drag end or focus loss, not on every 0.01 step.
- [ ] Mute and toggles still save on change.
- [ ] No settings write occurs per frame during an idle minute.
- [ ] Closing settings never reverts an applied change.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-12 | Settings writes not per frame; ⚠️ currently per value tick |
| TR-SV-02 | Settings persist across relaunch |
| TR-UXS-08 | All settings persist under version 1 |

## Control Manifest Rules

- Required: save I/O runs on settings change and run end only.
- Forbidden: never write the save from a per-frame update.
- Layer rule: audio application and persistence stay separate.

## Allowed Paths

- `godot/ui/settings_panel.gd`
- `godot/scenes/save_service.gd`
- `godot/src/autoload/audio_bus.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: drag the volume slider for 3 s and count save writes; change a toggle and
confirm one write.

## Evidence

`settings_panel.gd` currently calls `SaveService.set_volume` on `value_changed`, which
writes each step; review M-4 records the defect.

## Dependencies

- Depends on: `story-001-schema-defaults-and-sanitization.md`
- Unlocks: `production/epics/audio/story-003-master-volume-and-mute.md`
