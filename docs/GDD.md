# Hearthlight — game design document

Status: wave 4 (`docs-4`), 2026-11-26. All values come from `src/game/data/*.json` and
`src/game/config.ts`. The balance evidence is in `docs/BALANCE.md`.

## Feature index

| Feature | Short note |
|---|---|
| High concept | Fixed-lane tower defense. Hold one village through one midwinter night. |
| Night structure | 20 waves: dusk at wave 1, midnight at wave 10, first light at wave 20. |
| Window lives | 20 lit windows are the life total. One leak darkens one window. |
| Towers | 4 towers, 3 tiers each. Air and ground coverage differ. |
| Enemies | 6 types. Each has one clear counter and one introduction wave. |
| Economy | Start 220 gold. Bounty, clear bonus, early-call bonus, 70 percent sell refund. |
| Targeting | Five per-tower modes: first, last, closest, strongest, weakest. |
| Pacing | One-wave preview, 20-second prep clock, 1x, 2x and 3x game speed. |
| Art | Woodcut and stained glass. Shared palette tokens across canvas, art and CSS. |
| Audio | Procedural WebAudio. Three buses, 16 sounds, one music loop that ducks under a wave. |
| UX | HTML overlay over the canvas. Keyboard path, ARIA, contrast, reduced motion. |
| Save | Versioned `localStorage` record for settings and the best run. |
| Scope | One map, normal difficulty, classic rules, local web build. |

## 1. High concept

Hearthlight is a tower defense game for the browser. The player defends one village, Emberwick,
through one night. Two roads enter from the west and merge at the village gate. The player
places towers beside the roads and holds the gate until dawn.

The fiction is a village holding a gate against the Wild Hunt. It is not a military campaign.
The towers are village trades: a lamplighter, an innkeeper, a bell-ringer and a retired knight.

## 2. The night

The 20 waves are one continuous night. Three waves carry a story beat from
`src/game/fiction.ts`. The other waves carry information through the next-wave preview.

| Wave | Time of night | Story beat |
|---|---|---|
| 1 | Dusk | "The square is lit. Emberwick holds the gate until dawn." |
| 10 | Midnight | "Midnight. The Wild Hunt circles the gate." |
| 20 | First light | "First light comes near. The Horned Hunter rides." |

Wave 20 contains the boss, the Horned Hunter. Victory text: "Dawn breaks over Emberwick. Every
window still burns." Defeat text: "The last window goes dark. The Wild Hunt takes the village."

## 3. Windows as lives

- Emberwick has 20 lit windows. The window count is the life total and the failure condition.
- A leak darkens one window. The Horned Hunter costs 5 windows.
- The HUD shows 20 window marks. Lit marks glow. Dark marks show a cross.
- A lost window covers its pane in the village sprite and adds a small smoke puff.
- Zero windows sets the defeat phase. The run ends at wave 20 clear with at least one window.
- The save records the best wave and the windows left at that wave.

## 4. Towers

| Tower | Keeper | Role | Cost | Damage | Rate | DPS | Range | Air | Counter |
|---|---|---|---|---|---|---|---|---|---|
| Lantern Post | Wren, lamplighter | Cheap single target | 60 | 14 | 1.6/s | 22.4 | 112 | yes | General damage |
| Cider Barrel | Osric, innkeeper | Splash, ground only | 75 | 20 | 0.9/s | 18.0 | 120 | no | Goblin swarms |
| Frost Bell | Maren, bell-ringer | Slow ring, low damage | 70 | 9 | 1.2/s | 10.8 | 128 | yes | Night Riders |
| Silver Spear | Sir Aldous, retired knight | Chain, armour pierce | 100 | 32 | 0.8/s | 25.6 | 136 | yes | Barrow Knights, boss |

Tier costs and gains:

| Tower | Tier 2 cost | Tier 2 stats | Tier 3 cost | Tier 3 stats |
|---|---|---|---|---|
| Lantern Post | 55 | 22 damage, 128 range, 1.7/s | 100 | 34 damage, 144 range, 1.8/s |
| Cider Barrel | 65 | 30 damage, 128 range, 0.95/s | 110 | 44 damage, 136 range, 1.0/s |
| Frost Bell | 60 | 14 damage, 140 range, 1.3/s | 100 | 20 damage, 152 range, 1.4/s |
| Silver Spear | 85 | 46 damage, 148 range, 0.85/s | 140 | 64 damage, 160 range, 0.9/s |

Special rules:

- Cider Barrel splash radius is 48 px. It cannot target flying enemies, even with splash.
- Frost Bell slows by factor 0.55 for 2.2 seconds. A weaker slow does not replace it.
- Silver Spear ignores armour. It chains to 2 extra targets with damage falloff 0.7.
- Towers fire automatically during a wave. A tower fires only when a valid target is in range.
- Sell refunds `floor(totalSpent * 0.7)`. `totalSpent` includes every upgrade paid.

## 5. Enemies

| Enemy | HP | Speed | Armour | Bounty | Flying | Windows | First wave | Counter |
|---|---|---|---|---|---|---|---|---|
| Barghest | 84 | 55 | 0 | 7 | no | 1 | 1 | Any damage |
| Night Rider | 105 | 110 | 0 | 3 | no | 1 | 3 | Frost Bell slow |
| Goblin | 55 | 65 | 0 | 1 | no | 1 | 5 | Cider Barrel splash |
| Banshee | 220 | 70 | 0 | 5 | yes | 1 | 7 | Any air-capable tower |
| Barrow Knight | 700 | 40 | 0.45 | 12 | no | 1 | 9 | Silver Spear |
| The Horned Hunter | 2200 | 38 | 0.25 | 100 | no | 5 | 20 | Silver Spear |

Notes:

- Speed is world pixels per second. Armour is a damage-reduction fraction: damage times
  `(1 - armour)`. The Silver Spear skips this step.
- Base HP is fixed for every wave. Difficulty comes from counts and mixes, not from HP scaling.
- A new enemy is telegraphed one wave ahead through the preview. It appears in a pure or
  near-pure group before it mixes with the others.
- Wave 13 is a 54-enemy rush of Night Riders and Barghests. Splash and slow answer it.
- Wave 20 adds eight Barghests, eight Night Riders, eight Barrow Knights and the boss.

## 6. Economy

| Rule | Value |
|---|---|
| Start gold | 220 |
| Build cost | 60 to 100 gold per tower |
| Kill bounty | 1 to 100 gold per enemy |
| Wave clear bonus | 30 at wave 1, rising to 150 at wave 20 |
| Early call | 2 gold per skipped second, cap 60 |
| Sell refund | 70 percent of total spend, rounded down |
| Upgrades | The next tier's `upgradeCost` |

Income is deliberately tight. Heavy enemies carry a low bounty per effective HP. This stops
the tower count from outgrowing the waves. Upgrades cost more gold per added DPS at each tier.
A player must choose between more towers and stronger towers.

A leak pays no bounty. The window loss is the only result.

## 7. Targeting

| Mode | Picks |
|---|---|
| First | The enemy with the most lane progress |
| Last | The enemy with the least lane progress |
| Closest | The enemy nearest the tower |
| Strongest | The enemy with the most current HP |
| Weakest | The enemy with the least current HP |

The default mode is First. A tie goes to the enemy with more progress, then to the smaller
entity id. A tower with no air targeting skips flying enemies before it picks a target.

## 8. Pacing and player flow

- Each build phase has a 20-second prep clock in game time. The next wave starts at zero with
  no bonus. The player may start it early for the early-call bonus.
- The preview shows the next wave during build, and the following wave during a wave. It is
  empty after wave 20.
- Speed 1x, 2x and 3x multiply the game clock, not the frame rate. Pause stops the clock.
- Player flow: menu, build, wave, build, and so on. Wave 20 ends in dawn or in defeat. Both
  ending screens offer Restart and Menu.
- The HUD has no numeric prep countdown. The snapshot has no field for it, so the overlay shows
  Start wave and Call early without a timer.

## 9. Art direction

The style is woodcut and stained glass at midwinter night. Shapes are bold and slightly
asymmetric. Fills are flat. Each asset has one ink outline, one light source and no gradient.

| Token | Hex | Role |
|---|---|---|
| `nightIndigo` | `#141a2e` | Night sky and board frame |
| `nightDeep` | `#0d1120` | Panels and letterbox |
| `snow` | `#e8f0ff` | Snow highlights and body text |
| `snowShade` | `#c6d6f2` | Shaded snow and secondary text |
| `hearthAmber` | `#f2a33c` | Player colour, gold, Cider glow |
| `lanternGold` | `#ffd166` | Lantern glass and lit village panes |
| `frostCyan` | `#7fdbff` | Frost Bell and slow effects |
| `ironGrey` | `#8a93a6` | Armour, UI frames, blocked cells |
| `bloodEmber` | `#d1495b` | Danger, leaks and boss eyes |
| `mossGreen` | `#4f7942` | Village roofs and goblin skin |
| `windowDark` | `#2a3048` | A dark window pane |
| `ink` | `#070a12` | Outlines and text on light surfaces |

The set has 49 runtime keys: 12 tower textures, 6 enemies, 4 keeper portraits, 6 enemy cards,
4 projectiles, 4 effects, 3 terrain tiles, the 128 by 192 village block, 8 UI icons and one
backdrop. Every file is generated by `tools/assets/generate.mjs` and listed in
`docs/asset-manifest.json`. The full style guide is `docs/ART.md`.

## 10. Audio direction

- All sound is procedural WebAudio. The project ships no audio file.
- Three buses: master, SFX and music. The master bus runs with headroom and a limiter. Music
  ducks by 5 dB while a wave runs.
- Sixteen sounds: UI, build, upgrade, sell, four shots, impact, explosion, enemy death, leak,
  wave start, wave clear, victory and defeat.
- One eight-bar music loop in D natural minor at 72 BPM. Three layers: pad, bell plucks and a
  soft frame drum.
- Audio unlocks on the first pointer or key gesture. Volume and mute come from the save.
- The full mix design is `docs/AUDIO.md`.

## 11. UX and accessibility

- The HUD and menus are HTML over the canvas. The canvas draws the board and world.
- Desktop layout: a top bar over the canvas and a sidebar on the right. The build bar and the
  tower panel share the sidebar.
- Compact layout at 700 px or less: a bottom sheet with Build, Tower and Wave tabs. Every
  target is at least 44 px tall.
- A keyboard-only path exists for build, upgrade, sell and targeting. Modals trap Tab and
  restore focus on close.
- Text contrast is at least 4.5:1 for every documented pair.
- Reduced-motion and colourblind modes are settings. Colourblind mode adds shape and pattern,
  not only hue. Reduced motion removes transitions, shake and trail motion.
- The story beat is a status banner at waves 1, 10 and 20. Keeper voice lines appear in the
  toast and in the tower panel.
- The full overlay contract is `docs/UI.md`.

## 12. Scope and non-goals

In scope:

- One map, Emberwick, with two lanes and one merged exit.
- 20 waves with fixed, tuned data.
- Four tower types with three tiers and five targeting modes.
- Six enemy types, including one boss.
- Normal difficulty and classic tower defense rules.
- Procedural art and audio, a versioned save, keyboard and touch input.
- Unit tests, a curve check, a Playwright playthrough and the documents in `docs/`.

Out of scope:

- Endless mode, challenge modes and difficulty selection.
- Maze building and free path blocking.
- Hero units, abilities and meta-progression.
- Accounts, leaderboards, cloud saves and deployment.
- External image or audio files and image-generation models.
- Multiplayer and co-op.
