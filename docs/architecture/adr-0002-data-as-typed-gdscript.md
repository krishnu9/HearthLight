# ADR-0002: Data as Typed GDScript, Not Resources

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
Tower, enemy, wave, and map data are frozen design values that must be readable
headlessly and impossible to mutate at runtime. The project stores them in
`RefCounted` GDScript modules with static accessors returning dictionaries,
rather than in custom `Resource` classes saved as `.tres` files.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW — `class_name`, `RefCounted`, typed arrays, and static functions are stable |
| **References Consulted** | `godot/src/data/*.gd`, `godot/src/rules/API.md`, `.agents/skills/godot-resources/SKILL.md` |
| **Post-Cutoff APIs Used** | None. `Array[Dictionary]` and `class_name` are long-standing. |
| **Verification Required** | Call every `all()`, `get_by_id()`, `get_tier()`, `get_wave()`, `clear_bonus()`, `preview_tag()`, and `total()` from a headless script and compare against `API.md`. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (rules / presentation boundary) |
| **Enables** | ADR-0005 (save schema reads no design resources), ADR-0006 (facade fallbacks read data) |
| **Blocks** | Any data-authoring tool, editor inspector workflow, or balance spreadsheet import |
| **Ordering Note** | This decision is about frozen design data. The save record is different data and is covered by ADR-0005. |

## Context

### Problem Statement
Godot offers two natural homes for design data: custom `Resource` classes with
`.tres` files, or code. The project needs one owner for tower, enemy, wave, and
map values that:

- loads in a headless script with no editor;
- cannot be edited by a player or a stray runtime assignment;
- stays diffable in Git;
- can be audited against the normative tables in
  `production/godot-v0.1.0-scope.md`;
- does not require an import step or a resource cache.

### Constraints
- Data is frozen for v0.1.0; there is no live-ops or modding requirement.
- The rules API expects `Array[Dictionary]` and `Dictionary` values, not custom
  typed objects.
- No editor workflow is planned for this pass.
- The project must run without `.tres` import state (`godot/.godot/` is
  disposable).

### Requirements
- One source per value.
- No runtime mutation path.
- Headless readability.
- Predictable lookup by id, wave, or tier.
- Documented defaults for unknown input.

## Decision

Keep design data in `godot/src/data/*.gd`:

| Module | Shape |
|---|---|
| `MapData` | Constants and static lane/cell helpers |
| `TowerData` | `Array[Dictionary]` of four towers, each with a `tiers` array |
| `EnemyData` | `Array[Dictionary]` of six enemies |
| `WaveData` | `Array[Dictionary]` of twenty waves |

Each module declares `class_name`, extends `RefCounted`, and exposes static
functions. Values are dictionaries with string keys. "Typed" here means the
module and function signatures are typed (`Array[Dictionary]`, `Array[String]`,
`Vector2`), not that each record is a custom class with typed fields.

Do not introduce `.tres` data files or custom `Resource` subclasses for these
values in v0.1.0.

### Architecture Diagram

```
src/data/towers.gd     class_name TowerData    static all()/get_by_id()/get_tier()/ids()
src/data/enemies.gd    class_name EnemyData    static all()/get_by_id()/ids()
src/data/waves.gd      class_name WaveData     static all()/get_wave()/clear_bonus()/preview_tag()/total()
src/data/map_data.gd   class_name MapData      const COLS/ROWS/TILE/ORIGIN/LANES/VILLAGE_CELLS/BLOCKED_CELLS
        ▲
        │ read-only calls
        ├── src/rules/*.gd
        ├── scenes/rules_bridge.gd (HLRules)
        └── scenes/play.gd, tower.gd, hud.gd (read for display only)
```

### Key Interfaces

```gdscript
TowerData.all() -> Array[Dictionary]
TowerData.get_by_id(tower_id: String) -> Dictionary
TowerData.get_tier(tower_id: String, tier_index: int) -> Dictionary
TowerData.ids() -> Array[String]

EnemyData.all() -> Array[Dictionary]
EnemyData.get_by_id(enemy_id: String) -> Dictionary
EnemyData.ids() -> Array[String]

WaveData.all() -> Array[Dictionary]
WaveData.get_wave(wave: int) -> Dictionary
WaveData.clear_bonus(wave: int) -> int
WaveData.preview_tag(wave: int) -> String
WaveData.total() -> int
```

Unknown ids return `{}`; unknown waves return `{}`, `0`, or `""` as documented
in `API.md`.

### Implementation Guidelines

- Data modules **must** extend `RefCounted`, not `Node` or `Resource`.
- Data modules **must** expose static accessors only.
- Data functions **must** return a fresh array from `all()` so a caller cannot
  mutate a shared module-level array.
- Records **must** keep the exact field names in `API.md`; rules and UI use those
  keys.
- Callers **must not** mutate a returned dictionary or tier dictionary.
- Data **must not** contain runtime state (current HP, current gold, current
  tier).
- A balance change **must** update the normative scope table and the data module
  in the same change.

## Alternatives Considered

### Alternative 1: Custom `Resource` classes with `.tres` files
- **Description**: `TowerResource`, `EnemyResource`, `WaveResource`, saved as
  text resources and exported in the editor.
- **Pros**: Inspector editing, typed exported fields, built-in resource picker.
- **Cons**: Shared-by-reference mutation hazards, import state, `.tres` churn,
  and a second typed schema beside the dictionary contract in `API.md`.
- **Rejection Reason**: The project needs frozen, auditable code data and no
  editor authoring workflow. The `godot-resources` skill documents the
  shared-reference trap this avoids.

### Alternative 2: JSON files loaded at runtime
- **Description**: Keep `towers.json`, `enemies.json`, `waves.json`, and
  `map.json` beside the project and parse them at boot.
- **Pros**: Non-programmers can edit; the browser project already uses this
  shape.
- **Cons**: Reintroduces the browser data shape the scope explicitly rejects;
  adds parse/validation code and runtime failure modes; no static typing.
- **Rejection Reason**: `project.yaml` and the scope require a standalone Godot
  data layer, not a port of the browser JSON.

### Alternative 3: Generated GDScript from a spreadsheet
- **Description**: Author in CSV and generate the `.gd` modules.
- **Pros**: One authoring source; less hand-editing.
- **Cons**: Adds a toolchain, a generation step, and drift between generated
  code and the normative tables.
- **Rejection Reason**: Not needed for four towers and twenty waves; the current
  modules are small and auditable.

## Consequences

### Positive
- Headless tests can read data with no editor import.
- Git diffs are readable and reviewable.
- No runtime mutation of shared resources.
- One schema: the dictionaries in `API.md`.

### Negative
- No Inspector editing; every change is a code edit.
- "Typed" stops at the container level; a wrong dictionary key is a runtime
  miss, not a parse error.
- `all()` rebuilds arrays on each call, which is acceptable at this size but not
  free.

## Risks
- **Risk**: A caller mutates a returned dictionary and changes later reads.
  **Mitigation**: Return fresh arrays; treat records as read-only by convention
  and review writes.
- **Risk**: A field rename breaks rules and UI silently.
  **Mitigation**: Keep `API.md` as the schema and add a data-shape test.
- **Risk**: Design tables and `src/data` drift.
  **Mitigation**: Require both in the same change and audit against
  `production/godot-v0.1.0-scope.md`.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| `game-concept.md` | GC-13: no browser JSON or generated asset dependency | Values live in native GDScript modules, not copied JSON |
| `combat.md` | Twelve tower tiers and six enemy records with exact stats | `TowerData` and `EnemyData` are the single runtime source |
| `waves.md` | WV-01: all 20 waves match groups, counts, spacing, bonuses, and tags | `WaveData` is the single ordered source |
| `pathing.md` | PA-01/PA-02: 30×20 board, 32 px cells, two lane polylines | `MapData` holds the constants and waypoint cells |
| `economy.md` | EC-12: balance model reproduces the documented numbers | Data changes are code changes, auditable against the tables |

## Performance Implications
- **CPU**: `all()` allocates a new array per call. Scenes call data lookups per
  entity or per HUD refresh, not per rule inner loop. At 314 enemies per night
  and four towers, this is negligible.
- **Memory**: The full data set is small: four towers with three tiers, six
  enemies, twenty waves, and a 30×20 map.
- **Load Time**: No import step and no resource load. Script parse time only.
- **Network**: None.

## Migration Plan

No migration is needed; the modules already exist. To keep the decision true:

1. Do not add `.tres` files for tower, enemy, wave, or map data.
2. Add a headless data-shape test that checks required keys and counts.
3. Audit the modules against the normative scope tables after any balance edit.

## Validation Criteria

- `TowerData.all().size() == 4`, each with three tiers.
- `EnemyData.all().size() == 6`.
- `WaveData.all().size() == 20` and `WaveData.total() == 20`.
- `MapData.lane_ids()` returns `["north", "south"]`.
- Unknown ids and waves return the documented defaults.
- No `.tres` data file exists for these records.

## Related
- ADR-0001 — rules / presentation boundary.
- ADR-0005 — save format (runtime record, not design data).
- `godot/src/rules/API.md` — data schema.
- `production/godot-v0.1.0-scope.md` — normative content tables.
