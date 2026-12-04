# Story 003: Keyboard-only path check

> **Epic**: Integration & Verification
> **Status**: Not Started
> **Layer**: Release
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` AC-13, DOD-09
> **Requirement**: TR-ACC-06, TR-UI-11, TR-UXH-09, TR-UXW-09
> **ADR**: ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a verifier, I want a full keyboard-only run at the minimum supported window size,
so that the accessibility path is proven, not just implemented.

## Acceptance Criteria

- [ ] The pointer is disconnected for the whole run.
- [ ] Every action is reachable: arm, move, place, select, upgrade, sell, target, speed, early call, pause, settings, ending.
- [ ] Focus is visible at every step and never disappears.
- [ ] Space calls early in prep and activates a focused control; it never pauses mid-wave.
- [ ] Tab reaches Start then Call, and Target then Upgrade then Sell.
- [ ] The run is completed at 1280x720 and repeated at the smallest supported window.
- [ ] Any unreachable action is filed against the owning epic.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-06 | Keyboard-only completion |
| TR-UI-11 | Every action and ending reachable |
| TR-UXH-09 | Every HUD action keyboard-only |
| TR-UXW-09 | Space/F/Tab contract |

## Control Manifest Rules

- Required: one global keyboard owner; no pointer-only action.
- Forbidden: never claim the path from code inspection.
- Layer rule: read-only on game code.

## Allowed Paths

- `production/qa/evidence/**`

## Verification

```bash
godot --path godot
```

Manual: record the run with the mouse disconnected; retain the focus/key log.

## Evidence

None yet. The accessibility test plan marks the keyboard-only run "Not yet executed".

## Dependencies

- Depends on: `production/epics/accessibility/story-007-keyboard-only-completion.md`
- Unlocks: None
