# Epic: Integration & Verification

> **Layer**: Release
> **GDD**: `production/godot-v0.1.0-scope.md` sections 2, 8 and 9
> **Architecture Module**: whole build; verification lanes only
> **Status**: Not Started
> **Stories**: 7

## Overview

Proves the build, rather than describing it: one recorded victory run, one recorded
defeat run, a keyboard-only pass, a save/relaunch check, a data audit of every tower,
enemy, wave, map cell and economy value, and the ADR acceptance gate. Release is not
complete from code inspection alone.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0001..ADR-0006 | The full foundation decision set | All Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-GC-01 | Cold launch reaches the menu and New Run reaches prep | ADR-0003, ADR-0004 ✅ (Proposed) |
| TR-GC-02, TR-GC-06, TR-GC-07 | Full run, victory and defeat copy | ADR-0001 ✅ (Proposed) |
| TR-GC-05 | Zero windows defeats immediately | ADR-0001 ✅ (Proposed) |
| TR-UI-11, TR-ACC-06 | Keyboard-only completion | ADR-0001 ✅ (Proposed) |
| TR-SV-02, TR-SV-09, TR-UXS-08 | Settings persist; relaunch returns to menu | ADR-0005 ✅ (Proposed) |
| TR-CB-01, TR-CB-04, TR-WV-01, TR-WV-02, TR-EC-05, TR-EC-06 | Data and economy audit | ADR-0002, ADR-0006 ✅ (Proposed) |
| TR-PA-01, TR-PA-02, TR-PA-05 | Board, lanes and blocked-cell audit | ADR-0002 ✅ (Proposed) |
| TR-SI-01, TR-SI-02, TR-SI-03, TR-SI-04, TR-SI-06 | Systems index enumeration, links, acyclic graph, MVP coverage, design order | ✅ (document criteria) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Recorded 20-wave victory run | Integration | Not Started |
| 002 | Recorded defeat run | Integration | Not Started |
| 003 | Keyboard-only path check | Integration | Not Started |
| 004 | Save/relaunch check | Integration | Not Started |
| 005 | Tower/enemy/wave/map/economy data audit | Config/Data | Not Started |
| 006 | ADR-0001..0006 acceptance gate (review B-4) | Config/Data | Blocked |
| 007 | Systems index integrity | Config/Data | Not Started |

## Definition of Done

- Every AC-01..AC-17 row has evidence.
- The data audit matches `production/godot-v0.1.0-scope.md` section 5 exactly.
- ADRs are Accepted or the gate records an explicit exception.
- Release evidence lives in `production/qa/evidence/`.

## Blockers

- **BLOCKED**: all six ADRs are `Proposed`; story 006 cannot close until they are
  accepted or explicitly waived.

## Control Manifest Constraints

- Verification is read-only on game code; findings route back to the owning epic.
- Never claim a pass from code inspection alone.
- Allowed paths: `production/qa/evidence/**` and `production/epics/**` only.
