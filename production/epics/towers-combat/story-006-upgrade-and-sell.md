# Story 006: Upgrade and sell

> **Epic**: Towers, Combat & Targeting
> **Status**: Implemented
> **Layer**: Core
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/combat.md`, `design/gdd/economy.md`, `design/ux/tower-panel.md`
> **Requirement**: TR-CB-02, TR-CB-03, TR-EC-03, TR-EC-06, TR-UXT-04, TR-UXT-05
> **ADR**: ADR-0001 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want upgrades to replace stats immediately and selling to return a
fair floored refund, so that tall and wide builds are both real choices.

## Acceptance Criteria

- [ ] An upgrade spends exactly the listed tier cost and immediately replaces combat values.
- [ ] Tier III shows `Fully upgraded` and refuses further upgrades.
- [ ] Selling pays `floor(totalSpent * 0.7)` at tier I, II and III.
- [ ] `totalSpent` includes the build cost and every upgrade.
- [ ] Selling removes the tower, frees the cell and clears the selection.
- [ ] Selling during a wave is allowed and does not retarget an in-flight projectile.
- [ ] An unaffordable upgrade is refused with `Need {shortfall}g more gold.`

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-CB-02 | Upgrade replaces values and spends the listed cost |
| TR-CB-03 | Refund `floor(totalSpent * 0.7)` |
| TR-EC-03 | Upgrade spend/refusal |
| TR-EC-06 | Sell refund at every tier |
| TR-UXT-04 | Tier II cost; tier III `Fully upgraded` |
| TR-UXT-05 | Sell button, removal, floored refund, toast |

## Control Manifest Rules

- Required: refund and upgrade costs are pure `EconomyRules` functions.
- Forbidden: never mutate a tower's data record; apply the new tier values.
- Layer rule: `play.gd` owns the spend/refund calls.

## Allowed Paths

- `godot/scenes/{tower,play,hud}.gd`
- `godot/src/rules/economy.gd`
- `godot/src/data/towers.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: upgrade and sell each family at tiers I, II and III; compare the refund table.

## Evidence

Upgrade/sell is implemented across `tower.gd`, `play.gd` and `hud.gd`; economy tests
pass (347 assertions, 0 failed on 2026-12-03).

## Dependencies

- Depends on: `story-001-tower-tier-data.md`, `production/epics/economy/story-004-sell-refund.md`
- Unlocks: `production/epics/ui-ux/story-004-tower-panel.md`
