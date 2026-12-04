# Story 012: Per-bus volume schema (CUT / deferred)

> **Epic**: UI / UX
> **Status**: Cut
> **Layer**: Presentation
> **Type**: Config/Data
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: H-1 (per-bus volume, CUT/deferred)
> **GDD**: `design/gdd/ui.md` (UI-09), `design/gdd/save.md`
> **Requirement**: TR-UI-09, TR-UXS-01
> **ADR**: N/A — no resolving ADR (H-1 conflict)
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: MEDIUM

## User Story

As a player, I want separate Master, SFX and Music volume, so that I can balance
effects against music.

## Status Decision

**CUT / deferred for v0.1.0.** `design/gdd/ui.md` UI-09 requires three volume
controls, but the version-1 save stores one `volume` and `settings_panel.gd` builds
only Master. Adding sliders without a schema change would silently fail to persist.
Review H-1 records the conflict. The cut is explicit: no dead sliders ship.

## Acceptance Criteria

- [ ] ~~Settings shows Master, SFX and Music volume.~~
- [ ] ~~The save record persists `sfx_volume` and `music_volume` with a migration.~~
- [ ] ~~Each bus applies its own volume immediately.~~
- [ ] Master volume and mute remain correct under version 1.
- [ ] The cut is recorded and no screen claims UI-09 passes.
- [ ] A future schema change is tracked as a version bump with migration.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-09 | Master/SFX/Music settings; gap, one volume field |
| TR-UXS-01 | Settings panel and focus (Master only today) |

## Control Manifest Rules

- Forbidden: never add sliders that cannot persist.
- Required: a save-schema change needs an accepted ADR and a version bump.
- Layer rule: `AudioBus` exposes only what the record can store.

## Allowed Paths

- `godot/ui/settings_panel.gd`
- `godot/src/rules/save.gd`
- `godot/src/autoload/audio_bus.gd`
- `godot/scenes/save_service.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

## Evidence

`save.gd` defines one `volume`; `settings_panel.gd` builds one Master slider;
`AudioBus` creates SFX/Music but exposes no per-bus volume. Recorded as H-1.

## Dependencies

- Depends on: `production/epics/save-load/story-001-schema-defaults-and-sanitization.md`
- Unlocks: None (deferred)
