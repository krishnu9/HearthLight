# Story 005: Splash and slow specials

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/combat.md`, `design/gdd/targeting.md`
> **Requirement**: TR-CB-06, TR-CB-07, TR-TG-08
> **ADR**: ADR-0006 (Proposed), ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want the Cider Barrel to clear goblin packs without hitting air and
the Frost Bell to slow riders, so that each counter has a clear identity.

## Acceptance Criteria

- [ ] Cider Barrel cannot choose a flying enemy and does not fire with only flying enemies in range.
- [ ] Cider splash radius is exactly 48 px and excludes flying enemies.
- [ ] A Banshee inside the radius takes no Cider damage.
- [ ] Frost Bell applies movement multiplier 0.55 for 2.2 game-seconds.
- [ ] Slows do not stack; a stronger active slow is not replaced or weakened by a weaker one.
- [ ] A slow changes movement only, never damage, fire rate or bounty.
- [ ] A slow expires back to base speed after 2.2 s.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-CB-06 | Cider cannot choose/splash flying; 48 px |
| TR-CB-07 | Frost 0.55 for 2.2 s; stronger slow wins |
| TR-TG-08 | Cider splash never damages a Banshee |

## Control Manifest Rules

- Required: splash eligibility and air targeting are decided by `CombatRules`.
- Forbidden: never re-implement splash or slow in scene code.
- Layer rule: rules operate on plain candidate dictionaries.

## Allowed Paths

- `godot/src/rules/combat.gd`
- `godot/src/rules/targeting.gd`
- `godot/scenes/enemy.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: place a Banshee inside and outside 48 px of a Cider impact; measure a Night
Rider's speed during and after Frost.

## Evidence

`test_combat_slow` and `test_combat_splash` pass (347 assertions, 0 failed on
2026-12-03).

## Dependencies

- Depends on: `story-004-damage-armour-and-chain.md`
- Unlocks: `story-007-enemy-roster-and-fire-control.md`
