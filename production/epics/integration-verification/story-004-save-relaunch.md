# Story 004: Save/relaunch check

> **Epic**: Integration & Verification
> **Status**: Not Started
> **Layer**: Release
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` AC-15
> **Requirement**: TR-SV-02, TR-SV-03, TR-SV-04, TR-SV-09, TR-UXS-08
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a verifier, I want settings and the best run to survive a full quit and relaunch,
so that persistence is proven.

## Acceptance Criteria

- [ ] Change volume, mute, reduced motion and colourblind; quit the game fully; relaunch.
- [ ] All four settings match the pre-quit values.
- [ ] Finish a run with a better wave/windows; quit and relaunch; the menu shows the new best.
- [ ] A run in progress is not restored; relaunch returns to the menu.
- [ ] A corrupt save loads defaults and does not block the menu.
- [ ] No network is required.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SV-02 | Settings persist |
| TR-SV-03, TR-SV-04 | Best-run replacement |
| TR-SV-09 | No run state restored |
| TR-UXS-08 | All settings persist under version 1 |

## Control Manifest Rules

- Required: save is settings + best run only.
- Forbidden: never restore mid-run state.
- Layer rule: read-only on game code.

## Allowed Paths

- `production/qa/evidence/**`

## Verification

```bash
godot --path godot
```

Manual: perform the quit/relaunch sequence and record the before/after values.

## Evidence

None yet.

## Dependencies

- Depends on: `production/epics/tests-ci/story-004-save-path-tests.md`, `production/epics/audio/story-003-master-volume-and-mute.md`
- Unlocks: None
