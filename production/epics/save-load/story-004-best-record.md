# Story 004: Best-run record

> **Epic**: Save / Load
> **Status**: Implemented
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/save.md`, `design/ux/endings.md`
> **Requirement**: TR-SV-03, TR-SV-04, TR-SV-05, TR-UXE-08
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want my best night remembered by wave and windows, so that improving is
visible without a run history.

## Acceptance Criteria

- [ ] A higher wave replaces the best record.
- [ ] An equal wave with more windows replaces it.
- [ ] An equal wave with fewer or equal windows does not replace it.
- [ ] A higher wave with fewer windows replaces the record.
- [ ] The initial best is wave 0 with 0 windows.
- [ ] A new run leaves the best record intact.
- [ ] The best record updates before the ending overlay appears.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-03 | Higher wave replaces |
| TR-SV-04 | Equal wave, more windows replaces; fewer/equal does not |
| TR-SV-05 | Higher wave with fewer windows replaces |
| TR-UXE-08 | Best record updates on higher wave or equal with more windows |

## Control Manifest Rules

- Required: `SaveService.update_best` owns comparison and persistence.
- Forbidden: never store run history or statistics.
- Layer rule: best values are integers in `0..20`.

## Allowed Paths

- `godot/scenes/save_service.gd`
- `godot/scenes/{play,ending}.gd`
- `godot/src/rules/save.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: finish runs at wave 5/15, wave 10/2, wave 10/9 and compare the menu record.

## Evidence

`update_best` implements the strict comparison in `godot/scenes/save_service.gd`; save
sanitization tests pass (347 assertions, 0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-001-schema-defaults-and-sanitization.md`
- Unlocks: `production/epics/ui-ux/story-007-endings.md`
