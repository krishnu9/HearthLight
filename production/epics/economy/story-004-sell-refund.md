# Story 004: Sell refund

> **Epic**: Economy
> **Status**: Implemented
> **Layer**: Core
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/economy.md`
> **Requirement**: TR-EC-06, TR-CB-03, TR-UXT-05
> **ADR**: ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want selling to return 70% of everything I spent, so that repositioning
is possible but never free.

## Acceptance Criteria

- [ ] Refund is `floor(max(totalSpent, 0) * 0.7)`.
- [ ] `totalSpent` includes the build cost and every upgrade.
- [ ] Tier I refunds: Lantern 42, Cider 52, Frost 49, Spear 70.
- [ ] Tier II refunds: 80, 98, 91, 129.
- [ ] Tier III refunds: 150, 175, 161, 227.
- [ ] Selling removes the tower, frees the cell and toasts `{Tower} sold for {refund}g.`

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-EC-06 | Refund `floor(totalSpent * 0.7)` |
| TR-CB-03 | Sell pays floored refund at every tier |
| TR-UXT-05 | Sell button, removal, floored refund, toast |

## Control Manifest Rules

- Required: refund is a pure `EconomyRules` function.
- Forbidden: never compute a refund in the HUD.
- Layer rule: `play.gd` removes the tower and calls `HLApp.gain`.

## Allowed Paths

- `godot/src/rules/economy.gd`
- `godot/scenes/{play,tower,hud}.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: sell each family at each tier and compare the refund table.

## Evidence

`test_economy` covers refund values; the runner passes (347 assertions, 0 failed on
2026-12-03).

## Dependencies

- Depends on: `story-001-starting-gold-and-single-owner.md`
- Unlocks: `production/epics/towers-combat/story-006-upgrade-and-sell.md`
