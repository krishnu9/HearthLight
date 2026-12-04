# Story 003: Master volume and mute integration

> **Epic**: Audio (Optional)
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/ux/settings.md`, `design/gdd/save.md`
> **Requirement**: TR-UXS-03, TR-UXS-04, TR-SV-01
> **ADR**: ADR-0003 (Proposed), ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want volume and mute to apply immediately and persist, so that the
game is comfortable without restarting.

## Acceptance Criteria

- [ ] The slider ranges 0.0-1.0 in 0.01 steps and changes master output immediately.
- [ ] Mute toggles `Off`/`On`, preserves the volume value and silences Master.
- [ ] Volume and mute persist across relaunch under version 1.
- [ ] A fresh install loads volume 1.0 and mute off.
- [ ] The slider receives focus when settings opens.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UXS-03 | Volume range/step/immediate apply |
| TR-UXS-04 | Mute preserves volume, silences master |
| TR-SV-01 | Fresh defaults volume 1.0, muted false |

## Control Manifest Rules

- Required: settings write version-1 fields only.
- Forbidden: never persist per-bus fields that the schema does not have.
- Layer rule: `SaveService` applies audio on load and change.

## Allowed Paths

- `godot/ui/settings_panel.gd`
- `godot/scenes/save_service.gd`
- `godot/src/autoload/audio_bus.gd`
- `godot/src/rules/save.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: change volume and mute, quit, relaunch, inspect values; confirm mute does not
overwrite the volume.

## Evidence

`settings_panel.gd` wires volume and mute; `SaveService.apply_audio()` applies them.
Save tests pass (347 assertions, 0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-002-optional-local-tones.md`, `production/epics/save-load/story-005-settings-write-throttle.md`
- Unlocks: `production/epics/integration-verification/story-004-save-relaunch.md`
