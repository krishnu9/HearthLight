# Epic: Tests & CI

> **Layer**: Foundation (verification)
> **GDD**: `production/godot-v0.1.0-scope.md` section 9; `docs/architecture/architecture-review-2026-12-03.md` H-2
> **Architecture Module**: `godot/tests/test_runner.gd`, `.github/workflows/tests.yml`
> **Status**: In Progress
> **Stories**: 5

## Overview

Keeps the rules, facade, autoloads, save path and presentation honest under a
headless runner that CI executes. The existing runner covers the six rule modules
directly (16 tests, 347 assertions). The review found no coverage for `HLRules`,
`SaveService`, `HLApp`, the HUD or scenes, so the two blocking failure modes (B-1
dispatch drift, B-2 save failure) are invisible to CI. This epic closes that gap.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0006: HLRules facade | Assert all six keys resolve and expose every `API.md` method; add parity fixtures | Proposed | LOW |
| ADR-0003: Autoload split | Boot assertion that `GameState` and `AudioBus` exist | Proposed | LOW |
| ADR-0005: Save format | Round-trip, corrupt-primary and `.bak` recovery tests | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-SV-06, TR-SV-10 | Corrupt input defaults; JSON round-trips | ADR-0005 ✅ (Proposed) |
| TR-SV-08 | Unsupported version loads defaults | ADR-0005 ⚠️ partial |
| TR-PA-10, TR-TG-06, TR-TG-12 | Rule-module unit coverage | ADR-0001, ADR-0006 ✅ (Proposed) |
| TR-CB-01..TR-CB-08 | Combat/targeting formula coverage | ADR-0006 ✅ (Proposed) |
| TR-EC-06, TR-EC-07 | Refund and early-call coverage | ADR-0006 ✅ (Proposed) |
| TR-UXH-03 | `WindowMarks` layout regression | ❌ No ADR; review M-2 |
| TR-GC-13 | No browser/network dependency in the build | ADR-0002, ADR-0004 ✅ (Proposed) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Headless test runner | Logic | Implemented |
| 002 | CI workflow | Config/Data | Implemented |
| 003 | HLRules resolution, parity and boot assertion (review H-2) | Integration | In Progress |
| 004 | Save-path tests: round-trip, corrupt, `.bak`, version (review H-2) | Integration | Not Started |
| 005 | HUD/scene smoke and layout checks (review H-2) | Integration | Not Started |

## Definition of Done

- CI imports the project and runs the runner on every push and pull request.
- Facade, autoload and save-path failures fail the runner, not silently pass.
- The runner prints `RESULTS passed=N failed=0`.
- No test loads a browser asset or network resource.

## Control Manifest Constraints

- Tests live under `godot/tests/` and use the declared command.
- Never call `quit(0)` when an assertion failed.
- Allowed paths: `godot/tests/test_runner.gd`, `.github/workflows/tests.yml`, and read-only access to every module under test.
