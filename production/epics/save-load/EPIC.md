# Epic: Save / Load

> **Layer**: Foundation
> **GDD**: `design/gdd/save.md`
> **Architecture Module**: `SaveRules`, `SaveService`
> **Status**: In Progress
> **Stories**: 5

## Overview

Owns the local version-1 record at `user://hearthlight_save.json`: four settings and
a best-run summary. It never stores run state. `SaveRules` owns the shape,
sanitization and JSON round-trip; `SaveService` owns file I/O and is the only module
allowed to open the save path. Writes are atomic (temp, `.bak`, rename) and the
best record updates only on a higher wave or an equal wave with more windows.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0005: Save format and versioning | Version 1 compact JSON; no migration chain; no run snapshot | Proposed | LOW |
| ADR-0002: Data as typed GDScript | Save schema is not a design-data module | Proposed | LOW |
| ADR-0003: Autoload split | Settings changes apply to `AudioBus` through `SaveService` | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-SV-01 | Fresh install: version 1, volume 1.0, three false toggles, best 0/0 | ADR-0005 ✅ (Proposed) |
| TR-SV-02 | Settings persist across relaunch | ADR-0005, ADR-0003 ✅ (Proposed) |
| TR-SV-03, TR-SV-04, TR-SV-05 | Best-run replacement rules | ADR-0005 ✅ (Proposed) |
| TR-SV-06 | Malformed/empty/non-dictionary root loads defaults | ADR-0005 ✅ (Proposed) |
| TR-SV-07 | Missing/wrong-typed fields default; volume clamps; toggles coerce | ADR-0005 ✅ (Proposed) |
| TR-SV-08 | Unsupported version loads safe defaults | ADR-0005 ⚠️ partial (guard only in facade) |
| TR-SV-09 | No run state saved or restored | ADR-0005 ✅ (Proposed) |
| TR-SV-10 | Compact JSON round-trips without value loss | ADR-0005 ✅ (Proposed) |
| TR-SV-11 | No network, account or personal field | ADR-0005 ✅ (Proposed) |
| TR-SV-12 | Settings writes do not occur per frame | ADR-0005 ⚠️ partial (per value tick) |
| TR-UXS-08 | All settings persist under version 1 | ADR-0005 ✅ (Proposed) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Version-1 schema, defaults and sanitization | Logic | Implemented |
| 002 | SaveRules version guard (review M-1) | Logic | Not Started |
| 003 | Atomic save and failure surface (review B-2) | Integration | In Progress |
| 004 | Best-run record | Logic | Implemented |
| 005 | Settings write throttling (review M-4) | Integration | In Progress |

## Definition of Done

- A version-2 record never half-loads through any public entry point.
- A truncated primary save recovers from `.bak`.
- Every write checks and returns its `Error`; the UI can surface a failure.
- Round-trip, corrupt and unsupported-version fixtures pass headlessly.
- AC-15 evidence retained.

## Control Manifest Constraints

- Never open `user://hearthlight_save.json` outside `SaveService`.
- Never persist a `Node`, `Resource`, scene path or run state.
- `SaveRules.sanitize` is the authoritative normalizer; facade fallbacks are defects.
- Allowed paths: `godot/src/rules/save.gd`, `godot/scenes/save_service.gd`, `godot/ui/settings_panel.gd`, `godot/scenes/{menu,hud,ending}.gd`, `godot/tests/test_runner.gd`.
