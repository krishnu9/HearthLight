# Story 002: Recorded defeat run

> **Epic**: Integration & Verification
> **Status**: Not Started
> **Layer**: Release
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` AC-17, AC-11
> **Requirement**: TR-GC-05, TR-GC-07
> **ADR**: ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a verifier, I want one recorded defeat, so that zero windows and the exact defeat
copy are proven.

## Acceptance Criteria

- [ ] A run leaks windows until the count reaches zero.
- [ ] Defeat triggers immediately, even with enemies still on the road.
- [ ] The exact defeat line appears with `Wave {n} / 20 · 0 windows lit`.
- [ ] Only `Restart` and `Menu` are available; Escape and dim click do nothing.
- [ ] `Menu` returns to the menu and clears run state.
- [ ] A boss leak removes 5 windows and clamps at zero.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-05 | Zero windows defeats immediately |
| TR-GC-07 | Exact defeat line with Restart/Menu |

## Control Manifest Rules

- Required: defeat precedence over the clear bonus.
- Forbidden: never claim a pass from code inspection.
- Layer rule: read-only on game code.

## Allowed Paths

- `production/qa/evidence/**`

## Verification

```bash
godot --path godot
```

Manual: record the defeat run and retain the ending screenshot; repeat with a boss
leak.

## Evidence

None yet.

## Dependencies

- Depends on: `production/epics/core-loop/story-007-leaks-defeat-victory.md`
- Unlocks: None
