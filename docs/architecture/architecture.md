# HearthLight — Master Architecture (Godot)

## Document Status

- Version: 1
- Last Updated: 2026-12-05
- Engine: Godot 4.7.2, GDScript, 2D
- GDDs Covered: `game-concept.md`, `systems-index.md`, `pathing.md`, `waves.md`, `combat.md`, `targeting.md`, `economy.md`, `save.md`, `ui.md`
- ADRs Referenced: ADR-0001 through ADR-0006 (all `Accepted`)
- TD-ARCHITECTURE: NOT ASSESSED — no Director gate was in scope for this run
- LP-FEASIBILITY: NOT ASSESSED — no Lead Programmer gate was in scope for this run

This document describes the Godot project that exists in `godot/`. It is a
record of the current shape, not a plan for a different one. Where a design
document and the code disagree, the code is the evidence and the disagreement is
listed under Known Risks.

## Scope and Evidence

The project is a single-map, single-player, 20-wave tower defense game. The
Godot build is standalone: it loads no browser asset, JSON data file, network
service, or generated image.

Evidence used for this document:

- `godot/project.godot` for engine settings, main scene, autoloads, input map,
  and renderer.
- `godot/src/data/*.gd`, `godot/src/rules/*.gd`, `godot/src/autoload/*.gd`, and
  `godot/scenes/*.gd` for implementation facts.
- `godot/src/rules/API.md` for the frozen rules contract.
- `design/gdd/*.md` and `production/godot-v0.1.0-scope.md` for requirements.
- `project.yaml` for the declared run, test, and build commands.

Runtime checks performed while writing this document:

| Check | Command | Result |
|---|---|---|
| Project boots | `godot --headless --path godot --quit` | Exit 0, Godot 4.7.2 |
| Project runs 180 frames | `godot --headless --path godot --quit-after 180` | Exit 0, no `SCRIPT ERROR` or `ERROR:` lines |
| Release export | `godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip` | Exit 0 (2026-12-05); 60,040,137-byte zip; universal `.app` + `.pck` verified |
| Declared test command | `godot --headless --path godot --script res://tests/test_runner.gd` | Exit 0; 32 tests / 823 assertions / 0 failed / 0 skipped |

## Engine Knowledge Gap Summary

The project pins Godot 4.7.2 and uses ordinary 2D APIs: `Node`, `Node2D`,
`Control`, `CanvasLayer`, `RefCounted`, `ResourceLoader`, `FileAccess`, `JSON`,
`AudioServer`, and `AudioStreamGenerator`. No scene-format, renderer, or
physics feature used here is undocumented or experimental.

`docs/engine-reference/godot/VERSION.md` pins the engine reference; the ADRs cite
the pinned project settings and that reference.

The higher-risk areas in this architecture are not Godot APIs:

1. **Renderer and export.** `gl_compatibility` is explicit and `godot/export_presets.cfg`
   defines the macOS universal release preset. The 4.7.2 templates are installed;
   the unsigned bundle is verified locally and rejected by Gatekeeper until
   signing/notarisation is decided (OQ-03).
2. **Simulation timing.** Resolved 2026-12-05: the run loop is fixed-tick
   (`SimClock`, 1/60 s, 8-step catch-up clamp). Speed scales the time fed to the
   accumulator; behaviour is frame-rate independent and covered by determinism
   tests (`test_sim_clock_*`, `test_play_fixed_step_determinism`).
3. **Rules dispatch.** `HLRules` resolves rule scripts by string path and method
   name, with fallbacks. A rename can silently select the fallback.

## Architecture Principles

1. **Rules are pure `RefCounted` code.** They take values and return values. They
   do not read input, touch the scene tree, play audio, or write files.
2. **Data is frozen and static.** Tower, enemy, wave, and map values live in
   typed GDScript modules and are read through static functions.
3. **Presentation owns the engine.** Node scenes draw, animate, play sound, and
   collect input. They call into rules and state; rules never call back.
4. **One mutable run state.** `GameState` owns gold, windows, wave, phase, speed,
   pause, and best-run values for the current session.
5. **The save is a small local record.** It stores settings and a best-run
   summary only. It is not a run snapshot and has no migration path yet.
6. **No hidden dependencies.** The Godot project must run without the browser
   project, generated assets, or a network connection.

## System Layer Map

```
┌────────────────────────────────────────────────────────────────────┐
│ PRESENTATION                                                       │
│ Main → Menu → Play (board) ── HUD (CanvasLayer)                    │
│ Tower · Enemy · Projectile · ImpactEffect · Victory/Defeat         │
│ UI helpers: build_card · settings_panel · ui_theme · window_marks  │
├────────────────────────────────────────────────────────────────────┤
│ CORE (orchestration living in a Node scene)                        │
│ Play: run clock · phase · spawning · tower tick · projectile       │
│ resolution · leak/defeat · wave clear/victory                      │
├────────────────────────────────────────────────────────────────────┤
│ FOUNDATION                                                         │
│ HLRules facade · PathRules · TargetingRules · CombatRules          │
│ EconomyRules · WaveRules · SaveRules                               │
│ MapData · TowerData · EnemyData · WaveData                         │
│ GameState (autoload) · AudioBus (autoload) · SaveService           │
├────────────────────────────────────────────────────────────────────┤
│ PLATFORM                                                           │
│ Godot 4.7.2 · gl_compatibility · macOS target · GDScript           │
└────────────────────────────────────────────────────────────────────┘
```

The layer assignment is honest about one structural fact: there is no pure
"Run" object. Gameplay orchestration is a Node2D scene (`godot/scenes/play.gd`).
The pure rules layer owns calculations and design data, not the run lifecycle.
ADR-0001 records that boundary and ADR-0006 records the facade used to reach it.

## Module Ownership

### Foundation

| Module | Path | Owns | Exposes | Consumes |
|---|---|---|---|---|
| `MapData` | `godot/src/data/map_data.gd` | Grid constants, lane waypoints, village cells, blocked cells | `COLS`, `ROWS`, `TILE`, `ORIGIN`, `LANES`, `lane_cells()`, `is_blocked()`, `lane_ids()` | Nothing |
| `TowerData` | `godot/src/data/towers.gd` | Four tower families and twelve tiers | `all()`, `get_by_id()`, `get_tier()`, `ids()` | Nothing |
| `EnemyData` | `godot/src/data/enemies.gd` | Six enemy records | `all()`, `get_by_id()`, `ids()` | Nothing |
| `WaveData` | `godot/src/data/waves.gd` | Twenty wave records and clear bonuses | `all()`, `get_wave()`, `clear_bonus()`, `preview_tag()`, `total()` | Nothing |
| `PathRules` | `godot/src/rules/path.gd` | Cell→world, lane waypoints, lane length, lane progress | Static functions | `MapData` |
| `TargetingRules` | `godot/src/rules/targeting.gd` | Five target modes and the tie-break | `pick_target()` | Candidate dictionaries |
| `CombatRules` | `godot/src/rules/combat.gd` | Damage, air eligibility, slow, chain, splash | Static functions | Candidate dictionaries |
| `EconomyRules` | `godot/src/rules/economy.gd` | Refund, early call, clear bonus, upgrade cost | Static functions | `TowerData`, `WaveData` |
| `WaveRules` | `godot/src/rules/waves.gd` | Story beats, breather and boss flags, total | Static functions | `WaveData` |
| `SaveRules` | `godot/src/rules/save.gd` | Save shape, sanitization, JSON round-trip | `new_record()`, `serialize()`, `deserialize()`, `sanitize()` | Nothing |
| `HLRules` | `godot/scenes/rules_bridge.gd` | Presentation-side dispatch and contract fallbacks | Static mirrors of every rules entry point | Rule scripts, `MapData`, `TowerData`, `WaveData` |
| `GameState` | `godot/src/autoload/game_state.gd` | Run-scoped gold, windows, wave, phase, speed, pause, best values | Properties, `reset_run()`, `can_afford()`, `spend()`, `gain()`, `lose_window()` | Nothing |
| `AudioBus` | `godot/src/autoload/audio_bus.gd` | `Master`/`SFX`/`Music` buses, volume, mute, music duck, preview tones | `set_volume()`, `set_muted()`, `set_music_duck()`, `play_tone()` | `AudioServer` |
| `SaveService` | `godot/scenes/save_service.gd` | Save file location, read/write, best-run update | `load_record()`, `settings()`, `best()`, setters, `update_best()` | `HLRules`, `FileAccess`, `HLApp` |
| `ThemeData` | `godot/src/autoload/theme.gd` | Twelve palette tokens | `palette`, `color()` | Nothing |

`ThemeData` has a `class_name` but is **not** registered in `[autoload]`; it is
used as a static class. ADR-0003 records the autoload split.

### Core orchestration

| Module | Path | Owns | Must not own |
|---|---|---|---|
| `Play` | `godot/scenes/play.gd` | Run clock, build/wave phases, prep clock, spawn schedule, lane alternation, tower ticking, projectile resolution, kill bounty, leak windows, wave clear, victory/defeat | HUD layout, save serialization, design data |
| `SaveService` | `godot/scenes/save_service.gd` | File I/O and settings application | Run state |

### Presentation

| Module | Path | Owns |
|---|---|---|
| `Main` | `godot/scenes/main.gd` | Loads the save, changes to the menu |
| `Menu` | `godot/scenes/menu.gd` / `menu.tscn` | Title, New Run, best run, Settings, Quit |
| `Play` | `godot/scenes/play.gd` / `play.tscn` | Board drawing, placement input, layer hosting |
| `HUD` | `godot/scenes/hud.gd` / `hud.tscn` | Top bar, build cards, tower panel, preview, banners, toasts, settings, pause, ending hand-off |
| `Tower` | `godot/scenes/tower.gd` / `tower.tscn` | Tower silhouette, tier data reads, local fire cadence, selection, range ring |
| `Enemy` | `godot/scenes/enemy.gd` / `enemy.tscn` | Lane movement, HP, slow, flying flag, leak detection |
| `Projectile` | `godot/scenes/projectile.gd` / `projectile.tscn` | Flight to a target and impact position |
| `ImpactEffect` | `godot/scenes/impact_effect.gd` / `impact_effect.tscn` | Short-lived hit/leak visual |
| `Ending` | `godot/scenes/ending.gd`, `victory.tscn`, `defeat.tscn` | Ending copy, Restart, Menu |
| UI helpers | `godot/ui/*.gd` | Build cards, settings panel, palette, window marks |

## Rules / Presentation Boundary

The boundary is one-way:

```
Presentation (Node scenes, HUD, autoloads)
        │  calls
        ▼
HLRules facade  ──►  src/rules/*.gd (RefCounted, static)
        │
        └──►  src/data/*.gd (RefCounted, static, frozen)
```

Rules:

- extend `RefCounted` and expose only `static func`;
- accept primitives, `Vector2`, `Array`, and `Dictionary`;
- do not extend `Node`, load scenes, read input, play audio, or touch
  `FileAccess`;
- return empty/default values for invalid ids, waves, tiers, or save text.

Presentation:

- owns every `Node`, `Node2D`, `Control`, `CanvasLayer`, and `Timer`;
- owns input, animation, drawing, audio, and file I/O;
- reads run state through `HLApp`, not by reaching for autoload identifiers
  directly;
- never writes design data.

`HLRules` is the only path from presentation to rules. It is a `RefCounted`
class with static functions, not an autoload. Its fallbacks duplicate contract
behaviour so the board remains playable if a rule script is missing. That
duplication is deliberate but risky; see ADR-0006 and Known Risks.

## Data Flow

### Boot and scene flow

```
main.tscn (Main)
  _ready()
    SaveService.load_record()          → user://hearthlight_save.json
    change_scene_to_file(menu.tscn)

menu.tscn
  New Run → change_scene_to_file(play.tscn)
  Settings → SaveService setters
  Quit → get_tree().quit()

play.tscn (Play)
  _ready()
    SaveService.load_record()
    HLApp.reset_run() when phase == "menu" or wave <= 0
    set phase "build", paused false, wave >= 1
    build lane/village/blocked sets
    connect HUD signals
    _begin_build(true)
```

### Frame update path

```
Play._process(delta)
  update mouse hover
  refresh HUD every 0.08 s
  if paused or a HUD modal is open: return
  dt = delta * GameState.speed
  if phase == "build":
      prep_clock -= dt
      at 0 → _start_wave(false)
  if phase == "wave":
      wave_elapsed += dt
      _update_spawning()
      _update_towers(dt)
      _update_enemies(dt)
      _update_projectiles(dt)
      windows <= 0 → defeat
      all spawned and no enemies → _finish_wave()
```

This is fixed-step simulation. Each render frame feeds
`delta * HLApp.speed()` into `SimClock`; the clock returns whole 1/60 s steps
with an 8-step catch-up clamp. Paused or modal-blocked frames feed 0.0.
Spawning, the wave clock, towers, enemies, projectiles and leak checks all run
inside the step loop; HUD refresh, pointer hover and input stay frame-based.
The Open Questions table records the decision and its tests.

### Player action path

```
HUD Control signal
  start_wave_requested / speed_requested / pause_changed / menu_requested
  tower_card_selected / upgrade_requested / sell_requested / target_requested
        │
        ▼
Play handler
  validate phase, affordability, selection, placement
        │
        ├─► HLRules / Data read
        ├─► HLApp.spend/gain/set_wave/set_phase/set_speed/set_paused
        ├─► SaveService (settings only)
        └─► HUD toast / panel refresh / queue_redraw
```

An invalid action returns a toast reason and changes no state.

### Save path

```
SaveService.set_volume / set_muted / set_reduced_motion / set_colorblind
  mutate _record["settings"]
  apply audio when relevant
  save()
        │
        ▼
FileAccess.open("user://hearthlight_save.json", WRITE)
  HLRules.save_serialize(_record)
        │
        ▼
SaveRules.serialize → sanitize → JSON.stringify → write
```

Load runs the reverse: read text → `HLRules.save_deserialize` → sanitize →
`SaveService.apply_audio`.

## Wave and Combat Loop

### Build phase

- `_begin_build(true)` sets `phase = "build"`, clears the spawn schedule, resets
  `prep_clock` to `PREP_SECONDS` (20.0), unpauses, and updates the HUD.
- Placement is validated in `_placement_reason`: out of bounds, lane, village,
  blocked, or occupied cells are refused with a reason. A valid placement spends
  the build cost through `HLApp.spend` and instantiates `tower.tscn`.
- `HLRules.early_call_bonus(prep_clock)` pays
  `min(floor(seconds_skipped * 2), 60)` when the player starts early.

### Wave start

`_start_wave(early)`:

1. pays the early-call bonus when `early` is true;
2. sets phase to `"wave"` and `wave_started` to true;
3. builds a flat spawn schedule from `WaveData.get_wave(wave)["groups"]`;
4. shows the story banner when `HLRules.story_beat(wave)` is non-empty;
5. ducks music and shows the wave toast.

Scheduling rule: each group emits `count` entries; the next entry is `spacing`
seconds later, and the next group starts immediately after the previous group's
last entry. Lane assignment is `north` for even spawn index and `south` for odd.

### Combat resolution

```
_update_towers(dt)
  build candidate list {id, hp, progress, position, flying}
  for each tower:
    target = tower.tick(dt, candidates)
    if target: spawn Projectile with tower stats

Projectile.advance(dt)
  on impact → _resolve_projectile()
    splash tower → HLRules.splash_targets() → damage each hit
    direct hit    → damage target
                    apply slow when slow_factor < 1.0
                    HLRules.chain_hits() → damage each extra target

_damage_enemy()
  Enemy.take_damage() → HLRules.apply_damage()
  on kill: HLApp.gain(bounty), tower.kills += 1
```

Tower cadence is local to `tower.gd`: it decrements a cooldown by `dt`, checks range with
`HLRules.pick_target`, and returns a target when the cooldown expires. Targeting
is re-evaluated on each shot.

### Leak, clear, and ending

- `Enemy.advance(dt)` returns true at route end. `Play` calls
  `HLApp.lose_window(enemy.windows_cost())`, shows a toast, removes the enemy,
  and ends the run in defeat when windows reach zero.
- `_finish_wave()` pays `HLRules.wave_clear_bonus(wave)`, clears projectiles,
  increments the wave, and returns to build. Wave 20 clear calls
  `_end_run(true)`.
- `_end_run(victory)` sets phase, pauses, calls
  `SaveService.update_best(wave, windows)`, hides the HUD, and instantiates the
  victory or defeat overlay.

## Save Format and Versioning

Location: `user://hearthlight_save.json`.

Version 1 schema:

```json
{
  "version": 1,
  "settings": {
    "volume": 1.0,
    "muted": false,
    "reduced_motion": false,
    "colorblind": false
  },
  "best": {
    "wave": 0,
    "windows": 0
  }
}
```

Rules that the code enforces:

| Rule | Implementation |
|---|---|
| Missing file | `SaveService` starts from `HLRules.new_save_record()` |
| Malformed JSON or non-dictionary root | `HLRules.save_deserialize` returns a new record |
| Version other than 1 | Returns a new record; no partial read |
| Volume | Clamped to `0.0..1.0` |
| Toggles | Coerced to bool by `SaveRules.sanitize`; non-bool input in the facade sanitizer falls back to `false` |
| Best values | Non-negative integers; `SaveRules` clamps to `0..20` |
| Write timing | Settings on change; best run on `_end_run` |
| Run state | Never saved |

There is no migration chain, no save slot, no backup file, and no atomic
temp-then-rename write. `SaveService.save()` opens the live path with
`FileAccess.WRITE`. ADR-0005 records this decision and its limits.

## Rendering and Presentation

- Renderer: `renderer/rendering_method="gl_compatibility"` in
  `godot/project.godot`.
- Viewport: 1280 × 720, `canvas_items` stretch, `keep` aspect.
- Main scene: `res://scenes/main.tscn`, a `Node` that immediately changes to the
  menu.
- Board: immediate-mode `_draw()` in `play.gd`. It draws the 600-cell grid, both
  lane polylines, spawn arrows, blocked rocks, the village block, window panes,
  and the gate. No texture assets are loaded.
- Depth: explicit `z_index` on layer nodes — towers 4, enemies 6, projectiles 8,
  effects 9, HUD `CanvasLayer` 10.
- Entities: `tower.gd`, `enemy.gd`, `projectile.gd`, and `impact_effect.gd` draw
  their own placeholder geometry.
- Palette: `godot/ui/ui_theme.gd` holds the presentation constants;
  `godot/src/autoload/theme.gd` holds the twelve-token `ThemeData` palette.
- Audio: `AudioBus` creates `Master`, `SFX`, and `Music` buses if absent, applies
  master volume/mute, ducks `Music` by −5 dB, and synthesises short preview tones
  with `AudioStreamGenerator`.

## Build and Export

Declared commands from `project.yaml`:

```bash
# run
godot --path godot

# headless smoke
godot --headless --path godot --quit

# release build
godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip

# tests (headless suite; exits non-zero on failure)
godot --headless --path godot --script res://tests/test_runner.gd
```

Current export state, verified on 2026-12-05:

- `godot/export_presets.cfg` exists and defines the macOS universal release preset.
- The 4.7.2 export templates are installed.
- `godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip`
  exits 0 and produces `godot/build/hearthlight-v0.1.0.zip` (60,040,137 bytes,
  SHA-256 `5d5d9256…f6807c`).
- The bundle contains `HearthLight.app` with a universal `Contents/MacOS/HearthLight`
  binary and `Contents/Resources/HearthLight.pck`; its headless boot exits 0.
- The bundle is unsigned (`codesign/codesign=0`), so Gatekeeper rejects it on
  another Mac until signing/notarisation is decided (OQ-03).

## API Boundaries

### Presentation → rules

The public contract is `godot/src/rules/API.md`. `HLRules` mirrors it in
`godot/scenes/rules_bridge.gd`. The signatures that presentation relies on:

```gdscript
HLRules.cell_to_world(c: int, r: int) -> Vector2
HLRules.lane_waypoints(lane_id: String) -> Array[Vector2]
HLRules.lane_length(lane_id: String) -> float
HLRules.progress_at(lane_id: String, pos: Vector2) -> float
HLRules.pick_target(candidates: Array, mode: int, tower_pos: Vector2, targets_air: bool) -> Dictionary
HLRules.apply_damage(damage: float, armor: float, armor_pierce: bool) -> float
HLRules.can_target(tower_targets_air: bool, enemy_flying: bool) -> bool
HLRules.slow_apply(current_factor: float, new_factor: float) -> bool
HLRules.chain_hits(primary: Dictionary, enemies: Array, jumps: int, falloff: float) -> Array
HLRules.splash_targets(impact: Vector2, enemies: Array, radius: float, targets_air: bool) -> Array
HLRules.sell_value(total_spent: int) -> int
HLRules.early_call_bonus(seconds_skipped: float) -> int
HLRules.wave_clear_bonus(wave: int) -> int
HLRules.upgrade_cost(tower_id: String, to_tier: int) -> int
HLRules.wave_total() -> int
HLRules.story_beat(wave: int) -> String
HLRules.is_breather(wave: int) -> bool
HLRules.is_boss_wave(wave: int) -> bool
HLRules.new_save_record() -> Dictionary
HLRules.save_serialize(record: Dictionary) -> String
HLRules.save_deserialize(text: String) -> Dictionary
HLRules.sanitize_save(record: Dictionary) -> Dictionary
```

Invariants callers must respect:

- Do not mutate arrays or dictionaries passed into a rules function.
- Treat returned dictionaries as read-only snapshots.
- Pass `mode` as a `TargetingRules.Mode` integer.
- Expect `{}`, `0`, `""`, or an empty array for invalid input, never an
  exception.

### Presentation → state

`HLApp` (`godot/scenes/app_bridge.gd`) is the intentional boundary to autoloads.
It resolves `GameState` and `AudioBus` from `SceneTree.root` and supplies
fallbacks when they are absent. Presentation scripts call `HLApp`, not the
autoload identifiers directly.

### Presentation → save

`SaveService` is a static `RefCounted` service. It owns the path
`user://hearthlight_save.json`, caches the record, applies audio settings, and
updates the best run. No other module opens the save file.

## ADR Audit

No ADRs existed in `docs/architecture/` before this run. The foundation set
created with this document:

| ADR | Title | Layer | Status |
|---|---|---|---|
| ADR-0001 | Rules / presentation boundary | Foundation | Accepted |
| ADR-0002 | Typed GDScript data instead of Resources | Foundation | Accepted |
| ADR-0003 | Autoload split: `GameState` and `AudioBus` | Foundation | Accepted |
| ADR-0004 | Renderer and macOS export choice | Foundation | Accepted |
| ADR-0005 | Save format and versioning | Foundation | Accepted |
| ADR-0006 | `HLRules` facade and static dispatch | Foundation | Accepted |

Traceability is maintained in `docs/architecture/tr-registry.yaml`,
`docs/architecture/requirements-traceability.md` and the ADRs' GDD Requirements
Addressed tables. The GDDs carry acceptance criteria (GC, PA, WV, EC,
SV, and UI IDs). This document does
not invent TR-IDs.

## Required ADRs

Foundation, before further implementation:

- ADR-0001 — rules/presentation boundary.
- ADR-0002 — data representation.
- ADR-0003 — autoload ownership.
- ADR-0004 — renderer and export.
- ADR-0005 — save format and versioning.
- ADR-0006 — rules facade and dispatch.

Resolved 2026-12-05:

- Simulation timing: fixed tick, 1/60 s with an 8-step catch-up clamp
  (`godot/src/rules/sim_clock.gd`), covered by determinism tests.

Core, before the relevant system is changed:

- Scene transition ownership: who may call `change_scene_to_file`.

Deferred:

- macOS signing, notarisation, and distribution.
- Audio bus expansion beyond one master volume.

## Known Risks and Gaps

| Risk | Evidence | Impact | Mitigation |
|---|---|---|---|
| macOS export runs but is unsigned | `godot/export_presets.cfg` sets `codesign/codesign=0`; `spctl` rejects the unpacked bundle | Another Mac may block first launch | Decide signing/notarisation (OQ-03); the local artifact and headless boot are verified |
| Test target is present and green | `godot/tests/test_runner.gd`; 32 tests / 823 assertions / 0 failed (2026-12-05) | None | Keep the CI workflow and rerun on every change |
| Simulation is fixed-tick | `SimClock.feed(delta * HLApp.speed())` in `play.gd`; 1/60 s step, 8-step clamp | Excess catch-up time is dropped under extreme stalls (reported, not silent) | Covered by `test_sim_clock_*` and `test_play_fixed_step_determinism`; no action open |
| `HLRules` canonical paths are stale | `RULE_PATHS` names `path_rules.gd` etc.; actual files are `path.gd`, `combat.gd`, … | Dispatch relies on the directory scan | Update `RULE_PATHS` to the real file names and assert each script loads |
| `HLRules` caches a failed lookup | `_scripts[key] = found` stores `null`; later calls return the cached null | A transient load failure becomes permanent for the session | Cache only successful loads, or clear on failure |
| Duplicate rule logic | `HLRules` fallbacks mirror `src/rules/*.gd` | Two implementations can diverge silently | Keep fallbacks contract-only and add parity tests, or remove them once rules are guaranteed present |
| Silent method-name fallback | `script.has_method(method)` false → fallback return | A renamed rule method produces plausible but wrong numbers | Assert method presence in a startup check or test |
| Save writes are not atomic | `FileAccess.open(SAVE_PATH, WRITE)` | Crash mid-write can truncate the record | Write temp + `.bak`, then rename |
| No save migration | Version 1 is the only accepted version | A future schema change discards old saves | Add a migration chain before shipping version 2 |
| `ThemeData` is documented as an autoload | `API.md` lists it under autoloads; `project.godot` registers only `GameState` and `AudioBus` | Readers may expect a singleton that does not exist | Correct the API note; keep `ThemeData` as a static class |
| Constants are duplicated | `GameState.START_GOLD = 220` and `EconomyRules.START_GOLD = 220`; window total and wave cap are hardcoded in several places | A tuning change can drift between modules | Read starting values from one owner |
| `play.gd` hardcodes the wave cap | `if HLApp.wave() > 20` and the story-beat list `[1, 10, 20]` | `WaveData.total()` and the run loop can disagree | Use `HLRules.wave_total()` and `WaveRules` flags |

## Open Questions

| ID | Question | Priority | Resolution path |
|---|---|---|---|
| OQ-01 | Should the run simulation become fixed-tick before balance work? | High | **Closed 2026-12-05** — yes. `SimClock` (1/60 s, 8-step clamp) wired into `play.gd`; determinism evidence in `godot/tests/test_runner.gd` and `production/qa/evidence/test-run-2026-12-05.txt`. No separate ADR: ADR-0006's rules/presentation boundary is unchanged. |
| OQ-02 | Should `HLRules` fallbacks remain after the rules layer is complete? | Medium | ADR-0006 review |
| OQ-03 | Which macOS distribution channel is the target (local zip, notarised app, Steam)? | Medium | ADR-0004 follow-up |
| OQ-04 | When does the project need save migration rather than version rejection? | Low | ADR-0005 follow-up |
