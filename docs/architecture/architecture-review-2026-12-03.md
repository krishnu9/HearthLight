# Architecture Review — HearthLight Godot Rebuild

> **Review date**: 2026-12-03
> **Scope**: `docs/architecture/architecture.md`, ADR-0001 … ADR-0006, all GDDs and UX specs, `godot/src/rules`, `godot/src/data`, `godot/src/autoload`, `godot/scenes`, `godot/ui`, `godot/project.godot`, `project.yaml`
> **Engine**: Godot 4.7.2 (GDScript, 2D, `gl_compatibility`)
> **Mode**: Full review (coverage, consistency, engine, RTM)
> **Reviewer lane**: architecture + code review (read-only on game code)
> **Execution mode**: autonomous (`project.yaml modes.automation: autonomous`)

---

## Verdict

**CONCERNS** — for the standard Technical Setup gate.

The architectural shape is coherent and the artefact set now exists: a master
architecture document, six foundation ADRs, a frozen rules API, the full
requirement registry and matrix, a control manifest, a headless test runner, and
CI. The rules/presentation split, typed-code data layer, two-autoload design and
JSON save shape are consistent with the GDDs.

The gate is not PASS for four reasons:

1. **The rules facade masks failures.** `HLRules` names stale paths, caches a
   failed lookup permanently, and duplicates every rule as a fallback that is
   treated as a normal path (BLOCKING).
2. **The save path can lose data silently.** Writes are in place, the open error
   is discarded and `store_string` is unchecked (BLOCKING).
3. **Compact/narrow layout has no architectural coverage.** Six UX acceptance
   blocks and the accessibility checklist require it; there is no ADR and no
   code (BLOCKING for release sign-off; the architecture lane owns the decision).
4. **All six ADRs are `Proposed`.** The manifest, registry and stories rest on
   decisions no one has accepted (BLOCKING for story-ready status).

The engine choice is safe: every API in use is stable Godot 4.x, and no
post-cutoff or experimental feature is present. Engine compatibility is not the
risk; dispatch robustness and requirement coverage are.

---

## Evidence

| Check | Command | Result |
|---|---|---|
| Engine version | `godot --version` | `4.7.2.stable.official.ed1daf0bf` |
| Project import | `godot --headless --path godot --import` | Exit 0 |
| Smoke run | `godot --headless --path godot --fixed-fps 60 --quit-after 300` | Exit 0; no `SCRIPT ERROR` or `ERROR:` lines |
| Declared tests | `godot --headless --path godot --script res://tests/test_runner.gd` | Exit 0; 16 tests, 347 assertions, 0 failed |
| Export preset | `ls godot/export_presets.cfg` | **Absent** |
| CI workflow | `.github/workflows/tests.yml` | Present; imports the project then runs the runner |
| Registry schema | Ruby `YAML.load_file` | 182 TRs, unique; 155 covered / 17 partial / 10 gap |
| Source references | Ruby source/anchor check | All GDD anchors resolve; UX ACs resolve positionally |
| Module paths | Ruby path check | All referenced modules exist |

The review ran the runtime checks above. It did not run the game interactively,
the macOS export (no preset), or a manual accessibility pass.

---

## Stage 1 — Specification Compliance

### 1.1 Requirement coverage

182 requirements were extracted: 86 GDD acceptance criteria (GC, PA, TG, WV, CB,
EC, SV), 18 UI GDD criteria, 6 systems-index criteria, 64 UX acceptance bullets
and 8 accessibility checklist items.

| Bucket | Total | Covered | Partial | Gap |
|---|---:|---:|---:|---:|
| Gameplay core | 86 | 78 | 7 | 1 |
| UI and UX | 82 | 65 | 9 | 8 |
| Accessibility | 8 | 6 | 1 | 1 |
| Systems index | 6 | 6 | 0 | 0 |

Findings:

- **The gameplay core is well covered.** Rules, data and run orchestration map
  cleanly to ADR-0001/0002/0006. The one gameplay gap is TR-EC-12, which is a
  design-evidence criterion (browser balance checker) and has no engine
  counterpart by design.
- **The presentation surface is under-specified architecturally.** 47 of 182
  requirements have no ADR, almost all of them HUD, settings, endings and
  accessibility. Layout, focus, palette and target sizes are governed by UX
  prose only, with no accepted decision record.
- **Compact layout is a hard coverage gap.** TR-UXB-10, TR-UXH-12, TR-UXT-10,
  TR-UXW-11, TR-UXS-10, TR-UXE-11 and TR-ACC-08 all fail. The UX specs label
  these "blocked until implemented", but the acceptance blocks are still
  normative and the accessibility checklist says they "must not be claimed as
  passing".
- **Per-bus audio is a normative conflict.** GDD UI-09 requires Master, SFX and
  Music volume (`design/gdd/ui.md:292`); the version-1 save stores one `volume`
  (`docs/architecture/adr-0005-save-format-versioning.md:76`,
  `godot/src/rules/save.gd:9-20`); the settings panel builds Master only
  (`godot/ui/settings_panel.gd:45-52`). No ADR resolves it.

### 1.2 Intended problem solved

The architecture answers the questions Technical Setup must answer: where
calculations live, how design data is represented, which globals exist, which
renderer/export target is chosen, how the save is shaped and versioned, and how
presentation reaches rules. The rules API is frozen and mirrored by `HLRules`.

No unrequested product behavior was found. The browser project is not imported,
no network path exists, and the build loads no external asset.

### 1.3 Root-cause guard

Three patterns fail the guard. They are fallbacks that hide a broken primary
path rather than repair it:

1. `HLRules` fallbacks duplicate the rules layer and are reached whenever a path
   or method lookup fails, with no test failing as a result
   (`godot/scenes/rules_bridge.gd:8-44`).
2. `HLApp` returns silent defaults (220 gold, 20 windows, 1.0 speed) when an
   autoload is missing (`godot/scenes/app_bridge.gd:24-40`), with no boot
   assertion.
3. `SaveService.save()` returns silently when the file cannot be opened and
   ignores the write result (`godot/scenes/save_service.gd:82-88`).

Each is listed below with the minimal root-cause repair.

---

## Findings

### BLOCKING

#### B-1 — `HLRules` stale paths, permanent null cache and duplicated rule layer

**File:** `godot/scenes/rules_bridge.gd:8-18`, `:36`, `:40-44`

**Issue:** `RULE_PATHS` names `path_rules.gd`, `targeting_rules.gd`,
`economy_rules.gd`, `combat_rules.gd`, `wave_rules.gd` and `save_rules.gd`, but
the real files are `path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`,
`waves.gd` and `save.gd`. Resolution therefore depends on the
`DirAccess` substring scan (`:31-35`). `_scripts[key] = found` (`:36`) stores
`null` when resolution fails, and `_scripts.has(key)` then returns that `null`
for the rest of the session. Every entry point supplies a fallback that mirrors
the rule implementation.

**Impact:** A rename or a transient load failure silently selects a second
implementation. The board keeps running with plausible but potentially wrong
numbers, and no test fails because the fallback is contract-shaped. This is
exactly the failure ADR-0006 exists to prevent, and it violates ADR-0006's
"cache only successes", "use the real files" and "fallbacks must fail tests"
requirements.

**Root cause:** The primary contract (exact path + method presence) was never
repaired. The compatibility layer became the normal path.

**Fix:** Point `RULE_PATHS` at the real six files; cache only a non-null
`Script`; add a headless assertion that all six keys resolve and expose the
`API.md` methods; add facade-vs-rule parity tests over fixed inputs; then delete
the fallbacks or keep them only for a documented external boundary with a
visible failure.

---

#### B-2 — Non-atomic save with silent failure

**File:** `godot/scenes/save_service.gd:82-88` (and `:10-24`)

**Issue:** `save()` opens the live path with `FileAccess.WRITE`, returns silently
when `open()` fails, and ignores the boolean result of `store_string`. There is
no temp file, no `.bak`, no `Error` return and no player-visible failure. A crash
mid-write can truncate the record; a read-only or full disk looks like a
successful save.

**Impact:** Settings and best-run progress can be lost, and the player is told
nothing. ADR-0005 records this as a risk and defers atomic writes; the UX spec
records silent write failure as gap 8. The root-cause guard treats silent error
swallowing as a blocker.

**Fix:** Write `path + ".tmp"`, keep the previous record as `.bak`, rename into
place, check every returned `Error`, return it to the caller, and surface a
visible failure. Keep the version-1 schema; this is a write-path repair, not a
migration.

---

#### B-3 — Compact/narrow layout has no decision and no implementation

**Files:** `godot/project.godot` display block (1280×720, `stretch/mode="canvas_items"`, `aspect="keep"`); no viewport-size branch anywhere in `godot/`; `design/ux/hud.md:503-520`, `design/ux/build.md`, `design/ux/settings.md`, `design/ux/tower-panel.md`, `design/ux/waves.md`, `design/ux/endings.md` compact clauses; `design/accessibility-requirements.md:292-307`

**Issue:** Every screen is a fixed 1280×720 layout. `aspect="keep"` scales and
letterboxes a smaller window, so a 44 px target becomes 35.2 px at 1024×768 and
27.5 px at 800×600. The bottom-sheet/two-row contract in the UX specs is neither
implemented nor recorded as an accepted scope cut, and there is no ADR for
layout adaptation.

**Impact:** Seven acceptance criteria cannot pass, including the release-level
44×44 target rule. This is a coverage failure, not a polish item.

**Handoff:** The **architect lane** must choose and record the responsive
strategy (breakpoint, container strategy, whether compact is in v0.1.0). The
manifest and matrix should then point at that ADR. The code lane implements it.
Until then, no story may claim compact support.

---

#### B-4 — All ADRs are `Proposed`; no acceptance record

**Files:** `docs/architecture/adr-0001-rules-presentation-boundary.md:3-4` …
`docs/architecture/adr-0006-hlrules-facade-static-dispatch.md:3-4`;
`docs/architecture/architecture.md` document status

**Issue:** Every ADR is `Proposed`, and no `TD-ARCHITECTURE` gate was run
(architecture.md records `NOT ASSESSED`). The control manifest is therefore
built from unaccepted decisions, and `/create-stories` would embed rules that
can still change.

**Impact:** Story-ready status is blocked. The registry and manifest are useful
as review evidence but cannot be treated as the accepted rule set.

**Fix:** Accept or revise ADR-0001 … ADR-0006, update their `Status`, then
regenerate the manifest and registry header. Record the gate verdict in
`architecture.md`.

---

### HIGH

#### H-1 — UI-09 (Master/SFX/Music) conflicts with the save schema and settings UI

**Files:** `design/gdd/ui.md:292`; `docs/architecture/adr-0005-save-format-versioning.md:76`; `godot/src/rules/save.gd:9-20`; `godot/ui/settings_panel.gd:45-52`; `godot/src/autoload/audio_bus.gd:9-13`

**Issue:** The GDD requires three volume controls. The save record stores one
`volume`. The settings panel renders one Master slider. `AudioBus` creates
`SFX` and `Music` buses but never exposes their volume.

**Impact:** A normative UI requirement cannot pass. Adding the sliders without a
schema change would silently fail to persist them.

**Fix:** The architecture lane decides the schema (additive `sfx_volume` /
`music_volume` with a version bump and migration, or an explicit scope cut).
The code lane then adds the controls and bus setters. Do not ship dead sliders.

---

#### H-2 — No tests for the facade, save service or UI; ADR-0006/0003 validation criteria unmet

**Files:** `godot/tests/test_runner.gd:16-33`; `.github/workflows/tests.yml`

**Issue:** The 16 tests exercise the six rule modules directly. Nothing calls
`HLRules`, `SaveService`, `HLApp`, the HUD or a scene. ADR-0006 requires a
headless check that all six keys resolve and every `API.md` method exists, plus
parity fixtures; ADR-0003 requires a boot assertion that both autoloads exist.
None exist.

**Impact:** The two blocking failure modes (B-1 dispatch drift, B-2 save failure)
are invisible to CI. The passing suite overstates confidence.

**Fix:** Add facade resolution/method/parity tests, an autoload boot assertion,
and save round-trip + corrupt-primary + `.bak` recovery tests. Keep them in the
existing runner so CI covers them.

---

#### H-3 — The declared macOS build cannot run

**Files:** `project.yaml:23`; `godot/export_presets.cfg` (absent)

**Issue:** `project.yaml` declares
`godot --headless --path godot --export-release "macOS" ...`, but no export
preset exists and the export-template directory is empty. ADR-0004 records this
as a known gap.

**Impact:** No release artifact can be produced; the build command is invalid as
declared.

**Fix:** Add the `macOS` preset, install 4.7.2 templates, and verify by launching
the artifact. Record the result in release evidence. Do not treat the command's
exit code alone as proof.

---

### MEDIUM

#### M-1 — `SaveRules.deserialize` accepts any version

**File:** `godot/src/rules/save.gd:31-35`

**Issue:** `deserialize()` parses JSON, rejects only a non-dictionary root, and
passes any version to `sanitize()`, which rewrites `version` to 1. The
version-1 guard exists only in `HLRules.save_deserialize`
(`godot/scenes/rules_bridge.gd:283-287`).

**Impact:** A direct `SaveRules` caller (a test, a future tool, or any code that
bypasses the facade) silently reads a version-2 record instead of rejecting it.
That violates ADR-0005 and SV-08 on that path.

**Fix:** Put the version check in `SaveRules.deserialize` and have the facade
delegate to it, so the rule module and the facade enforce the same contract.

---

#### M-2 — `WindowMarks` overwrites its own minimum size and can overlap the label

**Files:** `godot/ui/window_marks.gd:9`, `:21-25`; `godot/scenes/hud.gd:82`

**Issue:** `hud.gd` sets 164×44, then `WindowMarks._ready()` resets
`custom_minimum_size` to 112×44. The drawn grid is 10 columns × 16 px plus a
2 px origin, about 162 px wide.

**Impact:** The control's layout box is up to 50 px narrower than its drawing.
The marks can visually overlap the `Windows lit {n} / 20` label, failing TR-UI-01
and TR-UXH-03 at the base resolution.

**Fix:** Size the control once from the drawn grid (a constant in `WindowMarks`),
remove the host override, and add a 1280×720 layout check.

---

#### M-3 — Start values, wave cap and story waves are duplicated across layers

**Files:** `godot/src/autoload/game_state.gd:6`;
`godot/src/rules/economy.gd:6`; `godot/scenes/app_bridge.gd:26`, `:31`;
`godot/scenes/play.gd:55`, `:776`; `godot/scenes/hud.gd:328`, `:331`;
`godot/scenes/ending.gd:52`

**Issue:** `START_GOLD` is declared in both `GameState` and `EconomyRules`; the
facade fallbacks repeat 220 and 20; `play.gd` clamps `wave > 20` with a literal
and carries a `[1, 10, 20]` story list; HUD and ending hardcode `/ 20`.
`WaveRules`/`WaveData` already own the wave count and story beats.

**Impact:** A tuning change can drift between modules, violating ADR-0002's
"one source per value". A future 25-wave experiment would half-work.

**Fix:** Keep `EconomyRules.START_GOLD` as the owner and have `GameState` read
it (or vice versa through one constant module); read the wave total from
`HLRules.wave_total()` / `WaveRules`; remove the literal story list in favour of
`WaveRules.story_beat`.

---

#### M-4 — Volume slider writes the save on every value tick

**Files:** `godot/ui/settings_panel.gd:51`, `:119-120`;
`godot/scenes/save_service.gd:47-51`

**Issue:** `value_changed` fires for each 0.01 step during a drag, and each
event calls `SaveService.set_volume`, which writes the file. ADR-0005 says
"write on change end, not per frame"; SV-12 says settings writes must not occur
per frame.

**Fix:** Debounce or write on drag end / focus loss, and keep the immediate
audio change separate from the persistence write.

---

#### M-5 — `HLApp` silent autoload fallbacks with no boot assertion

**File:** `godot/scenes/app_bridge.gd:24-40`

**Issue:** When `GameState` or `AudioBus` is missing, reads return 220, 20, 0 or
1.0 and writes are no-ops. There is no startup check, so a broken autoload
registration presents as a playable game that loses gold and audio silently.
ADR-0003's mitigation ("add a boot assertion") is not implemented.

**Fix:** Assert both autoloads at boot (and fail loudly in debug); keep the
fallbacks only for headless parse/check contexts, with a logged warning.

---

#### M-6 — Frame-delta simulation with no fixed-tick decision

**File:** `godot/scenes/play.gd:134` (`var dt := delta * HLApp.speed()`),
`:136-156`

**Issue:** The run has no accumulator. Movement, cooldowns, spawning and prep
time all scale by render delta. `architecture.md` records this as a required
Core ADR (OQ-01), but no ADR exists.

**Impact:** Behaviour and balance are frame-rate sensitive, and replay or
deterministic testing is impossible. GC-10's game-time semantics still hold, so
this is a design/verification risk rather than a current acceptance failure.

**Fix:** The architecture lane records the fixed-tick decision and its scope;
the code lane adds the accumulator or explicitly accepts the current model.

---

#### M-7 — `ThemeData` is documented as an autoload and extends `Node`

**Files:** `godot/src/autoload/theme.gd:1-2`; `godot/src/rules/API.md:292-343`;
`godot/project.godot` `[autoload]`

**Issue:** `API.md` groups `ThemeData` under "Autoloads and design tokens" and
shows `extends Node`, but only `GameState` and `AudioBus` are registered.
ADR-0003 says `ThemeData` stays a static class.

**Impact:** Readers and story authors can assume a singleton that does not
exist. A future `ThemeData.some_method()` on a non-static member would fail at
runtime.

**Fix:** Correct the `API.md` heading/description; keep `ThemeData` static-only
or change it to `RefCounted` so it cannot be added to the tree by accident.

---

### LOW

#### L-1 — `BuildCard` size disagrees with its host

**Files:** `godot/ui/build_card.gd:19`; `godot/scenes/hud.gd:142`

`setup()` sets 280×62; the HUD overrides to 270×54. The UX spec records this as
open question 2. Pick one owner for the card size.

#### L-2 — Presentation text duplicates the wave/window totals

**Files:** `godot/scenes/hud.gd:328`, `:331`; `godot/scenes/ending.gd:52`

`Windows lit %d / 20`, `Wave %d / 20` and the ending result line should read the
owned totals (`GameState.WINDOW_TOTAL`, `HLRules.wave_total()`); this is the
presentation half of M-3.

#### L-3 — 12–13 px text and hard-coded English

**Files:** `godot/ui/settings_panel.gd:55`;
`godot/scenes/hud.gd` label sizes; no `tr()` usage

The accessibility spec already records the text-size and localisation gaps. They
are not new defects, but a story that adds copy should not deepen them.

#### L-4 — Per-tone audio nodes allocate per shot

**File:** `godot/src/autoload/audio_bus.gd:36-67`

`play_tone()` creates an `AudioStreamPlayer` and a `Timer` per call. At the
current fire rate this is bounded and acceptable; a pooled player is the fix if
profiling ever shows GC pressure.

---

## Stage 2 — Quality, Security, Performance

### Correctness

- The rule modules match `API.md` and the tests pass (347 assertions).
- Projectile, targeting and splash paths correctly avoid mutating candidates.
- Defeat precedence is correct: the windows check runs before `_finish_wave`
  (`godot/scenes/play.gd:146-156`).
- The ending is terminal: `_ended` gates input and processing
  (`godot/scenes/play.gd:176-215`), and Escape does nothing there.
- Save sanitization handles missing/wrong-typed fields, clamps volume and bounds
  best values (`godot/src/rules/save.gd:37-100`).

### Security

- No hardcoded secrets, tokens or credentials.
- No network, IPC or browser runtime. `godot/project.godot` contains no
  network configuration.
- The save is plain JSON; no `str_to_var`, `get_var` with objects,
  `ResourceLoader` on player-controlled files, or script execution on load.
- The save path is a fixed `user://` constant; no player-controlled path
  traversal.
- `JSON.parse_string` on a local file is the only parser surface. There is no
  XSS/injection surface in a native desktop build.
- Player-writable saves are treated as untrusted and sanitized, which is the
  correct posture.

No security finding rises above informational.

### Performance

- Static board drawing is state-change driven; entities draw their own small
  shapes (`godot/scenes/play.gd` `_draw`, entity scripts).
- HUD state is polled every 0.08 s (`godot/scenes/play.gd:129-133`), a known UX
  gap but not a frame-rate risk.
- `all()` rebuilds arrays on each data call (ADR-0002 documented); acceptable at
  four towers and 20 waves.
- `HLRules` dispatch adds one dictionary lookup plus `callv` per call; the hot
  path is `progress_at` once per enemy per frame, which is small.
- `AudioBus.play_tone` allocates per tone (L-4).

No measured performance problem was found. The project has no configured
`performance.*` budget, so there is nothing to measure against.

### Maintainability

- `play.gd` is 1000 lines and owns the run loop, placement, combat resolution,
  HUD refresh and endings. ADR-0001 accepts this for v0.1.0 and records the pure
  run object as a future Core ADR. It is the largest ongoing risk.
- The `HLRules` facade is ~300 lines of duplicated contract behaviour. B-1
  covers it.
- Duplicated constants (M-3) and the unconfigured naming/performance sections
  of `project.yaml` make conventions implicit.

---

## Cross-ADR Consistency

| Pair | Finding |
|---|---|
| ADR-0001 vs ADR-0006 | No conflict in direction; ADR-0006 is the facade for ADR-0001. However, ADR-0001 says presentation "never calls `src/rules/*.gd` directly", while the project owner's manifest instruction permits direct `class_name` calls. Amend ADR-0001 to match the adopted rule. |
| ADR-0002 vs code | "One source per value" is violated by duplicated `START_GOLD`, the wave cap and the story list (M-3). |
| ADR-0003 vs API.md | `ThemeData` is described under autoloads but is not registered (M-7). |
| ADR-0005 vs `SaveRules` | The version-1 guard lives in the facade, not the rule module (M-1). |
| ADR-0005 vs settings UI | One `volume` field vs Master/SFX/Music requirement (H-1). |
| ADR-0006 vs code | The fallback is the normal path, not a temporary compatibility layer (B-1). |

No two ADRs contradict each other's decisions. The inconsistencies are between
an ADR and its implementation or documentation.

---

## Engine Compatibility

| Area | Status |
|---|---|
| Godot version | 4.7.2, matching `project.yaml` and the ADRs |
| Renderer | `gl_compatibility`, 2D only; appropriate for the target |
| APIs in use | `RefCounted`, `Node`, `Control`, `CanvasLayer`, typed collections, `JSON`, `FileAccess`, `AudioServer`, `AudioStreamGenerator` — all stable 4.x |
| Post-cutoff APIs | None |
| Export | Preset and templates absent (H-3) |
| Engine reference library | `docs/engine-reference/godot/` absent; ADRs cite project settings and skills instead |
| Physics | No `RigidBody`/physics engine dependency; movement is manual |

The engine choice is compatible. The missing engine reference is a documentation
gap, not an engine risk; add it before engine-sensitive stories.

---

## Assumptions

1. The six ADRs are intended to be accepted at this gate; this review treats
   them as the proposed decision set, not as rejected work.
2. UX acceptance bullets are unnumbered; the TR mapping follows their order in
   each spec's §14 and must not be reordered without new IDs.
3. "Best run" records the wave reached, not the wave cleared; the ending copy
   and `update_best` both use the current wave.
4. Compact/narrow layout is part of v0.1.0's Standard-scoped accessibility
   commitment, even though the specs mark it blocked.
5. No remapping, text scaling, screen reader or external audit is required for
   v0.1.0; the accessibility spec records them as out of scope.
6. The browser build and its assets are reference only and must never be
   imported.

---

## Gaps and Blockers

| # | Gap | Owner | Blocks |
|---:|---|---|---|
| 1 | Facade drift, null cache and duplicated fallbacks (B-1) | code lane | Rules correctness; facade tests |
| 2 | Non-atomic silent save (B-2) | code lane | Save reliability |
| 3 | Compact layout decision and implementation (B-3) | architect lane, then code lane | Release ACs; accessibility claim |
| 4 | ADR acceptance (B-4) | user / technical director | Story-ready status |
| 5 | Per-bus volume schema decision (H-1) | architect lane | UI-09 |
| 6 | Facade/save/boot tests (H-2) | test lane | CI confidence |
| 7 | macOS export preset and templates (H-3) | build lane | Release artifact |
| 8 | Fixed-tick decision (M-6) | architect lane | Balance and replay work |
| 9 | Configured naming/performance budgets | producer | Manifest normative rules |
| 10 | Engine reference library | producer | Engine-sensitive stories |

---

## Conditions to Close Before Pre-Production / Release

1. Fix B-1 and B-2 (or record an accepted, documented exception).
2. Accept the ADRs and record the `TD-ARCHITECTURE` gate verdict.
3. Record the compact-layout decision and implement it, or formally cut it from
   v0.1.0 with the accessibility tier adjusted.
4. Resolve H-1 (schema decision), H-2 (tests) and H-3 (export).
5. Decide M-6 (fixed tick) before balance tuning.

With those closed, the architecture is coherent enough to move to
Pre-Production. None of the findings require a rewrite of the rules/data
boundary; the foundation decisions are sound.

---

## Diagnostics Run on Modified Files

This review wrote four owned documents and no game code:

- `docs/architecture/architecture-review-2026-12-03.md`
- `docs/architecture/tr-registry.yaml`
- `docs/architecture/requirements-traceability.md`
- `docs/architecture/control-manifest.md`

Checks:

| Check | Result |
|---|---|
| `tr-registry.yaml` parses (Ruby `YAML.load_file`) | Pass |
| 182 TR-IDs, all unique | Pass |
| Every GDD source anchor exists in its source file | Pass |
| Every UX positional AC is within its spec's bullet count | Pass |
| Every referenced module path exists | Pass |
| Matrix counts equal the registry (`155/17/10`) | Pass |
| No forbidden paths modified (`godot/`, `design/`, `production/`, `src/`, `assets/`, `dist/`, `index.html`, `package.json`, `tests/`, `docs/REVIEW.md`, `project.yaml`) | Pass |
| Godot import, smoke run and declared tests | Pass (see Evidence) |
| macOS export | Not runnable — no preset (H-3) |

No markdown linter is configured in this worktree, so the documents were checked
by structure (headings, tables, cross-references) rather than by a linter.
