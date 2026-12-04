# ADR-0006: HLRules Facade and Static Dispatch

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
Presentation needs one stable entry point to rules that can survive missing or
renamed rule scripts. The project uses `HLRules`, a `RefCounted` class in
`godot/scenes/rules_bridge.gd`, with static methods that resolve rule scripts by
path, fall back to a directory scan, and return contract-faithful values when no
script or method exists.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW — `RefCounted`, static variables, `ResourceLoader`, and `DirAccess` are stable |
| **References Consulted** | `godot/scenes/rules_bridge.gd`, `godot/src/rules/*.gd`, `godot/src/rules/API.md`, `.agents/skills/godot-gdscript/SKILL.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Assert each of the six rule keys resolves to a real script; assert each expected method exists; compare facade output to direct rule output for a fixed input set. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (rules / presentation boundary), ADR-0002 (data modules) |
| **Enables** | Presentation scripts that compile before every rule script exists |
| **Blocks** | Removing fallbacks, adding typed rule calls, or changing rule file names |
| **Ordering Note** | The facade is presentation-side. It must never be imported by `src/rules/` or `src/data/`. |

## Context

### Problem Statement
Presentation needs to call rules with one stable API. During the rebuild, the
rules lane and the presentation lane were developed in parallel, so presentation
had to compile and remain playable before every rule file existed. A direct
static call to `PathRules` fails to parse when the class is absent.

### Constraints
- Godot 4.7.2.
- Rules are static classes with `class_name` (`PathRules`, `TargetingRules`,
  `CombatRules`, `EconomyRules`, `WaveRules`, `SaveRules`).
- `HLRules` is a `RefCounted` class with `static var _scripts`.
- The current `RULE_PATHS` map names `path_rules.gd`, `targeting_rules.gd`,
  `economy_rules.gd`, `combat_rules.gd`, `wave_rules.gd`, and `save_rules.gd`.
  The actual files are `path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`,
  `waves.gd`, and `save.gd`.
- The directory-scan fallback is what makes the current dispatch work.

### Requirements
- One presentation-facing API that matches `API.md`.
- No parse failure when a rule script is missing.
- Deterministic fallback values that match the contract.
- No scene or input dependency in the facade.
- A path to remove the duplication once rules are complete.

## Decision

Keep `HLRules` as the only presentation entry point to rules for v0.1.0.

Resolution order for a rule key:

1. Return the cached script when the key was resolved successfully.
2. Try each path in `RULE_PATHS[key]` with `ResourceLoader.exists()` then
   `load()`.
3. Scan `res://src/rules/` for a `.gd` file whose name contains the key.
4. If no script resolves, use the facade fallback.

For each call, use the rule script when it exists and has the method; otherwise
return the fallback.

Immediate corrections required by this ADR:

- Replace the stale `*_rules.gd` paths with the real file names.
- Cache only successful lookups. Do not store `null` permanently.
- Add a startup or test assertion that all six keys resolve and expose the
  expected methods.
- Add parity tests comparing facade output to direct rule output.
- Treat the fallbacks as temporary compatibility code, not a second rules layer.

### Architecture Diagram

```
play.gd / tower.gd / enemy.gd / save_service.gd / hud.gd
        │
        ▼
HLRules (static)
    _rule_script(key)
        ├── _scripts cache (successes only after the fix)
        ├── RULE_PATHS[key] → ResourceLoader.exists → load
        └── DirAccess("res://src/rules") → file.contains(key)
    _call_rule(key, method, args, fallback)
        ├── script.has_method(method) → script.callv(method, args)
        └── fallback
        │
        ▼
PathRules · TargetingRules · CombatRules · EconomyRules · WaveRules · SaveRules
```

### Key Interfaces

`HLRules` mirrors the frozen API:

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

### Implementation Guidelines

- `HLRules` **must** remain the only rules entry point used by `scenes/`.
- `src/rules/` **must never** import or call `HLRules`.
- `_rule_script` **must** cache only a successful `Script`, not `null`.
- `_call_rule` **must** return the documented fallback when the method is
  absent, but the project **must** treat that as a defect in tests, not a normal
  path.
- `RULE_PATHS` **must** name the real files:
  `path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`, `waves.gd`, `save.gd`.
- Fallback values **must** match the rule implementation for every documented
  input; a parity test **must** fail on divergence.
- The facade **must not** mutate its arguments.

## Alternatives Considered

### Alternative 1: Direct static calls to each rules class
- **Description**: `PathRules.lane_waypoints(...)` from `play.gd`.
- **Pros**: Type-safe, no dispatch, no duplication, fastest.
- **Cons**: Parses only when every class exists; parallel-lane development
  breaks; no fallback for a missing script.
- **Rejection Reason**: The rebuild needed presentation to run before all rules
  existed. Once the rules layer is guaranteed present, this becomes the
  preferred end state.

### Alternative 2: A `Rules` autoload service
- **Description**: Register `Rules` as a third autoload and call it from scenes.
- **Pros**: One lookup; can cache scripts in `_ready()`.
- **Cons**: Adds a global for a stateless calculation layer; requires a scene
  tree; conflicts with ADR-0003's two-autoload limit.
- **Rejection Reason**: The facade already works as a static class.

### Alternative 3: Generated adapter from `API.md`
- **Description**: Generate `HLRules` from the frozen API document.
- **Pros**: No manual drift between contract and facade.
- **Cons**: Adds a generator and a build step for one file; overkill at this
  size.
- **Rejection Reason**: Manual parity tests are cheaper for six modules.

## Consequences

### Positive
- Presentation compiles and plays before all rules exist.
- One place to change when a rule file or method is renamed.
- Fallbacks keep the board usable during parallel development.
- The facade documents the whole contract in one file.

### Negative
- Calls are string-dispatched: no static type checking and no compile-time
  guarantee that a method exists.
- Fallback logic duplicates rule logic and can drift.
- A failed lookup is cached as `null` today, so a transient failure is permanent
  for the session.
- The stale `RULE_PATHS` list makes the directory scan the real resolver, which
  is less predictable than an explicit map.

## Risks
- **Risk**: A method rename silently falls back to a plausible value.
  **Mitigation**: Assert method presence for all six keys at boot or in a test.
- **Risk**: Fallback and rule implementations diverge.
  **Mitigation**: Parity tests over fixed inputs; delete fallbacks once rules are
  guaranteed.
- **Risk**: The `null` cache prevents recovery.
  **Mitigation**: Cache only successes.
- **Risk**: A directory-scan match picks the wrong file (for example a future
  `wave_helpers.gd` matching `"wave"`).
  **Mitigation**: Fix `RULE_PATHS` and prefer exact paths over scanning.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| `pathing.md` | PA-10: `progress_at` clamps and returns 0 for unknown lanes | The facade exposes `progress_at` and `lane_waypoints` with contract fallbacks |
| `combat.md` | Damage, armour, splash, slow, and chain resolve exactly | `apply_damage`, `splash_targets`, `chain_hits`, and slow helpers route to `CombatRules` |
| `targeting.md` | Five modes with deterministic tie-break | `pick_target` routes to `TargetingRules`; fallback mirrors the tie-break |
| `economy.md` | EC-07: early call uses the frozen formula | `early_call_bonus` routes to `EconomyRules` and falls back to the same formula |
| `save.md` | SV-06/SV-08: corrupt input and unsupported versions load defaults | `save_deserialize` routes to `SaveRules` and guards version 1 |
| `ui.md` | Tower panel reads tier stats and upgrade cost | `upgrade_cost` and data lookups give the HUD stable values |

## Performance Implications
- **CPU**: One dictionary lookup per facade call. The first call per key loads a
  script; later calls use the cache. `progress_at` is called once per enemy per
  frame through `_enemy_candidates`, and `pick_target` once per tower per tick;
  the dispatch overhead is small beside their distance loops.
- **Memory**: Six script references. Fallback paths allocate temporary arrays and
  dictionaries during splash/chain resolution.
- **Load Time**: First-call script loads only; no resources.
- **Network**: None.

## Migration Plan

1. Fix `RULE_PATHS` to the actual six files.
2. Change `_rule_script` to store only a non-null `Script`.
3. Add a headless check that each key resolves and each expected method exists.
4. Add parity tests for representative inputs.
5. After the rules layer is stable, decide whether to remove fallbacks and call
   the static classes directly (Alternative 1).

## Validation Criteria

- All six keys resolve to a script in a headless run.
- Every method named in `API.md` exists on the resolved script.
- Facade output equals direct rule output for path, targeting, combat, economy,
  wave, and save fixtures.
- A missing script returns the documented fallback without crashing.
- `godot --headless --path godot --quit` exits 0.

## Related
- ADR-0001 — rules / presentation boundary.
- ADR-0002 — data representation.
- `godot/src/rules/API.md` — frozen contract.
- `godot/scenes/rules_bridge.gd` — facade implementation.
