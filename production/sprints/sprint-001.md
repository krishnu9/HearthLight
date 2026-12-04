# Sprint 001 — v0.1.0 Implementation Close-out

> **Sprint**: 001
> **Dates**: 2026-12-03 to 2026-12-24 (16 working days)
> **Milestone**: v0.1.0 — no `production/milestones/` file exists; planned against the 63-story backlog
> **Plan basis**: `production/ccgs-remediation-plan.md` D3, `production/godot-v0.1.0-scope.md`
> **Review mode**: lean (`project.yaml modes.rigor: standard`) — PR-SPRINT skipped; QA plan gate cannot run
> **Story ID convention**: `<epic-dir>/<story-file-stem>`, e.g. `core-loop/story-005-speed-and-pause`. Story files carry no ID field, so the filename is the identifier.

Lane order for the v0.1.0 plan: core-loop → towers-combat → economy → ui-ux →
save-load → accessibility → tests-ci → integration-verification → export-packaging
(blocked). Audio is optional and already closed; it is recorded in the baseline table.

## Sprint Goal

Close the 13 open implementation stories across core loop, economy, UI, save/load,
accessibility and tests so every v0.1.0 feature is code-complete and the headless
suite covers the rules facade, save path and autoload boot.

## Goal Prerequisites

| Needed to show the goal | Status |
|---|---|
| Scene chain `menu.tscn` → `play.tscn` → `hud.tscn` → `victory.tscn` / `defeat.tscn` | exists; `run/main_scene="res://scenes/main.tscn"` |
| Godot 4.7.2 binary | exists — `4.7.2.stable.official.ed1daf0bf` |
| Headless runner | exists — 21 tests, 483 assertions, 0 failed on 2026-12-03 |
| QA plan for this sprint | **missing** — `production/qa/` does not exist |
| macOS export preset and templates | **missing** — not needed this sprint; blocks the Sprint 002 export lane |

## Capacity

- Working days: 16
- Buffer (20%): 3 days
- Available: 13 days
- Planned: 11 days
- Velocity basis: no previous sprint exists, so estimates map the story `Estimate`
  field S = 0.5 day, M = 1 day, L = 2 days. This is a planning assumption, not a
  measured velocity.

## Tasks

### Must Have (Critical Path)

| ID | Story | Est. (days) | Status | Dependencies | Exit criteria |
|---|---|---|---|---|---|
| `core-loop/story-005-speed-and-pause` | Speed multipliers and pause | 1 (M) | In Progress | `core-loop/story-003-spawn-scheduler`, `core-loop/story-004-preparation-and-early-call` (Done) | `F` cycles 1× → 2× → 3× → 1×; 2×/3× change wall-clock only; pause freezes preparation, spawning, movement, combat and projectiles; Space calls early in prep and never pauses mid-wave |
| `economy/story-001-starting-gold-and-single-owner` | Starting gold and a single owner | 0.5 (S) | In Progress | none | Every run starts at 220 gold and 20 windows from one owner; a new run resets gold without touching the best record; `HLApp` no longer silently substitutes 220 |
| `ui-ux/story-006-pause-settings-and-focus` | Pause, settings and focus return | 1 (M) | In Progress | `ui-ux/story-005-wave-controls-and-preview` (Done) | Pause focuses `Resume` and restores the top-bar `Pause` button; settings returns to its opener; Tab order volume → Mute → Reduced motion → Colourblind → Back; Escape pops the top modal; background controls are not focusable |
| `save-load/story-002-version-guard` | SaveRules version guard | 0.5 (S) | Not Started | `save-load/story-001-schema-defaults-and-sanitization` (Done) | `SaveRules.deserialize` rejects any version other than 1; version 2 returns the full default record with no partial read; the facade delegates; a headless regression test asserts it |
| `save-load/story-003-atomic-save` | Atomic save and failure surface | 1 (M) | In Progress | `save-load/story-001-schema-defaults-and-sanitization` (Done) | Write goes to `.tmp`, keeps `.bak`, then renames; every `Error` is checked; a failed write leaves the prior save intact and removes the temp file; a truncated primary recovers from `.bak`; failure is player-visible |
| `tests-ci/story-003-hlrules-resolution-and-parity` | HLRules resolution, parity and boot assertion | 1 (M) | In Progress | `tests-ci/story-002-ci-workflow` (Done); ADR-0006 | All six keys resolve to the real rule files; a failed lookup is not cached; every `API.md` method exists; parity fixtures cover every entry point; a missing `GameState`/`AudioBus` fails loudly |

### Should Have

| ID | Story | Est. (days) | Status | Dependencies | Exit criteria |
|---|---|---|---|---|---|
| `ui-ux/story-003-build-cards` | Build cards and affordability | 1 (M) | In Progress | `economy/story-005-affordability-and-run-reset` (Done) | Four 270×54 cards with exact copy; 1–4 arm and disarm; unaffordable shows `Need {shortfall}g` and does not arm; armed card shows a gold outline and `ARMED`; Tab reaches every card with visible focus |
| `ui-ux/story-004-tower-panel` | Selected-tower panel | 1 (M) | In Progress | `ui-ux/story-003-build-cards`, `towers-combat/story-006-upgrade-and-sell` (Done) | Empty state reads exactly `Select a tower to inspect it.`; `T` cycles five modes and the button reads `Target: {mode}`; tier III reads `Fully upgraded`; sell shows `Sell - +{refund}g` and toasts; panel fits below the preview at 1280×720 |
| `ui-ux/story-010-story-banner-dismissal` | Story-banner dismissal | 0.5 (S) | In Progress | `ui-ux/story-008-story-banner-and-toasts` (Done) | Banner auto-dismisses after 5 s without focus; Space or a board click dismisses it without placing a tower; dismissal never pauses or blocks; a visible affordance says it can be dismissed |
| `save-load/story-005-settings-write-throttle` | Settings write throttling | 0.5 (S) | In Progress | `save-load/story-001-schema-defaults-and-sanitization` (Done) | Volume applies immediately while dragging; the save writes on drag end or focus loss, not every 0.01 step; mute and toggles save on change; no write occurs during an idle minute |
| `accessibility/story-003-focus-visibility-and-return` | Focus visibility, trap and return | 1 (M) | In Progress | `accessibility/story-002-target-sizes` (Done), `ui-ux/story-006-pause-settings-and-focus` | Every interactive control has a visible focus indicator; Tab is trapped in pause, settings, victory and defeat; closing restores focus to the opener; Escape pops the top dialog |
| `accessibility/story-006-colourblind-cues` | Colourblind cues | 1 (M) | In Progress | `accessibility/story-001-contrast-tokens` (Done) | Lit windows show a dot and lost windows a cross; flying enemies show the wing glyph and the boss a diamond; each tower family has a letter and hatch in colourblind mode; targeting is written as a word; the setting persists without restart |
| `tests-ci/story-004-save-path-tests` | Save-path tests | 1 (M) | Not Started | `tests-ci/story-001-headless-test-runner` (Done), `save-load/story-003-atomic-save` | A version-1 round trip writes, reads and compares; a corrupt primary falls back to `.bak`; version 2 returns defaults through every public entry point; a failed open or `store_string` returns non-OK; temp and backup files are cleaned up |

### Nice to Have

None. The two remaining UI stories are scheduled in Sprint 002.

## Closed Baseline (Done-with-evidence)

33 stories are already `Implemented`. They are not re-planned as work. Evidence is
the story file's `## Evidence` section plus the current headless suite. Story files
cite an older run (16 tests, 347 assertions); the superseding run on 2026-12-03 is
**21 tests, 483 assertions, 0 failed**.

| Epic | Story IDs | Count | Evidence anchor |
|---|---|---:|---|
| core-loop | `story-001`, `story-002`, `story-003`, `story-004`, `story-006`, `story-007` | 6 | `test_path_*`, `test_waves_metadata`, `test_economy`; manual AC-11/AC-17 capture deferred to Sprint 002 |
| towers-combat | `story-001` … `story-007` | 7 | `test_targeting_*`, `test_combat_*`, `test_economy` |
| economy | `story-002`, `story-003`, `story-004`, `story-005` | 4 | `test_economy` |
| ui-ux | `story-001`, `story-002`, `story-005`, `story-007`, `story-008` | 5 | Story `## Evidence`; 1280×720 screenshots still required for release evidence |
| audio (optional) | `story-001`, `story-002`, `story-003` | 3 | `AudioBus` boot exits 0; no audio asset referenced |
| save-load | `story-001`, `story-004` | 2 | `test_save_new_record`, `test_save_roundtrip`, `test_save_sanitize`, `test_save_malformed` |
| accessibility | `story-001`, `story-002`, `story-004`, `story-005` | 4 | `ui_theme.gd` pairs; `menu.gd` primary-CTA ring; save tests for reduced motion |
| tests-ci | `story-001`, `story-002` | 2 | Runner and `.github/workflows/tests.yml`; exit 0 |
| **Total** | | **33** | |

## Blocked and Cut

| ID | Status | Note |
|---|---|---|
| `ui-ux/story-011-compact-layout-cut` | Cut | Fixed 1280×720 `canvas_items`/`keep`; no viewport branch exists. Do not claim compact or narrow support. |
| `ui-ux/story-012-per-bus-volume-cut` | Cut | Version-1 save stores one `volume`; separate SFX/Music sliders would not persist. Master only ships. |

Blocked stories that fall outside this sprint's lanes are listed in
`production/sprints/sprint-002.md` and in `production/sprint-status.yaml`.

## Carryover from Previous Sprint

None. This is the first sprint in `production/sprints/`; no prior sprint or
`sprint-status.yaml` exists.

## Risks

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| No QA plan — `production/qa/` absent | High | High | Run `/qa-plan sprint` before implementation. Until then, each story's test requirements are undefined and the Production → Polish gate cannot pass. |
| All six ADRs are `Proposed` | High | High | Technical director accepts or formally waives ADR-0001…0006 before Sprint 002 verification; otherwise `integration-verification/story-006-adr-acceptance` stays Blocked and release evidence is unauditable. |
| macOS export lane blocked | Certain | High | `godot/export_presets.cfg` is absent and `~/Library/Application Support/Godot/export_templates/` is empty; the exported command exits 1. Needs a preset and installed 4.7.2 templates. |
| Story status lags code | High | Medium | The suite grew from 16/347 to 21/483 while `tests-ci/story-003-hlrules-resolution-and-parity` and `save-load/story-003-atomic-save` still read In Progress. Re-verify each story against its acceptance criteria before changing status. |
| No velocity or milestone baseline | Medium | Medium | Dates and estimates are planning assumptions from S/M/L, not measured throughput. Re-plan after Sprint 001. |
| `project.yaml project.stage: Concept` while 33 stories are implemented | Medium | Low | Gate bookkeeping only; `project.yaml` is out of scope for this plan and was not edited. |

## Dependencies on External Factors

- Godot 4.7.2 must remain the pinned engine; the export lane needs matching templates.
- ADR acceptance is an external technical-director decision.
- A QA plan is owned outside this plan's write scope (`production/qa/`).

## Definition of Done for this Sprint

- [ ] All Must Have stories meet their acceptance criteria with recorded evidence
- [ ] Headless suite passes with no failed assertions (`godot --headless --path godot --script res://tests/test_runner.gd`)
- [ ] `HLRules` has no silent fallback; an unresolved rule path fails loudly
- [ ] The save path returns real `Error` values, recovers from `.bak`, and writes settings on change, not per tick
- [ ] Focus is visible, trapped and restored in every dialog
- [ ] `production/sprint-status.yaml` reflects each story's real status
- [ ] Blocked and cut stories are recorded, never claimed as passing
- [ ] QA plan exists (`/qa-plan sprint`) — currently a gap

## Scope Check

The sprint plans only stories that exist under `production/epics/`. No story was
invented and no story file was edited. Compact layout and per-bus volume remain
explicit cuts.
