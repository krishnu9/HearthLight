# ADR-0005: Save Format and Versioning

## Status
Accepted

## Date
2026-12-03

## Last Verified
2026-12-03

## Decision Makers
Architecture author (CCGS writer lane). Acceptance authority: the user or the
technical director on the user's explicit confirmation.

## Summary
HearthLight persists a small local record: version, four settings, and a
best-run summary. The record is compact JSON at
`user://hearthlight_save.json`, sanitized on read and write, with version 1 as
the only accepted schema. There is no migration chain, no run snapshot, and no
atomic write yet.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core (persistence) |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW — `FileAccess`, `JSON`, and `user://` are stable |
| **References Consulted** | `godot/scenes/save_service.gd`, `godot/src/rules/save.gd`, `godot/src/rules/API.md`, `design/gdd/save.md`, `.agents/skills/save-systems/SKILL.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Round-trip a record at `user://`; load malformed text, a non-dictionary root, and version 2; confirm defaults. Quit and relaunch to confirm settings and best run survive. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002 (data modules are not the save schema) |
| **Enables** | ADR-0003 (audio settings application), UI settings persistence |
| **Blocks** | Any save migration, multi-bus volume, or run-resume feature |
| **Ordering Note** | The save record is versioned independently of the game version. |

## Context

### Problem Statement
The game needs settings and a best-run summary to survive a restart without
turning into a run snapshot or a network account. The record must tolerate
missing fields, wrong types, corrupt JSON, and an unsupported version without
blocking the menu.

### Constraints
- Godot 4.7.2, local `user://` storage.
- No accounts, cloud saves, leaderboards, or network calls.
- No mid-run resume.
- The record must stay small and human-readable.
- The GDD fixes version 1 as the v0.1.0 schema.

### Requirements
- Persist `volume`, `muted`, `reduced_motion`, `colorblind`, `best.wave`, and
  `best.windows`.
- Persist `version`.
- Sanitize every load; never trust the file.
- Return a full default record for malformed input.
- Reject an unsupported version rather than partially reading it.
- Write settings on change and best-run values only at run end.

## Decision

Use compact JSON at `user://hearthlight_save.json` with this version 1 schema:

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

`SaveRules` owns the shape, sanitization, and JSON round-trip. `SaveService`
owns the path, file I/O, caching, audio application, and best-run replacement.

`HLRules.save_deserialize()` accepts only version 1. Any other version,
malformed JSON, or non-dictionary root returns `new_record()`.

`SaveService.update_best(wave, windows)` replaces the record when:

```
wave > best.wave
or (wave == best.wave and windows > best.windows)
```

### Architecture Diagram

```
UI setting change
    │
    ▼
SaveService.set_volume / set_muted / set_reduced_motion / set_colorblind
    │  mutate _record["settings"]
    ├─► apply_audio() when volume/mute changed
    └─► save()
            │
            ▼
        HLRules.save_serialize(_record)
            │
            ▼
        SaveRules.serialize → sanitize → JSON.stringify
            │
            ▼
        FileAccess.open("user://hearthlight_save.json", WRITE)

Run end
    │
    ▼
SaveService.update_best(wave, windows) → compare → save()
```

### Key Interfaces

```gdscript
SaveRules.new_record() -> Dictionary
SaveRules.serialize(record: Dictionary) -> String
SaveRules.deserialize(text: String) -> Dictionary
SaveRules.sanitize(record: Dictionary) -> Dictionary

SaveService.load_record() -> Dictionary
SaveService.settings() -> Dictionary
SaveService.best() -> Dictionary
SaveService.set_volume(value: float) -> void
SaveService.set_muted(value: bool) -> void
SaveService.set_reduced_motion(value: bool) -> void
SaveService.set_colorblind(value: bool) -> void
SaveService.update_best(wave: int, windows: int) -> void
SaveService.save() -> void
```

### Implementation Guidelines

- The save **must** contain no `Node`, `Resource`, scene path, or run state.
- `SaveRules.sanitize` **must** be the authoritative shape normalizer;
  `HLRules.sanitize_save` is a fallback for a missing rule script.
- A load **must** return a full record for empty, malformed, or non-dictionary
  input.
- A version other than 1 **must** return a new record; do not partially apply it.
- `volume` **must** clamp to `0.0..1.0`.
- `best.wave` and `best.windows` **must** be non-negative integers; the rule
  script clamps them to `0..20`.
- Settings writes **must** happen on change, not per frame.
- Best-run writes **must** happen only at run end.
- A future schema change **must** add a migration before changing
  `SAVE_VERSION`; version 1 records must remain loadable or be explicitly
  rejected with a player-visible reason.

## Alternatives Considered

### Alternative 1: `ConfigFile`
- **Description**: Use Godot's INI-style config storage.
- **Pros**: Simple key/value API; no JSON parsing.
- **Cons**: Different shape from the documented JSON schema; less convenient for
  nested settings and best-run data; no direct JSON round-trip test.
- **Rejection Reason**: The GDD specifies a compact JSON record.

### Alternative 2: Binary `ResourceSaver` record
- **Description**: Save a custom `Resource` with `ResourceSaver`.
- **Pros**: Typed fields; engine-native.
- **Cons**: Loading a resource can instantiate scripts; hard to inspect; ties the
  save to class definitions.
- **Rejection Reason**: A save should be plain data, as the `save-systems` skill
  requires.

### Alternative 3: Atomic temp + `.bak` write now
- **Description**: Write `save.tmp`, rename the old file to `.bak`, then rename
  the temp into place.
- **Pros**: Survives a crash mid-write; keeps the previous good record.
- **Cons**: More code paths and error handling than the current record needs.
- **Rejection Reason**: Not rejected on merit; deferred. It should be added
  before shipping a build that stores meaningful progress. Recorded as a risk.

## Consequences

### Positive
- Human-readable, diffable save data.
- No object deserialization or script execution from the save.
- Corrupt input cannot block the menu.
- Settings and best run survive relaunch.

### Negative
- No migration path; a version 2 build would discard version 1 records unless a
  migration is added first.
- The live file is overwritten in place, so a crash mid-write can truncate it.
- There is no `.bak` or recovery path.
- JSON numbers parse as floats; the sanitizer must keep casting.

## Risks
- **Risk**: A crash during `save()` truncates the record.
  **Mitigation**: Add temp + `.bak` + rename before release.
- **Risk**: A future schema change silently discards old saves.
  **Mitigation**: Add a migration chain and keep version 1 fixtures.
- **Risk**: `best.wave`/`best.windows` exceed 20 if the fallback sanitizer runs.
  **Mitigation**: Keep `SaveRules.sanitize` authoritative and test the clamp.
- **Risk**: Settings are written on every slider tick.
  **Mitigation**: Write on change end, not per frame; the current setters are
  event-driven.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| `save.md` | SV-01: fresh install has version 1, volume 1.0, three false toggles, best 0/0 | `new_record()` is the single default |
| `save.md` | SV-02/SV-03: settings and best run survive relaunch and replacement rules hold | `SaveService` writes on change and compares at run end |
| `save.md` | SV-06/SV-07: corrupt input and wrong fields load defaults; volume clamps | `deserialize()` plus `sanitize()` return a full record |
| `save.md` | SV-08: unsupported version loads safe defaults | `HLRules.save_deserialize` rejects any version other than 1 |
| `save.md` | SV-09/SV-11: no run state, no network | Schema contains settings and best summary only |
| `economy.md` | EC-11: a new run resets gold without clearing the best record | `GameState.reset_run()` leaves `best_*` intact; `SaveService` owns the record |

## Performance Implications
- **CPU**: A save is one small JSON stringify and one file write, triggered by a
  settings change or run end. No per-frame work.
- **Memory**: A few hundred bytes.
- **Load Time**: One file read at boot.
- **Network**: None.

## Migration Plan

Current state is version 1. Before changing the schema:

1. Add `SAVE_VERSION` bump and a migration function from 1 to 2.
2. Keep a version 1 fixture and load it in a headless test.
3. Add a version 2 fixture and confirm the migration output.
4. Refuse versions newer than the current build with a visible message.
5. Add atomic writes and a `.bak` fallback in the same change.

## Validation Criteria

- `SaveService.load_record()` returns the documented defaults on a fresh
  `user://` directory.
- Malformed JSON, an array root, and a version 2 record each return defaults.
- Volume 1.5 loads as 1.0; volume −0.2 loads as 0.0.
- Best wave 30 loads as 20 (via `SaveRules.sanitize`).
- A save written with volume 0.4 reloads as 0.4 and applies to `AudioBus`.
- No run state is present in the file.

## Related
- ADR-0002 — design data representation.
- ADR-0003 — autoload split and audio application.
- `design/gdd/save.md` — normative save GDD.
- `godot/scenes/save_service.gd` — file I/O owner.
- `.agents/skills/save-systems/SKILL.md` — atomic-write and migration guidance.
