# Epic: Audio (Optional)

> **Layer**: Presentation
> **GDD**: `design/gdd/ui.md` (settings copy), `design/gdd/systems-index.md` (SI-05)
> **Architecture Module**: `AudioBus` autoload
> **Status**: In Progress
> **Stories**: 3

## Overview

Audio is optional for v0.1.0. `AudioBus` creates `Master`, `SFX` and `Music`, applies
master volume and mute, ducks music by -5 dB, and can synthesise short local tones
with `AudioStreamGenerator`. Silence is a valid delivery; no external audio file or
network fetch is permitted. Per-bus volume persistence is explicitly deferred and
tracked in the UI epic.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0003: Autoload split | `AudioBus` owns buses, volume, mute and ducking only | Proposed | LOW |
| ADR-0004: Renderer/export | No external assets; generated tones only | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-SI-05 | Audio is Not Started/indexed and not required for v0.1.0 | ✅ (documented boundary) |
| TR-UXS-03 | Volume slider 0.0-1.0 step 0.01 changes master immediately | ADR-0003 ✅ (Proposed) |
| TR-UXS-04 | Mute preserves volume and silences master | ADR-0003 ✅ (Proposed) |
| TR-ACC-04 | Reduced motion persists and removes trails/sparks/bob | ADR-0005 ✅ (Proposed) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Master/SFX/Music bus layout and ducking | Logic | Implemented |
| 002 | Optional local tones and silence fallback | Visual/Feel | Implemented |
| 003 | Master volume and mute integration | Integration | Implemented |

## Definition of Done

- The build runs with zero audio assets and no `ERROR:` lines.
- Master volume and mute apply immediately and persist.
- No external audio file is referenced.

## Control Manifest Constraints

- Never add a third autoload for audio.
- Generated tones are short-lived; keep player/timer nodes bounded.
- Allowed paths: `godot/src/autoload/audio_bus.gd`, `godot/ui/settings_panel.gd`, `godot/scenes/save_service.gd`.
