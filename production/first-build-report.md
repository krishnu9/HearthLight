# HearthLight — Godot v0.1.0 First Build Report

Status: **Build verification: 8 PASS / 1 NOT ASSESSED — automated checks PASS; windowed full loop NOT ASSESSED. Production gate CONCERNS, no blockers; concerns accepted by the owner and stage advanced to Production.** The automated engine, import, boot, suite, export and protected-path checks pass. The windowed full loop is **NOT ASSESSED for the shipped rebuild**. The owner accepted the five r3 concerns and the two NOT ASSESSED checks on 2026-12-05; a windowed replay of the rebuilt artifact remains outstanding.

- Version: v0.1.0
- Date: 2026-12-05
- Engine: `4.7.2.stable.official.ed1daf0bf` at `/opt/homebrew/bin/godot`
- Repo root: `/Users/krishnupradhan/Developer/HearthLight`
- Stage: Production (`project.yaml:11`, `production/stage.txt`), advanced 2026-12-05 on explicit owner acceptance of the r3 risks
- Build verdict: **PASS for automated build verification; windowed full loop NOT ASSESSED; CONCERNS at the Production gate**

## Verification evidence

| Check | Result | Evidence |
|---|---|---|
| Godot detected/pinned | PASS | `godot --version` = `4.7.2.stable.official.ed1daf0bf`; `project.yaml` engine.version `"4.7.2"` (`production/verification/v0.1.0-reverify-2026-12-05.md`, Gate 1) |
| `godot --headless --path godot --import` | PASS (exit 0) | 0 `SCRIPT ERROR`, 0 `ERROR:`; `[ DONE ] first_scan_filesystem`, `[ DONE ] loading_editor_layout` (`v0.1.0-reverify-2026-12-05.md`, Gate 2) |
| `godot --headless --path godot --quit` | PASS (exit 0) | Only the engine banner; 0 `SCRIPT ERROR`, 0 `ERROR:` (`v0.1.0-reverify-2026-12-05.md`, Gate 3) |
| Headless test suite | PASS (exit 0) | `RESULTS passed=823 failed=0 skipped=0`; `TESTS executed=32`; 32 `PASS`; 0 `SCRIPT ERROR`; 8 expected `Parse JSON failed` lines from malformed-save fixtures (`production/qa/evidence/test-run-2026-12-05.txt`) |
| macOS export artifact | PASS | `godot/build/hearthlight-v0.1.0.zip`; 60,040,137 bytes; SHA-256 `5d5d9256eb664445ef01b0445774ec2ee2f384045bf329bd73460e9ad9f6807c`; export exit 0 (`production/qa/evidence/build-artifact-2026-12-05.txt`, Addendum; `v0.1.0-reverify-2026-12-05.md`, Gate 5) |
| Bundle contents | PASS | 6 entries: universal `HearthLight.app/Contents/MacOS/HearthLight` (170,132,160 bytes), `Contents/Resources/HearthLight.pck` (187,692 bytes), `Info.plist` (1,777 bytes), `icon.icns`, `PrivacyInfo.xcprivacy`, `PkgInfo`; all three required paths present; bundle binary boot exit 0 with 0 `SCRIPT ERROR` (`v0.1.0-reverify-2026-12-05.md`, Gate 5) |
| Windowed full loop | **NOT ASSESSED for the shipped rebuild** | The owner played the preserved pre-fixed-tick zip `godot/build/hearthlight-v0.1.0-owner-playtest.zip` (60,032,191 bytes; SHA-256 `a0840274772b8a13334d1819adb2dd521311cab12af2d0e60fc3edabee60600e`). The shipped zip is the fixed-tick rebuild (SHA-256 `5d5d9256…`). The delta is SimClock only, and the headless full loop plus determinism tests pass (`v0.1.0-reverify-2026-12-05.md`, Gate 9; `production/playtests/playtest-v0.1.0.md`) |
| No copied TS/JS/HTML/CSS/art/audio | PASS | Asset scan outside `godot/.godot/`: 0 matches for `.ts`, `.js`, `.html`, `.css`, `.png`, `.mp3`, `.ogg`, `.wav`; only `godot/icon.svg`, an original 128×128 icon not copied from the browser pipeline; 196 browser images hashed with no identical copy (`v0.1.0-reverify-2026-12-05.md`, Gate 7; `design/assets/asset-manifest.md` §4.2) |
| Protected JS paths unchanged | PASS | Scoped `git status --short -- src assets dist index.html package.json docs/REVIEW.md` = 55 entries; `diff` against the captured 55-entry baseline exit 0; 0 new paths. The tree was already dirty before this run, so this report does not claim it is clean (`v0.1.0-reverify-2026-12-05.md`, Gate 7) |
| `production/first-build-report.md` updated | PASS | This file |

The shipped artifact is built from the fixed-tick source. The PCK and executable in the shipped ZIP are byte-identical to a fresh export from the current source; only ZIP metadata timestamps differ (`production/gate-checks/gate-check-production-2026-12-05-r3.md`, Artifact identity).

## CCGS gate — Pre-Production → Production (CONCERNS, no blockers)

Gate history on 2026-12-05:

| Gate | Verdict | Concerns | Blockers |
|---|---|---|---|
| r1 | CONCERNS | 5 | None |
| r2 | CONCERNS | 6 | None |
| r3 (final recorded) | CONCERNS | 5 | None |

The r3 gate found every required floor artifact present (sprint plans, 7/7 MVP GDDs with 8/8 sections, master architecture, six Accepted ADRs, control manifest, 10 epics, 63 stories) and no hard FAIL blocker. The final recorded verdict is **CONCERNS, no blockers** (`production/gate-checks/gate-check-production-2026-12-05-r3.md`).

The five r3 concerns requiring explicit acceptance are:

1. No Vertical Slice.
2. Art-bible sign-off remains `CONCERNS (self-assessed)`, and its performance claim is stale.
3. Independent fun and core-fantasy evidence is missing; the shipped fixed-tick artifact has not been replayed in a windowed session.
4. UX approval is recorded, but the spec set is not fully coherent; the implemented menu has no UX spec and remains NOT ASSESSED, and two copy advisories remain.
5. Architecture/control-manifest coherence was improved but not complete at r3.

Two required gate checks are also **NOT ASSESSED**: performance profiling and the standard-tier director panel (`TD-ARCHITECTURE`, `LP-FEASIBILITY`, `TD-MANIFEST` all recorded NOT ASSESSED). The owner explicitly waived both, together with the five CONCERNS, on 2026-12-05 (`gate-check-production-2026-12-05-r3.md`, Accepted Risks).

Stage state: `project.yaml:11` and `production/stage.txt` both read **Production** after `set-stage.sh "Production"` (exit 0).

## What was built

- `godot/src/rules/`: `path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`, `waves.gd`, `save.gd`, `sim_clock.gd` — pure `RefCounted` rules.
- `godot/src/data/`: `towers.gd`, `enemies.gd`, `waves.gd`, `map_data.gd` — typed design data.
- `godot/src/autoload/`: `game_state.gd`, `audio_bus.gd`, `theme.gd`.
- `godot/scenes/` and `godot/ui/`: menu, board, HUD, towers, enemies, projectiles, impact FX, endings, settings, build cards, window marks, theme.
- `godot/tests/test_runner.gd`: 32 headless tests / 823 assertions.
- Design and production records: 7 MVP GDDs, 7 UX documents plus the accessibility baseline, art bible, architecture with six Accepted ADRs, control manifest, traceability matrix, 10 epics / 63 stories, 2 sprint plans, entity inventory, asset manifest, playtest report, evidence index and gate reports.

The entity inventory records 51 shipped placeholder rows (12 tower tiers, 6 enemies, 4 projectiles, 1 impact effect, 11 world elements, 17 HUD/UI elements), 49 cut browser art keys and 0 missing (`design/assets/entity-inventory.md`). The asset manifest records 79 project files, one original SVG icon, zero gameplay textures and no copied browser art (`design/assets/asset-manifest.md`).

## Definition-of-Done status

| DoD gate | Status | Evidence |
|---|---|---|
| Godot binary detected + pinned | PASS | `4.7.2.stable.official.ed1daf0bf`; `project.yaml` engine `"4.7.2"` |
| Headless import exits 0 with 0 script errors | PASS | Gate 2, exit 0, 0 `SCRIPT ERROR` |
| Headless quit exits 0 | PASS | Gate 3, exit 0 |
| Headless suite: 32 tests / 823 assertions / 0 failed / 0 skipped | PASS | `test-run-2026-12-05.txt` |
| macOS export artifact | PASS | `godot/build/hearthlight-v0.1.0.zip`; 60,040,137 bytes; SHA-256 `5d5d9256eb664445ef01b0445774ec2ee2f384045bf329bd73460e9ad9f6807c` |
| Bundle contents | PASS | Universal binary + `.pck` + `Info.plist` present; binary headless boot exit 0 |
| Windowed full loop | **NOT ASSESSED for the shipped rebuild** | Owner played preserved pre-fixed-tick zip SHA `a084…`; shipped zip is fixed-tick rebuild SHA `5d5d…` |
| No TS/JS/HTML/CSS/art copied into `godot/` | PASS | Gate 7 asset scan 0 matches; original `godot/icon.svg` only |
| Protected JS paths unchanged | PASS | 55-entry scoped status matches baseline; `diff` exit 0 |
| `production/first-build-report.md` updated | PASS | This file |

## What changed since the first report

**History:** the 2026-12-03 report recorded 27 tests / 756 assertions, a 57 MB artifact and an agentty worktree path. Those figures are superseded and are not current. The old worktree path has been removed from this report.

1. **Fixed-tick OQ-01 closure.** OQ-01 is closed 2026-12-05: `SimClock` uses a 1/60 s step with an 8-step catch-up clamp and is wired into `godot/scenes/play.gd` (`docs/architecture/architecture.md:553`; `docs/architecture/requirements-traceability.md:54`; `production/decisions.jsonl`, OQ-01 entries).
2. **Five new determinism tests.** `test_sim_clock_frame_rate_invariance`, `test_sim_clock_speed_scaling`, `test_sim_clock_pause_and_clamp`, `test_sim_clock_sequence_determinism` and `test_play_fixed_step_determinism` pass (`production/qa/evidence/test-run-2026-12-05.txt`).
3. **Rebuilt artifact.** The owner-played pre-fixed-tick zip was preserved as `godot/build/hearthlight-v0.1.0-owner-playtest.zip`; the DoD path `godot/build/hearthlight-v0.1.0.zip` was rebuilt from the fixed-tick source (`production/qa/evidence/build-artifact-2026-12-05.txt`, Addendum; `production/decisions.jsonl`).
4. **Playtest report.** `production/playtests/playtest-v0.1.0.md` records one owner full-loop pass with nine confirmed behaviours, no enjoyment/pacing/difficulty ratings, no recording, no screenshots, no telemetry and no independent tester.
5. **Evidence index and raw evidence.** `production/qa/evidence/README.md`, `test-run-2026-12-05.txt` and `build-artifact-2026-12-05.txt` record the 32/823/0/0 suite, artifact identity and evidence limits.
6. **Entity inventory and asset manifest.** `design/assets/entity-inventory.md` and `design/assets/asset-manifest.md` record 51 shipped placeholder rows, 49 cut browser keys, 0 missing, a 79-file census and no copied art.
7. **UX corrections and re-review.** C1–C8 were cleared; the post-correction re-review records **APPROVED 8 / NEEDS REVISION 0** across the eight reviewed documents (`design/ux/ux-review-2026-12-05.md:37-41, 513-519`). The implemented menu screen still has no UX spec and is NOT ASSESSED; two non-blocking copy advisories remain.
8. **Architecture coherence fixes.** The ADR table and Known Risks rows were corrected, OQ-01 was closed, and the control manifest was regenerated from the Accepted ADRs and current `project.yaml` (`docs/architecture/architecture.md:9, 493-499, 535-538, 553`; `docs/architecture/control-manifest.md:7, 22-25`).

## Decisions (highlights; full log in `production/decisions.jsonl`)

- **Model routing:** `opencode-go/deepseek-v4.1-flash` for every lane. `deepseek-v4.1-pro` was not exposed by the runtime; Flash supports low/high/max only, so `medium` requests were mapped to `high` and the substitution was recorded rather than silently changed.
- **Spawn surface:** native `spawn_agent` with explicit `agent_type`, `model`, `reasoning_effort` and `fork_context=false`; children owned disjoint write sets and returned their Skills-read paths.
- **Artifact preservation:** the owner-played zip was copied, not moved, to `hearthlight-v0.1.0-owner-playtest.zip`; the shipped path was rebuilt from fixed-tick source so the DoD artifact matches the current source.
- **Stage advance:** the owner accepted the r3 CONCERNS and the two NOT ASSESSED checks on 2026-12-05; `set-stage.sh "Production"` wrote both `project.yaml` and `production/stage.txt`. Acceptance is recorded as risk, not as evidence.
- **OQ-01 boundary:** a pure `RefCounted` `SimClock` in the rules layer, with a 1/60 s step and 8-step clamp, keeps the timing logic headless-testable without changing existing rules APIs.
- **Protected JS baseline:** captured 55 pre-existing modifications under `src/`, `assets/` and `package.json`; none were created by this run and none were reverted.

## Cuts and remaining gaps

| Item | Status | Evidence |
|---|---|---|
| Compact/mobile reflow | Cut for the desktop macOS v0.1.0 target; do not claim compact support | `production/playtests/playtest-v0.1.0.md:117`; `production/qa/evidence/README.md:90` |
| Per-bus SFX/Music volume | Cut; the version-1 save stores one master volume | `production/decisions.jsonl` (TR-UI-09 cut); `production/playtests/playtest-v0.1.0.md:118` |
| Screen-reader/compact accessibility claim | Blocked, not delivered; 1 blocked story | `production/qa/evidence/README.md:28, 66, 91` |
| Vertical slice | Absent; recommended, not blocking at standard | `gate-check-production-2026-12-05-r3.md`, Concern 1 |
| Art-bible sign-off | `CONCERNS (self-assessed)` 2026-12-03; APPROVE only for v0.1.0 placeholders | `design/art/art-bible.md:7, 875-899`; r3 Concern 2 |
| Independent playtester | None; one owner pass, no recording, screenshots or telemetry | `production/playtests/playtest-v0.1.0.md:144-150` |
| Performance profiling | **NOT ASSESSED** against 60 fps / 16.67 ms / 200 draw calls / 512 MB | r3 Quality Check 13 and Blockers; `project.yaml:29-34` |
| Standard-tier director panel | **NOT ASSESSED**; technical-director + producer not run | r3 Blockers; `architecture.md:10-11`; `control-manifest.md:9` |
| macOS bundle signing | Unsigned and not notarized; Gatekeeper rejects the extracted bundle in this environment | `v0.1.0-reverify-2026-12-05.md`, Limit 2; `build-artifact-2026-12-05.txt` |

## Post-gate fixes

The r3 gate found stale statements in the architecture document, the control manifest and four UX specification status headers. Those were corrected after r3:

- `docs/architecture/architecture.md:9` now records all six ADRs as `Accepted`; the export/runtime rows now describe the working unsigned build (`:423-432`); the engine-reference library is recorded as present (`:50`).
- `docs/architecture/control-manifest.md:7` now records all six ADRs as `Accepted`; the inputs section records `naming.*` and `performance.*` as configured and the engine-reference directory as present (`:22-25`).
- All seven `design/ux/` documents now carry `Status: APPROVED`; the review records 8/8 APPROVED after C1–C8.

**No r4 gate was run.** The r3 report remains the final recorded gate verdict, and this report does not treat the post-r3 edits as a new gate pass.

Residual documentation drift remains outside those corrections: `docs/architecture/requirements-traceability.md:8-9` still says all six ADRs are `Proposed` and the project stage is `Concept`; `production/sprints/sprint-002.md:30-31` still says the ADRs are `Proposed` and the macOS export preset is absent; `design/art/art-bible.md:607-612` and `design/assets/asset-manifest.md:138` still say `project.yaml` has no performance block, contradicted by `project.yaml:29-34`; `godot/README.md:151-153` still says the checked-in artifact is the owner-played build, contradicted by the build-artifact addendum. These do not change the artifact or suite results, but they mean the documentation set is not fully coherent.

## What is still required

1. **Done — risk acceptance.** The owner accepted the five r3 concerns and waived the two NOT ASSESSED checks (performance profiling, standard-tier director panel) on 2026-12-05; the acceptance is recorded in `gate-check-production-2026-12-05-r3.md` under Accepted Risks. Acceptance is not evidence: the concerns remain open risks.
2. **Outstanding — windowed replay of the rebuilt zip.** Play `godot/build/hearthlight-v0.1.0.zip` (60,040,137 bytes; SHA-256 `5d5d9256eb664445ef01b0445774ec2ee2f384045bf329bd73460e9ad9f6807c`) through the full loop and record the date, tester, duration, input method, outcomes and any defects. Until then the windowed gate is NOT ASSESSED, not PASS. An independent tester or an observer/recording would replace the single-owner evidence.
