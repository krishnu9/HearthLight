# Story 004: Armour, piercing and chain damage

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/combat.md`
> **Requirement**: TR-CB-05, TR-CB-08
> **ADR**: ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want armour to reduce ordinary damage and the Silver Spear to ignore
it, so that the Barrow Knight has a real counter.

## Acceptance Criteria

- [ ] Non-piercing damage is `damage * (1 - clamp(armour, 0, 1))`.
- [ ] Piercing damage is full damage regardless of armour.
- [ ] Armour is clamped to `0..1`; negative armour is treated as 0.
- [ ] Silver Spear chains to two extra targets at 70% and 49% of the previous hit.
- [ ] All spear hits, including chain hits, ignore armour.
- [ ] A chain with fewer than three enemies stops without inventing hits.
- [ ] The primary enemy is not hit a second time by its own chain.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-CB-05 | Non-piercing reduced by armour; piercing is not |
| TR-CB-08 | Silver Spear ignores armour; chain 70%/49% |

## Control Manifest Rules

- Required: combat formulas live in `CombatRules` and are exercised headlessly.
- Forbidden: never duplicate a gameplay formula in a scene.
- Layer rule: returns numbers; never mutates candidates.

## Allowed Paths

- `godot/src/rules/combat.gd`
- `godot/scenes/play.gd` (impact resolution only)
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: hit a Barrow Knight with and without the Silver Spear; record all three
chain damage values.

## Evidence

`test_combat_armor_and_pierce` and `test_combat_chain` pass (347 assertions,
0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-003-targeting-modes.md`
- Unlocks: `story-005-splash-and-slow.md`
