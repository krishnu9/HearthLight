# HearthLight Rules API (Frozen)

This document is the contract between rules-core and presentation. The
`godot/src/rules/*.gd` implementations are intentionally absent at skeleton
time; their public `class_name`, constants, and static signatures are frozen
here.

## Shared conventions

- Positions are world-space `Vector2` values in pixels.
- Grid cells use integer `c` (column) and `r` (row) coordinates.
- Enemy candidates are dictionaries shaped as
  `{id:int, hp:float, progress:float, position:Vector2, flying:bool}`.
- No API in this document mutates its input arrays or dictionaries.
- Invalid ids, waves, tiers, or save text must return the documented empty or
  default value rather than throw.

## Design data

### `TowerData` (`res://src/data/towers.gd`)

```gdscript
class_name TowerData
static func all() -> Array[Dictionary]
static func get_by_id(tower_id: String) -> Dictionary
static func get_tier(tower_id: String, tier_index: int) -> Dictionary
static func ids() -> Array[String]
```

Each tower has:

```gdscript
{
    id: String,
    name: String,
    keeper: String,              # wren | osric | maren | aldous
    keeper_line: String,
    role: String,
    cost: int,
    range: float,
    damage: float,
    fire_rate: float,            # shots per second
    projectile_speed: float,
    targets_air: bool,
    armor_pierce: bool,
    splash_radius: float,
    slow_factor: float,
    slow_duration: float,
    chain_jumps: int,
    chain_falloff: float,
    tiers: Array[Dictionary],
}
```

Optional-modifier sentinels are fixed: `splash_radius = 0.0`,
`slow_factor = 1.0` with `slow_duration = 0.0`, and `chain_jumps = 0` with
`chain_falloff = 0.0`. `slow_factor` is a speed multiplier in `0.0..1.0`.

Each tier entry is:

```gdscript
{upgrade_cost:int, damage:float, range:float, fire_rate:float, label:String}
```

The first tier has `upgrade_cost = 0`. `get_tier()` uses a zero-based tier
index and returns `{}` out of range. `get_by_id()` returns `{}` for an unknown
id. `ids()` is ordered as `["lantern", "cider", "frost", "spear"]`.

### `EnemyData` (`res://src/data/enemies.gd`)

```gdscript
class_name EnemyData
static func all() -> Array[Dictionary]
static func get_by_id(enemy_id: String) -> Dictionary
static func ids() -> Array[String]
```

Each enemy has:

```gdscript
{
    id: String,
    name: String,
    hp: float,
    speed: float,                # world px/s
    armor: float,                # fractional reduction 0.0..1.0
    bounty: int,
    flying: bool,
    windows_cost: int,
    radius: float,
}
```

`get_by_id()` returns `{}` for an unknown id. `ids()` is ordered as
`["barghest", "night-rider", "barrow-knight", "banshee", "goblin",
"horned-hunter"]`.

### `WaveData` (`res://src/data/waves.gd`)

```gdscript
class_name WaveData
static func all() -> Array[Dictionary]
static func get_wave(wave: int) -> Dictionary
static func clear_bonus(wave: int) -> int
static func preview_tag(wave: int) -> String
static func total() -> int
```

Each wave has:

```gdscript
{
    index: int,                  # 1..20
    groups: Array[Dictionary],   # {enemy:String, count:int, spacing:float}
    clear_bonus: int,
    preview_tag: String,
}
```

`all()` returns waves 1 through 20 in order. `total()` returns `20`.
`get_wave()`, `clear_bonus()`, and `preview_tag()` return `{}`, `0`, and `""`
respectively for invalid indexes.

### `MapData` (`res://src/data/map_data.gd`)

```gdscript
class_name MapData
const COLS: int = 30
const ROWS: int = 20
const TILE: int = 32
const ORIGIN := Vector2(0.0, 80.0)
const VILLAGE_WINDOWS: int = 20
const EXIT := {"c": 28, "r": 11}
const LANES: Dictionary
const VILLAGE_CELLS: Array
const BLOCKED_CELLS: Array
static func lane_cells(lane_id: String) -> Array
static func is_blocked(c: int, r: int) -> bool
static func lane_ids() -> Array
```

Each lane cell is `{c:int, r:int}`. `lane_cells()` returns an ordered,
deep-copied spawn-to-exit array and returns `[]` for an unknown lane.
`lane_ids()` returns `["north", "south"]` in that order.

## Rules

### `PathRules`

```gdscript
class_name PathRules
static func cell_to_world(c: int, r: int) -> Vector2
static func lane_waypoints(lane_id: String) -> Array[Vector2]
static func progress_at(lane_id: String, pos: Vector2) -> float
static func lane_length(lane_id: String) -> float
```

- `cell_to_world()` returns the center of a grid cell:
  `MapData.ORIGIN + Vector2((c + 0.5) * MapData.TILE, (r + 0.5) * MapData.TILE)`.
- `lane_waypoints()` maps `MapData.lane_cells()` through `cell_to_world()` in
  the stored order, which is spawn-to-exit. An unknown lane returns `[]`.
- `progress_at()` returns clamped distance in pixels from the first waypoint
  along the polyline nearest to `pos`. It is clamped to
  `0.0..lane_length(lane_id)` and returns `0.0` for an unknown or empty lane.
- `lane_length()` sums the straight segment lengths between waypoints and
  returns `0.0` for an unknown lane.

### `TargetingRules`

```gdscript
class_name TargetingRules
enum Mode {FIRST, LAST, CLOSEST, STRONGEST, WEAKEST}
static func pick_target(candidates: Array, mode: int, tower_pos: Vector2, targets_air: bool) -> Dictionary
```

- Candidates use the shared candidate shape above.
- When `targets_air` is false, candidates with `flying == true` are skipped.
- Returns `{}` when no valid candidate remains.
- `FIRST`: greatest `progress`; `LAST`: least `progress`.
- `CLOSEST`: least distance from `tower_pos`.
- `STRONGEST`: greatest `hp`; `WEAKEST`: least `hp`.
- Equal scores break toward greater `progress`, then smaller `id`.
- `mode` is one of the `Mode` integer values.

### `EconomyRules`

```gdscript
class_name EconomyRules
const START_GOLD: int = 220
const SELL_REFUND: float = 0.7
const EARLY_CALL_PER_SEC: float = 2.0
const EARLY_CALL_CAP: float = 60.0
static func sell_value(total_spent: int) -> int
static func early_call_bonus(seconds_skipped: float) -> int
static func wave_clear_bonus(wave: int) -> int
static func upgrade_cost(tower_id: String, to_tier: int) -> int
```

- `sell_value()` returns `floor(max(total_spent, 0) * SELL_REFUND)`.
- `early_call_bonus()` returns
  `min(floor(max(seconds_skipped, 0.0) * EARLY_CALL_PER_SEC), 60)`.
- `wave_clear_bonus()` delegates to `WaveData.clear_bonus(wave)`.
- `upgrade_cost()` uses the zero-based target tier index. Valid target indexes
  are `1` and `2`; it returns `TowerData.get_tier(...).get("upgrade_cost", 0)`
  and `0` for an unknown tower or invalid tier.

### `CombatRules`

```gdscript
class_name CombatRules
static func apply_damage(damage: float, armor: float, armor_pierce: bool) -> float
static func can_target(tower_targets_air: bool, enemy_flying: bool) -> bool
static func slow_apply(current_factor: float, new_factor: float) -> bool
static func chain_hits(primary: Dictionary, enemies: Array, jumps: int, falloff: float) -> Array
static func splash_targets(impact: Vector2, enemies: Array, radius: float, targets_air: bool) -> Array
```

- `apply_damage()` returns `damage` when `armor_pierce` is true; otherwise it
  returns `damage * (1.0 - clampf(armor, 0.0, 1.0))`.
- `can_target()` returns false only when the enemy flies and the tower cannot
  target air.
- `slow_apply()` returns true only when `new_factor < current_factor`.
- `chain_hits()` expects `primary` to contain `id`, `position`, and `damage`.
  It does not hit `primary["id"]` again. It selects up to `jumps` other
  candidates nearest the previously hit position and returns hit records in
  attack order:
  `[{id:int, damage:float}, ...]`. The primary record uses full damage; each
  subsequent record multiplies damage by `falloff`. It returns `[]` when
  `primary` is empty.
- `splash_targets()` returns the original enemy dictionaries whose
  `position` is at most `radius` from `impact`, skipping flying enemies when
  `targets_air` is false. Input order is preserved.

### `WaveRules`

```gdscript
class_name WaveRules
static func total() -> int
static func story_beat(wave: int) -> String
static func is_breather(wave: int) -> bool
static func is_boss_wave(wave: int) -> bool
```

- `total()` returns `20`.
- `story_beat(1)` returns
  `"The square is lit. Emberwick holds the gate until dawn."`
- `story_beat(10)` returns
  `"Midnight. The Wild Hunt circles the gate."`
- `story_beat(20)` returns
  `"First light comes near. The Horned Hunter rides."`
- Other waves return `""`.
- `is_breather()` is true for waves `11`, `15`, and `19`.
- `is_boss_wave()` is true only for wave `20`.

### `SaveRules`

```gdscript
class_name SaveRules
const SAVE_VERSION: int = 1
static func new_record() -> Dictionary
static func serialize(record: Dictionary) -> String
static func deserialize(text: String) -> Dictionary
static func sanitize(record: Dictionary) -> Dictionary
```

`new_record()` returns:

```gdscript
{
    version: 1,
    settings: {
        volume: 1.0,
        muted: false,
        reduced_motion: false,
        colorblind: false,
    },
    best: {
        wave: 0,
        windows: 0,
    },
}
```

- `serialize()` sanitizes first, then returns compact JSON text.
- `deserialize()` parses JSON, sanitizes it, and returns `new_record()` for
  malformed text or a non-dictionary root.
- `sanitize()` always returns the full shape above. Missing or wrong-typed
  fields take their defaults; `volume` is clamped to `0.0..1.0`; the three
  settings toggles are coerced to bool; `best.wave` and `best.windows` are
  non-negative integers.

## Autoloads and design tokens

### `GameState` (`res://src/autoload/game_state.gd`)

```gdscript
extends Node
var gold: int = 220
var windows: int = 20
var wave: int = 0
var phase: String = "menu"      # menu | build | wave | victory | defeat
var speed: float = 1.0
var paused: bool = false
var best_wave: int = 0
var best_windows: int = 0
func reset_run() -> void
func can_afford(cost: int) -> bool
func spend(cost: int) -> void
func gain(amount: int) -> void
func lose_window(count: int) -> void
```

`reset_run()` restores the current-run values and leaves `best_wave` and
`best_windows` intact. `spend()` and `gain()` ignore negative amounts;
`spend()` and `lose_window()` clamp their result at zero.

### `AudioBus` (`res://src/autoload/audio_bus.gd`)

```gdscript
extends Node
var music_ducked: bool = false
var volume: float = 1.0
var muted: bool = false
func set_music_duck(ducked: bool) -> void
func set_volume(value: float) -> void
func set_muted(value: bool) -> void
func play_tone(freq: float, duration: float) -> void
```

The autoload guarantees buses named `Master`, `SFX`, and `Music`. Ducking the
music lowers its bus by `5 dB`; unducking restores `0 dB`. `play_tone()` is a
dependency-free `AudioStreamGenerator` preview.

### `ThemeData` (`res://src/autoload/theme.gd`)

```gdscript
extends Node
class_name ThemeData
const palette: Dictionary
static func color(token: String) -> Color
```

`palette` contains the twelve GDD section 9 tokens. Unknown tokens fall back
to `snow`. `color()` parses the token's hex value into `Color`.
