# Hearthlight balance

Status: wave 2 (`wave-balance-2`), 2026-11-26. This document records the tuned data and the
curve-check evidence for acceptance criterion A7.

## Result

| Check | Result |
|---|---|
| Curve-check errors (pressure above 1.0) | 0 |
| Curve-check warnings | 0 |
| Mean pressure, waves 1-10 | 0.71 |
| Mean pressure, waves 11-20 | 0.73 |
| Highest pressure | 0.91 (wave 20) |
| Wave 1 pressure | 0.62 |
| Breather waves (pressure below 0.60) | 11 (0.49), 15 (0.54), 19 (0.53) |

The target band is 0.60 to 0.95 for the mean pressure. The curve has 0 walls and 0 warnings.
Three breathers break the spikes. No three trivial waves sit in a row, so the checker reports no
warning.

## The A7 bridge (the known gap)

`docs/CONTRACTS.md` section 12 records a gap. The upstream checker reads a self-contained spec,
not the game data. The game data is content-shaped. This work bridges the gap in three steps.

1. Copy the checker to `tools/td_curve_check.py` without a change to its model.
2. Convert the three data files with `tools/build-td-spec.mjs`. Write `tools/td_spec.json`.
3. Run the copied checker on the spec file.

The converter changes only the units and the shape. It does not change a stat. It reads `TILE`
from `src/game/config.ts`, so the tile conversion cannot drift from the game.

## Reference tower derivation

The checker needs one generic tower to buy. The reference tower is the mean tier-1 tower.

| Tower | Cost | Tier-1 damage | Tier-1 fire rate | Tier-1 DPS |
|---|---|---|---|---|
| Lantern Post | 60 | 14 | 1.6 | 22.4 |
| Cider Barrel | 75 | 20 | 0.9 | 18.0 |
| Frost Bell | 70 | 9 | 1.2 | 10.8 |
| Silver Spear | 100 | 32 | 0.8 | 25.6 |
| **Mean** | **76.25** | | | **19.2** |

The reference tower is `{ "cost": 76.25, "dps": 19.2 }`. The converter computes these two values
from `towers.json` on every run. A change to a tier-1 cost or DPS updates the spec.

## Kill-zone derivation

The checker measures the DPS a wave demands inside one "kill zone". The game has no fixed kill
zone. Towers cover a stretch of lane. The bridge uses 14 tiles.

- The south lane walks 45 cells. The north lane walks 47 cells.
- A tower range is 112 to 160 px. `TILE` is 32 px. A range is 3.5 to 5 tiles.
- A mid-lane cluster of four to six towers covers about 14 tiles with overlapping fire.
- 14 tiles is about 31 percent of the 45-tile south lane.

14 tiles sits in the middle of the requested 12-to-16 range. It is the length of lane that a
normal early-mid defence covers. A larger value makes every wave easier. A smaller value makes
every wave harder. The value is fixed for all waves and all runs. The model limit section below
records the cost of this choice.

## Economic model

| Rule | Value |
|---|---|
| Start gold | 220 |
| Starting windows | 20 |
| Sell refund | 70 percent of gold spent |
| Early-call bonus | 2 gold per skipped second, cap 60 |
| Kill bounty | Per enemy, see the enemy table |
| Wave clear bonus | 30, then grows to 150 at wave 20 |
| Tower upgrades | The next tier's `upgradeCost` |

The checker plays the economy forward. Before each wave it buys `floor(gold / 76.25)` reference
towers. It adds the kill bounty and the clear bonus after each wave. Pressure is
`required DPS / (owned DPS x 0.6)`. The `0.6` efficiency stands in for coverage, overkill and
retargeting losses.

Income is deliberately tight. Base HP is fixed, so difficulty must come from counts and mixes.
Heavy enemies carry a low bounty per effective HP. This stops the tower count from outgrowing the
waves. Silver Spear and Frost Bell upgrades cost more gold per added DPS than the tier below.

## Enemies and their counters

| Enemy | HP | Speed (px/s) | Armour | Bounty | Flying | Windows | Counter |
|---|---|---|---|---|---|---|---|
| Barghest | 84 | 55 | 0 | 7 | no | 1 | Any damage. Starter enemy. |
| Night Rider | 105 | 110 | 0 | 3 | no | 1 | Frost Bell slow. Speed beats slow single-target DPS. |
| Barrow Knight | 700 | 40 | 0.45 | 12 | no | 1 | Silver Spear chain and armour pierce. |
| Banshee | 220 | 70 | 0 | 5 | yes | 1 | Lantern Post, Frost Bell or Silver Spear. Cider is ground-only. |
| Goblin | 55 | 65 | 0 | 1 | no | 1 | Cider Barrel splash. Large low-HP groups. |
| The Horned Hunter | 2200 | 38 | 0.25 | 100 | no | 5 | Silver Spear. The wave-20 boss. |

Armour is a damage-reduction fraction. Effective damage is `damage * (1 - armor)`. The Silver
Spear ignores armour. The Cider Barrel cannot hit the Banshee. The Frost Bell slows the Night
Rider. These rules make every enemy counter true in the game engine.

## Enemy introduction schedule

Every new enemy appears alone before it mixes.

| Wave | New enemy | Note |
|---|---|---|
| 1 | Barghest | The square is lit. Five hounds teach the loop. |
| 3 | Night Rider | Seven riders at speed 110. The wave is alone. |
| 5 | Goblin | A 25-goblin swarm. Splash answers it. |
| 7 | Banshee | Ten flyers. Ground-only Cider cannot hit them. |
| 9 | Barrow Knight | Three tanks, one every 11.3 seconds. Armour 0.45. |
| 20 | The Horned Hunter | The boss, with eight of each escort. |

The preview comes from the next wave automatically. The `previewTag` field gives the UI a short
label. The rules read the three story beats from `src/game/fiction.ts`, not from the wave data.

## Wave table

| Wave | Groups | Spawn span (s) | Clear bonus | Preview tag |
|---|---|---|---|---|
| 1 | 5x Barghest (5.3s) | 21.2 | 30 | Hounds |
| 2 | 7x Barghest (3.35s) | 20.1 | 33 | Hounds |
| 3 | 7x Night Rider (3.35s) | 20.1 | 36 | Riders |
| 4 | 6x Barghest (2.3s) + 5x Night Rider (2.3s) | 20.7 | 39 | Hounds and Riders |
| 5 | 25x Goblin (0.9s) | 21.6 | 42 | Goblins |
| 6 | 18x Goblin (0.9s) + 9x Barghest (0.9s) | 22.5 | 46 | Goblin Swarm |
| 7 | 10x Banshee (2.4s) | 21.6 | 50 | Banshees |
| 8 | 7x Banshee (1.7s) + 7x Night Rider (1.7s) | 20.4 | 54 | Wailing Air |
| 9 | 3x Barrow Knight (11.3s) | 22.6 | 58 | Iron |
| 10 | 5x Barghest (2s) + 5x Night Rider (2s) + 4x Banshee (2s) + 3x Barrow Knight (2s) | 26.0 | 64 | Midnight Hunt |
| 11 | 8x Barghest (1.5s) + 8x Banshee (1.5s) | 21.0 | 66 | Snowfall |
| 12 | 4x Banshee (3.7s) + 4x Barrow Knight (3.7s) | 22.2 | 70 | Bells and Iron |
| 13 | 27x Night Rider (0.5s) + 27x Barghest (0.5s) | 26.0 | 74 | The Rush |
| 14 | 6x Goblin (2.1s) + 6x Barrow Knight (2.1s) | 21.0 | 80 | Swarm and Iron |
| 15 | 4x Banshee (3.7s) + 4x Barrow Knight (3.7s) | 22.2 | 84 | Cold Air |
| 16 | 7x Night Rider (1.3s) + 7x Banshee (1.3s) + 6x Barrow Knight (1.3s) | 22.1 | 90 | The Hunt |
| 17 | 7x Goblin (1.9s) + 7x Barrow Knight (1.9s) | 22.8 | 96 | Goblin Raiders |
| 18 | 7x Night Rider (1.12s) + 7x Banshee (1.12s) + 7x Barrow Knight (1.12s) | 20.2 | 104 | The Hunt |
| 19 | 5x Banshee (2.5s) + 5x Barrow Knight (2.5s) | 20.0 | 116 | Last Breath |
| 20 | 8x Barghest (1s) + 8x Night Rider (1s) + 8x Barrow Knight (1s) + 1x Horned Hunter (1s) | 21.0 | 150 | The Horned Hunter |

Spawn span is the sum of each group's `(count - 1) * spacing`. Every wave sits in the 20-to-50
second range.

## Breathers

Waves 11, 15 and 19 are the breathers. Each one follows a heavy spike.

- Wave 11 (0.49) follows the midnight spike at wave 10.
- Wave 15 (0.54) follows the triple-mix at wave 14.
- Wave 19 (0.53) sits before the boss.

Each breather still carries Barrow Knights or Banshees. It is lighter, not empty. No three
breathers sit together, so the checker adds no warning.

## Commands

Run these from the repository root.

```bash
node tools/build-td-spec.mjs
python3 tools/td_curve_check.py tools/td_spec.json
python3 tools/td_curve_check.py tools/td_spec.json --json
npx vitest run tests/data.test.ts
```

The checker exits 0. The test file has 24 tests.

## Checker output

The copied checker prints the following table.

```text
wave towers    owned   needed pressure  verdict
   1      2     23.0     14.3     0.62  ok
   2      3     34.6     20.8     0.60  ok
   3      4     46.1     30.4     0.66  ok
   4      5     57.6     38.0     0.66  ok
   5      6     69.1     48.3     0.70  ok
   6      7     80.6     55.3     0.69  ok
   7      9    103.7     78.6     0.76  ok
   8     10    115.2     86.9     0.75  ok
   9     12    138.2    113.6     0.82  ok
  10     13    149.8    130.6     0.87  ok
  11     15    172.8     84.2     0.49  trivial
  12     17    195.8    160.9     0.82  ok
  13     19    218.9    147.3     0.67  ok
  14     24    276.5    232.3     0.84  ok
  15     26    299.5    160.9     0.54  trivial
  16     28    322.6    276.1     0.86  ok
  17     30    345.6    258.9     0.75  ok
  18     33    380.2    332.9     0.88  ok
  19     36    414.7    221.5     0.53  trivial
  20     39    449.3    408.7     0.91  ok
Summary: 0 error(s), 0 warning(s); mean pressure early 0.71, late 0.73
```

The `--json` run gives these numbers.

```text
error_count 0
warning_count 0
early_mean_pressure 0.7134
late_mean_pressure 0.7283
max pressure 0.9097
trivial waves [11, 15, 19]
```

## Model limits

The checker is a curve check, not a simulation. Read its result with these limits.

- **One reference tower.** The model buys one generic tower. It does not model splash, slow,
  chain, armour pierce or upgrades. Real play uses all four towers and their upgrades.
- **One fixed kill zone.** The model uses 14 tiles for every wave and both lanes. Real coverage
  changes with placement and lane.
- **No player skill.** The model assumes perfect placement, no leaks and no overkill avoidance.
  The `0.6` efficiency is a fixed stand-in for these losses.
- **All gold becomes towers.** The model spends every spare coin on reference towers. Real
  players save, upgrade and hold gold for the next wave.
- **Fixed base HP.** The game does not rescale HP per wave. Difficulty comes from counts and
  mixes. The model uses the same fixed HP, so the two stay aligned.
- **Integer tower purchases.** The model buys a whole number of towers each wave. A gold balance
  below one tower price waits for the next wave.

## Handover notes

These notes are for `core-rules-2` and `integration-3`.

- The rules use fixed base HP. Do not rescale HP per wave. Counts and mixes carry the difficulty.
- The Horned Hunter costs 5 windows and appears only in wave 20.
- The Cider Barrel has no `targetsAir`. It cannot hit the Banshee, even with splash.
- The Frost Bell applies `factor` 0.55 for 2.2 seconds. A weaker slow does not replace it.
- The Silver Spear has `armorPierce` true and `chain` jumps 2 with falloff 0.7.
- Wave 13 is a 54-enemy rush. Splash and slow answer it. Do not remove it.
- Every wave group has a real enemy id, a positive integer count and a positive spacing.
- The preview for waves 1 to 19 comes from `waves[index + 1]`. Wave 20 has no wave after it.
- No wave object has a `storyBeat` field. The rules read the beats from `fiction.ts`.
