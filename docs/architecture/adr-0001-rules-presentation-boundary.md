# ADR-0001: Rules / Presentation Boundary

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
HearthLight needs gameplay calculations that can be tested and reasoned about
without a scene tree, while Godot scenes still own input, drawing, audio, and
the run loop. The project separates pure `RefCounted` rules from `Node`-based
presentation, with a one-way call direction. Run orchestration currently lives
in `play.gd`, so this ADR fixes the calculation boundary rather than claiming a
fully pure run engine.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW — `RefCounted`, `Node`, and static functions are stable, documented 4.x APIs |
| **References Consulted** | `godot/project.godot`, `godot/src/rules/API.md`, `godot/src/rules/*.gd`, `godot/scenes/play.gd`, `.agents/skills/godot-gdscript/SKILL.md` |
| **Post-Cutoff APIs Used** | None. Typed collections and `class_name` are long-standing 4.x features. |
| **Verification Required** | Confirm no file under `godot/src/rules/` extends `Node` or references a scene, input, audio, or `FileAccess`. Confirm `godot --headless --path godot --quit` still exits 0 after any rule edit. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | None |
| **Enables** | ADR-0002 (data representation), ADR-0003 (autoload split), ADR-0006 (rules facade) |
| **Blocks** | Any rules test harness, deterministic replay work, and rules-layer refactors |
| **Ordering Note** | The facade in ADR-0006 is presentation-side glue for this boundary; it must not be read as putting rules inside scenes. |

## Context

### Problem Statement
Gameplay values are used by the board, the HUD, the tower panel, and the save.
If those values are computed inside `Node` scripts, they cannot be tested
headlessly, cannot be reused by a simulated run, and cannot be audited against
the frozen API. If the scenes are pushed into the rules, the rules become
untestable and the dependency direction becomes circular.

### Constraints
- Godot 4.7.2, GDScript 2.0.
- The frozen rules contract is `godot/src/rules/API.md`.
- v0.1.0 has one map and one run shape; no plugin or editor tooling is planned.
- Rules must be callable from a headless `--script` run without a scene tree.
- Presentation must keep working while only some rules are present.

### Requirements
- Rules accept primitives, `Vector2`, `Array`, and `Dictionary`; they return
  values.
- Rules must not read input, draw, play audio, load scenes, or write files.
- Presentation must call rules in one direction only.
- Invalid ids, waves, tiers, and save text must return defaults, not throw.
- The run lifecycle must stay in a scene for now, because it owns timers,
  spawning, and node lifetime.

## Decision

Keep the calculation layer in `godot/src/rules/*.gd` as pure
`RefCounted` classes with `static func` entry points. Keep every `Node`,
`Node2D`, `Control`, `CanvasLayer`, `Timer`, input handler, and `AudioStream`
in `godot/scenes/` and `godot/ui/`.

The dependency rule is:

```
scenes / ui / autoloads  ──calls──►  rules / data
                                     (never calls back)
```

Run orchestration is explicitly **not** pure yet. `play.gd` owns the prep
clock, the spawn schedule, tower ticking, projectile resolution, leaks, wave
clear, and ending. This ADR governs what may be extracted into rules and what
must stay in presentation; it does not pretend `play.gd` is a rules module.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│ PRESENTATION (Node)                                 │
│ play.gd · hud.gd · tower.gd · enemy.gd · projectile │
│      │ calls                                        │
│      ▼                                              │
│ HLRules facade (RefCounted, static)                 │
│      │ dispatches                                   │
│      ▼                                              │
│ RULES (RefCounted, static)                          │
│ path · targeting · combat · economy · waves · save  │
│      │ reads                                        │
│      ▼                                              │
│ DATA (RefCounted, static, frozen)                   │
│ map_data · towers · enemies · waves                 │
└─────────────────────────────────────────────────────┘
```

### Key Interfaces

Rules expose only static functions. Representative calls:

```gdscript
PathRules.progress_at(lane_id: String, pos: Vector2) -> float
TargetingRules.pick_target(candidates: Array, mode: int, tower_pos: Vector2, targets_air: bool) -> Dictionary
CombatRules.apply_damage(damage: float, armor: float, armor_pierce: bool) -> float
EconomyRules.early_call_bonus(seconds_skipped: float) -> int
WaveRules.is_boss_wave(wave: int) -> bool
SaveRules.sanitize(record: Dictionary) -> Dictionary
```

Presentation never calls `src/rules/*.gd` directly; it calls the `HLRules`
facade. The facade is covered by ADR-0006.

### Implementation Guidelines

- A rules function **must** be deterministic for the same inputs.
- A rules function **must never** call `get_tree()`, `get_node()`, `Input`,
  `AudioServer`, `FileAccess`, or `ResourceLoader`.
- A rules class **must never** extend `Node`.
- A rules function **must not** mutate an array or dictionary passed by the
  caller.
- A rules function **must** return the documented empty/default value for invalid
  input.
- Presentation **must** convert engine objects (nodes, positions, state) into
  plain dictionaries before calling rules.
- Presentation **must** keep node lifetime, signals, and animation out of rules.
- Run orchestration **may** remain in `play.gd` until a separate ADR defines a
  pure run object.

## Alternatives Considered

### Alternative 1: Rules as `Node` scripts or autoload services
- **Description**: Put rules on a `GameRules` autoload or as child nodes.
- **Pros**: Easier access from scenes; signals available for free.
- **Cons**: Requires a scene tree, makes headless tests heavier, and invites
  rules to read input or engine state.
- **Rejection Reason**: Breaks the frozen API's pure-static shape and the
  headless test goal.

### Alternative 2: A full pure run engine (`RunState` RefCounted) now
- **Description**: Move the prep clock, spawning, and combat loop into a
  `RefCounted` run object, with `play.gd` only rendering it.
- **Pros**: True determinism, replay, and direct simulation tests.
- **Cons**: Larger change than v0.1.0 needs; requires a fixed-tick decision and
  a scene-render bridge that does not exist yet.
- **Rejection Reason**: Correct long-term, but out of scope for this foundation
  set. Recorded as a Core ADR in `architecture.md`.

### Alternative 3: Rules inside each scene
- **Description**: Let `tower.gd`, `enemy.gd`, and `play.gd` own their own
  formulas.
- **Pros**: Fewest files; fastest local edits.
- **Cons**: Duplicate formulas, no audit against the API, and no way to test the
  same rule outside a running scene.
- **Rejection Reason**: This is the failure mode the boundary exists to prevent.

## Consequences

### Positive
- Rules can be loaded and called by a headless script.
- Design values and formulas have one owner.
- The scene tree stays free of balance tables.
- The frozen API remains the contract reviewers can check.

### Negative
- Presentation pays a conversion cost: it must build candidate dictionaries and
  copy positions before calls.
- `play.gd` remains a large orchestration file, so the boundary is uneven.
- The facade adds one indirection layer and a dispatch cost.

## Risks
- **Risk**: A future scene calls `PathRules` directly and bypasses the facade.
  **Mitigation**: Keep the facade as the only documented presentation entry and
  review new scene imports.
- **Risk**: Orchestration keeps growing in `play.gd`.
  **Mitigation**: Track the fixed-tick / pure-run decision as a Core ADR before
  balance work.
- **Risk**: A "pure" rule starts reading engine state.
  **Mitigation**: Grep rules for `Node`, `get_tree`, `Input`, `AudioServer`, and
  `FileAccess` in review.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| `game-concept.md` | GC-13: no runtime dependency on browser code, JSON, generated assets, or network services | Rules and data are native GDScript with no browser or network path |
| `pathing.md` | PA-10: `progress_at` clamps and returns 0 for an unknown lane | Pure static `PathRules` is callable in isolation and testable without a scene |
| `combat.md` | Damage, armour, splash, slow, and chain resolve from fixed values | `CombatRules` owns the formulas; scenes pass plain candidates and stats |
| `targeting.md` | Five modes with a deterministic tie-break | `TargetingRules.pick_target` is a pure function over an unmodified candidate array |
| `save.md` | SV-10: serialization is compact JSON and round-trips | `SaveRules` is pure; the file I/O stays in `SaveService` |

## Performance Implications
- **CPU**: Static calls are cheap. The hot path is `_enemy_candidates()` calling
  `progress_at()` once per enemy per frame, plus tower target checks. No scene
  traversal is added by the boundary.
- **Memory**: Rules hold no state. Data modules allocate their arrays on each
  `all()` call; the facade and scenes may hold references but do not cache the
  full data set.
- **Load Time**: Rule scripts load once through the facade cache. There are no
  resources to import.
- **Network**: None.

## Migration Plan

The boundary already exists in the current tree. The migration is enforcement,
not restructuring:

1. Grep `godot/src/rules/` for `extends Node`, `get_tree`, `Input`,
   `AudioServer`, and `FileAccess`; fix any hit.
2. Route every scene call through `HLRules`.
3. Add a headless rule test before changing formulas.
4. Defer a pure run object to a separate Core ADR.

## Validation Criteria

- `godot --headless --path godot --quit` exits 0.
- A headless script can call each rules entry point without a scene tree.
- No rules file extends `Node`.
- A review of `play.gd` shows no gameplay formula duplicated from
  `src/rules/*.gd`.
- The frozen API signatures in `API.md` match the facade and the rules.

## Related
- ADR-0002 — data representation.
- ADR-0006 — `HLRules` facade and static dispatch.
- `docs/architecture/architecture.md` — layer map and rules/presentation section.
- `godot/src/rules/API.md` — frozen contract.
