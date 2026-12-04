# Control Manifest

> **Engine**: Godot 4.7.2 (GDScript, 2D, `gl_compatibility`)
> **Last Updated**: 2026-12-03
> **Manifest Version**: 2026-12-03
> **ADRs Covered**: ADR-0001, ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0006
> **ADR Status**: all six are `Proposed`; acceptance is pending
> **Status**: Active — regenerate with `/create-control-manifest update` when ADRs change
> **Gate**: `TD-MANIFEST: NOT ASSESSED — no technical-director gate was in scope for this run`

This is the programmer's rules sheet. The ADRs say *why*; this file says *what*.
Every rule traces to an ADR, the project configuration, or an observed codebase
convention. Rules that no source supports are marked **unresolved** rather than
invented.

`Manifest Version` equals `Last Updated`. Stories embed it, and
`/story-readiness` compares it with this file to find stories written against old
rules.

**Inputs:**

- ADRs: six, all `Proposed` (see header).
- `project.yaml`: engine/config present; `naming.*` and `performance.*` are
  **absent**, so the global tables below use the observed codebase convention and
  mark budgets unresolved.
- `.claude/docs/technical-preferences.md`: template placeholders only; no
  forbidden patterns or approved libraries are configured.
- `docs/engine-reference/godot/`: **absent** in this worktree, so there is no
  project-local deprecated-API list. Forbidden APIs below come from the ADRs.

---

## Foundation Layer Rules

*Applies to: scene management, event architecture, save/load, engine start-up*

### Required Patterns

- **Rules live in `godot/src/rules/*.gd` as pure `RefCounted` classes with only
  `static func` entry points.** — source: ADR-0001
- **Rules accept primitives, `Vector2`, `Array` and `Dictionary`, and return
  values. Invalid input returns the documented default (`{}`, `0`, `""`, `[]`),
  never an exception.** — source: ADR-0001
- **Scenes and UI reach rules through `HLRules` (`godot/scenes/rules_bridge.gd`).
  Direct `class_name` calls are permitted for data reads
  (`TowerData`, `EnemyData`, `WaveData`, `MapData`) and the static rule classes;
  the facade remains the documented default.** — source: ADR-0001, ADR-0006,
  and the project owner's manifest instruction. *Note: ADR-0001 currently words
  this more strictly ("Presentation never calls `src/rules/*.gd` directly");
  amend ADR-0001 when the direct-call rule is adopted.*
- **Design data lives in `godot/src/data/*.gd` as `RefCounted` modules with
  static accessors returning fresh arrays and dictionaries.** — source: ADR-0002
- **`TowerData`, `EnemyData`, `WaveData` and `MapData` are the single source for
  tower, enemy, wave and map values.** — source: ADR-0002
- **Exactly two autoloads: `GameState` and `AudioBus`, in that order, registered
  in `godot/project.godot`.** — source: ADR-0003
- **Scenes reach autoloads through `HLApp` (`godot/scenes/app_bridge.gd`), not by
  naming `GameState` or `AudioBus` in scene source.** — source: ADR-0003
- **`GameState` owns run-scoped state only; `AudioBus` owns buses, volume, mute
  and ducking only.** — source: ADR-0003
- **The save record's shape, sanitization and JSON round-trip live in
  `SaveRules` (`godot/src/rules/save.gd`); file I/O lives only in `SaveService`
  (`godot/scenes/save_service.gd`).** — source: ADR-0005
- **The save is version 1 compact JSON at `user://hearthlight_save.json`; it
  contains settings and a best-run summary only, never run state.** — source:
  ADR-0005
- **`SaveRules.sanitize` is the authoritative normalizer. `HLRules.sanitize_save`
  is fallback-only.** — source: ADR-0005, ADR-0006
- **`HLRules` caches only successfully loaded scripts; never store `null`.** —
  source: ADR-0006
- **`HLRules` resolves rule keys through exact, real file paths
  (`path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`, `waves.gd`, `save.gd`);
  the directory scan is not the resolver.** — source: ADR-0006
- **A startup check or test asserts that all six rule keys resolve and expose
  every method in `API.md`.** — source: ADR-0006, ADR-0003 (autoload boot check)

### Forbidden Approaches

- **Never extend `Node` in a rules or data module.** — source: ADR-0001, ADR-0002
- **Never call `get_tree()`, `get_node()`, `Input`, `AudioServer`,
  `ResourceLoader`, `load()` or `FileAccess` from `godot/src/rules/` or
  `godot/src/data/`.** — source: ADR-0001
- **Never mutate an array or dictionary passed into a rules function, or write to
  a returned record.** — source: ADR-0001
- **Never add a third autoload without a new accepted ADR.** — source: ADR-0003
- **Never register `SaveService` or `ThemeData` as autoloads.** — source:
  ADR-0003
- **Never open `user://hearthlight_save.json` outside `SaveService`.** — source:
  ADR-0005
- **Never persist a `Node`, `Resource`, scene path or run state in the save.** —
  source: ADR-0005
- **Never load `.tres`/`Resource` data for towers, enemies, waves or the map.** —
  source: ADR-0002
- **Never reintroduce browser JSON, npm packages or a network path as a data or
  asset source.** — source: ADR-0002, ADR-0004
- **Never treat an `HLRules` fallback as normal operation; a missing script or
  method is a defect that a test must catch.** — source: ADR-0006

### Performance Guardrails

- **Save I/O runs on settings change and run end only, not per frame.** —
  source: ADR-0005
- **The first `HLRules` call per key loads one script; later calls hit the
  cache.** — source: ADR-0006

---

## Core Layer Rules

*Applies to: core gameplay loop, main player systems, physics and collision*

### Required Patterns

- **Run orchestration may stay in `godot/scenes/play.gd` until a Core ADR
  defines a pure run object.** — source: ADR-0001
- **`play.gd` owns the clock, phases, spawn schedule, tower ticks, projectile
  resolution, leaks, wave clear and endings; it must not own HUD layout or save
  serialization.** — source: ADR-0001, ADR-0005
- **Game-time values scale by `HLApp.speed()`; wall-clock is never used for game
  timing.** — source: ADR-0001, ADR-0004, GDD GC-10
- **Pause gates the gameplay branch; the HUD stays responsive.** — source:
  ADR-0003
- **Gameplay orchestration converts nodes into plain candidate dictionaries
  before calling rules.** — source: ADR-0001
- **Wave totals, story beats, breather flags and boss flags come from
  `WaveRules`/`WaveData`, not from literals in `play.gd`.** — source: ADR-0002,
  ADR-0006
- **Starting gold, window total and wave count have one owner; presentation
  reads them instead of repeating `220`, `20` or `20` waves.** — source:
  ADR-0002, ADR-0003

### Forbidden Approaches

- **Never duplicate a gameplay formula that already exists in `src/rules/*.gd`.**
  — source: ADR-0001
- **Never let a scene write design data or mutate a data record.** — source:
  ADR-0002
- **Never run the simulation with a hard-coded wave cap or story-beat list in
  `play.gd` when `WaveRules` owns those values.** — source: ADR-0002, ADR-0006
- **Never pass a `Node` into a rules function.** — source: ADR-0001

### Performance Guardrails

- **No per-frame HUD polling beyond the existing 0.08 s refresh; new UI updates
  should be event-driven where practical.** — source: architecture `Known Risks`,
  UX HUD gap 11
- **`_draw()` for the static board runs on state change, not every frame.** —
  source: ADR-0004

---

## Feature Layer Rules

*Applies to: secondary mechanics, AI systems, secondary features*

### Required Patterns

- **Combat, targeting, wave and economy formulas live in their rule modules and
  are exercised by the headless runner.** — source: ADR-0001, ADR-0006
- **Targeting modes are the `TargetingRules.Mode` integer values; presentation
  passes the integer and treats the result as a read-only snapshot.** — source:
  ADR-0001, ADR-0006
- **Splash eligibility and air targeting are decided by `CombatRules`, not by
  scene code.** — source: ADR-0006

### Forbidden Approaches

- **Never add a fifth tower family, a fourth tier, or a new enemy record without
  updating `API.md`, the data module and the normative scope table in the same
  change.** — source: ADR-0002
- **Never re-implement the targeting tie-break in a scene.** — source: ADR-0001

---

## Presentation Layer Rules

*Applies to: rendering, audio, UI, VFX, shaders, animations*

### Required Patterns

- **UI dispatches actions to `play.gd`; it does not mutate authoritative run
  state.** — source: ADR-0001, ADR-0003
- **UI reads the current state as a snapshot passed in (`hud.set_state`), not by
  reaching into `GameState` directly.** — source: ADR-0003
- **Audio buses are `Master`, `SFX` and `Music`; `AudioBus` owns their creation,
  volume, mute and −5 dB music duck.** — source: ADR-0003
- **Palette tokens live in `godot/ui/ui_theme.gd` and `ThemeData`; new colours
  reuse tokens.** — source: ADR-0004, architecture rendering section
- **`ThemeData` stays a static class: `ThemeData.color("snow")` works without an
  autoload node.** — source: ADR-0003
- **Rendering stays 2D on `gl_compatibility` at 1280×720 with `canvas_items`
  stretch and `keep` aspect.** — source: ADR-0004
- **The exporter target is a preset named `macOS`, matching `project.yaml`.** —
  source: ADR-0004
- **Audio is optional in v0.1.0; silence must remain a valid delivery.** —
  source: ADR-0003, systems index SI-05

### Forbidden Approaches

- **Never add Forward+/Vulkan-only features or 3D nodes.** — source: ADR-0004
- **Never add custom `RenderingDevice` code or shaders for v0.1.0.** — source:
  ADR-0004
- **Never ship the browser build, its assets or its tooling in the macOS
  export.** — source: ADR-0004
- **Never let a modal leave background controls focusable; hide the surface
  below or trap Tab explicitly.** — source: UX UI-12, ACC-03
- **Never convey a gameplay state by hue alone; pair it with a shape, glyph,
  pattern or word.** — source: GDD UI-16, accessibility ACC-07
- **Never claim compact/narrow support until the bottom-sheet layout exists.** —
  source: UX HUD/Endings/Settings open questions, accessibility ACC-08

### Performance Guardrails

- **No texture or imported-art load at runtime; draw primitives and use palette
  tokens.** — source: ADR-0004
- **Generated tones are short-lived; keep the player/timer node count bounded.**
  — source: ADR-0003 performance section

---

## Global Rules (All Layers)

### Naming Conventions

`project.yaml` has no `naming.*` keys and `technical-preferences.md` is an
unconfigured template, so these are the **observed** codebase conventions. Add
the keys to `project.yaml` to make them normative.

| Element | Convention | Example | Source |
|---|---|---|---|
| Classes | `PascalCase` after `class_name` | `TowerData`, `HLRules` | observed codebase convention (no config) |
| Functions / variables | `snake_case` | `lane_waypoints`, `prep_clock` | observed codebase convention (no config) |
| Private members | leading underscore | `_scripts`, `_armed_id` | observed codebase convention (no config) |
| Constants | `SCREAMING_SNAKE_CASE` | `START_GOLD`, `SAVE_PATH` | observed codebase convention (no config) |
| Signals | `snake_case`, past-participle action | `start_wave_requested`, `pause_changed` | observed codebase convention (no config) |
| Files | `snake_case.gd`; scenes `snake_case.tscn` | `rules_bridge.gd`, `menu.tscn` | observed codebase convention (no config) |
| Data ids | kebab-case strings | `"night-rider"`, `"horned-hunter"` | `API.md` |

### Performance Budgets

| Target | Value | Source |
|---|---|---|
| Framerate | 60 fps recommended; not configured | **unresolved** — `project.yaml performance.*` absent |
| Frame budget | 16.6 ms at 60 fps; not measured | **unresolved** |
| Draw calls | No limit set; primitive 2D only | **unresolved** — ADR-0004 notes 600-cell immediate draw |
| Memory ceiling | No limit set; no textures or audio assets | **unresolved** |

Do not cite a budget as approved until `project.yaml` or an ADR records it.

### Approved Libraries / Addons

- **None.** Godot 4.7.2 standard library only. No npm packages, third-party
  addons, browser assets or generated image dependencies. — source: ADR-0002,
  ADR-0004, `project.yaml` (standalone Godot target)

### Forbidden APIs (Godot 4.7.2)

No project-local `docs/engine-reference/godot/deprecated-apis.md` exists, so
these are ADR-derived, not an engine deprecation list:

- `ResourceLoader`/`load()` inside `src/rules` or `src/data` — source: ADR-0001
- `get_tree()`, `get_node()`, `Input`, `AudioServer` inside rules — source:
  ADR-0001
- `FileAccess` outside `SaveService` — source: ADR-0005
- `ResourceSaver` / `.tres` design data — source: ADR-0002
- `ConfigFile` for the save — source: ADR-0005 alternative 1
- 3D nodes, `Forward+`-only features, custom `RenderingDevice` code — source:
  ADR-0004

### Cross-Cutting Constraints

- **No network, no npm, no browser runtime dependency.** — source: ADR-0002,
  ADR-0004, GDD GC-13
- **No telemetry or accounts; the save holds no personal field.** — source:
  ADR-0005
- **Rules are deterministic for the same inputs.** — source: ADR-0001
- **Run state is never persisted; the save is settings plus best-run only.** —
  source: ADR-0005
- **`API.md` is the frozen contract; a signature change updates `API.md`, the
  rule module and the facade together.** — source: ADR-0001, ADR-0006
- **Every new service or dependency needs an ADR before it becomes a global.**
  — source: ADR-0003, ADR-0002

---

## Known Implementation Risks (v0.1.0)

These are confirmed in code or in the UX/architecture reviews. A story that
touches one of these must either fix it or explicitly keep it out of scope.

| # | Risk | Evidence | Required response |
|---:|---|---|---|
| 1 | **Compact/narrow reflow is absent.** Every screen is a fixed 1280×720 layout; `aspect="keep"` scales and letterboxes, shrinking 44 px targets. | `godot/project.godot` display block; no viewport-size branch in `godot/`; `design/ux/*` compact ACs; `design/accessibility-requirements.md` Known Limitations | Implement the bottom-sheet/two-row contract behind a resize branch, or record an accepted scope cut with the accessibility tier. Do not claim compact support. |
| 2 | **`WindowMarks` sizing is overwritten.** `hud.gd:82` sets 164×44, then `WindowMarks._ready()` sets 112×44 while the drawn 10×2 grid is ~162 px wide. | `godot/ui/window_marks.gd:9`, `:21-25`; `godot/scenes/hud.gd:82` | Set the minimum size once (in `WindowMarks`) to fit the drawn grid and let the host size the container; add a layout check at 1280×720. |
| 3 | **SFX/Music sliders are missing.** Settings has Master only; the save record has one `volume` field. | `godot/ui/settings_panel.gd:41-56`; `godot/src/rules/save.gd:9-20`; GDD UI-09 vs save.md | Decide the schema change first (additive `sfx_volume`/`music_volume` + migration), then build the controls. Do not add sliders that cannot persist. |
| 4 | **`HLRules` has stale `RULE_PATHS`, caches `null`, and duplicates every rule as a fallback.** The directory scan is the real resolver. | `godot/scenes/rules_bridge.gd:8-18`, `:36`, `:40-44` | Fix the paths to the real files, cache only non-null loads, add resolution/method assertions, add facade-vs-rule parity tests, then delete the fallbacks. |
| 5 | **Saves are non-atomic and failures are silent.** `save()` returns void, ignores a failed open, and never checks `store_string`. | `godot/scenes/save_service.gd:82-88`; ADR-0005 risk table | Write temp + `.bak` + rename, check every `Error`, return it to the caller, and surface a player-visible failure. |

---

## Unresolved Inputs

| Input | Effect | Resolution |
|---|---|---|
| Accepted ADR status | Manifest rules are based on `Proposed` decisions | Accept or revise ADR-0001…0006, then regenerate |
| `naming.*`, `performance.*` in `project.yaml` | Naming is observed, budgets are unresolved | Run `/setup-engine` or add the keys |
| `.claude/docs/technical-preferences.md` | No configured forbidden patterns or libraries | Populate before story writing |
| `docs/engine-reference/godot/` | No project-local deprecated-API list | Add the engine reference before engine-sensitive stories |
| `TD-MANIFEST` gate | No technical-director review of these rules | Run the gate or record `NOT ASSESSED` |
