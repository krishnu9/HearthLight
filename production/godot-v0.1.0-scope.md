# HearthLight — Godot v0.1.0 Scope

Status: v0.1.0 production scope  
Target: Godot 4.7.2, GDScript, 2D, single-player  
Release form: one complete 20-wave night with placeholder presentation

This document defines what the Godot build takes from the HearthLight concept and
what it deliberately leaves behind. The values are normative content, re-expressed
as Markdown tables and rules. They are not a request to load, copy, or mirror the
browser build's data files.

## 1. Release statement

v0.1.0 is not a shortened prototype. It is the complete single-map night:

- Emberwick, with north and south roads merging at the gate.
- 20 windows as lives.
- 20 authored waves from dusk to first light.
- Four tower families with three tiers each.
- Five targeting modes.
- Five ordinary enemy types plus the Horned Hunter boss.
- The full economy, early-call pacing, speed controls, pause, and versioned save.
- A HUD and keyboard path that preserve the intended interaction and accessibility.
- Placeholder shapes and colours; audio may be silent.

The browser build is a design reference only. No Phaser code, TypeScript, HTML, CSS,
DOM overlay, generated art, audio graph, package tooling, or browser asset is part of
the Godot product.

## 2. v0.1.0 definition of done

| DoD ID | Required outcome |
|---|---|
| DOD-01 | The Godot project opens and can be played without the browser build or any network access. |
| DOD-02 | A player can go Menu → new run → 20 waves → victory or defeat → Restart/Menu without leaving the build. |
| DOD-03 | The board, both lane paths, gate merge, village, buildable cells, blocked cells, and 20-window life state match the map specification. |
| DOD-04 | All four tower families, all twelve tiers, all five target modes, all special rules, and the full economy behave exactly as specified. |
| DOD-05 | All five ordinary enemies and the boss have the specified stats, lane behaviour, counters, rewards, and window costs. |
| DOD-06 | Waves 1–20 use the specified composition, group order, spacing, preview, and clear bonus; wave 20 includes the Horned Hunter. |
| DOD-07 | Preparation, early call, automatic wave start, 1×/2×/3× clock speed, pause, victory, and defeat follow the pacing rules. |
| DOD-08 | The HUD uses the specified copy and exposes every critical action. |
| DOD-09 | The keyboard path, 4.5:1 text contrast, 44 × 44 targets, focus handling, reduced motion, and colourblind shape/pattern cues are present. |
| DOD-10 | A versioned local save persists audio/accessibility settings and the best run wave/windows across restarts. |
| DOD-11 | Placeholder presentation is readable and entirely original; audio is either absent or generated locally from simple tones. |
| DOD-12 | The build has no runtime dependency on the JS project, its JSON, its generated assets, or any external service. |

Every DOD item is exercised by at least one acceptance criterion in section 8.

## 3. Taken list

### Rules and content

- One fixed map: Emberwick.
- Two independent roads with a shared final approach and one village gate.
- 20 village windows with one-window leaks and a five-window boss leak.
- 20 waves with fixed HP and fixed composition.
- Four tower families, three tiers each, including every stat, upgrade cost, and
  special interaction in the normative tables below.
- Five target modes and the documented target tie-break.
- The complete economy: starting gold, bounty, clear bonus, early call, upgrades, sell.
- Two-lane assignment with deterministic alternation beginning on the north road.
- Both normal enemies and flying enemies following the road; flying affects targeting,
  not lane geometry.

### Fiction and player-facing intent

- Emberwick, the Wild Hunt, and the four keepers: Wren, Osric, Maren, and Sir Aldous.
- Keeper voice lines as short character colour.
- Story beats at waves 1, 10, and 20.
- Exact victory and defeat copy.
- Next-wave preview and the first-appearance callout.
- Responsive HUD intent: top status bar, build choices, selected-tower panel, wave
  preview, and a compact arrangement for narrow viewports.
- The documented keyboard path, focus behaviour, contrast requirement, reduced motion,
  and colourblind-safe cues.

### Persistence and presentation

- A local versioned record for settings and best run summary.
- A native Godot UI and 2D presentation.
- Placeholder tower, enemy, village, road, projectile, and effect shapes derived only
  from the design roles and palette.
- Optional generated tones; silence is a valid v0.1.0 delivery.

## 4. Not-taken list

These are deliberate exclusions, not unfinished work.

| Source concern | v0.1.0 treatment | Reason |
|---|---|---|
| Phaser scenes and TypeScript game code | Not read for porting and not reused | The target is a native Godot design; the browser implementation is only a concept reference. |
| HTML, CSS, DOM overlay, snapshot polling, and browser events | Not reused | Godot owns its scenes, HUD, input, and rendering. Only the player-facing intent carries over. |
| Vite, npm, package scripts, browser tests, demo pages, screenshots, and developer tooling | Not part of the product | The Godot project must be standalone and network-free. |
| Generated PNG/SVG art, the asset generator, asset manifest, and the 49-key browser asset set | Not copied or loaded | v0.1.0 uses original placeholder primitives; visual fidelity is intentionally deferred. |
| Procedural WebAudio engine, exact sixteen-sound palette, eight-bar music loop, and bus/duck implementation | Not copied | Audio may be silent; any v0.1.0 tones must be simple, local, and newly authored. |
| `localStorage` save shape and browser serialization | Not reused | The Godot build uses a versioned native save record with the same player intent. |
| Browser source layout, contracts, fixtures, and integration events | Not reproduced | Those are implementation artifacts of the prior build, not game requirements. |
| Existing screenshots, review files, and documentation visuals | Not imported | They are reference-only evidence from the browser project. |
| Accounts, cloud saves, leaderboards, telemetry, and network services | Excluded | v0.1.0 is local and single-player. |
| Multiplayer or co-op | Excluded | Not part of the HearthLight concept. |
| Endless mode, challenge modes, and difficulty selection | Excluded | v0.1.0 has one map, one tuned night, and one difficulty. |
| Maze building, free path blocking, and lane creation | Excluded | Emberwick is a fixed-lane defence. |
| Hero units, active abilities, and meta-progression | Excluded | Towers, keepers, and the night are the complete verb set. |
| External image or audio files and image-generation models | Excluded | Placeholder presentation must be original and local. |
| Mid-run save/resume | Excluded | The save record intentionally contains only settings and the best run summary. |

## 5. Normative content tables

### 5.1 Towers

Build cost purchases tier I. Tier II and tier III costs are upgrades. Fire rate is
shots per game-second. DPS is listed before armour, splash falloff, slow, or chain
effects. Range and projectile speed are in world pixels.

| Tower / keeper | Tier | Build or upgrade cost | Damage | Fire rate /s | DPS | Range | Hits air | Projectile speed | Special |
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

#### Tower rules

- Lantern Post is the generalist and the cheapest source of air coverage.
- Cider Barrel can never choose a flying enemy, and its splash cannot damage flying
  enemies. Splash radius is exactly 48 px.
- Frost Bell leaves damage low and applies a movement multiplier of 0.55 for 2.2
  seconds. Slows do not stack. A stronger slow wins; a weaker active slow cannot
  replace or weaken an existing effect.
- Silver Spear ignores the target's armour fraction. It chains to two extra targets,
  carrying 70% of the previous jump's damage to the second target and 49% to the third.
- Towers fire only when a valid target is in range and cannot be destroyed by enemies.

#### Investment and refund

Selling pays `floor(totalSpent × 0.7)`. `totalSpent` includes the build and every
upgrade paid for that tower.

| Tower | Tier I build | Tier II upgrade | Tier III upgrade | Total at tier II | Refund at tier II | Total at tier III | Refund at tier III |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lantern Post | 60 | 55 | 100 | 115 | 80 | 215 | 150 |
| Cider Barrel | 75 | 65 | 110 | 140 | 98 | 250 | 175 |
| Frost Bell | 70 | 60 | 100 | 130 | 91 | 230 | 161 |
| Silver Spear | 100 | 85 | 140 | 185 | 129 | 325 | 227 |

| Tower | Tier I total spend / refund |
|---|---:|
| Lantern Post | 60 / 42 |
| Cider Barrel | 75 / 52 |
| Frost Bell | 70 / 49 |
| Silver Spear | 100 / 70 |

### 5.2 Enemies

The content defines six enemy records: five ordinary types and one boss. HP is fixed
at every wave. Armour is a fractional damage reduction; non-piercing effective damage
is `damage × (1 − armour)`.

| Enemy | HP | Speed (px/s) | Armour | Bounty | Flying | Window cost | First wave | Collision radius | Counter |
|---|---:|---:|---:|---:|---|---:|---:|---:|---|
| Barghest | 84 | 55 | 0 | 7 | No | 1 | 1 | 10 | Any damage |
| Night Rider | 105 | 110 | 0 | 3 | No | 1 | 3 | 11 | Frost Bell slow |
| Goblin | 55 | 65 | 0 | 1 | No | 1 | 5 | 9 | Cider Barrel splash |
| Banshee | 220 | 70 | 0 | 5 | Yes | 1 | 7 | 12 | Any air-capable tower |
| Barrow Knight | 700 | 40 | 0.45 | 12 | No | 1 | 9 | 14 | Silver Spear armour pierce and chain |
| The Horned Hunter | 2200 | 38 | 0.25 | 100 | No | 5 | 20 | 16 | Silver Spear |

Additional enemy rules:

- A killed enemy pays its bounty once. A leaked enemy pays nothing and removes its
  window cost immediately.
- The Horned Hunter is the only enemy that removes more than one window: five.
- Flying does not change speed, route, or bounty. It changes which towers may select
  the enemy.
- Enemy IDs are stable identifiers used only for deterministic tie-breaking. The
  initial six records use the ordering above: Barghest, Night Rider, Goblin, Banshee,
  Barrow Knight, Horned Hunter.

### 5.3 Waves 1–20

Groups are spawned in the order listed. There is no extra gap between groups: the next
group's first spawn occurs immediately after the previous group's final enemy spawns.
Spacing is the seconds between consecutive enemies inside a group. Spawn span is
`sum((count − 1) × spacing)` across the ordered groups.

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

Wave-specific rules:

- Wave 1 is the dusk story beat and introduces the Barghest.
- Wave 3 introduces the Night Rider; wave 5 introduces the Goblin; wave 7
  introduces the Banshee; wave 9 introduces the Barrow Knight.
- Wave 10 is the midnight story beat and the first four-type mix.
- Wave 13 is the 54-enemy rush of Night Riders and Barghests and must stay intact.
- Wave 20 is the first-light story beat, the final wave, and the only boss wave.
- The next-wave preview for waves 1–19 is the following row. Wave 20 has no following
  preview.

### 5.4 Map geometry

| Property | Value |
|---|---|
| Grid | 30 columns × 20 rows |
| Cell size | 32 × 32 px |
| World origin | x = 0, y = 80 |
| Board extent | x = 0–959, y = 80–719 |
| Village block | columns 26–29, rows 9–14 (4 × 6 cells) |
| Village windows | 20 |
| Lane merge | cell (24,11) |
| Village gate threshold | cell (26,11) |
| Village exit | cell (28,11) |
| Blocked cells | 10 |

#### Lane waypoint cells

The listed cells are waypoints. Straight orthogonal runs connect them. The spawn cell
at column −1 lies outside the playable board.

| Lane | Name | Spawn side | Waypoint cell path |
|---|---|---|---|
| North | North Road | North | (-1,3) → (0,3) → (6,3) → (6,7) → (12,7) → (12,2) → (17,2) → (17,7) → (24,7) → (24,11) → (28,11) |
| South | South Road | South | (-1,17) → (0,17) → (6,17) → (6,12) → (12,12) → (12,17) → (18,17) → (18,12) → (24,12) → (24,11) → (28,11) |

The north lane traverses 47 cells from off-board spawn to exit; the south lane
traverses 45. They share the final four cells from (24,11) to (28,11). Successive
spawns alternate deterministically between north and south, beginning north, so both
roads remain active for every wave.

#### Village cells

| Row | Cells at columns 26–29 |
|---:|---|
| 9 | (26,9), (27,9), (28,9), (29,9) |
| 10 | (26,10), (27,10), (28,10), (29,10) |
| 11 | (26,11), (27,11), (28,11), (29,11) |
| 12 | (26,12), (27,12), (28,12), (29,12) |
| 13 | (26,13), (27,13), (28,13), (29,13) |
| 14 | (26,14), (27,14), (28,14), (29,14) |

The 20 lit windows are drawn across this block. The gate approach and exit occupy row
11. The village floor and gate are not buildable.

#### Blocked cells

The ten blocked decoration/obstacle cells are:

(3,10), (3,11), (9,14), (15,6), (21,4), (27,4), (2,5), (20,10), (10,1), (5,19).

#### Buildability and movement

- A tower may be placed only on a board cell that is not a lane cell, not inside the
  village, not blocked, and not already occupied.
- Both lanes and all enemies use cell centres along the waypoint path. Flying enemies
  follow the same route.
- The eight surrounding cells are not implicitly blocked; only the listed lane,
  village, blocked, and occupied cells are invalid.

### 5.5 Targeting

The selected mode is evaluated against candidates in range after invalid target types
are removed.

| Mode | Primary comparison |
|---|---|
| First | Greatest lane progress |
| Last | Least lane progress |
| Closest | Smallest world distance to the tower |
| Strongest | Greatest current HP |
| Weakest | Least current HP |

After the primary comparison ties, the enemy with more lane progress wins; if still
tied, the smaller entity ID wins. First is the default. Ground-only towers remove
flying enemies before applying either the primary or tie-break comparisons.

### 5.6 Economy and preparation

| Rule | Value |
|---|---|
| Starting gold | 220 |
| Preparation clock | 20 game-seconds before waves 1–20 |
| Automatic start | Wave starts when the preparation clock reaches zero |
| Early-call bonus | 2 gold per whole prep second skipped, clamped to 60 |
| Kill bounty | See enemy table |
| Wave clear bonus | See wave table; 30 at wave 1 through 150 at wave 20 |
| Sell refund | `floor(totalSpent × 0.7)` |
| Upgrades | The listed tier II or III cost |
| Leak bounty | 0 |

Early call is available only during preparation. The bonus is based on the game-time
preparation seconds skipped, not wall-clock seconds under a speed multiplier. Starting
the wave normally with no time skipped grants no bonus.

## 6. Scene list for the Godot build

These are conceptual scene responsibilities. The production build may compose helper
nodes, but these seven player-facing scene responsibilities must exist.

| Scene | Owns | Must not own |
|---|---|---|
| Menu | Title, New Run, best-run summary, Settings, Quit; starts a fresh run | Combat, wave simulation, or tower state |
| Play / Board | Emberwick board, lane movement, run clock, wave spawning, placement validation, economy actions, pause/speed state, story timing, victory/defeat trigger | HUD layout or bespoke tower visuals |
| HUD | Top bar, build cards, next-wave preview, selected-tower panel, story banners, toasts, settings, pause dialog, keyboard focus presentation | Wave simulation or authoritative economy values |
| Tower | Tower silhouette and tier presentation, range indicator, selected/armed state, target-mode display, local shot presentation | Global run state or enemy health totals |
| Enemy | Enemy silhouette, lane movement display, health/status visuals, flying and boss markers, hit/leak presentation | Wave composition or reward calculation |
| Projectile | Bolt/glob/ring/spear flight and impact presentation; chain, splash, and slow impact cues | Target selection, damage economy, or wave completion |
| Victory / Defeat | Ending modal, exact ending copy, final window result, Restart and Menu | Dismissal by Escape or mid-run resume |

Pause, Settings, story banners, and the next-wave preview are HUD states, not extra
standalone scenes.

## 7. Cuts

**None.**

No tower, enemy, target mode, wave, economy rule, accessibility mode, or ending is cut
from v0.1.0. The omission of detailed art and required music is an intentional
presentation constraint, not a cut: v0.1.0 uses readable placeholder shapes and may be
silent while still delivering the complete 20-wave game.

## 8. Acceptance criteria mapped to the v0.1.0 DoD

| AC ID | Acceptance criterion | DoD |
|---|---|---|
| AC-01 | From a cold launch, Menu opens without missing-asset errors and `New Run` reaches preparation for wave 1. | DOD-01, DOD-02, DOD-12 |
| AC-02 | The board matches the 30 × 20 grid at 32 px, with the north and south waypoint paths, the (24,11) merge, the 4 × 6 village block, the (28,11) exit, ten blocked cells, and 20 window marks. | DOD-03 |
| AC-03 | Placement accepts only open cells and rejects lane, village, blocked, or occupied cells with a visible reason; a placed tower can be selected and its range is visible. | DOD-03, DOD-04 |
| AC-04 | Every tower tier matches the normative damage, fire rate, DPS, range, air coverage, projectile speed, cost, and upgrade table; upgrades replace the tier values; selling pays the floored cumulative refund. | DOD-04 |
| AC-05 | Cider cannot choose or splash flying enemies and uses a 48 px splash; Frost applies ×0.55 for 2.2 s with stronger-slow-wins; Silver Spear ignores armour and chains twice at ×0.7 per jump. | DOD-04, DOD-05 |
| AC-06 | First is the default target mode; all five modes select as specified; ties choose more lane progress then smaller entity ID; ground-only towers remove flying candidates before selection. | DOD-04 |
| AC-07 | Every enemy has the specified HP, speed, armour, bounty, flying state, window cost, first wave, and counter; armour reduces non-piercing damage by the fraction; a boss leak costs five windows. | DOD-05 |
| AC-08 | Waves 1–20 spawn the exact ordered groups, counts, spacings, total enemies, spawn spans, and clear bonuses; the preview shows the correct following wave; wave 20 includes the boss. | DOD-05, DOD-06 |
| AC-09 | A run starts with 220 gold. Kills pay bounty, leaks pay none, clear bonuses follow the table, and early call pays two gold per whole skipped prep second, clamped to 60. | DOD-04 |
| AC-10 | Preparation starts at 20 game-seconds, auto-starts the wave at zero, and respects early call; 2× and 3× shorten wall-clock wave time without changing balance values; pause freezes preparation, spawns, movement, and combat. | DOD-07 |
| AC-11 | A normal leak removes one lit window immediately; zero windows causes immediate defeat; clearing wave 20 with at least one window causes victory; the exact victory and defeat copy appears with Restart and Menu. | DOD-02, DOD-03, DOD-07 |
| AC-12 | The HUD exposes gold, windows lit, wave number, prep clock or wave state, speed, pause, tower cards with costs, start/call-early controls, next-wave preview, selected-tower stats, targeting, upgrade, and sell with the documented copy. | DOD-08 |
| AC-13 | A keyboard-only player can arm each tower, move and place with arrows and Enter, select placed towers with brackets, upgrade with U, sell with S, cycle targeting with T, change speed with F, call early with Space, pause with Escape, and complete the ending flow. Focus is visible, trapped in dialogs, and restored on close. | DOD-08, DOD-09 |
| AC-14 | All ordinary HUD text meets 4.5:1 contrast; pointer targets are at least 44 × 44; reduced motion removes non-essential slides, shake, and trails; colourblind mode adds window dots/crosses, wing/boss glyphs, tower patterns, and written target modes. | DOD-09 |
| AC-15 | Settings and best wave/windows persist across relaunch under record version 1; a higher wave, or equal wave with more windows, becomes the best; an unsupported version loads safe defaults; no run state is saved for resume. | DOD-10 |
| AC-16 | All art is original placeholder geometry or simple generated UI; optional sound uses local tones only; no browser code, JSON, images, audio, HTML/CSS, Phaser runtime, or network call is required or copied. | DOD-01, DOD-11, DOD-12 |
| AC-17 | A full manual run can reach wave 20, defeat the Horned Hunter, see the victory line with at least one window, restart, lose all 20 windows on a later run, see the defeat line, and return to Menu. | DOD-02, DOD-06, DOD-07 |

## 9. Release evidence expected

v0.1.0 is not considered complete from code inspection alone. The release evidence
needs to include:

1. A deterministic acceptance checklist covering AC-01 through AC-17.
2. One recorded full victory run and one recorded defeat run.
3. A data audit that compares every tower, enemy, wave, map cell, and economy value
   against this document.
4. A keyboard-only path check at the minimum supported window size.
5. A save/relaunch check for settings and best run.
6. A dependency audit showing no JS, HTML, CSS, browser asset, package, or network
   usage in the Godot project.

Presentation polish beyond readable placeholders is not a release blocker. The
complete 20-wave rules experience is.
