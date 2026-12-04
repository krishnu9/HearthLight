# Story 001: Recorded 20-wave victory run

> **Epic**: Integration & Verification
> **Status**: Not Started
> **Layer**: Release
> **Type**: Integration
> **Estimate**: L
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` AC-17, AC-11
> **Requirement**: TR-GC-02, TR-GC-06, TR-GC-08, TR-GC-12
> **ADR**: ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a verifier, I want one recorded run from menu to victory and back to Restart/Menu,
so that the complete loop is proven end to end.

## Acceptance Criteria

- [ ] The run starts at the menu and reaches wave-1 preparation.
- [ ] All 20 waves run with the authored composition and previews.
- [ ] Wave 20 includes the Horned Hunter and its escorts.
- [ ] Clearing wave 20 with at least one lit window shows the exact victory line.
- [ ] `Restart` starts a fresh run at wave 1 prep with 220 gold and 20 windows.
- [ ] `Menu` returns to the menu.
- [ ] The recording links every story-wave banner and the final result.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-02 | Full run to victory/defeat and back |
| TR-GC-06 | Exact victory line, Restart/Menu |
| TR-GC-08 | Story banners at 1/10/20 |
| TR-GC-12 | Preview behaviour |

## Control Manifest Rules

- Required: evidence is recorded and retained.
- Forbidden: never claim a pass from code inspection.
- Layer rule: read-only on game code.

## Allowed Paths

- `production/qa/evidence/**`

## Verification

```bash
godot --path godot
```

Manual: record the full run and retain screenshots at waves 1, 10, 20 and the victory
overlay.

## Evidence

None yet. No full run has been recorded in this worktree.

## Dependencies

- Depends on: `production/epics/core-loop/story-007-leaks-defeat-victory.md`, `production/epics/ui-ux/story-007-endings.md`
- Unlocks: None
