# Story 004: Save-path tests

> **Epic**: Tests & CI
> **Status**: Not Started
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: H-2 (save-path tests)
> **GDD**: `design/gdd/save.md`
> **Requirement**: TR-SV-06, TR-SV-08, TR-SV-10, TR-SV-12
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a developer, I want the save file path covered, so that a crash or bad file cannot
silently lose settings without a failing test.

## Acceptance Criteria

- [ ] A round-trip test writes, reads and compares a version-1 record.
- [ ] A corrupt primary file falls back to `.bak` and loads the previous record.
- [ ] A version-2 file returns the default record through every public entry point.
- [ ] A failed open or `store_string` returns a non-OK `Error`.
- [ ] Settings writes are counted and do not occur per frame.
- [ ] Temp and backup files are cleaned up after the test.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-06 | Malformed input defaults |
| TR-SV-08 | Unsupported version defaults |
| TR-SV-10 | Compact JSON round-trip |
| TR-SV-12 | Settings writes not per frame |

## Control Manifest Rules

- Required: only `SaveService` opens the save path.
- Forbidden: never load engine objects from the save.
- Layer rule: tests use `user://` and clean up after themselves.

## Allowed Paths

- `godot/tests/test_runner.gd`
- `godot/scenes/save_service.gd` (read only)
- `godot/src/rules/save.gd` (read only)

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

New tests: corrupt-primary recovery, version-2 refusal, failed-write `Error`, write
count during an idle period.

## Evidence

None yet. The current runner covers serialize/deserialize/sanitize but not the file
path, `.bak` recovery or write failure (review H-2).

## Dependencies

- Depends on: `story-001-headless-test-runner.md`, `production/epics/save-load/story-003-atomic-save.md`
- Unlocks: `production/epics/integration-verification/story-004-save-relaunch.md`
