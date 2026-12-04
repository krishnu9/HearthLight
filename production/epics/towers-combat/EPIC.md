# Epic: Towers, Combat & Targeting

> **Layer**: Core
> **GDD**: `design/gdd/combat.md`, `design/gdd/targeting.md`, `design/gdd/pathing.md`
> **Architecture Module**: `TowerData`, `EnemyData`, `TargetingRules`, `CombatRules`, `Tower`, `Enemy`, `Projectile`
> **Status**: In Progress
> **Stories**: 7

## Overview

Owns the four tower families and twelve tiers, the six enemy records, five target
modes with the deterministic tie-break, armour and armour-piercing damage, the Cider
Barrel's ground-only 48 px splash, the Frost Bell's stronger-slow-wins effect, the
Silver Spear's two-jump chain, and fire control. Towers fire only with a valid
target in range and cannot be destroyed.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0001: Rules / presentation boundary | Combat math lives in pure rule modules; scenes pass candidate dictionaries | Proposed | LOW |
| ADR-0002: Data as typed GDScript | `TowerData`/`EnemyData` are the single source for stats | Proposed | LOW |
| ADR-0006: HLRules facade | Targeting/combat entry points are mirrored by the facade | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-CB-01 | Twelve tower tiers match the normative table | ADR-0002 ✅ (Proposed) |
| TR-CB-02 | Upgrade replaces combat values and spends the listed cost | ADR-0001 ✅ (Proposed) |
| TR-CB-03 | Sell pays `floor(totalSpent * 0.7)` at every tier | ADR-0006 ✅ (Proposed) |
| TR-CB-04 | Six enemies match HP, speed, armour, bounty, flying, window cost, first wave, radius | ADR-0002 ✅ (Proposed) |
| TR-CB-05 | Non-piercing damage is reduced by armour; piercing is not | ADR-0006 ✅ (Proposed) |
| TR-CB-06 | Cider cannot choose or splash flying; 48 px radius | ADR-0006 ✅ (Proposed) |
| TR-CB-07 | Frost applies 0.55 for 2.2 s; stronger slow wins | ADR-0001, ADR-0006 ✅ (Proposed) |
| TR-CB-08 | Silver Spear ignores armour; chains at 70% then 49% | ADR-0006 ✅ (Proposed) |
| TR-CB-09 | A tower fires only with a valid target in range | ADR-0001 ✅ (Proposed) |
| TR-CB-10, TR-CB-11, TR-CB-12 | Leak costs, one bounty per kill, immediate defeat | ADR-0001 ✅ (Proposed) |
| TR-TG-01 | A new tower starts in First mode | ADR-0001 ✅ (Proposed) |
| TR-TG-02, TR-TG-03, TR-TG-04, TR-TG-05 | First/Last/Closest/Strongest/Weakest selection | ADR-0006 ✅ (Proposed) |
| TR-TG-06 | Tie-break: greater progress, then smaller entity ID | ADR-0006 ✅ (Proposed) |
| TR-TG-07 | Ground-only filters flying before selection | ADR-0006 ✅ (Proposed) |
| TR-TG-08 | Cider splash never damages a Banshee | ADR-0006 ✅ (Proposed) |
| TR-TG-09, TR-TG-11 | Re-evaluate each shot; mode change affects the next shot | ADR-0001 ✅ (Proposed) |
| TR-TG-10 | Selected mode is displayed by name | ADR-0006 ✅ (Proposed) |
| TR-TG-12 | Target picker does not mutate candidates | ADR-0001 ✅ (Proposed) |
| TR-PA-05, TR-PA-06, TR-PA-07 | Placement refuses bad cells and spends once on a valid cell | ADR-0001, ADR-0003 ✅ (Proposed) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Tower tier data | Config/Data | Implemented |
| 002 | Placement validation | Logic | Implemented |
| 003 | Five targeting modes and tie-break | Logic | Implemented |
| 004 | Armour, piercing and chain damage | Logic | Implemented |
| 005 | Splash and slow specials | Logic | Implemented |
| 006 | Upgrade and sell | Integration | Implemented |
| 007 | Enemy roster and fire control | Config/Data | Implemented |

## Definition of Done

- Every tower, enemy and targeting value matches `production/godot-v0.1.0-scope.md` sections 5.1, 5.2 and 5.5.
- Combat/targeting tests pass in the headless runner.
- No combat formula is duplicated in `play.gd`, `tower.gd` or `hud.gd`.
- AC-04, AC-05 and AC-06 evidence retained.

## Control Manifest Constraints

- Never pass a `Node` into a rules function; build candidate dictionaries in the scene.
- Never re-implement the targeting tie-break in a scene.
- Never add a fifth tower family or fourth tier without updating `API.md`, the data module and the scope table together.
- Allowed paths: `godot/src/data/{towers,enemies}.gd`, `godot/src/rules/{targeting,combat,economy}.gd`, `godot/scenes/{tower,enemy,projectile,play}.gd`, `godot/tests/test_runner.gd`.
