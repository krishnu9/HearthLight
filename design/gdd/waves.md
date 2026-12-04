# Waves

> **Status**: Designed
> **Layer**: Core · **Priority**: MVP
> **Depends On**: Pathing
> **Last Updated**: 2026-12-03

## Overview

Waves owns the 20-wave night: what arrives, in which groups, in what order, at
what spacing, with which clear bonus, and under which preview tag. The run is one
continuous night from dusk to first light. Wave 1 teaches the Barghest, waves 3,
5, 7, and 9 introduce the Night Rider, Goblin, Banshee, and Barrow Knight, wave
10 is the midnight four-type mix, wave 13 is the 54-enemy rush, and wave 20 adds
the Horned Hunter with three escorts.

Base enemy HP is fixed at every wave. Difficulty comes from counts, mixes, and
spacing, never from HP scaling. The next-wave preview is the player's planning
input: it shows the upcoming wave during preparation and the following wave
during a wave.

## Player Fantasy

The night should feel like a sequence of recognizable threats, not a monotonic
ramp. The player learns each enemy alone, meets it in a mixed wave later, and
recognizes the shape of a rush before it arrives. The preview is a promise: the
player can spend gold on the answer because the game told the truth about what is
coming.

Three breathers break the spikes. Each is lighter, not empty. The player should
feel the rhythm — spike, breath, spike — and use the breath to upgrade or
reposition rather than coast.

## Detailed Rules

### 1. Wave structure

Each wave is an ordered list of groups. Each group is:

```
{enemy: String, count: int, spacing: float}
```

- Groups spawn in the order listed.
- `spacing` is the seconds between consecutive enemies inside a group.
- There is no extra gap between groups: the next group's first spawn occurs
  immediately after the previous group's final enemy spawns.
- Spawn span is `sum((count − 1) × spacing)` across the ordered groups.
- Successive spawns alternate between the north and south lanes, beginning on the
  north lane. Alternation continues across group boundaries within a wave.
- Base HP is fixed for every wave.

### 2. The 20-wave table

| Wave | Groups in spawn order | Total enemies | Spawn span (s) | Clear bonus | Preview tag |
|---:|---|---:|---:|---:|---|
| 1 | 5 Barghest @ 5.3 s | 5 | 21.2 | 30 | Hounds |
| 2 | 7 Barghest @ 3.35 s | 7 | 20.1 | 33 | Hounds |
| 3 | 7 Night Rider @ 3.35 s | 7 | 20.1 | 36 | Riders |
| 4 | 6 Barghest @ 2.3 s; 5 Night Rider @ 2.3 s | 11 | 20.7 | 39 | Hounds and Riders |
| 5 | 25 Goblin @ 0.9 s | 25 | 21.6 | 42 | Goblins |
| 6 | 18 Goblin @ 0.9 s; 9 Barghest @ 0.9 s | 27 | 22.5 | 46 | Goblin Swarm |
| 7 | 10 Banshee @ 2.4 s | 10 | 21.6 | 50 | Banshees |
| 8 | 7 Banshee @ 1.7 s; 7 Night Rider @ 1.7 s | 14 | 20.4 | 54 | Wailing Air |
| 9 | 3 Barrow Knight @ 11.3 s | 3 | 22.6 | 58 | Iron |
| 10 | 5 Barghest @ 2.0 s; 5 Night Rider @ 2.0 s; 4 Banshee @ 2.0 s; 3 Barrow Knight @ 2.0 s | 17 | 26.0 | 64 | Midnight Hunt |
| 11 | 8 Barghest @ 1.5 s; 8 Banshee @ 1.5 s | 16 | 21.0 | 66 | Snowfall |
| 12 | 4 Banshee @ 3.7 s; 4 Barrow Knight @ 3.7 s | 8 | 22.2 | 70 | Bells and Iron |
| 13 | 27 Night Rider @ 0.5 s; 27 Barghest @ 0.5 s | 54 | 26.0 | 74 | The Rush |
| 14 | 6 Goblin @ 2.1 s; 6 Barrow Knight @ 2.1 s | 12 | 21.0 | 80 | Swarm and Iron |
| 15 | 4 Banshee @ 3.7 s; 4 Barrow Knight @ 3.7 s | 8 | 22.2 | 84 | Cold Air |
| 16 | 7 Night Rider @ 1.3 s; 7 Banshee @ 1.3 s; 6 Barrow Knight @ 1.3 s | 20 | 22.1 | 90 | The Hunt |
| 17 | 7 Goblin @ 1.9 s; 7 Barrow Knight @ 1.9 s | 14 | 22.8 | 96 | Goblin Raiders |
| 18 | 7 Night Rider @ 1.12 s; 7 Banshee @ 1.12 s; 7 Barrow Knight @ 1.12 s | 21 | 20.2 | 104 | The Hunt |
| 19 | 5 Banshee @ 2.5 s; 5 Barrow Knight @ 2.5 s | 10 | 20.0 | 116 | Last Breath |
| 20 | 8 Barghest @ 1.0 s; 8 Night Rider @ 1.0 s; 8 Barrow Knight @ 1.0 s; 1 The Horned Hunter @ 1.0 s | 25 | 21.0 | 150 | The Horned Hunter |

The 20 waves contain 314 enemies in total. Every wave's spawn span sits in the
20-to-50 second range. Spawn spans are shown to one decimal place; wave 18 is
20.16 s, shown as 20.2 s.

### 3. Enemy introduction schedule

Every new enemy appears alone or near-alone before it mixes with the others.

| Wave | New enemy | Introduction |
|---:|---|---|
| 1 | Barghest | 5 hounds teach the loop. |
| 3 | Night Rider | 7 riders at speed 110; the wave is alone. |
| 5 | Goblin | A 25-goblin swarm; splash answers it. |
| 7 | Banshee | 10 flyers; ground-only Cider cannot hit them. |
| 9 | Barrow Knight | 3 tanks at armour 0.45, one every 11.3 s. |
| 20 | The Horned Hunter | The boss, with 8 of each escort. |

### 4. Story beats

Three waves carry an authored banner. The banner appears once at the start of the
wave, is a status announcement, and must not block play.

| Wave | Phase | Banner copy |
|---:|---|---|
| 1 | Dusk | “The square is lit. Emberwick holds the gate until dawn.” |
| 10 | Midnight | “Midnight. The Wild Hunt circles the gate.” |
| 20 | First light | “First light comes near. The Horned Hunter rides.” |

All other waves are characterized by their preview tag and enemy mix.

### 5. Preview

- During preparation, the preview shows the upcoming wave.
- During a wave, the preview shows the following wave.
- The preview for waves 1–19 is the next row in the table.
- Wave 20 has no following preview and shows an empty preview.
- The preview includes the wave number and tag, group counts, a wing glyph for
  flying enemies, a diamond for the boss, and a "new this wave" callout for a
  first appearance.

### 6. Breathers

Waves 11, 15, and 19 are the breathers. Each follows a heavy spike and still
carries Barrow Knights or Banshees; it is lighter, not empty.

| Breather | Pressure | Position |
|---:|---:|---|
| 11 | 0.49 | After the wave-10 midnight spike |
| 15 | 0.54 | After the wave-14 triple mix |
| 19 | 0.53 | Before the wave-20 boss |

No three breathers sit together, so the curve checker reports no trivial-wave
warning.

### 7. Special waves

- **Wave 1** is the dusk story beat and introduces the Barghest.
- **Wave 10** is the midnight story beat and the first four-type mix.
- **Wave 13** is the 54-enemy rush of Night Riders and Barghests and must stay
  intact. Splash and slow answer it.
- **Wave 20** is the first-light story beat, the final wave, and the only boss
  wave. It adds 8 Barghests, 8 Night Riders, 8 Barrow Knights, and the Horned
  Hunter.

## Formulas

| Quantity | Formula |
|---|---|
| Spawn span | `Σ over groups ((count − 1) × spacing)` |
| Total enemies | `Σ over groups count` |
| Preview source | wave `n + 1`; empty when `n = 20` |
| Clear bonus | Per-row value from the table, 30 at wave 1 to 150 at wave 20 |
| Lane assignment | north for even spawn index, south for odd spawn index |

Worked checks:

- Wave 1: `(5 − 1) × 5.3 = 21.2 s`.
- Wave 13: `(27 − 1) × 0.5 + (27 − 1) × 0.5 = 13 + 13 = 26.0 s`.
- Wave 20: `7 × 1.0 + 7 × 1.0 + 7 × 1.0 + 0 × 1.0 = 21.0 s`.
- Wave 20 total: `8 + 8 + 8 + 1 = 25` enemies.

## Edge Cases

- **Wave 20 preview.** Empty, because there is no wave after it.
- **Invalid wave index.** `get_wave()` returns `{}`; `clear_bonus()` returns `0`;
  `preview_tag()` returns `""`.
- **Group boundary.** A new group starts immediately after the previous group's
  last spawn; there is no hidden inter-group delay.
- **Odd enemy count.** The lane alternation simply ends on the other lane; the
  next wave starts north again.
- **Boss group.** A single Horned Hunter has spawn span 0 within its own group; its
  group still starts after the previous group's last spawn.
- **All enemies leak.** The wave ends when every enemy is killed or leaked. If the
  run is still active, the clear bonus is paid; if the last window is gone,
  defeat takes precedence and the run ends.
- **Speed multiplier.** 2× and 3× shorten wall-clock spawn time; spacing and spawn
  span are game-time values.
- **Pause.** Spawn schedules pause with the game clock.
- **Wave 13 removed or softened.** The rush is a designed spike; do not remove it
  without re-running the curve check.
- **Wave 20 boss killed early.** The wave ends only when every enemy, including the
  escorts, is killed or leaked.
- **Zero windows mid-wave.** Defeat ends the run immediately; pending spawns and
  bounty do not continue.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| Pathing | Upstream | Supplies lane IDs, spawn cells, and lane geometry. |
| Combat | Downstream | Supplies enemy stats, damage, kills, and leaks. |
| Economy | Downstream | Reads `clear_bonus` and consumes wave completion. |
| UI | Downstream | Reads the preview tag, group counts, flying/boss markers, and new-enemy callout. |

Waves does not own enemy HP, tower stats, lane coordinates, or gold totals.

## Tuning Knobs

| Knob | Current value | Constraint |
|---|---|---|
| Wave count | 20 | Wave 20 is the only boss wave. |
| Start / end clear bonus | 30 / 150 | Grows across the table; no other formula is documented. |
| Spawn span | 20–50 s per wave | Every authored wave sits in this band. |
| Breather waves | 11, 15, 19 | Each follows a spike; no three consecutive. |
| Wave 13 size | 54 | Keep the rush intact; it is the designed swarm spike. |
| Boss escort | 8 / 8 / 8 / 1 | Wave 20 only. |
| Total enemies | 314 | Sum of the 20 rows. |

Balance evidence, from the browser checker:

| Check | Result |
|---|---:|
| Curve errors | 0 |
| Curve warnings | 0 |
| Mean pressure, waves 1–10 | 0.71 |
| Mean pressure, waves 11–20 | 0.73 |
| Highest pressure | 0.91 at wave 20 |
| Wave 1 pressure | 0.62 |
| Breathers | 11: 0.49, 15: 0.54, 19: 0.53 |

The target band is 0.60–0.95 mean pressure. This evidence is a design reference;
the Godot build must reproduce the rules, not the checker's model.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| WV-01 | All 20 waves match the ordered groups, counts, spacings, totals, spawn spans, clear bonuses, and preview tags. | Data audit against `waves.gd` and the scope table. |
| WV-02 | Wave 20 contains 8 Barghests, 8 Night Riders, 8 Barrow Knights, and 1 Horned Hunter. | Inspect wave 20 data and spawn log. |
| WV-03 | The preview shows wave `n + 1` during preparation and during wave `n`; it is empty after wave 20. | Inspect at waves 1, 10, 19, and 20. |
| WV-04 | A new group starts immediately after the previous group's final spawn. | Record spawn timestamps at a group boundary; compare to the span formula. |
| WV-05 | Spawns alternate north and south, beginning north, across group boundaries. | Record the first six spawn lanes in a multi-group wave. |
| WV-06 | Every wave's spawn span equals `Σ((count − 1) × spacing)` at the table's one-decimal precision; wave 18 is `20.16 → 20.2`. | Recompute all 20 spans from data. |
| WV-07 | Waves 1, 10, and 20 show their exact banner once and do not block play. | Advance to each; compare copy; act during the banner. |
| WV-08 | Wave 13 spawns 54 enemies and remains the designed rush. | Count enemies and inspect composition. |
| WV-09 | Base HP does not change across waves for the same enemy. | Compare a Barghest's HP in waves 1 and 20. |
| WV-10 | The wave ends only when every enemy is killed or leaked. | Kill the boss early in wave 20; assert escorts still count. |
| WV-11 | 2× and 3× shorten wall-clock spawn time without changing spacing in game time. | Compare spawn timestamps at 1× and 3×. |
| WV-12 | The 20 waves contain 314 enemies in total. | Sum the Total enemies column. |

## Assumptions

- Each wave restarts lane alternation on the north lane. The source says
  "beginning with the north lane" and "so both roads remain active for every
  wave"; restarting per wave is the reading that satisfies both.
- The clear-bonus values are data, not a derived curve. No formula beyond the table
  is documented.
- Balance pressure figures come from the browser checker and are accepted as
  design evidence for the Godot rebuild.
