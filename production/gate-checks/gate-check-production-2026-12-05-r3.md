# Gate Check: Pre-Production → Production — Final Re-run (r3)

**Date**: 2026-12-05
**Checked by**: gate-2 final Production gate lane (read-only verifier; only this
report was written)
**Config resolved**: `workflow: standard`, `review_mode: lean`,
`qa.level: standard`, `team.size: individual`, `performance.enforce: warn`,
`project.stage: Pre-Production`; engine Godot `4.7.2.stable.official.ed1daf0bf`
**Scope**: Production transition only. Release signing, notarisation and
distribution are out of scope and are not counted as blockers.
**Previous report**:
`production/gate-checks/gate-check-production-2026-12-05-r2.md`
(CONCERNS, no blockers, six concerns)

---

## Required Artifacts (standard tier)

| # | Artifact | Status | Evidence | Standard-tier disposition |
|---:|---|---|---|---|
| 1 | Vertical slice with `REPORT.md` in `prototypes/` | **ABSENT** | `artifact-check.sh --phase pre-production`: `prototype ABSENT`, `vertical-slice ABSENT`; `find prototypes` returns nothing; no `prototypes/*-vertical-slice` directory | Recommended, not blocking; concern |
| 2 | First sprint plan in `production/sprints/` | **PRESENT** | `production/sprints/sprint-001.md`, `sprint-002.md`; `artifact-check`: `sprint-plan PRESENT 2` | Required; pass |
| 3 | Art bible complete (9 sections) + AD-ART-BIBLE sign-off | **PRESENT, sign-off self-assessed** | `design/art/art-bible.md` has all nine required sections plus extras (13 `##` headings); line 7 says `CONCERNS (self-assessed) 2026-12-03`; §12.1 says `CONCERNS` for production art, `APPROVE` only for v0.1.0 placeholders; §12.2 O7 records no separate art-director sign-off | Recommended at `standard`; concern |
| 4 | Entity inventory at `design/assets/entity-inventory.md` | **PRESENT** | 17,140 B; `artifact-check`: `entity-inventory PRESENT count=1`; counts reconcile to 51 shipped placeholder rows (12 towers + 6 enemies + 4 projectiles + 1 impact + 11 world + 17 HUD/UI), 49 cut browser keys, 0 missing; no `Missing` row | Recommended; pass (asset-manifest content caveat below) |
| 5 | All MVP-tier GDDs from systems index complete | **PRESENT** | `design/gdd/systems-index.md`: 7 MVP systems `Designed`; `gdd-structure-check.sh`: 7/7 GDDs `8/8` sections | Required; pass |
| 6 | Master architecture document | **PRESENT** | `docs/architecture/architecture.md` (27,366 B) | Required; pass (coherence caveat below) |
| 7 | At least 3 Foundation ADRs | **PRESENT** | Six ADR files, ADR-0001 through ADR-0006 | Required; pass |
| 8 | All Foundation/Core ADRs `Accepted` | **PRESENT** | 6/6 ADR files have `## Status` / `Accepted`; architecture ADR table lines 493–498 now show `Accepted` | Required; pass |
| 9 | Control manifest | **PRESENT but stale** | `docs/architecture/control-manifest.md` (16,377 B), ADR-0001..0006 covered; header still says all six ADRs are `Proposed`, `naming.*`/`performance.*` absent and `docs/engine-reference/godot/` absent (lines 5–6, 22–24, 239–243) | Recommended at `standard`; concern |
| 10 | Epics with Foundation and Core layers | **PRESENT** | `production/epics/` has 10 epic directories, including `core-loop`, `save-load`, `accessibility`; `artifact-check`: `create-epics PRESENT 10` | Required; pass |
| 11 | Vertical slice build exists and is playable | **ABSENT** | No slice directory or slice build | Recommended; concern |
| 12 | Vertical slice playtested (at least one documented session) | **ABSENT** | No slice; the owner session is a full-build playtest, not a slice | Recommended; concern |
| 13 | Vertical slice playtest report | **ABSENT in slice path; equivalent full-build report present** | No `production/qa/playtests/`; `production/playtests/playtest-v0.1.0.md` records one owner full-build pass | Recommended; concern |
| 14 | UX specs for key screens (main menu, HUD, pause) | **PARTIAL** | Seven specs + `interaction-patterns.md`; no `design/ux/menu.md`; the UX review explicitly records the implemented menu as **NOT ASSESSED** (`ux-review-2026-12-05.md:405-409`) | Recommended at `standard`; concern |
| 15 | HUD design document | **PRESENT** | `design/ux/hud.md` (31,991 B) | Recommended; pass |
| 16 | Key screen UX specs passed `/ux-review` | **PARTIAL** | Review artifact says `APPROVED 8 · NEEDS REVISION 0` after C1–C8 (`ux-review-2026-12-05.md:513-519`); four revised spec headers still read `Designed`/`In Design`/`pending re-check`; menu is NOT ASSESSED; two copy advisories remain (`:551-564`) | Recommended; concern |

**Required floor result**: every required item (sprint plan, MVP GDDs,
architecture, six Accepted ADRs, epics) is present. No required artifact is
missing.

---

## Quality Checks

| # | Check | Status | Evidence |
|---:|---|---|---|
| 1 | Core loop fun is validated | **NOT MET** | Owner playtest confirms nine loop behaviours but records no enjoyment, pacing, difficulty or replay-intent rating; `playtest-v0.1.0.md:133-134` says the owner did not record subjective ratings; no independent tester |
| 2 | UX specs cover all UI Requirements sections from MVP-tier GDDs | **PARTIAL** | Seven reviewed docs cover their surfaces and the review found no missing requirement among them, but `design/gdd/ui.md:38` defines a `Menu` surface and no menu UX spec exists; review records it NOT ASSESSED |
| 3 | Interaction pattern library documents patterns used in key screens | **PASS** | `interaction-patterns.md` revised and APPROVED; §4.4 has `When to use` / `When NOT to use`; C1–C8 cleared |
| 4 | Accessibility tier from `design/accessibility-requirements.md` addressed | **PASS** | Standard tier scoped at 44×44, 4.5:1, focus/return, reduced motion, colourblind cues; `test_ui_layout_focus_and_settings` passes; no compact/screen-reader claim |
| 5 | Sprint plan references real story file paths | **PASS** | 46 unique `epic/story-*` IDs across both sprint plans; all 46 resolve to `production/epics/<id>.md` (0 missing) |
| 6 | Vertical slice is COMPLETE end to end | **ABSENT** | No slice; gate rule says slice not built → CONCERNS, not FAIL |
| 7 | Architecture has no unresolved Foundation/Core open questions | **PARTIAL** | OQ-01 closed 2026-12-05 in `architecture.md:552` and `requirements-traceability.md:54`; OQ-02 (HLRules fallbacks, Medium) and OQ-04 (save migration, Low) remain open; OQ-03 is distribution/Release |
| 8 | All ADRs have Engine Compatibility sections stamped with the engine version | **PASS** | 6/6 ADRs have `## Engine Compatibility` with `Engine = Godot 4.7.2` |
| 9 | All ADRs have ADR Dependencies sections | **PASS** | 6/6 ADRs have `## ADR Dependencies` |
| 10 | GDDs + architecture + epics are coherent | **PARTIAL** | ADR table, Known Risks rows and OQ-01 are corrected; stale statements remain in the architecture document and the control manifest (see concern 5); sprint 002's prerequisite table also still says all ADRs `Proposed` and the export preset missing |
| 11 | Core fantasy delivered by an independent description | **NOT MET** | `playtest-v0.1.0.md:99-101` labels the core-fantasy paragraph a documentation synthesis, not a verbatim owner quote; no independent tester or unprompted description |
| 12 | Vertical Slice Validation block | **NOT RUN** | No slice built; per the gate rule the block does not run |
| 13 | Performance within budget | **NOT ASSESSED** | `project.yaml:29-34` sets 60 fps / 16.67 ms / 200 draw calls / 512 MB with `enforce: warn`; no `tests/performance/` data and no `/perf-profile` report exists for the Godot build. The frame-time tables in `docs/POLISH.md` and `docs/QA.md` measure the browser/Phaser build, not this artifact, so they are not comparable |

---

## Build and Artifact Verification

| Check | Command | Exit | Key output |
|---|---|---:|---|
| Engine | `godot --version` | 0 | `4.7.2.stable.official.ed1daf0bf` |
| Import | `godot --headless --path godot --import` | 0 | `[ DONE ] first_scan_filesystem`; `[ DONE ] loading_editor_layout`; 0 `SCRIPT ERROR`, 0 `ERROR:` |
| Smoke boot | `godot --headless --path godot --quit` | 0 | Only the engine banner; 0 `SCRIPT ERROR`, 0 `ERROR:` |
| Headless suite | `godot --headless --path godot --script res://tests/test_runner.gd` | 0 | `RESULTS passed=823 failed=0 skipped=0`; `TESTS executed=32`; 32 `PASS`; 0 `SCRIPT ERROR`; 8 intentional `Parse JSON failed` lines from malformed-save fixtures |
| GDD structure | `bash .claude/scripts/gdd-structure-check.sh` | 0 | 7 GDDs, each `8/8` sections |
| New-doc format | `awk` table-column check on `entity-inventory.md` / `asset-manifest.md`; `rg` placeholder scan | 0 | No column-count mismatches; no `TBD`/`TODO`/`TO BE CONFIGURED` placeholders; 51 shipped rows / 49 cut keys / 0 missing; 79-file census; 196 browser images, no icon hash match |
| Artifact catalog | `bash .claude/scripts/artifact-check.sh --phase pre-production` | 0 | `entity-inventory PRESENT 1`; `asset-spec PRESENT 1`; `ux-design PRESENT 8`; `ux-review NO_CHECK`; `prototype ABSENT`; `create-epics PRESENT 10`; `create-stories PRESENT 63`; `sprint-plan PRESENT 2`; `vertical-slice ABSENT` |
| Shipped artifact | `stat`, `shasum -a 256`, `unzip`, then bundle binary `--headless --quit-after 180` | 0 | 60,040,137 bytes; SHA-256 `5d5d9256eb664445ef01b0445774ec2ee2f384045bf329bd73460e9ad9f6807c`; all three required bundle paths present; boot exit 0 with 0 `SCRIPT ERROR` |
| Fresh export comparison | `godot --headless --path godot --export-release "macOS" /tmp/hl-gate2-fresh-20261205015840.zip` | 0 | Fresh ZIP 60,040,137 bytes; payload PCK SHA-256 `e7e32384a963acc14c2342d05dbb92be3d04e71bf83950bd71f1ef0a42e947f1` and executable SHA-256 `6135ad137facbb26cd73a5f7f7d541d334a84fc81650e870ef075cdd14a129cd`, both byte-identical to the shipped ZIP; ZIP hash differs only by metadata timestamps |
| Config resolution | `bash .claude/hooks/yaml-helper.sh resolve_config …` | 0 | `workflow: standard`; `review_mode: lean`; `qa.level: standard`; `team.size: individual`; `performance.enforce: warn`; `project.stage: Pre-Production`; no system overrides |
| Protected-path status | `git status --short -- project.yaml production/stage.txt production/decisions.jsonl godot docs spec index.html package.json src assets dist` | 0 | Working tree dirty from pre-existing lanes; `project.yaml` stage `Pre-Production`; `production/stage.txt` `Pre-Production`; this lane created only this report |

### Artifact identity

The shipped ZIP and a fresh export from the current source have the same
60,040,137-byte layout and byte-identical game payload:

- shipped PCK SHA-256 `e7e32384…e947f1`
- fresh PCK SHA-256 `e7e32384…e947f1`
- shipped executable SHA-256 `6135ad13…129cd`
- fresh executable SHA-256 `6135ad13…129cd`
- `cmp` on both the PCK and the executable exits 0
- the PCK contains `res://src/rules/sim_clock.gdc`, `"class": &"SimClock"` and
  `res://src/rules/sim_clock.gd`, so the fixed-tick source is in the shipped
  artifact

The ZIP-level SHA-256 differs from a fresh export while the PCK and executable
are identical; the remaining difference is archive metadata (entry timestamps),
not game payload. **Artifact freshness passes on payload identity**, not merely
on the claimed hash.

---

## Blockers

**No hard FAIL blocker**: every required floor artifact is present, the suite is
green, the artifact boots, and no built Vertical Slice exists to trigger the
"slice built with a NO validation" FAIL rule.

Two required gate checks are nevertheless **NOT ASSESSED** and, per Section 6, a
CONCERNS override is not offered until they are produced or run:

1. **Performance** — `project.yaml` has budgets (60 fps, 16.67 ms, 200 draw
   calls, 512 MB; `enforce: warn`) but there is no profiling data in
   `tests/performance/` and no recent `/perf-profile` report for the Godot
   build. The browser/Phaser frame-time tables in `docs/POLISH.md` and
   `docs/QA.md` do not measure this artifact. Run `/perf-profile` or record
   frame-time, draw-call and memory data against these budgets.
2. **Standard-tier director panel** — `workflow: standard` calls for
   `technical-director` + `producer`; this leaf verifier lane cannot spawn native
   subagents. The architecture still records `TD-ARCHITECTURE: NOT ASSESSED` and
   `LP-FEASIBILITY: NOT ASSESSED`. The orchestrator/leader must run the panel
   before any stage write.

Separately, the reverify report's **windowed full-loop replay** is NOT ASSESSED
(`v0.1.0-reverify-2026-12-05.md`, Gate 9): the owner played
`hearthlight-v0.1.0-owner-playtest.zip` (pre-fixed-tick, SHA `a084…`), not the
shipped fixed-tick artifact (SHA `5d5d…`); no recording, screenshots, telemetry
or independent observer exists. It is not a gate-file artifact, but it is the
human evidence that would close concern 3.

Until those inputs exist, the stage should remain **Pre-Production** even if the
user accepts the concerns below.

---

## Concerns Requiring Explicit Acceptance

1. **No Vertical Slice.** No slice build, slice playtest or
   `prototypes/*-vertical-slice/REPORT.md` exists. Recommended, not blocking at
   `standard`, but advancing without one increases the risk of a late design
   pivot.
2. **Art-bible sign-off remains self-assessed, and its performance claim is
   stale.** `design/art/art-bible.md:7` records `CONCERNS (self-assessed)`; §12.2
   O7 records no separate art-director sign-off. Art-bible O1 and
   `design/assets/asset-manifest.md:138` say `project.yaml` has no `performance`
   block, but `project.yaml:29-34` does have one. The sign-off and the stale row
   need acceptance or correction before production art.
3. **Independent fun and core-fantasy evidence is missing.** The only human
   session is a single owner pass; it records no enjoyment, pacing, difficulty
   or replay-intent rating, and its core-fantasy paragraph is a documentation
   synthesis, not an independent description. The shipped fixed-tick artifact
   has not been replayed in a windowed session.
4. **UX approval is recorded, but the spec set is not fully coherent.**
   `ux-review-2026-12-05.md:513-519` says the four revised docs moved to
   APPROVED, yet `interaction-patterns.md`, `hud.md`, `waves.md` and `settings.md`
   still carry `Designed` / `In Design` / `pending /ux-review re-check` status
   lines. The implemented menu screen has no UX spec and is explicitly NOT
   ASSESSED (`:405-409`). Two non-blocking copy advisories remain: the pause
   tooltip omits `/ Esc`, and the `hud.md` sentence about Escape/P pause with an
   armed tower is inaccurate (`:551-564`).
5. **Architecture/control-manifest coherence is improved but not complete.** The
   ADR table is now `Accepted` (`architecture.md:493-498`), the export/test
   Known Risks rows are corrected (`:535-537`), and OQ-01 is closed (`:552`;
   traceability `:54`). But `architecture.md:9` still says all six ADRs are
   `Proposed`; lines 40–41 still say the export fails and the declared test
   target does not exist; lines 425–431 still say `export_presets.cfg` does not
   exist and the export is "not a working build"; line 50 still says there is no
   `docs/engine-reference/` library, although it exists. The control manifest
   also still says all six ADRs are `Proposed`, `naming.*`/`performance.*` are
   absent and `docs/engine-reference/godot/` is absent
   (`control-manifest.md:5-6,22-24,239-243`), contradicting the Accepted ADRs,
   `project.yaml:29-34` and the existing engine-reference directory. OQ-02
   (HLRules fallbacks, Medium) and OQ-04 (save migration, Low) also remain open;
   OQ-03 is distribution/Release. The strict "no unresolved Foundation/Core
   questions" check is therefore partial, even though the High/Core OQ-01 is
   closed.

---

## Verdict: CONCERNS

The required floor is present and the engine, import, smoke, suite and artifact
checks all pass. The fixes since r2 are real: the entity inventory exists, the
UX review has a post-correction APPROVED record, the ADR table and Known Risks
rows are corrected, OQ-01 is closed, and the shipped artifact's payload matches a
fresh export from current source.

The verdict is still **CONCERNS**, not PASS, because five concerns require
explicit acceptance and two required gate checks — performance profiling and the
standard-tier director panel — are **NOT ASSESSED**, with the independent
windowed replay/fun evidence tracked as concern 3. Per the gate rules, the
CONCERNS override is not offered while any required check is NOT ASSESSED; the
stage should stay at Pre-Production until those inputs are produced or the
workflow explicitly waives them.

---

## What Changed Since r2

| Area | r2 | r3 evidence | Disposition |
|---|---|---|---|
| Entity inventory / asset spec | Both absent | `design/assets/entity-inventory.md` and `asset-manifest.md` present; 51 shipped / 49 cut / 0 missing; 79 file census; 196 browser images, no icon hash match | **Cleared** (asset-manifest performance row stale) |
| UX review advisory | Interaction-pattern library NEEDS REVISION; no APPROVED artefact | Post-correction re-review: APPROVED 8/8, C1–C8 PASS; two copy advisories remain; four spec headers stale; menu still NOT ASSESSED | **Partially cleared** |
| Architecture ADR table | All six `Proposed` | Table lines 493–498: all six `Accepted` | **Cleared** |
| Architecture Known Risks | Export cannot run; test target absent | Rows corrected to "export runs but unsigned" and "test target present and green" | **Cleared for those rows** |
| OQ-01 fixed-tick | Open High/Core | Closed 2026-12-05 in `architecture.md:552` and traceability `:54`; `sim_clock.gd` wired in `play.gd:141`; determinism tests pass | **Cleared** |
| `project.godot` | Aspect line reported dropped | Line 28 `window/stretch/aspect="keep"`; line 15 `config/features=PackedStringArray("4.7")`; current file inspected | **Cleared** |
| Shipped artifact | Owner-played pre-fixed-tick zip; rebuild hash claimed | 60,040,137 bytes; SHA `5d5d…`; boot 0; fresh export payload PCK/executable byte-identical to shipped | **Cleared** |
| Reverify report | 8 gates PASS, windowed replay NOT ASSESSED | Re-ran engine/import/smoke/suite/artifact/fresh-export checks; all pass; windowed replay still NOT ASSESSED | **Supported, gap remains** |
| Vertical slice | Absent | Still absent; no `prototypes/` files | **Still open** |
| Art-bible sign-off | CONCERNS (self-assessed) | Still `CONCERNS (self-assessed)`; no independent AD-ART-BIBLE sign-off; performance row now contradicted by `project.yaml` | **Still open** |
| Independent fun/core-fantasy evidence | Owner pass only | Still owner-only; no enjoyment rating; core fantasy is a synthesis; shipped artifact not replayed | **Still open** |
| Architecture internal coherence | ADR table and Known Risks stale | ADR table and Known Risks fixed; `architecture.md` header/runtime/export/engine-reference rows and the control-manifest input section still stale | **Partially cleared** |
| Performance check | Not recorded in r2 | Budgets exist in `project.yaml`; no profiling data; NOT ASSESSED | **New coverage gap** |
| Director panel | Not run in r2 leaf lane | Still not run; standard tier requires technical-director + producer | **Unchanged coverage gap** |

---

## Human Evidence Still Outstanding

1. **Independent windowed playthrough of the shipped fixed-tick artifact**
   (`godot/build/hearthlight-v0.1.0.zip`, SHA `5d5d…`), with the date, tester,
   duration, input method, outcomes and any defects recorded. The current owner
   evidence is for the preserved pre-fixed-tick zip (`a084…`), not this artifact.
2. **Subjective evidence of fun and core fantasy** — enjoyment, pacing,
   difficulty and replay intent, plus an unprompted description that matches the
   core system's Player Fantasy. A second tester or an observer/recording would
   replace the single-owner synthesis.
3. **Independent AD-ART-BIBLE sign-off** — the current verdict is
   `CONCERNS (self-assessed)`; production art needs an art-director review.
4. **Two UX copy decisions** — fix or explicitly accept the pause tooltip
   missing `/ Esc` and the armed-tower pause wording in `hud.md`.
5. **UX spec-set cleanup** — update the four stale status headers and either
   write a menu UX spec or explicitly accept the menu as out of scope.
6. **Architecture/control-manifest regeneration** — correct the stale
   `architecture.md` header/runtime/export/engine-reference rows and regenerate
   `docs/architecture/control-manifest.md` from the Accepted ADRs and the
   current `project.yaml`.
7. **Performance profiling data** — frame time, draw calls and memory against
   60 fps / 16.67 ms / 200 calls / 512 MB; use `/perf-profile` on the shipped
   artifact.
8. **Standard-tier director panel** — technical-director + producer; the
   orchestrator/leader must run it before the stage write.

Release signing/notarisation remains an out-of-scope release risk: the
reverification report records that `codesign` shows only the Godot template
signature and `spctl` rejects the unpacked bundle
(`production/verification/v0.1.0-reverify-2026-12-05.md:33`). It is not counted
against this Production gate.

---

## Chain-of-Verification

Five challenge questions checked — verdict **unchanged** (CONCERNS).

1. **Could any concern be elevated to a blocker?** No required floor artifact is
   missing; the suite passes; the artifact boots; no built slice triggers the
   automatic FAIL rule. The remaining items are recommended-tier, documentation
   coherence, or NOT ASSESSED evidence gaps.
2. **Is each concern resolvable in the next stage?** Yes: the slice, art
   sign-off, independent playtest, UX headers/menu spec, architecture cleanup,
   performance profile and director panel can all be scheduled during
   Production.
3. **Did I soften a FAIL into a CONCERNS?** No. There is no failing test, no
   missing required artifact, and no built slice with a NO validation.
4. **Are there unchecked artifacts that could hide blockers?** [TOOL ACTION]
   Re-ran `artifact-check.sh`, `gdd-structure-check.sh`, the import, the smoke
   boot, the suite, the artifact hash/boot and a fresh export; counted the 51
   entity rows, 49 cut keys, 79-file census and 46 sprint story IDs; all
   required items resolve. The new performance check is NOT ASSESSED, not passed.
5. **Do all concerns together create a blocking problem?** They are
   documentation, recommended-tier and human-evidence gaps; none prevents
   Production work, but the NOT ASSESSED performance and director panel must be
   produced before a CONCERNS override, and the windowed replay/fun evidence is
   needed to close concern 3.

`[TOOL ACTION]` checks: re-read `architecture.md` lines 9, 40–41, 50, 425–431,
493–498, 535–537 and 552; re-read `ux-review-2026-12-05.md` re-review verdicts
and residual issues; compared shipped and fresh PCK/executable hashes.

---

## Protected-Path Status and Scope

- `project.yaml` still reads `project.stage: Pre-Production`; its working-tree
  modifications predate this lane and were not changed by it.
- `production/stage.txt` still reads `Pre-Production`.
- `production/decisions.jsonl`, `godot/`, `docs/`, `src/` and `assets/` show
  pre-existing working-tree changes from earlier lanes; this read-only lane did
  not edit tracked source files under them.
- The Godot import refreshed the untracked `godot/.godot/` cache; the fresh
  export wrote its ZIP to `/tmp` and may refresh the same untracked export cache.
- `production/gate-checks/gate-check-production-2026-12-05-r2.md` was not
  edited.
- No `set-stage.sh` call was made; the orchestrator owns the stage write.
- The only repo file created by this lane is this report; generated caches under
  `godot/.godot/` were refreshed by the required import/export checks.

---

## Sources Read

- `.codex/skills/gate-check/SKILL.md`
- `.codex/skills/gate-check/references/gate-production.md`
- `.codex/skills/gate-check/references/2b-workflow-tier.md`
- `.codex/skills/gate-check/references/3-run-gate-check.md`
- `.codex/skills/gate-check/references/4-assessment.md`
- `.codex/skills/gate-check/references/5-verdict.md`
- `.codex/skills/gate-check/references/6-update-stage.md`
- `.codex/skills/consistency-check/SKILL.md`
- `.codex/skills/project-settings/SKILL.md`
- `.agents/skills/godot-gdscript-headless-testing/SKILL.md`

`docs/consistency-failures.md` does not exist; no domain-specific prior
consistency failures were available.

---

## Accepted Risks

**Accepted by**: project owner (user), 2026-12-05T02:38+05:30.
**Statement**: "concerns accepted".

The owner explicitly accepts the five CONCERNS above and waives the two
NOT ASSESSED checks (Godot performance profiling, standard-tier director panel)
for the Pre-Production -> Production transition. The stage advances to
Production on that acceptance.

What acceptance does **not** change:

- The shipped `godot/build/hearthlight-v0.1.0.zip` has not been replayed in a
  windowed session; that gate remains NOT ASSESSED, not PASS. The owner's
  playthrough applies to the preserved pre-fixed-tick build
  (`hearthlight-v0.1.0-owner-playtest.zip`, SHA-256 `a084…`).
- No vertical slice exists.
- The art-bible sign-off is still self-assessed.
- No independent playtester or fun rating exists.
- The macOS bundle is unsigned and rejected by Gatekeeper.

These are recorded as accepted risk, not as resolved evidence.
