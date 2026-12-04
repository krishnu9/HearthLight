# Economy

> **Status**: Designed
> **Layer**: Core · **Priority**: MVP
> **Depends On**: Waves, Combat
> **Last Updated**: 2026-12-03

## Overview

Economy owns gold. The player starts with 220 gold, buys towers at 60–100 gold,
upgrades them through three tiers, earns bounty on kills and a clear bonus after
each wave, and may call a wave early to convert skipped preparation time into
gold. Selling returns 70% of everything invested, floored. Leaks pay nothing.

The economy is deliberately tight. Base enemy HP is fixed, so difficulty must
come from counts and mixes. Heavy enemies carry a low bounty relative to their
effective HP, which stops the tower count from outgrowing the waves. The intended
tension is broad low-tier coverage versus fewer upgraded towers.

## Player Fantasy

The player is a keeper spending a village's small purse. Every purchase is a
trade-off: one more lantern or a stronger spear, a wide thin line or a narrow
strong one. Gold should feel scarce but legible. The player should be able to
read a wave preview, count the purse, and understand exactly what the next
defence costs.

Selling is a real decision, not a free reset. The 70% refund lets the player
reposition, but it always costs something.

## Detailed Rules

### 1. Core values

| Rule | Value |
|---|---|
| Starting gold | 220 |
| Tower build costs | 60–100 |
| Kill bounty | 1–100 per enemy |
| Wave clear bonus | 30 at wave 1, rising to 150 at wave 20 |
| Early-call bonus | `min(floor(skipped_game_seconds × 2), 60)` |
| Sell refund | `floor(totalSpent × 0.7)` |
| Upgrade cost | The next tier's listed cost |
| Leak bounty | 0 |

### 2. Income

| Source | When | Amount |
|---|---|---|
| Kill bounty | On a kill, once per enemy | The enemy's bounty |
| Wave clear bonus | After the last enemy is killed or leaks, if the run is active | The wave's clear bonus |
| Early call | When the player starts a wave before the prep clock reaches zero | `min(floor(skipped_game_seconds × 2), 60)` |

Kill bounties:

| Enemy | Bounty |
|---|---:|
| Barghest | 7 |
| Night Rider | 3 |
| Goblin | 1 |
| Banshee | 5 |
| Barrow Knight | 12 |
| The Horned Hunter | 100 |

Clear bonuses:

| Wave | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Bonus | 30 | 33 | 36 | 39 | 42 | 46 | 50 | 54 | 58 | 64 |

| Wave | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Bonus | 66 | 70 | 74 | 80 | 84 | 90 | 96 | 104 | 116 | 150 |

### 3. Spending

- Gold is spent immediately on a build or upgrade.
- Gold cannot go negative.
- A purchase that the player cannot afford is refused; no gold is spent and the
  tower or upgrade is unchanged.
- `totalSpent` for a tower includes its original build cost and every upgrade
  paid for that tower.
- Tier II and tier III costs are the listed upgrade costs, not a formula.

### 4. Selling

```
refund = floor(max(total_spent, 0) × 0.7)
```

| Tower | Tier I spend / refund | Tier II spend / refund | Tier III spend / refund |
|---|---:|---:|---:|
| Lantern Post | 60 / 42 | 115 / 80 | 215 / 150 |
| Cider Barrel | 75 / 52 | 140 / 98 | 250 / 175 |
| Frost Bell | 70 / 49 | 130 / 91 | 230 / 161 |
| Silver Spear | 100 / 70 | 185 / 129 | 325 / 227 |

Selling removes the tower and frees its cell. A tower can be sold at any time,
including during a wave. A projectile already in flight resolves.

### 5. Early call

- Early call is available only during preparation.
- The bonus is based on game-time preparation seconds skipped, not wall-clock
  seconds under a speed multiplier.
- Starting the wave normally with no time skipped grants no bonus.
- The bonus follows the frozen API formula: `min(floor(skipped_game_seconds × 2), 60)`.
  The design prose calls this "2 gold per whole skipped second"; see the
  assumption below for the half-second edge.
- Early call does not change the upcoming wave's composition.

### 6. Run boundaries

- A new run resets gold to 220 and windows to 20.
- Gold does not carry between runs.
- There is no interest, no passive income, and no meta-currency.
- A leaked enemy pays no bounty.
- The clear bonus is paid only if the run is still active after the wave.
- The best-run record stores wave and windows, not gold.

## Formulas

| Quantity | Formula |
|---|---|
| Sell refund | `floor(max(total_spent, 0) × 0.7)` |
| Early-call bonus | `min(floor(max(skipped_game_seconds, 0) × 2), 60)` |
| Wave clear bonus | Per-wave table value |
| Build spend | One listed build cost |
| Upgrade spend | One listed upgrade cost |
| Run gold | `220 + bounties + clear_bonuses + early_calls − build_spend − upgrade_spend + sell_refunds`, never below 0 |

### Balance model

The browser balance checker uses one generic reference tower: the mean tier-I
tower.

| Tower | Tier-I cost | Tier-I DPS |
|---|---:|---:|
| Lantern Post | 60 | 22.4 |
| Cider Barrel | 75 | 18.0 |
| Frost Bell | 70 | 10.8 |
| Silver Spear | 100 | 25.6 |
| **Mean** | **76.25** | **19.2** |

The checker buys `floor(gold / 76.25)` reference towers before each wave and
computes:

```
pressure = required_DPS / (owned_DPS × 0.6)
owned_DPS = reference_tower_count × 19.2
```

The `0.6` is a fixed efficiency stand-in for coverage, overkill, and retargeting
losses. The model uses a 14-tile kill zone, about 31% of the 45-cell south lane.
Tower range is 112–160 px against a 32 px tile, or 3.5–5 tiles.

Target band: 0.60–0.95 mean pressure. The recorded result is 0 errors,
0 warnings, mean 0.71 for waves 1–10, mean 0.73 for waves 11–20, and maximum
0.91 at wave 20. Wave 1 is 0.62. Breathers are 11 at 0.49, 15 at 0.54, and 19 at
0.53.

### Model limits

The checker is a curve check, not a simulation:

- one reference tower, with no splash, slow, chain, armour pierce, or upgrades;
- one fixed 14-tile kill zone for every wave and both lanes;
- no player skill, leaks, or overkill avoidance;
- all spare gold becomes reference towers;
- fixed base HP;
- integer tower purchases.

## Edge Cases

- **Unaffordable build.** Refused; no gold spent; the armed card shows the
  shortfall.
- **Unaffordable upgrade.** Refused; the tower stays at its current tier.
- **Sell at tier I.** Returns the floored tier-I refund, not the build cost.
- **Sell after upgrades.** Refund includes every upgrade paid, then floors.
- **Sell during a wave.** Allowed; the freed cell is immediately available.
- **Leak.** No bounty; the window cost is applied.
- **Boss kill.** Pays 100 once.
- **Boss leak.** Pays nothing and removes 5 windows.
- **Early call at zero skipped seconds.** Bonus is 0.
- **Early call with a fractional second.** The frozen API floors
  `seconds × 2`, so 0.4 s yields 0 gold, 0.6 s yields 1 gold, and 1.4 s yields
  2 gold. The prose "per whole second" and the API formula differ below one
  second; the API wins.
- **Early call at 30+ skipped seconds.** Clamps at 60.
- **Speed multiplier.** 2× and 3× shorten wall-clock wait but do not change the
  game-time bonus calculation.
- **Clear bonus when the last window is lost.** The run is no longer active, so
  defeat takes precedence.
- **Gold would go below zero.** Clamped at zero by `spend`; the purchase itself is
  refused before that point.
- **Negative spend or gain.** Ignored by the state API.
- **New run.** Gold resets to 220; the best-run record is untouched.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| Waves | Upstream | Supplies the clear bonus per wave. |
| Combat | Upstream | Supplies kill and leak events and enemy bounty. |
| UI | Downstream | Shows gold, costs, shortfalls, refunds, clear bonus, and early-call bonus. |
| Targeting | None | No direct dependency. |
| Save | Downstream | Stores settings and best run only; gold is not persisted. |

Economy does not own tower stats, enemy HP, wave composition, or lane geometry.

## Tuning Knobs

| Knob | Current value | Constraint |
|---|---|---|
| Starting gold | 220 | Must fund wave-1 pressure 0.62. |
| Build cost band | 60–100 | Four listed build costs. |
| Bounty band | 1–100 | Per enemy table. |
| Clear bonus band | 30–150 | Per wave table. |
| Early-call rate / cap | 2 / 60 | Game-time seconds only. |
| Sell refund | 70% | Always floored. |
| Reference tower cost / DPS | 76.25 / 19.2 | Derived from the mean tier-I tower. |
| Kill zone | 14 tiles | Fixed for every wave and both lanes. |
| Model efficiency | 0.6 | Fixed stand-in for coverage and overkill. |
| Target pressure band | 0.60–0.95 | Re-run the curve check after any change. |

Do not change starting gold, bounty, clear bonuses, or refunds without re-running
the wave pressure check. A small income change compounds across 20 waves.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| EC-01 | A run starts with 220 gold. | Inspect state and HUD at New Run. |
| EC-02 | A build spends exactly the listed cost once and is refused when unaffordable. | Build each family; attempt a purchase at insufficient gold. |
| EC-03 | An upgrade spends exactly the listed tier cost and is refused when unaffordable. | Upgrade each family; attempt at insufficient gold. |
| EC-04 | A kill pays the enemy's bounty once; a leak pays zero. | Kill one of each enemy; leak one of each. |
| EC-05 | Clear bonuses match the 20-wave table and are paid only while the run is active. | Clear each wave; compare gold delta; force a last-window loss. |
| EC-06 | Sell refunds are `floor(totalSpent × 0.7)` at every tier. | Sell at tier I, II, and III for each family; compare the refund table. |
| EC-07 | Early call pays `min(floor(skipped_game_seconds × 2), 60)` from game time, matching the frozen API at whole and sub-second values. | Call at 0.4 s, 0.6 s, 1 s, 10 s, 30 s, and 40 s skipped; compare at 1× and 3×. |
| EC-08 | Starting a wave normally at zero skipped time pays no bonus. | Start wave 1 immediately after preparation expires; compare gold. |
| EC-09 | Gold never goes negative. | Attempt repeated unaffordable purchases. |
| EC-10 | Selling during a wave frees the cell and does not retarget an in-flight projectile. | Sell a firing tower mid-wave; observe the cell and projectile. |
| EC-11 | A new run resets gold to 220 without clearing the best-run record. | Finish a run, start another, inspect both values. |
| EC-12 | The balance model reproduces 0 errors, 0 warnings, mean 0.71/0.73, maximum 0.91. | Run the documented checker against the spec built from the tables. |

## Assumptions

- The 14-tile kill zone and 0.6 efficiency are checker-model values, not
  player-facing rules. The game does not expose them.
- The clear-bonus values are data, not a derived formula.
- The early-call prose says "2 gold per whole prep second skipped", while the
  frozen API computes `min(floor(seconds_skipped × 2), 60)`. This GDD adopts the
  API formula; the difference only shows below one second (0.6 s pays 1 gold,
  not 0).
- Balance evidence comes from the browser checker; the Godot build must reproduce
  the rules and the numbers in the tables, not the checker's simulation.
