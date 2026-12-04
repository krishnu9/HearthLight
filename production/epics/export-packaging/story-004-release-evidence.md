# Story 004: Release evidence checklist

> **Epic**: Export & Packaging
> **Status**: Not Started
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` section 9
> **Requirement**: TR-GC-01, TR-GC-02, TR-GC-06, TR-GC-07, TR-GC-13
> **ADR**: ADR-0001..ADR-0004 (all Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a producer, I want one release checklist with evidence for every AC, so that the
v0.1.0 claim is auditable.

## Acceptance Criteria

- [ ] A deterministic checklist covers AC-01 through AC-17.
- [ ] One recorded full victory run and one recorded defeat run are linked.
- [ ] A tower/enemy/wave/map/economy data audit is linked.
- [ ] A keyboard-only path check at the minimum supported size is linked.
- [ ] A save/relaunch check is linked.
- [ ] A dependency audit is linked.
- [ ] Compact and per-bus volume cuts are recorded, not claimed as passing.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-01 | Cold launch/menu/prep |
| TR-GC-02 | Full run and return to Restart/Menu |
| TR-GC-06, TR-GC-07 | Exact victory/defeat copy |
| TR-GC-13 | Standalone build |

## Control Manifest Rules

- Required: release evidence is retained, not summarized from memory.
- Forbidden: never mark an AC passed from code inspection.
- Layer rule: evidence lives under `production/qa/evidence/`.

## Allowed Paths

- `production/qa/evidence/**`
- `production/epics/export-packaging/**`

## Verification

```bash
godot --headless --path godot --quit
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: walk the checklist and link each evidence artifact.

## Evidence

None yet. `production/qa/` does not exist.

## Dependencies

- Depends on: `story-002-install-templates-and-verify-artifact.md`, `story-003-dependency-audit.md`
- Unlocks: None (release gate)
