# Story 001: Headless test runner

> **Epic**: Tests & CI
> **Status**: Implemented
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` section 9
> **Requirement**: TR-PA-10, TR-TG-02, TR-TG-06, TR-TG-12, TR-WV-01, TR-CB-01, TR-CB-05, TR-CB-08, TR-EC-06, TR-EC-07, TR-SV-06, TR-SV-10
> **ADR**: ADR-0001 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a developer, I want one headless runner that counts its own assertions and exits
non-zero on failure, so that CI can gate merges without a hanging script.

## Acceptance Criteria

- [ ] `godot --headless --path godot --script res://tests/test_runner.gd` runs all registered tests.
- [ ] The runner prints `RESULTS passed=N failed=0 skipped=0` and `TESTS executed=N`.
- [ ] Any failed assertion exits non-zero.
- [ ] The runner never uses bare `assert()`, which would abort before `quit()`.
- [ ] Rules coverage includes path, targeting, waves, economy, combat and save.
- [ ] The runner requires no network and no browser asset.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-PA-10 | `progress_at` boundary/unknown lane |
| TR-TG-02, TR-TG-06, TR-TG-12 | Targeting modes, tie-break, no mutation |
| TR-WV-01 | Wave metadata |
| TR-CB-01, TR-CB-05, TR-CB-08 | Tower data, armour, chain |
| TR-EC-06, TR-EC-07 | Refund, early call |
| TR-SV-06, TR-SV-10 | Save malformed/round-trip |

## Control Manifest Rules

- Required: tests live under `godot/tests/` and use the declared command.
- Forbidden: never `quit(0)` when an assertion failed.
- Layer rule: tests exercise rules/data directly; scenes are separate stories.

## Allowed Paths

- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

## Evidence

Verified 2026-12-03: `RESULTS passed=347 failed=0 skipped=0`, `TESTS executed=16`,
exit 0. `test_save_malformed` prints an expected `Parse JSON failed` line.

## Dependencies

- Depends on: None
- Unlocks: `story-002-ci-workflow.md`, `story-003-hlrules-resolution-and-parity.md`
