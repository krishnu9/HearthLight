# Story 002: CI workflow

> **Epic**: Tests & CI
> **Status**: Implemented
> **Layer**: Foundation
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` section 9
> **Requirement**: TR-GC-13
> **ADR**: ADR-0004 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a maintainer, I want every push and pull request to import and test the project,
so that a regression cannot merge unnoticed.

## Acceptance Criteria

- [ ] CI runs on push and pull request to `main`.
- [ ] CI installs Godot 4.7.2 without .NET and without export templates.
- [ ] CI imports the project before running tests.
- [ ] CI runs the declared headless runner and fails on a non-zero exit.
- [ ] CI has a bounded timeout.
- [ ] CI uses no npm, browser tooling or network service beyond the Godot setup.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-13 | No runtime dependency on browser code, JSON, assets or network |

## Control Manifest Rules

- Required: the test command is `godot --headless --path godot --script res://tests/test_runner.gd`.
- Forbidden: never introduce npm or a browser runtime into CI.
- Layer rule: CI runs headless only.

## Allowed Paths

- `.github/workflows/tests.yml`
- `godot/tests/test_runner.gd` (read only)

## Verification

```bash
godot --headless --path godot --import
godot --headless --path godot --script res://tests/test_runner.gd
```

## Evidence

`.github/workflows/tests.yml` imports the project then runs the runner; the local
equivalent was verified on 2026-12-03 (exit 0).

## Dependencies

- Depends on: `story-001-headless-test-runner.md`
- Unlocks: `story-003-hlrules-resolution-and-parity.md`
