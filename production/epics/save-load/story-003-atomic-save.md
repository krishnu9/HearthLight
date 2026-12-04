# Story 003: Atomic save and failure surface

> **Epic**: Save / Load
> **Status**: In Progress
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: B-2 (atomic save)
> **GDD**: `design/gdd/save.md`
> **Requirement**: TR-SV-02, TR-SV-09, TR-SV-11, TR-SV-12
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want a crash mid-save to leave my previous settings intact and a failed
save to be visible, so that I never lose progress silently.

## Acceptance Criteria

- [ ] Writes go to `path + ".tmp"`, keep the previous record as `.bak`, then rename into place.
- [ ] Every returned `Error` is checked; `save()` returns the real result.
- [ ] A failed open or `store_string` leaves the previous save intact and removes the temp file.
- [ ] A truncated primary file recovers from `.bak` on load.
- [ ] A player-visible failure is surfaced when a save cannot be written.
- [ ] The save remains version 1 compact JSON; this is a write-path repair, not a migration.
- [ ] No run state is persisted.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-02 | Settings persist across relaunch |
| TR-SV-09 | No run state saved |
| TR-SV-11 | No network/account/personal field |
| TR-SV-12 | Settings writes not per frame |

## Control Manifest Rules

- Required: only `SaveService` opens `user://hearthlight_save.json`.
- Forbidden: never open the live path with `FileAccess.WRITE` and write in place.
- Layer rule: `SaveRules` owns the text; `SaveService` owns the file.

## Allowed Paths

- `godot/scenes/save_service.gd`
- `godot/src/rules/save.gd` (read only)
- `godot/ui/settings_panel.gd` (failure display only)
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

New test: write a valid save, truncate the primary, assert `.bak` recovery.

## Evidence

`_write_atomic` is implemented in `godot/scenes/save_service.gd` with temp, `.bak` and
rename. Callers still discard the returned `Error`, and no player-visible failure
surface exists; hence In Progress.

## Dependencies

- Depends on: `story-001-schema-defaults-and-sanitization.md`
- Unlocks: `production/epics/tests-ci/story-004-save-path-tests.md`
