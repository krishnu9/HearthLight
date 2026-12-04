# Release Evidence Index — HearthLight Godot v0.1.0

Date: 2026-12-03. Status: **PASS** (playable core green; export verified; windowed pass user-confirmed).

## Evidence

| Evidence | Path / command |
|---|---|
| First-build report | `production/first-build-report.md` |
| CCGS audit | `production/ccgs-audit.md` |
| Remediation plan | `production/ccgs-remediation-plan.md` |
| QA plan | `production/qa/qa-plan-v0.1.0.md` |
| Data audit | `production/qa/evidence/data-audit.md` |
| Dependency audit | `production/qa/evidence/dependency-audit.md` |
| Systems index integrity | `production/qa/evidence/systems-index-integrity.md` |
| Headless suite | `godot --headless --path godot --script res://tests/test_runner.gd` → 483/0/0 |
| Import / quit / smoke | `--import`, `--quit`, `--quit-after 180` → exit 0, 0 `SCRIPT ERROR` |
| Gate artifacts | `artifact-check.sh --phase technical-setup` → 7/7 PRESENT |
| Stage | `project.yaml` + `production/stage.txt` = Technical Setup |
| ADRs | `docs/architecture/adr-0001..0006` = Accepted |
| Sprint status | `production/sprint-status.yaml` |

## DoD

| Gate | Status |
|---|---|
| Godot detected/pinned | PASS |
| headless import (0 script errors) | PASS |
| headless quit | PASS |
| headless tests (count, 0 skipped) | PASS (483/0/0, 21 tests) |
| windowed full loop | PASS (user-confirmed 2026-12-03) |
| macOS export artifact | PASS — `godot/build/hearthlight-v0.1.0.zip` (57 MB; universal `.app` + `.pck`; binary smoke exit 0) |
| no copied JS/art/audio | PASS |
| first-build report | PASS |
| JS-build git gate | PASS |

## Blocked / cut

- Export: 4.7.2 templates installed; `godot/export_presets.cfg` present; artifact verified.
- Compact/mobile reflow: **cut** for the desktop macOS v0.1.0 target.
- Per-bus SFX/Music volume: **cut/deferred** (single master field).
- Screen-reader / compact accessibility claims: **blocked**.

## Verdict

**PASS** — the automated/headless evidence is green, the Technical Setup gate is
artifact-complete, the macOS export artifact is built and verified, and the user
confirmed the manual windowed playthrough on 2026-12-03.
