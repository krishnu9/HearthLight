# Evidence Index — HearthLight Godot v0.1.0

**Updated**: 2026-12-05
**Current build**: Godot `4.7.2.stable.official.ed1daf0bf`
**Owner-played artifact**: `godot/build/hearthlight-v0.1.0-owner-playtest.zip`
(60,032,191 bytes; SHA-256
`a0840274772b8a13334d1819adb2dd521311cab12af2d0e60fc3edabee60600e`)
**Shipped artifact**: `godot/build/hearthlight-v0.1.0.zip` — rebuilt 2026-12-05
from the fixed-tick source (60,040,137 bytes; SHA-256
`5d5d9256eb664445ef01b0445774ec2ee2f384045bf329bd73460e9ad9f6807c`); bundle
contents and headless boot verified in `build-artifact-2026-12-05.txt`
**Current suite**: 32 tests, 823 assertions, 0 failed, 0 skipped, exit 0

This index names the evidence that exists for v0.1.0. It separates current
2026-12-05 evidence from older 2026-12-03 records whose counts or dates are
superseded. It does not turn an owner confirmation into an independent test.

## Current evidence

| Evidence | Path | AC IDs it supports | Limits |
|---|---|---|---|
| Owner playtest report | `production/playtests/playtest-v0.1.0.md` | AC-01, AC-06, AC-10, AC-11, AC-15, AC-17 | One owner; no recording, screenshots, independent tester or telemetry |
| Headless suite output | `production/qa/evidence/test-run-2026-12-05.txt` | AC-02, AC-03 (geometry/placement only), AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-17 | Headless rules, save, fixed-step and UI smoke; not a visual, audio or independent playtest |
| Build/artifact verification | `production/qa/evidence/build-artifact-2026-12-05.txt` | Build identity for the artifact used in AC-01/AC-17 evidence; export and artifact boot | Artifact was booted headless; the GUI playthrough is the owner playtest |
| Data audit | `production/qa/evidence/data-audit.md` | AC-04, AC-05, AC-07, AC-08, AC-09 | Historical 2026-12-03 count (21 tests / 483 assertions); data comparisons still apply |
| Dependency / isolation audit | `production/qa/evidence/dependency-audit.md` | AC-16 | Historical 2026-12-03 audit; still applies to the Godot tree |
| Systems index integrity | `production/qa/evidence/systems-index-integrity.md` | Systems-document structure (TR-SI rows), not a gameplay AC | Historical 2026-12-03 check |
| Sprint status | `production/sprint-status.yaml` | Backlog state: 60 Done-with-evidence, 1 Blocked, 2 Cut | Story files may retain older status headers; sprint status is the current plan record |
| Production gate report | `production/gate-checks/gate-check-production-2026-12-05.md` | Gate verdict: CONCERNS, no blockers, five concerns | Predates this evidence index; not edited by this lane |
| Technical Setup → Pre-Production gate | `production/gate-checks/gate-check-pre-production-2026-12-03-r2.md` | Prior gate: PASS, no blockers | Historical 2026-12-03 gate |
| Earlier Pre-Production gate | `production/gate-checks/gate-check-pre-production-2026-12-03.md` | Prior gate: CONCERNS, superseded by the `-r2` report | Historical 2026-12-03 gate |
| Traceability matrix | `docs/architecture/requirements-traceability.md` | TR-to-ADR/implementation mapping; current evidence links in §5 | TR status rows were not changed by this lane |

## AC coverage map (QA plan AC-01..AC-17)

This map states what the retained evidence supports. “Partial” means only the
listed part is evidenced; the remaining part has no retained evidence.

| AC | Case | Current evidence | Coverage |
|---|---|---|---|
| AC-01 | Cold launch → Menu → New Run → wave-1 prep | Owner playtest; artifact boot in build verification | Supported for the owner pass; no independent repeat |
| AC-02 | Board, lanes, village, blocked cells, window marks | Data audit for map geometry; no retained screenshot | Partial — visual layout not evidenced |
| AC-03 | Placement validity and rejection reasons | Headless path tests for blocked cells/lane geometry; owner build | Partial — placement rejection messages not recorded |
| AC-04 | 12 tiers, upgrade, sell refund | Data audit (12/12); `test_economy` | Automated/data supported; upgrade and sell not separately logged in the owner pass |
| AC-05 | Cider ground-only splash, Frost slow, Spear chain/pierce | `test_combat_slow`, `test_combat_splash`, `test_combat_chain`; data audit | Supported headlessly |
| AC-06 | Five targeting modes, default First | `test_targeting_all_modes`, `test_targeting_tie_breaks`, `test_targeting_air_filter`; owner targeting pass | Supported; per-mode owner log not recorded |
| AC-07 | Enemy stats, armour, flying, boss 5-window leak | Data audit (6/6); `test_defeat_run` | Supported headlessly; exact boss-leak manual repeat not recorded |
| AC-08 | 20 wave schedules, previews, boss | Data audit (20/20 waves, preview tag, boss); `test_waves_metadata`; `test_full_loop_victory`; owner full 20-wave run | Partial — schedule and boss exercised; preview UI not separately recorded |
| AC-09 | Gold, bounty, clear bonus, early call | `test_economy`; data audit | Supported headlessly |
| AC-10 | 20 s prep, 1/2/3×, pause | Owner speed and pause; fixed-step `SimClock` and play determinism tests | Partial — manual prep/speed timing not recorded; the OQ-01 traceability row is left for the orchestrator |
| AC-11 | Leak/defeat/victory and exact copy | `test_full_loop_victory` (outcome), `test_defeat_run` (outcome and defeat copy); owner victory and leak defeat | Partial — defeat copy is asserted; victory copy is not separately asserted and no ending screenshot exists |
| AC-12 | HUD copy and controls | `test_ui_structural_smoke` | Partial — structural smoke only; no pixel/copy screenshot |
| AC-13 | Keyboard-only full path | `test_keyboard_only_path` | Partial — full pointer-disconnected manual pass not recorded |
| AC-14 | Contrast, 44 px targets, reduced motion, colourblind | `test_ui_layout_focus_and_settings` | Partial — structural/44 px coverage; contrast and colourblind visual checks not retained |
| AC-15 | Save settings/best across relaunch | `test_save_relaunch_and_bak`; owner save/load | Partial — OS quit/relaunch and menu best-run display not separately recorded |
| AC-16 | No browser assets/code | `production/qa/evidence/dependency-audit.md` | Supported by the 2026-12-03 audit |
| AC-17 | Full victory and defeat runs | `test_full_loop_victory`, `test_defeat_run`; owner both paths | Supported for outcomes; no recorded/screenshot run |

## Gate concern evidence

| Gate concern | Evidence now available | What remains |
|---|---|---|
| Concern 5 — no formal playtest report / core-fantasy description | `production/playtests/playtest-v0.1.0.md` records the session, the nine confirmed loop claims, the core-fantasy synthesis and its evidence limits | No independent tester, recording, screenshots or telemetry |
| Build/export evidence was stale or undocumented | `production/qa/evidence/build-artifact-2026-12-05.txt` records the artifact hash, import, boot, export exit 0 and signing state | The export is not project-signed or notarized |
| Test counts differed across older documents | `production/qa/evidence/test-run-2026-12-05.txt` records 32 tests / 823 assertions / 0 failed | Older 27-test/757-assertion, 21-test/483-assertion and 16-test/347-assertion records are historical |
| Sprint state | `production/sprint-status.yaml`: 60 Done-with-evidence, 1 Blocked, 2 Cut | The 1 Blocked story is the out-of-scope screen-reader/compact claim |

## Historical evidence (2026-12-03)

These files remain in the repository as history. Do not cite their test counts
or session dates as current.

| Evidence | Path | Why it is historical |
|---|---|---|
| Release evidence index | `production/qa/evidence/release-evidence.md` | Records 2026-12-03 and 21 tests / 483 assertions; superseded by this index |
| First build report | `production/first-build-report.md` | Records 2026-12-03, 27 tests / 756 assertions and the old worktree path; not updated by this lane |
| Data audit | `production/qa/evidence/data-audit.md` | Data findings still apply; its 21/483 count is historical |
| Dependency audit | `production/qa/evidence/dependency-audit.md` | Audit still applies; dated 2026-12-03 |
| Systems index integrity | `production/qa/evidence/systems-index-integrity.md` | Check still applies; dated 2026-12-03 |

## Evidence rules

- The current headless result is 32 tests / 823 assertions / 0 failed, exit 0.
- `ERROR: Parse JSON failed` lines in the suite output are expected from the
  malformed-save tests; they do not fail the run.
- The exported app is built with `codesign/codesign=0`. macOS may require
  right-click Open or clearing the quarantine flag on first launch.
- Gatekeeper assessment (`spctl`) rejects the extracted bundle; this is expected
  for an unsigned, non-notarized local build.
- The compact/mobile reflow and per-bus SFX/Music volume are deliberate cuts.
- The screen-reader/compact accessibility claim is blocked, not delivered.
- No telemetry, recording, screenshot or independent playtest exists for v0.1.0.
