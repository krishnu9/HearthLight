# Story 001: Version-1 schema, defaults and sanitization

> **Epic**: Save / Load
> **Status**: Implemented
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/save.md`
> **Requirement**: TR-SV-01, TR-SV-06, TR-SV-07, TR-SV-10
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want a corrupt or partial save to load safe defaults, so that the menu
never breaks because of a bad file.

## Acceptance Criteria

- [ ] A fresh record is version 1, volume 1.0, three false toggles, best 0/0.
- [ ] Missing or wrong-typed fields take their defaults.
- [ ] Volume clamps to `0.0..1.0`.
- [ ] Toggles coerce to boolean without throwing.
- [ ] Best values are non-negative integers.
- [ ] Malformed JSON, an empty file and a non-dictionary root return the full default record.
- [ ] Serialization is compact JSON and round-trips without value loss.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-01 | Fresh install defaults |
| TR-SV-06 | Malformed/empty/non-dictionary root -> defaults |
| TR-SV-07 | Missing/wrong-typed fields default; clamps/coercion |
| TR-SV-10 | Compact JSON round-trip |

## Control Manifest Rules

- Required: `SaveRules.sanitize` is the authoritative normalizer.
- Forbidden: never use `ConfigFile` or persist engine objects.
- Layer rule: save shape is pure data.

## Allowed Paths

- `godot/src/rules/save.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

## Evidence

`test_save_new_record`, `test_save_roundtrip`, `test_save_sanitize` and
`test_save_malformed` pass (347 assertions, 0 failed on 2026-12-03). The malformed
test prints a `Parse JSON failed` line; that is expected.

## Dependencies

- Depends on: None
- Unlocks: `story-002-version-guard.md`, `story-004-best-record.md`
