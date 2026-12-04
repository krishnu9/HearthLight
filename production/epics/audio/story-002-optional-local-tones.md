# Story 002: Optional local tones and silence fallback

> **Epic**: Audio (Optional)
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: Visual/Feel
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/systems-index.md` (SI-05), `production/godot-v0.1.0-scope.md` DOD-11
> **Requirement**: TR-SI-05
> **ADR**: ADR-0003 (Proposed), ADR-0004 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want sound to be optional and locally generated, so that the build
never depends on an external audio file or network fetch.

## Acceptance Criteria

- [ ] Any tone is synthesised locally with `AudioStreamGenerator`.
- [ ] The game runs with audio entirely silent and no missing-resource errors.
- [ ] No PNG/OGG/WAV/MP3 audio asset is referenced.
- [ ] Tone players and timers are bounded/short-lived.
- [ ] No sound carries information absent from the screen.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SI-05 | Audio optional; silence is a valid v0.1.0 delivery |

## Control Manifest Rules

- Required: generated tones are short-lived; keep player/timer node count bounded.
- Forbidden: never load an external audio asset.
- Layer rule: audio is presentation-only.

## Allowed Paths

- `godot/src/autoload/audio_bus.gd`
- `godot/scenes/{play,tower,enemy,ending}.gd` (cue calls only)

## Verification

```bash
godot --headless --path godot --quit
```

Manual: play a wave with the master volume at zero and with tones enabled; confirm no
error and no missing cue.

## Evidence

`AudioBus.play_tone()` synthesises locally; the build references no audio file. A
retained screenshot is not required because the fallback is silence.

## Dependencies

- Depends on: `story-001-bus-layout-and-ducking.md`
- Unlocks: `story-003-master-volume-and-mute.md`
