# Sprint 002 — v0.1.0 Verification and Release Evidence

> **Sprint**: 002
> **Dates**: 2026-12-28 to 2027-01-11 (11 weekdays; 2027-01-01 treated as a holiday)
> **Milestone**: v0.1.0 — no `production/milestones/` file exists
> **Plan basis**: `production/godot-v0.1.0-scope.md` sections 8–9, `production/epics/integration-verification/EPIC.md`, `production/epics/export-packaging/EPIC.md`
> **Review mode**: lean (`project.yaml modes.rigor: standard`) — PR-SPRINT skipped; QA plan gate cannot run
> **Story ID convention**: `<epic-dir>/<story-file-stem>`, e.g. `integration-verification/story-001-victory-run`

Lane order carried from Sprint 001: core-loop → towers-combat → economy → ui-ux →
save-load → accessibility → tests-ci → integration-verification → export-packaging
(blocked). This sprint closes the last tests-ci work, proves the loop by recorded
evidence, and records the export lane as blocked.

## Sprint Goal

Prove the complete v0.1.0 night end to end — victory, defeat, keyboard-only,
save/relaunch and a data audit — and assemble the AC-01…AC-17 evidence set, while
recording the blocked macOS export lane and the two scope cuts without overstating
them.

## Goal Prerequisites

| Needed to show the goal | Status |
|---|---|
| Sprint 001 implementation stories | planned, not yet complete |
| Playable scene chain and main scene | exists — `res://scenes/main.tscn` |
| Headless runner | exists — 21 tests, 483 assertions, 0 failed on 2026-12-03 |
| Evidence directory `production/qa/evidence/` | **missing** — must be created by the verification owner |
| ADR-0001…0006 accepted | **missing** — all six are `Proposed` |
| macOS export preset and 4.7.2 templates | **missing** — `godot/export_presets.cfg` absent; templates directory empty; export exits 1 |
| QA plan for this sprint | **missing** — `production/qa/` does not exist |

## Capacity

- Weekdays: 11
- Buffer (20%): 2 days, including 2027-01-01
- Available: 9 days
- Planned: 8.5 days (8 committed + 0.5 deferrable in `ui-ux/story-009-qwe-speed-discoverability`)
- Velocity basis: continuation of the Sprint 001 S/M/L planning assumption, not a
  measured velocity.

## Tasks

### Must Have (Critical Path)

| ID | Story | Est. (days) | Status | Dependencies | Exit criteria |
|---|---|---|---|---|---|
| `accessibility/story-007-keyboard-only-completion` | Keyboard-only completion check | 1 (M) | Not Started | `accessibility/story-003-focus-visibility-and-return`, `accessibility/story-006-colourblind-cues` (Sprint 001), `accessibility/story-004-primary-cta-focus-ring-contrast` (Done) | Mouse unplugged for the whole run; Menu → 20 waves → ending → Restart/Menu; arm with 1–4, move with arrows, place with Enter, select with `[`/`]`, upgrade `U`, sell `S`, target `T`, speed `F`, early call Space, pause Escape/`P`; focus visible at every step |
| `tests-ci/story-005-hud-and-scene-smoke` | HUD/scene smoke and layout checks | 1 (M) | Not Started | `tests-ci/story-003-hlrules-resolution-and-parity` (Sprint 001), `ui-ux/story-002-top-bar-and-window-marks-sizing` (Done) | `hud.tscn` instantiates and top-bar controls exist; at 1280×720 `WindowMarks` does not overlap the windows label; pause/settings leave no background control focusable; ending exposes exactly `Restart` and `Menu`; a missing scene fails the test, not the CI timeout; no orphan nodes |
| `integration-verification/story-001-victory-run` | Recorded 20-wave victory run | 2 (L) | Not Started | Sprint 001 loop, UI and save work | Menu → wave-1 prep → 20 authored waves → wave 20 boss → clear with ≥1 lit window → exact victory line → `Restart` returns to wave 1 prep with 220 gold and 20 windows; `Menu` returns to the menu; recording links the wave 1/10/20 banners |
| `integration-verification/story-002-defeat-run` | Recorded defeat run | 1 (M) | Not Started | `core-loop/story-007-leaks-defeat-victory` (Done) | Leak windows to zero; defeat triggers immediately with enemies still on the road; exact defeat line with `Wave {n} / 20 · 0 windows lit`; only `Restart` and `Menu` act; a boss leak removes 5 windows and clamps at zero |
| `integration-verification/story-003-keyboard-only-path` | Keyboard-only path check | 1 (M) | Not Started | `accessibility/story-007-keyboard-only-completion` | Pointer disconnected for the whole run; every action reachable; focus visible and never lost; Space calls early in prep and never pauses mid-wave; Tab reaches Start → Call and Target → Upgrade → Sell; run completed at 1280×720 and at the smallest supported window; unreachable actions filed against the owning epic |
| `integration-verification/story-004-save-relaunch` | Save/relaunch check | 0.5 (S) | Not Started | `tests-ci/story-004-save-path-tests` (Sprint 001), `audio/story-003-master-volume-and-mute` (Done) | Change volume, mute, reduced motion and colourblind; quit fully; relaunch; all four values match; a better wave/windows becomes the best after relaunch; an in-progress run is not restored; a corrupt save loads defaults without blocking the menu |
| `integration-verification/story-005-data-audit` | Tower/enemy/wave/map/economy data audit | 1 (M) | Not Started | `towers-combat` and `economy` data (Done) | All 12 tower tiers, 6 enemies, 20 waves, board/lanes/village/blocked cells/20 windows and economy values match `production/godot-v0.1.0-scope.md` sections 5 and 9; each mismatch lists its file and value; no mismatch is waived without a producer note |
| `integration-verification/story-007-systems-index-integrity` | Systems index integrity | 0.5 (S) | Not Started | none | Every authored system is enumerated with an allowed status; every `Designed` row links to an existing `design/gdd/*.md`; the dependency graph is acyclic; every MVP system appears in the v0.1.0 DoD; design order starts at the Foundation bottleneck and ends with optional audio |

### Should Have

| ID | Story | Est. (days) | Status | Dependencies | Exit criteria |
|---|---|---|---|---|---|
| `ui-ux/story-009-qwe-speed-discoverability` | Q/W/E speed discoverability | 0.5 (S) | Not Started | `ui-ux/story-001-top-bar-and-status-copy` (Done) | `Q`/`W`/`E` stay mapped to 1×/2×/3×; each speed button's tooltip names its key; `F` stays documented as the cycle key; the menu hint or HUD help names the direct keys; no shortcut fires under a modal |

### Nice to Have

None. The remaining backlog is blocked or cut.

## Blocked

| ID | Status | Note |
|---|---|---|
| `integration-verification/story-006-adr-acceptance` | Blocked | All six ADRs are `Proposed`. It cannot close until ADR-0001…0006 are `Accepted` or formally waived, `TD-ARCHITECTURE` is recorded, and the control manifest is regenerated. |
| `accessibility/story-008-blocked-compact-and-screenreader-claims` | Blocked | Depends on `ui-ux/story-011-compact-layout-cut` (Cut) and records into `export-packaging/story-004-release-evidence`, which is itself blocked. Compact and screen-reader support must stay unclaimed. |

## Export and Packaging (Blocked Lane)

Do not schedule this lane as work until both blockers are cleared. The build
command fails today: `godot --headless --path godot --export-release "macOS"
build/hearthlight-v0.1.0.zip` exits 1 with "This project doesn't have an
`export_presets.cfg` file at its root."

| ID | Story | Est. (days) | Status | Blocker | Exit criteria |
|---|---|---|---|---|---|
| `export-packaging/story-001-macos-export-preset` | macOS export preset | — | Blocked | No `godot/export_presets.cfg` | Preset named `macOS` targeting the macOS desktop platform and the 2D renderer; produces `build/hearthlight-v0.1.0.zip`; excludes browser files |
| `export-packaging/story-002-install-templates-and-verify-artifact` | Install templates and verify the artifact | — | Blocked | `~/Library/Application Support/Godot/export_templates/` is empty | Godot 4.7.2 templates installed; export exits 0; artifact launches to the menu and `New Run` reaches prep with network disabled; no browser asset inside |
| `export-packaging/story-003-dependency-audit` | Dependency audit | — | Not Started | Lane blocked; needs an owner and an evidence directory | No `package.json`, `node_modules`, Vite config or npm script; no browser JSON at runtime; no `http://`, `https://`, `HTTPRequest` or `WebSocket`; only `godot/icon.svg` as non-code asset; audit output retained |
| `export-packaging/story-004-release-evidence` | Release evidence checklist | — | Not Started | Lane blocked; needs `story-003` plus the Sprint 002 verification runs | One deterministic checklist for AC-01…AC-17; links victory, defeat, data audit, keyboard-only, save/relaunch and dependency audit; records compact and per-bus volume as cuts, not passes |

## Cut Scope (carried from Sprint 001)

| ID | Status | Note |
|---|---|---|
| `ui-ux/story-011-compact-layout-cut` | Cut | Fixed 1280×720 layout, no compact branch. Never claim compact support. |
| `ui-ux/story-012-per-bus-volume-cut` | Cut | Version-1 save has one `volume`; Master only ships. A future schema bump must add a migration. |

## Carryover from Previous Sprint

Carryover is calculated from `production/sprint-status.yaml` at the start of this
sprint. Anything still In Progress in Sprint 001 moves here with a new estimate; it
does not re-enter as new work.

## Risks

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Export lane remains blocked | Certain | High | v0.1.0 cannot produce a shippable macOS artifact. Owner must add `godot/export_presets.cfg` and install 4.7.2 templates before this lane opens. |
| ADRs stay `Proposed` | High | High | Release evidence cannot be auditable and `integration-verification/story-006-adr-acceptance` stays Blocked. Escalate to the technical director before verification starts. |
| No QA plan | High | High | Run `/qa-plan sprint` first; without it the sprint cannot pass the Production → Polish gate. |
| Verification runs discover defects after Sprint 001 closes | Medium | High | Route each finding to the owning epic; do not waive or edit game code from the verification lane. |
| Evidence directory absent | High | Medium | Create `production/qa/evidence/` before the first recorded run. |
| Holiday capacity loss (2027-01-01) | Medium | Low | 2-day buffer absorbs it; the Should Have story is the first deferral. |

## Release Exit Criteria (v0.1.0)

- [ ] AC-01 through AC-17 each have retained evidence
- [ ] Recorded victory and defeat runs are linked
- [ ] Keyboard-only run completes at 1280×720 and the smallest supported window
- [ ] Save/relaunch check passes with settings and best record intact
- [ ] Data audit matches `production/godot-v0.1.0-scope.md` section 5
- [ ] Systems index is fully linked, acyclic, and covers every MVP system
- [ ] ADRs accepted or explicitly waived; `TD-ARCHITECTURE` recorded
- [ ] Compact layout and per-bus volume recorded as cuts, never as passes
- [ ] Dependency audit proves no browser or network dependency
- [ ] macOS artifact built, launched and verified — **not met** until the export lane unblocks

## Dependencies on External Factors

- Technical-director decision on ADR-0001…0006.
- Godot 4.7.2 export templates for the build machine.
- A QA plan and an evidence directory, both outside this plan's write scope.
