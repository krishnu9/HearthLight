# Gate Check: Pre-Production → Production — Re-run (r2)

**Date**: 2026-12-05
**Checked by**: gate-1 re-gate lane (evidence-based verifier pass)
**Config resolved**: `workflow: standard`, `review_mode: lean`, `qa.level: standard`,
`team.size: individual`, `performance.enforce: warn`, `project.stage: Pre-Production`,
engine Godot `4.7.2`
**Scope**: Production transition only. Release artifacts (signing, notarisation,
distribution channel) are out of scope and are not counted against this gate.
**Previous report**: `production/gate-checks/gate-check-production-2026-12-05.md`
(CONCERNS, no blockers, five concerns)

---

## Required Artifacts (standard tier)

| # | Artifact | Status | Evidence | Standard-tier disposition |
|---:|---|---|---|---|
| 1 | Vertical slice with `REPORT.md` in `prototypes/` | **ABSENT** | `artifact-check.sh --phase pre-production`: `vertical-slice` `ABSENT`; no `prototypes/*vertical-slice*` directory | Recommended, not blocking |
| 2 | First sprint plan in `production/sprints/` | **PRESENT** | `production/sprints/sprint-001.md`, `sprint-002.md` | Required |
| 3 | Art bible complete (9 sections) + AD-ART-BIBLE sign-off | **PRESENT** | `design/art/art-bible.md` has 12 sections (9 core + 3 extra); line 7: `CONCERNS (self-assessed) 2026-12-03`; §12.1 `APPROVE` for v0.1.0 placeholder scope | Recommended at `standard` |
| 4 | Entity inventory at `design/assets/entity-inventory.md` | **ABSENT** | `test -f` → 1; `artifact-check.sh`: `entity-inventory ABSENT`; `asset-spec ABSENT` (`design/assets/asset-manifest.md`) | Recommended |
| 5 | All MVP-tier GDDs from systems index complete | **PRESENT** | `design/gdd/systems-index.md`: 7 MVP systems `Designed`; `gdd-structure-check.sh`: 7/7 GDDs `8/8` sections | Required |
| 6 | Master architecture document | **PRESENT** | `docs/architecture/architecture.md` (27,136 B) | Required |
| 7 | At least 3 Foundation ADRs | **PRESENT** | 6 ADR files under `docs/architecture/` | Required |
| 8 | All Foundation/Core ADRs `Accepted` | **PRESENT** | ADR-0001..0006 each `## Status` / `Accepted` | Required |
| 9 | Control manifest | **PRESENT** | `docs/architecture/control-manifest.md` (16,377 B) | Recommended at `standard` |
| 10 | Epics with Foundation and Core layers | **PRESENT** | `production/epics/` (10 epic dirs, including `core-loop`, `save-load`, `accessibility`) | Required |
| 11 | Vertical slice build exists and is playable | **ABSENT** | No slice directory/build | Recommended |
| 12 | Vertical slice playtested (≥1 documented session) | **ABSENT** | No slice; the new session is a full-build playtest, not a slice | Recommended |
| 13 | Vertical slice playtest report | **ABSENT (slice path) / PRESENT (equivalent full-build report)** | No `production/qa/playtests/`; `production/playtests/playtest-v0.1.0.md` records a full v0.1.0 owner pass | Recommended; "or equivalent" satisfied for the full build, not for a slice |
| 14 | UX specs for key screens | **PRESENT** | `design/ux/{build,hud,settings,waves,endings,tower-panel}.md` (6 screens) + `interaction-patterns.md` | Recommended at `standard` |
| 15 | HUD design document | **PRESENT** | `design/ux/hud.md` (31,991 B) | Recommended at `standard` |
| 16 | Key screen UX specs passed `/ux-review` | **NOT RECORDED** | Specs still read `Status: In Design`; no `APPROVED` verdict artifact found in `design/ux/`, `docs/REVIEW.md`, or `production/qa/`; `interaction-patterns.md` says "pending `/ux-review` re-check" | Recommended at `standard` |

---

## Quality Checks

| # | Check | Status | Evidence |
|---:|---|---|---|
| 1 | Core loop fun is validated | **NOT MET** | `playtest-v0.1.0.md` confirms nine loop behaviours but records "Would play again? Not recorded", "Found engaging? Not recorded", "Emotional response: Not recorded"; the report explicitly does not claim fun |
| 2 | UX specs cover GDD UI requirements | **PASS (structural)** | 7 UX specs map to `design/gdd/ui.md` surfaces (screen map, top bar, build/wave, tower panel, endings, keyboard, focus); no key screen missing |
| 3 | Interaction pattern library documents patterns | **PRESENT / ADVISORY OPEN** | `design/ux/interaction-patterns.md` (70,236 B) revised 2026-12-05 for the 3C pass; status says "pending `/ux-review` re-check"; the prior NEEDS REVISION verdict has not been re-adjudicated |
| 4 | Accessibility tier addressed | **PASS** | `design/accessibility-requirements.md` Standard tier; UX specs target Standard; `test_ui_layout_focus_and_settings` passes |
| 5 | Sprint plan references real story paths | **PASS** | Sprint 001 has 35 unique story IDs, Sprint 002 has 27; sampled IDs resolve to `production/epics/<epic>/story-*.md` |
| 6 | Vertical slice is COMPLETE end to end | **ABSENT** | No slice; gate rule: slice not built → CONCERNS, not FAIL |
| 7 | Architecture has no unresolved Foundation/Core OQs | **PASS for OQ-01** | OQ-01 closed 2026-12-05 (`architecture.md` lines 58–61, 516–517, 549; traceability lines 54, 57, 356); OQ-02..04 remain Medium/Low; "scene transition ownership" remains under the Core pre-change note, not the OQ table |
| 8 | ADRs have Engine Compatibility sections | **PASS** | 6/6 ADRs contain `Engine Compatibility` |
| 9 | ADRs have ADR Dependencies sections | **PASS** | 6/6 ADRs contain `ADR Dependencies` |
| 10 | GDDs + architecture + epics are coherent | **CONCERNS** | `architecture.md` ADR table still lists all six ADRs as `Proposed` while the ADR files are `Accepted`; Known Risks still says "macOS export cannot run" and "Declared test target is absent", both contradicted by current evidence |
| 11 | Core fantasy delivered by an independent description | **NOT MET** | The playtest's core-fantasy paragraph is labelled a "documentation synthesis", "not a verbatim owner quote" |
| 12 | Vertical Slice Validation block | **NOT RUN** | No slice built; per gate rule the block does not run |

---

## Blockers

**None.** Every standard-tier required floor item is present:

- Sprint plan (2 files) and epics (10) are present.
- 7/7 MVP GDDs are `Designed` with 8/8 sections.
- The master architecture document is present.
- All six ADRs are `Accepted` in their files and carry Engine Compatibility + ADR
  Dependencies sections.
- The headless suite passes fresh: 32 tests, 823 assertions, 0 failed, exit 0.
- No Vertical Slice was built, so the "built slice with a NO validation" FAIL rule
  does not apply.

---

## Concerns (require explicit user acceptance to advance)

1. **No vertical slice / no validated slice.** Recommended, not blocking at
   `standard`. Risk: late-stage design pivots without an end-to-end slice
   validation.
2. **No entity inventory / asset specs.** `design/assets/entity-inventory.md` and
   `design/assets/asset-manifest.md` are absent. Recommended; visual-production
   pipeline risk remains.
3. **Art-bible sign-off remains CONCERNS (self-assessed).** The bible is
   complete and approved for the v0.1.0 placeholder scope, but no separate
   art-director sign-off exists. Recommended at `standard`; risk for final-art
   production.
4. **Core-loop fun and core fantasy are not independently evidenced.** The
   formal playtest report now exists (previous concern 5 is partially cleared),
   but it records no enjoyment rating and no independent core-fantasy
   description. The gate's "core loop fun is validated" and "core fantasy is
   delivered" checks remain unmet.
5. **UX review advisory is unresolved.** The interaction-pattern library was
   revised 2026-12-05 but `/ux-review` has not re-run; the six key-screen specs
   still read `Status: In Design`; no recorded APPROVED verdict artifact was
   found. Recommended at `standard`.
6. **Architecture-document coherence is stale.** The ADR table still says
   `Proposed` while the ADR files are `Accepted`, and the Known Risks rows still
   say export cannot run and the test target is absent. The underlying facts are
   good, but the document contradicts current evidence.

**Disposition of the previous five concerns**

| Previous concern | Re-gate result |
|---|---|
| 1. No vertical slice | **Not cleared** — still absent; recommended, not blocking |
| 2. No entity inventory / asset specs | **Not cleared** — both still absent; recommended |
| 3. Art-bible sign-off self-assessed | **Not cleared** — still `CONCERNS (self-assessed)`; recommended at `standard` |
| 4. OQ-01 fixed-tick open | **Cleared** — closed, implemented, and covered by passing determinism tests |
| 5. No formal playtest report | **Partially cleared** — report exists; independent fun/core-fantasy evidence still missing |

---

## Verdict: CONCERNS

No blockers. The required floor is present and the headless suite is green. The
remaining gaps are the recommended-tier artifacts and the unvalidated
fun/core-fantasy/UX-review evidence. The stage advances only if the user
explicitly accepts concerns 1–6 above.

**Coverage gap (not a blocker):** this leaf verifier lane did not spawn the
`standard`-tier director panel (`technical-director` + `producer`). Because known
concerns already exist, the verdict remains CONCERNS rather than promoting to
PASS. The orchestrator should run the panel before the stage write if the
workflow requires it.

---

## What changed since the first gate

| Area | First gate | Re-gate evidence | Disposition |
|---|---|---|---|
| OQ-01 fixed-tick simulation | Open (High/Core) | `godot/src/rules/sim_clock.gd` added; wired at `godot/scenes/play.gd:141` (`_sim_clock.feed(delta * HLApp.speed())`); `architecture.md` lines 58–61, 516–517, 549; `requirements-traceability.md` lines 54, 57, 356; 5 tests pass (`test_sim_clock_*`, `test_play_fixed_step_determinism`) | **Cleared** |
| Formal playtest report | None | `production/playtests/playtest-v0.1.0.md` (7,716 B): owner full-loop pass, nine confirmed claims, build hashes; explicitly single-owner, no recording/screenshots/telemetry; no enjoyment rating; core fantasy is a synthesis | **Partially cleared** |
| Build/test evidence | Stale or undocumented | `production/qa/evidence/README.md`; `build-artifact-2026-12-05.txt`; `test-run-2026-12-05.txt`; fresh run matches 32 tests / 823 assertions / 0 failed; shipped hash `5d5d…` and owner-played hash `a084…` match disk | **Cleared** |
| Interaction-pattern advisory | NEEDS REVISION | `design/ux/interaction-patterns.md` revised 2026-12-05, "pending `/ux-review` re-check" | **Still open (advisory)** |
| Entity inventory / asset specs | Absent | Still absent (`design/assets/entity-inventory.md`, `design/assets/asset-manifest.md`) | **Still absent** |
| Art-bible sign-off | CONCERNS (self-assessed) | Unchanged: line 7 `CONCERNS (self-assessed) 2026-12-03`; §12.1 APPROVE for placeholder scope | **Unchanged** |
| Vertical slice | Absent | Still absent; no `prototypes/*vertical-slice*` | **Still absent** |
| Architecture docs | OQ-01 stale | OQ-01 closure added; ADR table and Known Risks rows still stale | **Improved but inconsistent** |

---

## Chain-of-Verification

6 questions checked — verdict **unchanged** (CONCERNS).

1. Could any concern be elevated to a blocker? No required artifact is absent;
   the suite passes; no built slice exists to trigger the FAIL rule.
2. Is the concern resolvable in the next stage? Concerns 1–3 and 5 are
   recommended-tier items that can be closed during Production; concern 4 needs
   an independent pass or an explicit acceptance.
3. Did I soften a FAIL into a CONCERN? No — the only automatic FAIL path
   (built slice with a NO validation) does not apply.
4. Are there unchecked artifacts that could hide blockers? [TOOL ACTION]
   Re-ran `artifact-check.sh --phase pre-production` and `gdd-structure-check.sh`;
   no required item is missing.
5. Are the ADRs actually Accepted? [TOOL ACTION] Re-read the six ADR files:
   each has `## Status` / `Accepted`.
6. Do the claims in the evidence files match the repository? [TOOL ACTION]
   Re-ran the suite and hashed both build artifacts; counts and hashes match.

---

## Evidence Commands and Exit Codes

| Command | Exit | Key output |
|---|---:|---|
| `godot --version` | 0 | `4.7.2.stable.official.ed1daf0bf` |
| `godot --headless --path godot --import` | 0 | `[ DONE ] first_scan_filesystem`; `[ DONE ] loading_editor_layout` |
| `godot --headless --path godot --script res://tests/test_runner.gd` | 0 | `RESULTS passed=823 failed=0 skipped=0`; `TESTS executed=32` |
| `bash .claude/scripts/artifact-check.sh --phase pre-production` | 0 | 9 steps; `NO_CHECK: 1`; `entity-inventory ABSENT`; `asset-spec ABSENT`; `vertical-slice ABSENT`; `ux-design PRESENT 7`; `create-epics PRESENT 10`; `create-stories PRESENT 63`; `sprint-plan PRESENT 2` |
| `bash .claude/scripts/gdd-structure-check.sh` | 0 | 7 GDDs, each `8/8` sections |
| `bash .claude/hooks/yaml-helper.sh resolve_config …` | 0 | `review_mode: lean`; `workflow: standard`; `qa.level: standard`; `team.size: individual`; `project.stage: Pre-Production`; `performance.enforce: warn` |
| `test -f` on required artifacts | 0 present / 1 absent | Present: sprints, art bible, architecture, control manifest, HUD, playtest, build/test evidence, traceability. Absent: `design/game-brief.md`, `design/assets/entity-inventory.md`, `design/assets/asset-manifest.md` |
| `shasum -a 256 godot/build/*.zip` | 0 | `5d5d9256…` (`hearthlight-v0.1.0.zip`); `a0840274…` (`hearthlight-v0.1.0-owner-playtest.zip`) |
| `git status --short <protected paths>` | 0 | Working-tree modifications/untracked files from the prior remediation lanes; this lane created only this report |

---

## Protected-Path Status and Scope

- `project.yaml` is unmodified and still reads `project.stage: Pre-Production`.
- `production/stage.txt` is untracked and still reads `Pre-Production`.
- `production/decisions.jsonl`, `godot/`, and `docs/` show working-tree changes
  from the 2026-12-05 remediation lanes; this read-only re-gate did not edit
  them.
- `production/gate-checks/gate-check-production-2026-12-05.md` was not edited.
- No `set-stage.sh` call was made; the orchestrator owns the stage write.
- Release artifacts (signing, notarisation, distribution) are out of scope for
  this Production gate and are not counted as blockers.
