# Story 001: Master/SFX/Music bus layout and ducking

> **Epic**: Audio (Optional)
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/systems-index.md` (SI-05), `design/gdd/ui.md`
> **Requirement**: TR-SI-05, TR-UXS-03
> **ADR**: ADR-0003 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a developer, I want a predictable three-bus layout, so that settings and future
audio cues have a stable routing target even when the game ships silent.

## Acceptance Criteria

- [ ] `AudioBus` creates `Master`, `SFX` and `Music` if absent.
- [ ] Master volume and mute apply to the Master bus.
- [ ] Music ducks by -5 dB when requested and restores afterwards.
- [ ] Buses exist before any scene plays a tone.
- [ ] No external audio file is loaded.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SI-05 | Audio indexed, not required for v0.1.0 |
| TR-UXS-03 | Volume applies to master immediately |

## Control Manifest Rules

- Required: `AudioBus` owns buses, volume, mute and ducking only.
- Forbidden: never add a third autoload for audio.
- Layer rule: generated tones only; no imported audio.

## Allowed Paths

- `godot/src/autoload/audio_bus.gd`
- `godot/project.godot` (autoload registration only)

## Verification

```bash
godot --headless --path godot --quit
```

Manual: run the project and confirm no `ERROR:` lines about missing buses; inspect
`AudioServer` during a wave transition.

## Evidence

`AudioBus` creates the three buses and applies master volume/mute and the -5 dB music
duck; headless boot exits 0 on 2026-12-03.

## Dependencies

- Depends on: None
- Unlocks: `story-002-optional-local-tones.md`
