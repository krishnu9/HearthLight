# Save

> **Status**: Designed
> **Layer**: Foundation · **Priority**: MVP
> **Depends On**: None
> **Last Updated**: 2026-12-03

## Overview

Save owns the local, versioned record. Version 1 stores audio and accessibility
settings plus a best-run summary: highest completed wave and the windows lit at
that run's finish. It does not store run state, so there is no mid-run resume.
The record is small, local to the installation, and has no accounts, cloud saves,
leaderboards, or network calls.

The save contract is defensive. Deserialization parses JSON, sanitizes it, and
returns a full default record for malformed text or a non-dictionary root.
Missing or wrong-typed fields take defaults. An unsupported version loads safe
defaults rather than guessing at an old shape.

## Player Fantasy

The save is infrastructure the player should never fight. Settings stick; the
best run is remembered; a crash or a bad file never blocks the menu. The player
should feel that the village keeps its small record without asking for an account
or a connection.

## Detailed Rules

### 1. Record schema, version 1

```json
{
  "version": 1,
  "settings": {
    "volume": 1.0,
    "muted": false,
    "reduced_motion": false,
    "colorblind": false
  },
  "best": {
    "wave": 0,
    "windows": 0
  }
}
```

| Field | Type | Default | Meaning |
|---|---|---:|---|
| `version` | integer | 1 | Record version. Version 1 is v0.1.0. |
| `settings.volume` | float 0.0–1.0 | 1.0 | Master output level. |
| `settings.muted` | boolean | false | Mute state, independent of the saved volume level. |
| `settings.reduced_motion` | boolean | false | Disables non-essential motion. |
| `settings.colorblind` | boolean | false | Adds shape and pattern cues. |
| `best.wave` | integer 0–20 | 0 | Highest wave recorded for a completed run. |
| `best.windows` | integer 0–20 | 0 | Windows lit at that best run's finish. |

### 2. Lifecycle

- The record is created by `new_record()` with the defaults above.
- Settings are saved when changed.
- The best-run record is saved when a run ends.
- A run's `wave` and `windows` are compared with the stored best at run end:
  - a higher wave replaces the record;
  - an equal wave replaces it only when the run has more remaining windows;
  - otherwise the stored record is kept.
- The initial best is wave 0 with 0 windows.
- A new run resets run state but leaves the best-run record intact.

### 3. Serialization

- `serialize(record)` sanitizes first, then returns compact JSON text.
- `deserialize(text)` parses JSON, sanitizes it, and returns `new_record()` for
  malformed text or a non-dictionary root.
- The save file is local. There is no server, account, or network call.
- The record is not encrypted and contains no personal data.

### 4. Sanitization

`sanitize(record)` always returns the full shape above.

| Field | Rule |
|---|---|
| Missing or wrong-typed field | Take its default. |
| `volume` | Clamp to `0.0 .. 1.0`. |
| `muted`, `reduced_motion`, `colorblind` | Coerce to boolean. |
| `best.wave`, `best.windows` | Non-negative integers. |

### 5. Version handling

- Version 1 is the only supported version in v0.1.0.
- A missing, non-integer, or unsupported version loads `new_record()`.
- There is no migration path for a future version in v0.1.0.
- A corrupt file does not block the menu; it loads defaults.

### 6. What is not saved

- No gold, windows, wave progress, tower layout, targeting modes, or in-flight
  state.
- No mid-run resume.
- No run history, statistics, or telemetry.
- No accounts or cloud identity.

## Formulas

| Quantity | Rule |
|---|---|
| Default record | `version = 1`, `volume = 1.0`, three toggles `false`, `best.wave = 0`, `best.windows = 0` |
| Volume clamp | `clamp(volume, 0.0, 1.0)` |
| Best replacement | `run.wave > best.wave`, or `run.wave == best.wave and run.windows > best.windows` |
| Serialized form | Compact JSON after sanitization |
| Corrupt input | `new_record()` |

## Edge Cases

- **Empty file.** Returns `new_record()`.
- **Malformed JSON.** Returns `new_record()`.
- **JSON array or scalar root.** Returns `new_record()`.
- **Missing `settings`.** Defaults are filled in.
- **Missing `best`.** Defaults are filled in.
- **Volume 1.5.** Clamped to 1.0.
- **Volume −0.2.** Clamped to 0.0.
- **String `"true"` for a toggle.** Coerced to boolean by the documented
  sanitizer; the implementation must not throw.
- **Negative wave or windows.** Clamped to a non-negative integer.
- **Unsupported version.** Loads `new_record()`; does not attempt a partial read.
- **Equal wave, fewer windows.** The stored record is kept.
- **Equal wave, equal windows.** The stored record is kept; replacement is strict.
- **Higher wave with fewer windows.** The higher wave replaces the record; the
  windows value is recorded as the new best run's finish.
- **Defeat.** The run ends and is eligible to update the best record with the wave
  reached and windows remaining.
- **Victory at wave 20.** The run is eligible to update the best record with wave
  20 and the windows lit at the ending.
- **Relaunch.** Settings and best run load; the game returns to the menu, not to a
  wave.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| `SaveRules` (`res://src/rules/*.gd`) | Owner | Implements version, defaults, serialize, deserialize, sanitize. |
| UI | Downstream | Reads settings, writes setting changes, displays best wave and windows. |
| Audio | Downstream | Reads `volume` and `muted`. |
| Combat / Waves / Economy | None | Run state is not persisted. |

Save does not read or mutate run state. It is a pure local record.

## Tuning Knobs

| Knob | Current value | Constraint |
|---|---|---|
| Save version | 1 | Only version 1 is supported in v0.1.0. |
| Volume range | 0.0–1.0 | Clamped on sanitize. |
| Best wave range | 0–20 | 0 is the initial empty record. |
| Best windows range | 0–20 | Aligns with the 20-window life total. |
| Replacement rule | Higher wave, then more windows | Strict comparison; no tie replacement. |
| Save timing | Settings on change; best on run end | No per-frame writes. |

There is no autosave of a run, no save slot picker, and no cloud sync.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| SV-01 | A fresh install starts with `version 1`, volume `1.0`, all three toggles `false`, best wave `0`, best windows `0`. | Read the record after first launch. |
| SV-02 | Changing a setting persists across relaunch. | Change each setting; relaunch; compare values. |
| SV-03 | Finishing a run with a higher wave replaces the best record. | Finish at wave 5, then wave 10; inspect best. |
| SV-04 | An equal wave with more windows replaces the record; an equal wave with fewer or equal windows does not. | Three runs at the same wave with different window counts. |
| SV-05 | A higher wave with fewer windows replaces the record. | Finish wave 10 with 2 windows after wave 5 with 15; inspect best. |
| SV-06 | Malformed JSON, an empty file, and a non-dictionary root each load the full default record. | Three corrupt-file fixtures. |
| SV-07 | Missing or wrong-typed fields are filled with defaults; volume clamps to 0.0–1.0; toggles coerce to boolean; best values are non-negative integers. | Sanitize fixtures for each case. |
| SV-08 | An unsupported version loads safe defaults. | Set version 2 and load. |
| SV-09 | No run state is saved or restored; relaunch returns to the menu. | Start a run, quit mid-wave, relaunch. |
| SV-10 | Serialization is compact JSON and round-trips through deserialize without value loss. | Serialize, parse, deserialize, compare. |
| SV-11 | The save requires no network access and contains no account or personal field. | Inspect the file and run offline. |
| SV-12 | Settings writes do not occur per frame. | Count writes during an idle minute. |

## Assumptions

- The frozen save API defines a single `settings.volume`; the concept's separate
  master, SFX, and music volumes are treated as one master volume in version 1.
  `AudioBus` exposes one `volume` and `muted` value, so the record matches the
  implemented contract. A later multi-bus save would be a version change.
- The record definition gives `best.wave` and `best.windows` a 0–20 range. The
  frozen sanitizer requires non-negative integers. This GDD assumes the sanitizer
  also clamps to 20 to keep the record inside its documented range.
- "Completed run" includes both victory and defeat; the recorded wave is the wave
  reached when the run ends. The source does not define a separate defeat record.
