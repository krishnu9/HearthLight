# HearthLight — Game Concept

> **Status**: Designed
> **Product shape**: one fixed map, one midwinter night, 20 waves, 20 village windows
> **Engine**: Godot 4.7.2, GDScript, 2D, single-player
> **Last Updated**: 2026-12-03

## Overview

HearthLight is a fixed-lane tower defense game. The player holds one village,
Emberwick, through one night. Two snowbound roads enter from the west and merge at
the village gate. The player spends gold on four village trades turned into towers,
starts each wave, adjusts targeting, and keeps at least one of the village's 20
lit windows burning until first light.

The Godot build is the product. The existing browser build is a design reference
only; no browser code, art, audio, tooling, or data file is part of it. v0.1.0 is
the complete single-map night, not a shortened prototype: Emberwick, 20 windows,
20 waves, four tower families with three tiers each, five targeting modes, five
ordinary enemies plus the Horned Hunter boss, the full economy, speed and pause
controls, a versioned local save, and the documented keyboard and accessibility
path. Placeholder geometry and optional silence are presentation constraints, not
cuts.

## Player Fantasy

The player is not a general. The player is the village that stays awake.

Four ordinary tradespeople hold the gate: Wren the lamplighter, Osric the
innkeeper, Maren the bell-ringer, and Sir Aldous the retired knight. Their towers
are a lantern post, a cider barrel, a frost bell, and a silver spear. The fantasy
is stubborn hospitality against a winter procession: warm small lights against a
dark road, practical people steadying one another, and one more window still lit
at dawn.

The emotional stakes are visible at all times. Every window on the village block
is a person. A leak does not reduce a number in a corner; it darkens a pane. The
player's job is to make the night survivable, not to win a war.

## Detailed Rules

### 1. Core loop

1. Read the next-wave preview.
2. Spend gold on a new tower or an upgrade.
3. Start the wave, or call it early for a small income bonus.
4. Watch both lanes feed the shared gate; change targeting when the mix changes.
5. Clear the wave, collect bounty and the clear bonus, and prepare again.
6. Reach first light at wave 20 with at least one window still lit.

### 2. The night

- The run is one continuous night of 20 waves.
- Wave 1 is dusk, wave 10 is midnight, and wave 20 is first light.
- Waves 1, 10, and 20 carry one authored story banner each. The banner is a
  non-blocking status announcement, not a modal.
- All other waves are characterized by their next-wave preview and enemy mix.

| Wave | Phase | Banner copy |
|---:|---|---|
| 1 | Dusk | “The square is lit. Emberwick holds the gate until dawn.” |
| 10 | Midnight | “Midnight. The Wild Hunt circles the gate.” |
| 20 | First light | “First light comes near. The Horned Hunter rides.” |

Victory, after wave 20 is cleared with at least one lit window:

> Dawn breaks over Emberwick. Every window still burns.

Defeat, immediately when the window count reaches zero:

> The last window goes dark. The Wild Hunt takes the village.

Both ending screens offer **Restart** and **Menu** only. Escape does not dismiss
an ending.

### 3. Windows as lives

- Every run starts with 20 lit windows.
- A normal enemy that reaches the village exit removes 1 window.
- The Horned Hunter removes 5 windows if it reaches the exit.
- A leak pays no bounty.
- Zero windows ends the run immediately, even while other enemies are on the road.
- Towers cannot be destroyed, and windows do not regenerate during a run.
- The HUD shows 20 marks. Lit marks are warm panes; lost marks are dark panes with
  a diagonal cross, so state is not carried by colour alone.
- The village visual darkens one pane per lost window.

### 4. Towers

Four keepers contribute one tower family each. The build cost buys tier I; tier II
and tier III are paid upgrades that immediately replace the tower's combat values.

| Tower | Keeper | Role | Tier I cost |
|---|---|---|---:|
| Lantern Post | Wren, lamplighter | Cheap single-target light bolts; hits air | 60 |
| Cider Barrel | Osric, innkeeper | 48 px ground-only splash | 75 |
| Frost Bell | Maren, bell-ringer | Low-damage slow; hits air | 70 |
| Silver Spear | Sir Aldous, retired knight | Armour-piercing chain; hits air | 100 |

Keeper voice lines:

| Keeper | Line |
|---|---|
| Wren | “I will set the lantern where the road turns.” |
| Osric | “The cider is hot. The barrel is ready.” |
| Maren | “One bell for the frost. One bell for the gate.” |
| Sir Aldous | “Sharpen the silver. I will hold the line.” |

Full tier stats, projectile speeds, special rules, and refunds are in
`design/gdd/combat.md`.

### 5. Enemies

The content defines six records: five ordinary types and one boss. Base HP is
fixed for every wave; difficulty comes from counts and mixes, never HP scaling.

| Enemy | Role | First wave | Counter |
|---|---|---:|---|
| Barghest | Starter hound | 1 | Any damage |
| Night Rider | Fast and fragile | 3 | Frost Bell slow |
| Goblin | Large low-HP group | 5 | Cider Barrel splash |
| Banshee | Flying | 7 | Any air-capable tower |
| Barrow Knight | Armoured tank | 9 | Silver Spear |
| The Horned Hunter | Boss | 20 | Silver Spear |

Exact stats are in `design/gdd/combat.md`.

### 6. Economy

| Rule | Value |
|---|---:|
| Starting gold | 220 |
| Tower build costs | 60–100 |
| Kill bounty | 1–100 per enemy |
| Wave clear bonus | 30 at wave 1, rising to 150 at wave 20 |
| Early-call bonus | 2 gold per whole prep second skipped, capped at 60 |
| Sell refund | `floor(totalSpent × 0.7)` |
| Upgrade cost | The next tier's listed cost |

The intended tension is broad low-tier coverage versus fewer upgraded towers.
Heavy enemies pay little relative to their effective HP, so bounty farming alone
cannot outgrow the night. Full rules are in `design/gdd/economy.md`.

### 7. Pathing and pacing

- The board is a 30 × 20 grid of 32 px cells at world origin `(0, 80)`.
- The north road traverses 47 cells from its off-board spawn; the south road
  traverses 45. They merge at cell `(24,11)` and exit at `(28,11)`.
- Successive spawns alternate deterministically between the north and south lanes,
  beginning on the north lane.
- Flying is a targeting property; flying enemies follow the same lane route.
- Preparation lasts 20 game-seconds. The wave auto-starts at zero.
- Speed 1×, 2×, and 3× multiply the game clock, not the render frame rate.
- Pause freezes preparation, spawning, movement, combat, and projectile motion.
- The preview shows the upcoming wave during preparation and the following wave
  during a wave. It is empty after wave 20.

Full geometry is in `design/gdd/pathing.md`; wave data is in
`design/gdd/waves.md`.

### 8. Targeting

Every tower supports five modes: First, Last, Closest, Strongest, Weakest.
First is the default. Ties go to the enemy with more lane progress, then to the
smaller entity ID. A ground-only tower removes flying enemies before choosing.
Full rules are in `design/gdd/targeting.md`.

### 9. Save

The save is local, versioned, and small. It stores settings and a best-run summary;
there is no mid-run resume. Version 1 is the v0.1.0 record. Full schema and
migration rules are in `design/gdd/save.md`.

### 10. Presentation and accessibility

- The visual language is woodcut and stained glass at midwinter night: flat fills,
  bold slightly asymmetrical shapes, one ink outline, one light source, no
  gradients.
- v0.1.0 uses original placeholder geometry built from Godot primitives. Silhouette,
  colour role, and readability matter more than fidelity.
- Audio may ship silent. If tones are included, they are simple local oscillators
  with no external files and no network fetch.
- All ordinary HUD text meets at least 4.5:1 contrast.
- All pointer targets are at least 44 × 44 logical pixels.
- Reduced motion removes non-essential slides, shake, and trails.
- Colourblind mode adds shapes and patterns, not only hue.
- The keyboard path covers build, upgrade, sell, targeting, speed, pause, and the
  ending flow.

The HUD contract is in `design/gdd/ui.md`.

### 11. Scope and non-goals

In scope for v0.1.0:

- One map, Emberwick, with two lanes and one merged exit.
- 20 windows and 20 authored waves.
- Four tower families × three tiers.
- Five targeting modes.
- Five ordinary enemy types plus one boss.
- Full economy, early call, speed controls, pause, and versioned save.
- A HUD, keyboard path, contrast, target-size, reduced-motion, and colourblind cues.
- Original placeholder presentation; audio optional.

Out of scope:

- Endless mode, challenge modes, and difficulty selection.
- Maze building, free path blocking, and lane creation.
- Hero units, active abilities, and meta-progression.
- Accounts, cloud saves, leaderboards, telemetry, and network services.
- Multiplayer and co-op.
- Mid-run save/resume.
- External image or audio files and image-generation models.

## Formulas

The concept-level numeric anchors are:

| Quantity | Value |
|---|---:|
| Starting windows | 20 |
| Boss window cost | 5 |
| Waves | 20 |
| Starting gold | 220 |
| Preparation clock | 20 game-seconds |
| Early-call bonus | `min(floor(skipped_game_seconds × 2), 60)` |
| Sell refund | `floor(total_spent × 0.7)` |
| Wave clear bonus | wave 1 = 30; wave 20 = 150 |

System formulas live in their own GDDs: damage and chain in `combat.md`, lane
progress in `pathing.md`, spawn span in `waves.md`, pressure and refunds in
`economy.md`, and save sanitization in `save.md`.

## Edge Cases

- **Zero windows mid-wave.** The run ends in defeat immediately; remaining enemies
  and pending bounty do not continue the run.
- **Boss leak.** The Horned Hunter removes 5 windows at once, not 1.
- **Last window and boss leak.** A boss leak that would take the count below zero
  clamps at zero and triggers defeat.
- **Wave 20 clear with one window.** Victory still triggers.
- **Wave 20 clear with zero windows.** Defeat takes precedence; victory requires at
  least one lit window.
- **Leak.** No bounty is paid; the clear bonus is still evaluated after the wave
  resolves, provided the run is active.
- **Speed change.** 2× and 3× shorten wall-clock time only; damage, fire rate per
  game-second, spawn spacing, and the 20-second prep clock are unchanged.
- **Pause.** Pause stops the game clock; the HUD remains responsive.
- **No mid-run save.** Relaunching returns to the menu, not to an in-progress wave.
- **Version mismatch.** An unsupported save version loads safe defaults rather than
  guessing at the old shape.

## Dependencies

| Dependency | Direction | Contract |
|---|---|---|
| `design/gdd/systems-index.md` | Downstream | Decomposes this concept into eight systems and design order. |
| `design/gdd/pathing.md` | Downstream | Owns map geometry, lane progress, and placement validity. |
| `design/gdd/waves.md` | Downstream | Owns the 20-wave composition, order, spacing, and previews. |
| `design/gdd/combat.md` | Downstream | Owns tower tiers, enemy stats, damage, splash, slow, and chain. |
| `design/gdd/targeting.md` | Downstream | Owns mode selection and tie-break. |
| `design/gdd/economy.md` | Downstream | Owns gold, bounty, clear bonus, early call, upgrades, and sell. |
| `design/gdd/save.md` | Downstream | Owns the versioned settings and best-run record. |
| `design/gdd/ui.md` | Downstream | Owns HUD copy, layout intent, keyboard path, and accessibility. |

Concept authority: `docs/GDD.md`, `godot/DESIGN-CONCEPT.md`, and
`production/godot-v0.1.0-scope.md`. Where those documents differ, the Godot scope
document and the frozen rules API win for the Godot build.

## Tuning Knobs

The concept does not add new tuning values. These are the knobs the systems expose:

| Knob | Current value | Constraint |
|---|---|---|
| Starting gold | 220 | Must fund an opening defence at wave-1 pressure 0.62. |
| Starting windows | 20 | Life total and HUD mark count. |
| Boss window cost | 5 | Only the Horned Hunter uses a value above 1. |
| Preparation clock | 20 game-seconds | Early call converts skipped game-time seconds at 2 gold/s, capped at 60. |
| Early-call rate / cap | 2 gold per second / 60 | Bonus is game-time based, not wall-clock. |
| Sell refund | 70% | Always floored. |
| Wave count | 20 | Wave 20 is the only boss wave. |
| Tower tiers | 3 per family | Upgrade costs are data, not a formula. |
| Base enemy HP | Fixed | Never rescaled per wave. |

Balance evidence for the template night lives in `docs/BALANCE.md`: 0 errors,
0 warnings, mean pressure 0.71 for waves 1–10 and 0.73 for waves 11–20, maximum
0.91 at wave 20. That evidence comes from the browser balance checker and is a
design reference, not a Godot runtime measurement.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| GC-01 | A cold launch reaches the menu, and **New Run** reaches wave-1 preparation. | Manual launch; no missing-asset errors. |
| GC-02 | One run can go menu → 20 waves → victory or defeat → Restart/Menu without leaving the build. | Manual full run. |
| GC-03 | Every run starts with 20 lit windows and 220 gold. | Inspect initial HUD and state. |
| GC-04 | A normal leak removes exactly 1 window; a Horned Hunter leak removes exactly 5. | Force one of each leak; assert window counts. |
| GC-05 | Zero windows ends the run immediately in defeat, even mid-wave. | Leak the last window while other enemies remain. |
| GC-06 | Clearing wave 20 with at least one lit window shows the exact victory line and offers Restart and Menu. | Complete a run; compare copy. |
| GC-07 | The exact defeat line appears on zero windows and offers Restart and Menu. | Force defeat; compare copy. |
| GC-08 | Waves 1, 10, and 20 each show their exact banner once and do not block play. | Advance to each wave; compare copy; keep playing during the banner. |
| GC-09 | Preparation lasts 20 game-seconds and auto-starts the wave at zero. | Time wave 1 at 1×. |
| GC-10 | 2× and 3× shorten wall-clock time without changing damage, fire rate, spawn spacing, or prep duration in game time. | Compare wave duration and tower output at each speed. |
| GC-11 | Pause freezes prep, spawning, movement, combat, and projectile motion while the HUD stays responsive. | Pause during a wave; inspect positions and inputs. |
| GC-12 | The preview shows the next wave in preparation and the following wave during a wave; it is empty after wave 20. | Inspect at waves 1, 10, 19, and 20. |
| GC-13 | The build contains no runtime dependency on the browser project, its JSON, its generated assets, or any network service. | Dependency audit of the Godot project. |
| GC-14 | All ordinary HUD text meets 4.5:1 contrast, and every pointer target is at least 44 × 44 logical pixels. | Contrast audit; measure targets. |

## Assumptions

- The Godot build uses the frozen rules API as the implementation contract when the
  concept prose and the API disagree.
- Balance evidence from the browser checker is accepted as design evidence; the
  Godot build must reproduce the rules, not the checker's model.
- Audio is optional for v0.1.0 and may be absent.
