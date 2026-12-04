# Story 005: Tower/enemy/wave/map/economy data audit

> **Epic**: Integration & Verification
> **Status**: Not Started
> **Layer**: Release
> **Type**: Config/Data
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` sections 5 and 9
> **Requirement**: TR-CB-01, TR-CB-04, TR-WV-01, TR-WV-02, TR-EC-05, TR-EC-06, TR-PA-01, TR-PA-02, TR-PA-05
> **ADR**: ADR-0002 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a verifier, I want every data value compared to the normative scope table, so that
the build's numbers are provably the designed numbers.

## Acceptance Criteria

- [ ] All twelve tower tiers match the scope table.
- [ ] All six enemy records match the scope table.
- [ ] All 20 waves match groups, counts, spacing, totals, spans, bonuses and preview tags.
- [ ] The board, lanes, merge, village, blocked cells and 20 windows match section 5.4.
- [ ] Starting gold, bounty, clear bonuses, early call, refunds and upgrades match section 5.6.
- [ ] The audit report lists any mismatch with its file and value.
- [ ] No mismatch is waived without a producer note.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-CB-01 | Twelve tower tiers |
| TR-CB-04 | Six enemy records |
| TR-WV-01 | 20 waves |
| TR-WV-02 | Wave 20 composition |
| TR-EC-05 | Clear bonuses |
| TR-EC-06 | Sell refunds |
| TR-PA-01, TR-PA-02 | Board and lanes |
| TR-PA-05 | Ten blocked cells |

## Control Manifest Rules

- Required: one source per value; data modules are authoritative.
- Forbidden: never compare against the browser build's data files.
- Layer rule: audit reads `godot/src/data/*.gd` and the scope document only.

## Allowed Paths

- `production/qa/evidence/**`
- `godot/src/data/*.gd` (read only)

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: diff every table row against `production/godot-v0.1.0-scope.md` section 5.

## Evidence

None yet. The runner covers structural data but not a full table-by-table audit.

## Dependencies

- Depends on: `production/epics/towers-combat/story-001-tower-tier-data.md`, `production/epics/core-loop/story-002-wave-data.md`
- Unlocks: None
