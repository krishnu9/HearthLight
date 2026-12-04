# Combat

> **Status**: Designed
> **Layer**: Core · **Priority**: MVP
> **Depends On**: Pathing, Targeting
> **Last Updated**: 2026-12-03

## Overview

Combat owns the tower roster, the enemy roster, and every rule that turns a shot
into damage, a kill into bounty, or a leak into lost windows. Four tower families
cover distinct roles: the Lantern Post is cheap generalist air-capable damage,
the Cider Barrel is ground-only splash, the Frost Bell is a low-damage slow, and
the Silver Spear is an armour-piercing chain. Six enemy records give the night
its counters: a starter hound, a fast rider, a swarm goblin, a flying banshee, an
armoured knight, and the boss.

Base HP is fixed for every wave. Difficulty comes from counts and mixes. Towers
fire only when a valid target is in range, and towers cannot be destroyed by
enemies; pressure comes from placement, coverage, and spend.

## Player Fantasy

Each tower should feel like a trade used as a defence. The Lantern Post is the
first friendly light; the Cider Barrel is warmth thrown as a weapon; the Frost
Bell is measured and cold; the Silver Spear is the one martial answer. A player
reads the incoming mix and reaches for the counter: splash into goblins, slow
into riders, air coverage into banshees, silver into armour.

The fantasy is not raw escalation. It is the right tool at the right bend of the
road, paid for with a tight budget, holding until dawn.

## Detailed Rules

### 1. Tower stat table

Fire rate is shots per game-second. DPS is `damage × fire rate` before armour,
splash falloff, slow, or chain effects. Range and projectile speed are world
pixels. The cost column is a build cost at tier I and an upgrade cost at tiers II
and III.

| Tower / keeper | Tier | Cost | Damage | Fire rate /s | DPS | Range | Hits air | Projectile speed | Special |
|---|---:|---:|---:|---:|---:|---:|---|---:|---|
| Lantern Post / Wren | I | 60 build | 14 | 1.6 | 22.4 | 112 | Yes | 520 | Single target |
| Lantern Post / Wren | II | 55 upgrade | 22 | 1.7 | 37.4 | 128 | Yes | 520 | Single target |
| Lantern Post / Wren | III | 100 upgrade | 34 | 1.8 | 61.2 | 144 | Yes | 520 | Single target |
| Cider Barrel / Osric | I | 75 build | 20 | 0.9 | 18.0 | 120 | No | 300 | 48 px ground-only splash |
| Cider Barrel / Osric | II | 65 upgrade | 30 | 0.95 | 28.5 | 128 | No | 300 | 48 px ground-only splash |
| Cider Barrel / Osric | III | 110 upgrade | 44 | 1.0 | 44.0 | 136 | No | 300 | 48 px ground-only splash |
| Frost Bell / Maren | I | 70 build | 9 | 1.2 | 10.8 | 128 | Yes | 480 | Slow ×0.55 for 2.2 s |
| Frost Bell / Maren | II | 60 upgrade | 14 | 1.3 | 18.2 | 140 | Yes | 480 | Slow ×0.55 for 2.2 s |
| Frost Bell / Maren | III | 100 upgrade | 20 | 1.4 | 28.0 | 152 | Yes | 480 | Slow ×0.55 for 2.2 s |
| Silver Spear / Aldous | I | 100 build | 32 | 0.8 | 25.6 | 136 | Yes | 640 | Armour pierce; 2 chain jumps at ×0.7 |
| Silver Spear / Aldous | II | 85 upgrade | 46 | 0.85 | 39.1 | 148 | Yes | 640 | Armour pierce; 2 chain jumps at ×0.7 |
| Silver Spear / Aldous | III | 140 upgrade | 64 | 0.9 | 57.6 | 160 | Yes | 640 | Armour pierce; 2 chain jumps at ×0.7 |

### 2. Tower identities

- **Lantern Post.** The generalist. Cheap, reliable, single-target light bolts,
  and air-capable. It is the default answer when a lane has no specialized
  coverage.
- **Cider Barrel.** Ground-only splash. It picks only ground targets, and its
  48 px splash cannot damage flying enemies. It is strongest against dense goblin
  groups.
- **Frost Bell.** Air-capable low-damage slow. A hit multiplies movement speed by
  0.55 for 2.2 game-seconds. Slows do not stack; a stronger slow wins over a
  weaker active slow, and a weaker slow does not replace the stronger effect.
- **Silver Spear.** Air-capable anti-armour chain. Its first hit ignores the
  armour fraction. It then jumps to two additional targets, carrying 0.7 of the
  previous hit's damage: the second target takes 70%, and the third takes 49%.
  All spear hits ignore armour.

### 3. Upgrades and sell value

- Tier I is bought at the build cost.
- Tier II and tier III are paid upgrades. An upgrade immediately replaces the
  tower's combat values with the new row's values.
- Selling any tower returns `floor(totalSpent × 0.7)`, where `totalSpent`
  includes the original build cost and every upgrade purchased.
- Selling removes the tower and frees its cell.

| Tower | Tier I build | Tier II upgrade | Tier III upgrade | Total at tier II | Refund at tier II | Total at tier III | Refund at tier III |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lantern Post | 60 | 55 | 100 | 115 | 80 | 215 | 150 |
| Cider Barrel | 75 | 65 | 110 | 140 | 98 | 250 | 175 |
| Frost Bell | 70 | 60 | 100 | 130 | 91 | 230 | 161 |
| Silver Spear | 100 | 85 | 140 | 185 | 129 | 325 | 227 |

Tier I sell values: Lantern Post 42, Cider Barrel 52, Frost Bell 49, Silver Spear
70.

### 4. Enemy stat table

Armour is a fractional damage reduction. Speed is world pixels per second.
Window cost is the number of lit windows removed if the enemy reaches the exit.

| Enemy | HP | Speed (px/s) | Armour | Bounty | Flying | Window cost | First wave | Collision radius | Counter |
|---|---:|---:|---:|---:|---|---:|---:|---:|---|
| Barghest | 84 | 55 | 0 | 7 | No | 1 | 1 | 10 | Any damage |
| Night Rider | 105 | 110 | 0 | 3 | No | 1 | 3 | 11 | Frost Bell slow |
| Goblin | 55 | 65 | 0 | 1 | No | 1 | 5 | 9 | Cider Barrel splash |
| Banshee | 220 | 70 | 0 | 5 | Yes | 1 | 7 | 12 | Any air-capable tower |
| Barrow Knight | 700 | 40 | 0.45 | 12 | No | 1 | 9 | 14 | Silver Spear armour pierce and chain |
| The Horned Hunter | 2200 | 38 | 0.25 | 100 | No | 5 | 20 | 16 | Silver Spear |

### 5. Enemy roles

- **Barghest.** Teaches the loop. A modest hound that rewards any coverage.
- **Night Rider.** Fast and fragile; slowing it is worth more than overkill.
- **Goblin.** Arrives in large, low-HP groups and asks for splash.
- **Banshee.** Tests air coverage and exposes a Cider-only defence.
- **Barrow Knight.** Rewards armour pierce and chained silver.
- **The Horned Hunter.** Durable, armoured, worth 100 gold if killed, and costs
  five windows if it reaches the gate. It appears only in wave 20.

### 6. Damage resolution

```
effective_damage = damage                                  if armor_pierce
                 = damage × (1 − clamp(armor, 0, 1))       otherwise
```

- Armour is clamped to `0.0 .. 1.0`.
- The Silver Spear ignores armour on every hit, including chain hits.
- A chain hit uses the previous hit's damage multiplied by 0.7; the primary hit
  uses full damage.
- Splash damage applies to every valid enemy within 48 px of the impact point.
  When the tower cannot target air, flying enemies are excluded from splash.
- A slow changes movement speed only. It does not change damage, fire rate, or
  bounty.

### 7. Fire control

- A tower fires automatically only when a valid target is in range.
- A tower with no valid target does not fire.
- Targeting is re-evaluated on every shot. A target is not permanently locked.
- Towers are not damaged or destroyed by enemies.
- A shot in flight continues to its impact even if the target leaves range or
  dies; hit resolution follows the game's impact rules.

### 8. Kill and leak outcomes

- A killed enemy pays its bounty once.
- A leaked enemy pays no bounty and removes its window cost immediately.
- The clear bonus is paid after the last enemy in the wave is killed or leaks,
  provided the run is still active.
- Zero windows ends the run immediately in defeat.

## Formulas

| Quantity | Formula |
|---|---|
| Listed DPS | `damage × fire_rate` |
| Non-piercing damage | `damage × (1 − clamp(armor, 0, 1))` |
| Piercing damage | `damage` |
| Chain hit 2 | `primary_damage × 0.7` |
| Chain hit 3 | `primary_damage × 0.7² = primary_damage × 0.49` |
| Splash target set | enemies with `distance(position, impact) ≤ 48`, minus flying when `targets_air == false` |
| Slow speed | `base_speed × 0.55` for 2.2 s |
| Leak window loss | `enemy.windows_cost` (1 for normal, 5 for the boss) |
| Refund | `floor(total_spent × 0.7)` |

Worked examples:

- A Barrow Knight at armour 0.45 takes `32 × (1 − 0.45) = 17.6` from a
  non-piercing 32-damage hit.
- The same hit from a Silver Spear takes the full 32.
- A Silver Spear tier I primary hit of 32 produces a 22.4 second hit and a
  15.68 third hit before any other modifier.
- A Frost Bell tier I hit reduces a Night Rider from 110 px/s to 60.5 px/s for
  2.2 s.

## Edge Cases

- **Armour at 0 or 1.** Clamp keeps damage at full or zero; a negative armour
  value is treated as 0.
- **Piercing hit on an unarmoured enemy.** Damage is unchanged.
- **Cider Barrel with only flying enemies in range.** No target; the tower does
  not fire.
- **Cider splash catching a Banshee.** The Banshee is excluded; it takes no
  damage.
- **Chain with fewer than three enemies.** The chain stops after the available
  targets; it does not invent hits.
- **Chain primary target repeated.** The primary enemy is not hit a second time
  by its own chain.
- **Weaker slow while a stronger slow is active.** The weaker slow does not
  replace or weaken the active effect.
- **Slow expires mid-step.** Movement resumes at base speed after 2.2 s.
- **Target dies before impact.** The projectile resolves without retargeting.
- **Enemy leaks during a wave.** The window is removed immediately; the wave
  continues until every enemy is killed or leaked.
- **Boss leak.** Removes 5 windows at once and clamps the total at zero.
- **Zero windows with enemies still alive.** Defeat is immediate.
- **Upgrade while a shot is in flight.** The in-flight shot uses the values it was
  fired with; the next shot uses the new tier.
- **Sell while a shot is in flight.** The tower is removed; the projectile already
  fired resolves.
- **Leak pays bounty.** It does not. A kill pays bounty once.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| Pathing | Upstream | Supplies enemy positions and lane progress. |
| Targeting | Upstream | Supplies the chosen target or `{}`. |
| Waves | Upstream | Supplies enemy IDs, counts, and spawn order. |
| Economy | Downstream | Consumes kill bounty, leak outcomes, and spend/refund values. |
| UI | Downstream | Displays damage, DPS, range, kills, tier, and special rule. |

Combat does not own wave composition, lane geometry, gold totals, or HUD layout.

## Tuning Knobs

| Knob | Current value | Constraint |
|---|---|---|
| Tower families | 4 | One per keeper; no fifth family in v0.1.0. |
| Tiers per family | 3 | Tier III is the final state; no tier IV. |
| Cider splash radius | 48 px | Must not damage flying enemies. |
| Frost slow | ×0.55 for 2.2 s | Stronger-slow-wins; no stacking. |
| Spear chain | 2 jumps at ×0.7 | All hits ignore armour. |
| Base enemy HP | Fixed | Never rescaled per wave. |
| Boss bounty | 100 | Paid once on kill. |
| Boss window cost | 5 | Only the boss uses a value above 1. |

Do not change a tier's DPS without re-running the economy and wave pressure
checks; the tower table and the 20-wave table are one balance surface.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| CB-01 | All twelve tower tiers match the damage, fire rate, DPS, range, air coverage, projectile speed, and cost table. | Data audit against `towers.gd` and the scope table. |
| CB-02 | An upgrade immediately replaces the tower's combat values with the new tier and spends exactly the listed upgrade cost. | Upgrade one tower through tiers I–III; compare stats and gold. |
| CB-03 | Selling pays `floor(totalSpent × 0.7)` at every tier, including all upgrades. | Sell at tier I, II, and III for each family; compare the refund table. |
| CB-04 | All six enemies match HP, speed, armour, bounty, flying state, window cost, first wave, and collision radius. | Data audit against `enemies.gd` and the scope table. |
| CB-05 | Non-piercing damage is reduced by the armour fraction; piercing damage is not. | Damage a Barrow Knight with and without the Silver Spear. |
| CB-06 | Cider Barrel cannot choose or splash a flying enemy and uses a 48 px splash. | Place a Banshee inside and outside the radius; assert no damage. |
| CB-07 | Frost Bell applies ×0.55 for 2.2 s, and a weaker slow does not replace an active stronger slow. | Measure speed during and after the slow; apply a weaker slow while active. |
| CB-08 | Silver Spear ignores armour and chains to two extra targets at 70% and 49% of the previous hit. | Place three enemies; record all three damage values. |
| CB-09 | A tower fires only with a valid target in range and does not fire when none exists. | Empty range; inspect shot count. |
| CB-10 | A normal leak removes one window and pays no bounty; a boss leak removes five windows. | Force each leak; assert windows and gold. |
| CB-11 | A kill pays its bounty once. | Kill one enemy; assert one bounty payment. |
| CB-12 | Zero windows ends the run in defeat immediately, even mid-wave. | Leak the last window with enemies remaining. |

## Assumptions

- Listed DPS is nominal and excludes armour, splash falloff, slow, and chain. The
  game does not display a derived "effective DPS".
- The Silver Spear's chain uses the previous hit's damage, not its own tier
  damage, for the 70% and 49% steps.
- Enemies have no status resistance; the only slow interaction is
  stronger-slow-wins.
- A projectile already fired continues to its impact. Targeting does not
  retarget a shot in flight.
- An in-flight shot resolves with the values it was fired with. An upgrade or a
  sell affects subsequent shots, not a projectile already in the air.
