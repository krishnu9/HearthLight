# Story 001: Tower tier data

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Config/Data
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/combat.md`
> **Requirement**: TR-CB-01, TR-CB-02
> **ADR**: ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a designer, I want four tower families and twelve exact tiers in one data module,
so that every cost, damage, range and special value has a single owner.

## Acceptance Criteria

- [ ] All twelve tiers match damage, fire rate, DPS, range, air coverage, projectile speed and cost.
- [ ] Lantern Post is the cheapest air-capable generalist.
- [ ] Cider Barrel has ground-only 48 px splash.
- [ ] Frost Bell applies 0.55 for 2.2 s.
- [ ] Silver Spear pierces armour and chains twice at 0.7 falloff.
- [ ] An upgrade replaces combat values immediately and spends exactly the listed cost.
- [ ] `TowerData.ids()` returns `lantern`, `cider`, `frost`, `spear`.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-CB-01 | Twelve tiers match the normative table |
| TR-CB-02 | Upgrade replaces values and spends the listed cost |

## Control Manifest Rules

- Required: `TowerData` is the single source for tower values.
- Forbidden: never add a fifth family or fourth tier without updating `API.md`, the data module and the scope table together.
- Layer rule: data is static `RefCounted`, read-only.

## Allowed Paths

- `godot/src/data/towers.gd`
- `godot/src/rules/economy.gd` (upgrade cost read only)
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Data audit: compare each row of `TowerData.all()` with
`production/godot-v0.1.0-scope.md` section 5.1.

## Evidence

`TowerData` implements the twelve rows; combat/economy tests pass (347 assertions,
0 failed on 2026-12-03).

## Dependencies

- Depends on: None
- Unlocks: `story-006-upgrade-and-sell.md`, `production/epics/economy/story-004-sell-refund.md`
