# Story 002: SaveRules version guard

> **Epic**: Save / Load
> **Status**: Not Started
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **Review**: M-1 (SaveRules version guard)
> **GDD**: `design/gdd/save.md`
> **Requirement**: TR-SV-08, TR-SV-06
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a developer, I want every public deserialize path to reject an unsupported
version, so that a future schema can never half-load through a direct rule call.

## Acceptance Criteria

- [ ] `SaveRules.deserialize` rejects any version other than 1 and returns `new_record()`.
- [ ] A missing, non-integer or unsupported version loads safe defaults.
- [ ] `HLRules.save_deserialize` delegates to the rule module and enforces the same contract.
- [ ] Version 2 returns defaults with no partial field read.
- [ ] The version check has a headless regression test.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-08 | Unsupported version loads safe defaults; ⚠️ guard only in facade |
| TR-SV-06 | Malformed input returns defaults |

## Control Manifest Rules

- Required: the save record's shape and JSON round-trip live in `SaveRules`.
- Forbidden: never duplicate version logic only in the facade.
- Layer rule: `FileAccess` stays out of `SaveRules`.

## Allowed Paths

- `godot/src/rules/save.gd`
- `godot/scenes/rules_bridge.gd` (`save_deserialize` delegation only)
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

New test: load `{"version": 2, "settings": {"volume": 0.2}}` and assert the full
default record.

## Evidence

None yet. Review M-1 records the defect: the guard currently lives only in
`HLRules.save_deserialize`.

## Dependencies

- Depends on: `story-001-schema-defaults-and-sanitization.md`
- Unlocks: `production/epics/tests-ci/story-004-save-path-tests.md`
