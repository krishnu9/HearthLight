# ADR-0003: Autoload Split — GameState and AudioBus

## Status
Accepted

## Date
2026-12-03

## Last Verified
2026-12-03

## Decision Makers
Architecture author (CCGS writer lane). Acceptance authority: the user or the
technical director on the user's explicit confirmation.

## Summary
HearthLight needs run-scoped state and audio services available across scenes,
but it should not turn every service into a global singleton. The project
registers exactly two autoloads, `GameState` and `AudioBus`, and reaches them
through a static `HLApp` bridge. Save access stays in a static `SaveService`;
theme colours stay in a static `ThemeData` class.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW — autoload registration, `Node` lifecycle, and `AudioServer` are stable |
| **References Consulted** | `godot/project.godot`, `godot/src/autoload/game_state.gd`, `godot/src/autoload/audio_bus.gd`, `godot/src/autoload/theme.gd`, `godot/scenes/app_bridge.gd`, `.agents/skills/godot-nodes-scenes/SKILL.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Boot the project and confirm `GameState` and `AudioBus` exist under `/root`; confirm `AudioBus` creates `Master`, `SFX`, and `Music`; confirm `ThemeData` is not an autoload. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (rules / presentation boundary) |
| **Enables** | ADR-0004 (presentation boot flow), ADR-0005 (save applies settings to audio) |
| **Blocks** | Any settings screen, audio expansion, or state-ownership refactor |
| **Ordering Note** | Autoload order is `GameState` then `AudioBus`, as listed in `project.godot`. |

## Context

### Problem Statement
The game needs one run state across the menu, board, HUD, tower panel, and
ending scenes, plus one audio service that survives scene changes. Godot
autoloads are the normal answer, but an unbounded set of autoloads creates hidden
global dependencies and makes headless validation harder. The project also has
to keep `--check-only --script` usable, which fails when a script names an
autoload directly.

### Constraints
- Godot 4.7.2.
- `project.godot` currently registers two autoloads.
- `HLApp` exists specifically to keep autoload identifiers out of presentation
  scripts.
- `SaveService` is a static class, not an autoload.
- `ThemeData` has `class_name` but no autoload registration.

### Requirements
- One owner for run-scoped mutable state.
- One owner for audio buses, volume, mute, and music ducking.
- No scene should depend on autoload initialisation order beyond the documented
  list.
- A missing autoload must not crash a script at parse time.
- Save and theme must remain out of the autoload list unless a new decision says
  otherwise.

## Decision

Register exactly these autoloads in `godot/project.godot`:

```ini
[autoload]
GameState="*res://src/autoload/game_state.gd"
AudioBus="*res://src/autoload/audio_bus.gd"
```

`GameState` owns current-run values (`gold`, `windows`, `wave`, `phase`,
`speed`, `paused`) and best-run values (`best_wave`, `best_windows`). It has no
scene dependencies.

`AudioBus` owns bus creation, master volume/mute, music ducking, and generated
preview tones. It has no scene dependencies.

All scene access goes through `HLApp`:

```gdscript
HLApp.gold() -> int
HLApp.windows() -> int
HLApp.wave() -> int
HLApp.phase() -> String
HLApp.speed() -> float
HLApp.paused() -> bool
HLApp.spend(cost: int) -> void
HLApp.gain(amount: int) -> void
HLApp.lose_window(count: int) -> void
HLApp.play_tone(freq: float, duration: float) -> void
```

`SaveService` remains a static `RefCounted` class. `ThemeData` remains a static
`class_name` class. Neither is registered as an autoload.

### Architecture Diagram

```
SceneTree.root
├── GameState      (autoload, run-scoped state)
├── AudioBus       (autoload, buses + tones)
└── current scene
    ├── Main / Menu / Play
    ├── HUD
    └── Tower / Enemy / Projectile / Effect

scenes/*.gd ──calls──► HLApp (static bridge) ──get_node_or_null──► autoloads
scenes/*.gd ──calls──► SaveService (static) ──calls──► HLRules + FileAccess
scenes/*.gd ──reads──► ThemeData (static class)
```

### Key Interfaces

```gdscript
# GameState
var gold: int
var windows: int
var wave: int
var phase: String
var speed: float
var paused: bool
var best_wave: int
var best_windows: int
func reset_run() -> void
func can_afford(cost: int) -> bool
func spend(cost: int) -> void
func gain(amount: int) -> void
func lose_window(count: int) -> void

# AudioBus
var music_ducked: bool
var volume: float
var muted: bool
func set_music_duck(ducked: bool) -> void
func set_volume(value: float) -> void
func set_muted(value: bool) -> void
func play_tone(freq: float, duration: float) -> void
```

### Implementation Guidelines

- New services **must not** become autoloads without a new ADR.
- Scene scripts **must** use `HLApp` to reach `GameState` and `AudioBus`.
- `GameState` **must not** load scenes, play audio, or write files.
- `AudioBus` **must not** own gameplay state.
- `SaveService` **must** remain the only file-I/O owner for the save.
- `ThemeData` **must** remain a static class unless a new decision makes it a
  singleton.
- Autoload `_ready()` **must not** assume later autoloads have run `_ready()`.

## Alternatives Considered

### Alternative 1: One `Game` autoload for state, audio, save, and theme
- **Description**: A single global service with sections for each concern.
- **Pros**: One lookup; simple mental model.
- **Cons**: Couples unrelated concerns, makes tests replace the whole game, and
  grows into a god object.
- **Rejection Reason**: The split already exists in code and keeps ownership
  clear.

### Alternative 2: No autoloads; pass dependencies through scene setup
- **Description**: Construct `GameState` and `AudioBus` in `main.gd` and inject
  them into each scene.
- **Pros**: Explicit dependencies, easy test doubles.
- **Cons**: Requires a scene-transition contract and re-wiring every
  `change_scene_to_file` call; more churn than v0.1.0 needs.
- **Rejection Reason**: Autoloads are the idiomatic Godot answer for two
  process-wide services.

### Alternative 3: `SaveService` and `ThemeData` as autoloads
- **Description**: Register four autoloads.
- **Pros**: Uniform access.
- **Cons**: Save is static data plus file I/O, not a node; theme is pure data.
  Registering either adds lifecycle surface for no benefit.
- **Rejection Reason**: Keeps the global surface at two.

## Consequences

### Positive
- Clear ownership: run state versus audio.
- Only two globals to reason about.
- `HLApp` keeps autoload names out of presentation scripts, so per-script
  validation works.
- Save and theme stay testable without a running tree.

### Negative
- `GameState` is mutable global state; any scene can change it through `HLApp`.
- `HLApp` resolves nodes by string name and supplies silent fallbacks when an
  autoload is missing, which can hide a boot problem.
- `ThemeData` being documented as an autoload in `API.md` is a documentation
  drift that must be corrected.

## Risks
- **Risk**: `HLApp` fallbacks hide a missing autoload.
  **Mitigation**: Add a boot assertion that both autoloads exist.
- **Risk**: A scene writes `GameState` directly, bypassing `HLApp`.
  **Mitigation**: Review scene code for `GameState.` and `AudioBus.` identifiers.
- **Risk**: `ThemeData` is assumed to be a singleton.
  **Mitigation**: Fix the `API.md` autoload heading and keep the static API.
- **Risk**: Autoload order breaks `_ready()` assumptions.
  **Mitigation**: Keep both `_ready()` methods self-contained; defer work that
  needs other nodes.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| `game-concept.md` | GC-03: every run starts with 20 windows and 220 gold | `GameState.reset_run()` owns both values |
| `game-concept.md` | GC-11: pause freezes prep, spawning, movement, combat, and projectiles | `GameState.paused` gates the gameplay branch of `Play._process` |
| `economy.md` | EC-09: gold never goes negative | `GameState.spend()` clamps at zero; `gain()` ignores negatives |
| `ui.md` | Settings exposes volume, mute, reduced motion, and colourblind | `AudioBus` applies volume/mute; `SaveService` persists the toggles |
| `save.md` | Settings persist and apply on load | `SaveService.apply_audio()` calls `HLApp.audio_volume` and `audio_mute` |

## Performance Implications
- **CPU**: Two autoloads add negligible per-frame cost. `HLApp` performs a
  `get_node_or_null` per call; this happens at event and HUD cadence, not inside
  the per-enemy inner loop.
- **Memory**: One `Node` each, plus audio buses. `play_tone()` allocates a
  short-lived `AudioStreamPlayer` per tone.
- **Load Time**: Both autoloads are tiny scripts; `AudioBus` creates buses in
  `_ready()`.
- **Network**: None.

## Migration Plan

No code migration is required for the two autoloads. Cleanup work:

1. Correct `API.md` so `ThemeData` is listed as a static class, not an autoload.
2. Add a boot check that both autoloads resolve.
3. Keep new services out of `[autoload]` until an ADR approves them.

## Validation Criteria

- `godot --headless --path godot --quit` exits 0 with both autoloads present.
- `AudioServer.get_bus_index("SFX")` and `("Music")` are non-negative after
  boot.
- `ThemeData` is callable as `ThemeData.color("snow")` without an autoload node.
- A grep of `godot/scenes/` finds no direct `GameState.` or `AudioBus.` use
  outside `app_bridge.gd`.

## Related
- ADR-0001 — rules / presentation boundary.
- ADR-0005 — save format and settings persistence.
- `godot/scenes/app_bridge.gd` — `HLApp` bridge.
- `godot/project.godot` — autoload registration.
