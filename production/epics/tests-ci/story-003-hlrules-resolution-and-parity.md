# Story 003: HLRules resolution, parity and boot assertion

> **Epic**: Tests & CI
> **Status**: In Progress
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: B-1 (HLRules dispatch cleanup), H-2 (facade/boot tests)
> **GDD**: `docs/architecture/control-manifest.md`; ADR-0006
> **Requirement**: TR-PA-10, TR-TG-06, TR-EC-07, TR-SV-08
> **ADR**: ADR-0006 (Proposed), ADR-0003 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a developer, I want the facade to fail loudly when a rule script or method is
missing, so that a rename can never silently select a fallback implementation.

## Acceptance Criteria

- [ ] All six rule keys resolve through the real files `path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`, `waves.gd`, `save.gd`.
- [ ] A failed lookup is never cached as `null`.
- [ ] A headless assertion checks all six keys resolve.
- [ ] A headless assertion checks every `API.md` method exists.
- [ ] Facade-vs-rule parity fixtures compare fixed inputs across every entry point.
- [ ] `GameState` and `AudioBus` exist at boot; a missing autoload fails loudly.
- [ ] Fallbacks are deleted or reduced to a documented external boundary with a visible failure.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-PA-10 | Facade `progress_at` parity |
| TR-TG-06 | Facade tie-break parity |
| TR-EC-07 | Facade early-call parity |
| TR-SV-08 | Facade save version/parity |

## Control Manifest Rules

- Required: `HLRules` resolves exact paths, caches only successful loads, and a test catches a missing method.
- Forbidden: never treat a facade fallback as normal operation.
- Layer rule: `GameState` and `AudioBus` are the only autoloads.

## Allowed Paths

- `godot/scenes/rules_bridge.gd`
- `godot/scenes/app_bridge.gd`
- `godot/tests/test_runner.gd`
- `godot/src/rules/API.md` (read only)

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

New tests: six-key resolution, method presence, parity fixtures, boot autoloads.

## Evidence

`RULE_PATHS` now names the real files and `_rule_script` erases a null cache entry
(`rules_bridge.gd:8-30`), closing two parts of B-1. The duplicated fallbacks and the
parity/boot tests are still absent.

## Dependencies

- Depends on: `story-002-ci-workflow.md`
- Unlocks: `story-005-hud-and-scene-smoke.md`
