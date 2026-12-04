# HearthLight — Godot 4.7 Design Concept

Status: v0.1.0 concept  
Target: Godot 4.7.2, GDScript, 2D, single-player  
Product shape: one fixed map, one midwinter night, 20 waves, 20 village windows

This document re-expresses the HearthLight concept for a native Godot build. It is a
design and scope reference, not an implementation guide. Values are presented as rules
and tables; the existing browser build, its code, its generated art, and its tooling are
not part of the Godot product.

## 1. High concept

Hold one village through one night.

Emberwick sits at the end of two snowbound roads. Both roads enter from the west and
merge at the village gate. The Wild Hunt will cross that gate before dawn unless the
keepers' trades are turned into a defence. The player places lanterns, taps a barrel,
rings a frost bell, and raises a silver spear beside the roads.

This is a fixed-lane tower defense. It is not a maze builder, a hero game, or a military
campaign. The emotional subject is a village protecting its own windows.

The complete loop is:

1. Read the next-wave preview and spend gold on placement or upgrades.
2. Start the wave, or call it early for a small income bonus.
3. Watch two lanes feed the shared gate and adjust targeting.
4. Survive the wave, collect bounty and a clear bonus, and prepare for the next.
5. Reach first light at wave 20 with at least one window still lit.

## 2. Fiction and tone

### Emberwick and the Wild Hunt

Emberwick is a small village of stone, timber, and snow. Twenty lit windows are the
visible measure of its people and the run's life total. The Wild Hunt is a winter
procession of hounds, riders, spirits, goblins, and things older than the village.
It does not negotiate. It crosses the roads after dark and presses toward the gate.

The tone is candlelit folk horror with a warm centre: cold indigo night, snow, iron,
and small acts of stubborn hospitality. The keepers are ordinary tradespeople doing
extraordinary work. Their lines should sound like practical people steadying one
another, not like generals giving a battle speech.

### The four keepers

| Keeper | Trade | Defence | Voice |
|---|---|---|---|
| Wren | Lamplighter | Lantern Post | “I will set the lantern where the road turns.” |
| Osric | Innkeeper | Cider Barrel | “The cider is hot. The barrel is ready.” |
| Maren | Bell-ringer | Frost Bell | “One bell for the frost. One bell for the gate.” |
| Sir Aldous | Retired knight | Silver Spear | “Sharpen the silver. I will hold the line.” |

Wren's tower is the first friendly light. Osric's tower is warmth used as a weapon.
Maren's bell is measured and cold. Aldous is the only martial figure, and even he is
protecting a village rather than winning a war.

### The night's three story beats

The night has three authored banners. All other waves are characterized by their
next-wave preview and enemy mix, not by a story interruption.

| Wave | Phase | Banner copy |
|---|---|---|
| 1 | Dusk | “The square is lit. Emberwick holds the gate until dawn.” |
| 10 | Midnight | “Midnight. The Wild Hunt circles the gate.” |
| 20 | First light | “First light comes near. The Horned Hunter rides.” |

The banners appear once at the start of their wave. They are status announcements,
not modal dialogs, and must not block play.

### Endings

Victory is awarded after wave 20 is cleared while at least one window remains lit.

> Dawn breaks over Emberwick. Every window still burns.

Defeat occurs immediately when the window count reaches zero.

> The last window goes dark. The Wild Hunt takes the village.

Both ending screens offer only **Restart** and **Menu**. Escape does not dismiss an
ending.

## 3. Windows as lives

Emberwick begins every run with 20 lit windows.

| Event | Window change |
|---|---|
| A normal enemy reaches the village exit | −1 window |
| The Horned Hunter reaches the village exit | −5 windows |
| The player starts a new run | Reset to 20 |
| Window count reaches zero | Immediate defeat |

Rules:

- A leak is the only way to lose a window. Towers cannot be destroyed and windows do
  not regenerate during a run.
- A leak pays no bounty.
- Zero windows ends the run immediately, even if other enemies are still on the road.
- The HUD shows 20 marks. Lit marks are closed, warm panes. Lost marks are dark panes
  with a diagonal cross so the state is not conveyed by colour alone.
- The village visual darkens one pane per lost window. Losing five windows to the boss
  darkens five panes.
- Reaching the end of wave 20 with one or more windows lit wins the run.

## 4. Towers

Each keeper contributes one tower family with three tiers. Build cost buys tier I.
Each later tier is an upgrade with its own gold cost. An upgrade immediately replaces
the tower's combat values with the new row's values.

### Full tower stat table

The cost column is the build cost at tier I and the upgrade cost at tiers II and III.
Fire rate is shots per game-second. DPS is damage multiplied by fire rate, before
armour, splash, slow, or chain effects. Range is in world pixels.

| Tower / keeper | Tier | Cost (gold) | Damage | Fire rate /s | DPS | Range (px) | Hits air | Shot speed (px/s) | Special |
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

### Tower identities and special rules

- **Lantern Post.** The generalist. Cheap, reliable, single-target light bolts, and
  able to hit air. It is the default answer when a lane has no specialized coverage.
- **Cider Barrel.** Ground-only splash. It picks only ground targets, and its 48 px
  splash cannot damage flying enemies. It is strongest against dense goblin groups.
- **Frost Bell.** Air-capable low-damage slow. A hit multiplies movement speed by
  0.55 for 2.2 game-seconds. Slows do not stack; a stronger slow wins over a weaker
  active slow, and a weaker slow does not replace the stronger effect.
- **Silver Spear.** Air-capable anti-armour chain. Its first hit ignores the armour
  fraction. It then jumps to two additional targets, with each jump carrying 0.7 of
  the previous hit's damage: the second target takes 70%, and the third takes 49%.
  All spear hits ignore armour.

### Tier investment and sell value

Selling any tower returns `floor(totalSpent × 0.7)`, where `totalSpent` includes the
original build cost and every upgrade purchased. The refund table below shows the
floor rounded down.

| Tower | Tier I build | Tier II upgrade | Tier III upgrade | Cumulative at tier II | Tier II refund | Cumulative at tier III | Tier III refund |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lantern Post | 60 | 55 | 100 | 115 | 80 | 215 | 150 |
| Cider Barrel | 75 | 65 | 110 | 140 | 98 | 250 | 175 |
| Frost Bell | 70 | 60 | 100 | 130 | 91 | 230 | 161 |
| Silver Spear | 100 | 85 | 140 | 185 | 129 | 325 | 227 |

Tier I sell values are 42, 52, 49, and 70 gold for Lantern, Cider, Frost, and Spear
respectively. Selling removes the tower and frees its cell.

Towers fire automatically only when a valid target is in range. They are not damaged
or destroyed by enemies; the pressure comes from placement, coverage, and spend.

## 5. Enemies

The data defines six enemy records: five ordinary types and one boss. Base HP is fixed
for every wave. Difficulty comes from counts and mixes, never from HP scaling.

| Enemy | HP | Speed (px/s) | Armour | Bounty | Flying | Windows cost | First wave | Counter |
|---|---:|---:|---:|---:|---|---:|---:|---|
| Barghest | 84 | 55 | 0 | 7 | No | 1 | 1 | Any damage |
| Night Rider | 105 | 110 | 0 | 3 | No | 1 | 3 | Frost Bell slow |
| Goblin | 55 | 65 | 0 | 1 | No | 1 | 5 | Cider Barrel splash |
| Banshee | 220 | 70 | 0 | 5 | Yes | 1 | 7 | Any air-capable tower |
| Barrow Knight | 700 | 40 | 0.45 | 12 | No | 1 | 9 | Silver Spear chain and armour pierce |
| The Horned Hunter | 2200 | 38 | 0.25 | 100 | No | 5 | 20 | Silver Spear |

Armour is a damage-reduction fraction. Non-piercing damage is
`damage × (1 − armour)`. The Silver Spear ignores this step. Flying changes what can
target an enemy; it does not exempt the enemy from following a lane.

Enemy roles:

- The Barghest teaches the loop: a modest hound that rewards any coverage.
- The Night Rider is fast and fragile; slowing it is worth more than raw overkill.
- The Goblin arrives in large, low-HP groups and asks for splash.
- The Banshee tests air coverage and exposes a Cider-only defence.
- The Barrow Knight rewards armour pierce and chained silver.
- The Horned Hunter is the midnight boss made flesh at first light: durable, armoured,
  worth 100 gold if killed, and costs five windows if it reaches the gate.

## 6. Targeting

Every tower supports 5 targeting modes. The default is **First**.

| Mode | Target chosen |
|---|---|
| First | Greatest lane progress |
| Last | Least lane progress |
| Closest | Smallest distance to the tower |
| Strongest | Highest current HP |
| Weakest | Lowest current HP |

Tie-break rules are applied after the mode's primary comparison: choose the enemy
with more lane progress, then the smaller entity ID.

A ground-only tower removes flying enemies from the candidate list before choosing a
target. This applies to the Cider Barrel and must also apply to its splash. Air-capable
towers consider both ground and flying enemies.

Targets are chosen when the tower shoots; a target is not permanently locked. The
selected mode is visible by name, not only by an icon colour.

## 7. Economy

| Rule | Value |
|---|---|
| Starting gold | 220 |
| Tower build costs | 60–100 gold |
| Kill bounty | Per enemy, 1–100 gold |
| Wave clear bonus | 30 at wave 1, rising to 150 at wave 20 |
| Early-call bonus | 2 gold per whole prep second skipped, capped at 60 |
| Upgrade cost | The next tier's listed cost |
| Sell refund | `floor(totalSpent × 0.7)` |

Rules:

- Bounty is paid only on a kill. A leak pays nothing.
- The clear bonus is paid after the last enemy in the wave is killed or leaks, provided
  the run is still active.
- Gold is spent immediately on build or upgrade and cannot go negative.
- A player can sell a tower at any time and receives the refund for everything invested.
- Early call converts unused prep time into gold; it does not change the upcoming
  wave's composition.

The intended tension is between a broad low-tier defence and a smaller number of
upgraded towers. Heavy enemies pay little relative to their effective HP, so the
player cannot solve the night by farming bounty alone.

## 8. Pathing and the board

The playfield is a 30 × 20 grid of 32 px cells at world origin x = 0, y = 80. Columns
increase to the right and rows increase downward. The roads enter from an off-board
spawn cell at column −1 and use orthogonal runs between the waypoint cells below.

| Lane | Laneside | Waypoint cell path |
|---|---|---|
| North Road | North | (-1,3) → (0,3) → (6,3) → (6,7) → (12,7) → (12,2) → (17,2) → (17,7) → (24,7) → (24,11) → (28,11) |
| South Road | South | (-1,17) → (0,17) → (6,17) → (6,12) → (12,12) → (12,17) → (18,17) → (18,12) → (24,12) → (24,11) → (28,11) |

The lanes merge at **(24,11)**. The shared tail runs to the village gate and exit at
**(28,11)**. The village occupies columns 26–29 and rows 9–14, so the gate threshold is
the village edge at column 26 on row 11.

Additional pathing rules:

- The north route traverses 47 cells from its off-board entry; the south route
  traverses 45. Both share the final four cells after the merge.
- Successive enemy spawns alternate lanes deterministically, beginning with the north
  lane. This keeps both roads relevant without adding a lane choice to the player.
- All enemies follow the lane centreline. Flying is a targeting property, not a
  different route.
- Towers may be built only on open board cells: not on lane cells, not inside the
  village, not on a blocked cell, and not on a cell already occupied by a tower.
- Twenty window marks in the village are the source of the life display. The village
  gate is the visual destination of both lanes.

The full map geometry, including every village and blocked cell, is repeated in the
scope document so the build has one complete normative map specification.

## 9. Pacing and run flow

### Night clock

Each preparation phase lasts 20 seconds of game time. At 1× speed that is 20 real
seconds; at 2× and 3× the game clock advances faster, shortening the wall-clock wait
without changing any balance value. The next wave starts automatically at zero.

| Control | Behaviour |
|---|---|
| Start wave | Starts the next wave immediately during preparation |
| Call early | Starts the next wave immediately and grants the skipped-time bonus |
| 1× / 2× / 3× | Multiplies the simulation clock, not the render frame rate |
| Pause | Freezes preparation, spawning, movement, combat, and projectile motion |

Speed changes do not alter damage, fire rate per game-second, spawn spacing measured in
game-seconds, or the 20-second prep clock's game-time duration. Pause leaves the UI
responsive for Resume, Settings, and Menu.

### Wave flow

1. Preparation begins with a 20-second clock and the next-wave preview.
2. The wave starts automatically or by player action.
3. Enemies spawn in the wave's listed groups, alternately using the north and south
   lanes. A new group begins when the previous group has finished spawning.
4. The wave ends when every enemy has been killed or has leaked.
5. Bounty and the clear bonus are awarded, then the next preparation begins.
6. Wave 20 ends the run in victory if the wave is cleared with at least one lit window;
   reaching zero windows at any time ends it in defeat.

### Preview

- During preparation, the preview shows the upcoming wave.
- During a wave, the preview shows the following wave so the player can plan spend.
- After wave 20, the preview is empty.
- The preview includes the wave tag, enemy group counts, a wing glyph for flying
  enemies, a diamond for the boss, and a "new this wave" callout for the first
  appearance of an enemy type.

### The 20-wave night

| Wave | Phase | Composition | Preview tag |
|---:|---|---|---|
| 1 | Dusk | 5 Barghests | Hounds |
| 2 | Night | 7 Barghests | Hounds |
| 3 | Night | 7 Night Riders | Riders |
| 4 | Night | 6 Barghests, 5 Night Riders | Hounds and Riders |
| 5 | Night | 25 Goblins | Goblins |
| 6 | Night | 18 Goblins, 9 Barghests | Goblin Swarm |
| 7 | Night | 10 Banshees | Banshees |
| 8 | Night | 7 Banshees, 7 Night Riders | Wailing Air |
| 9 | Night | 3 Barrow Knights | Iron |
| 10 | Midnight | 5 Barghests, 5 Night Riders, 4 Banshees, 3 Barrow Knights | Midnight Hunt |
| 11 | Deep night | 8 Barghests, 8 Banshees | Snowfall |
| 12 | Deep night | 4 Banshees, 4 Barrow Knights | Bells and Iron |
| 13 | Deep night | 27 Night Riders, 27 Barghests | The Rush |
| 14 | Deep night | 6 Goblins, 6 Barrow Knights | Swarm and Iron |
| 15 | Deep night | 4 Banshees, 4 Barrow Knights | Cold Air |
| 16 | Deep night | 7 Night Riders, 7 Banshees, 6 Barrow Knights | The Hunt |
| 17 | Deep night | 7 Goblins, 7 Barrow Knights | Goblin Raiders |
| 18 | Deep night | 7 Night Riders, 7 Banshees, 7 Barrow Knights | The Hunt |
| 19 | Before dawn | 5 Banshees, 5 Barrow Knights | Last Breath |
| 20 | First light | 8 Barghests, 8 Night Riders, 8 Barrow Knights, 1 Horned Hunter | The Horned Hunter |

The exact counts, group order, spawn spacing, spawn spans, and clear bonuses are in
the production scope document.

## 10. Save record

The save is local, versioned, and deliberately small. It stores settings and a best
run summary; it does not support mid-run resume.

| Field | Type | Meaning |
|---|---|---|
| Record version | Integer | Version 1 for v0.1.0 |
| Master volume | 0.0–1.0 | Master output level |
| SFX volume | 0.0–1.0 | Effects output level |
| Music volume | 0.0–1.0 | Music output level |
| Muted | Boolean | Mute state independent of saved volume levels |
| Reduced motion | Boolean | Disables non-essential motion |
| Colourblind patterns | Boolean | Adds shape and pattern cues |
| Best wave | Integer 0–20 | Highest wave recorded for a completed run |
| Best windows | Integer 0–20 | Windows lit at that best run's finish |

If a run's wave is higher than the stored best, it replaces the record. On an equal
wave, the run with more remaining windows wins. The initial record is wave 0 with 0
windows. A version mismatch loads safe defaults rather than guessing at the old shape.
Settings are saved when changed; the best-run record is saved when a run ends.

The save is local to the installation. There are no accounts, cloud saves,
leaderboards, or network calls.

## 11. HUD copy

The HUD must make the night readable without requiring memorized rules. Text below is
normative copy; numbers in braces are runtime values.

### Top bar

| Element | Visible copy | Accessible label / notes |
|---|---|---|
| Gold | `Gold {gold}` | “Gold: {gold}” |
| Windows | `Windows lit {lit} / 20` | “Windows lit: {lit} of 20” |
| Wave | `Wave {n} / 20` | “Wave {n} of 20” |
| Preparation clock | `Next wave in {seconds}s` | Counts down from 20 |
| Wave state | `Wave {n} in progress` | Replaces the prep clock |
| Speed | `1×`, `2×`, `3×` | Buttons expose pressed state |
| Pause | `Pause` / `Resume` | Icon is paired with text |
| Phase | `Dusk`, `Midnight`, or `First light` | Only at the three story waves |

### Build and wave controls

| Element | Copy |
|---|---|
| Tower card | `Lantern Post — 60g` |
| Tower hotkey | `1`, `2`, `3`, `4` |
| Tower role | `Wren · Lamplighter`, `Osric · Innkeeper`, `Maren · Bell-ringer`, `Sir Aldous · Knight` |
| Unaffordable card | `Need {shortfall}g` |
| Start wave | `Start wave` |
| Early call | `Call early +{bonus}g` |
| Early-call tooltip | `Start now. Earn 2 gold per whole prep second skipped, up to 60.` |
| Preview title | `Next: {preview tag}` |
| Preview group | `{count}× {enemy name}` plus wing glyph for flying and diamond for boss |
| Boss callout | `Boss this wave` |
| New enemy callout | `New this wave: {enemy name}` |

### Selected tower panel

The panel shows:

- Tier name, for example `Lantern Post II`.
- Keeper and role, for example `Wren · Lamplighter`.
- `Damage {damage}`, `DPS {dps}`, `Range {range}`, `Hits air: Yes/No`.
- The tower's special rule in plain language.
- `Kills {kills}`.
- `Target: First`, `Target: Last`, `Target: Closest`, `Target: Strongest`, or
  `Target: Weakest`.
- An upgrade button, for example `Upgrade to Lantern Post III — 100g`; at the final
  tier the panel says `Fully upgraded`.
- A sell button, for example `Sell — +80g`, using the floored refund.
- The keeper's voice line.

### Status and endings

- Story banners use the exact three lines in section 2.
- Building a tower shows: `Lantern Post built. Wren: “I will set the lantern where the road turns.”`
- Upgrading a tower shows: `Lantern Post II ready.`
- Selling a tower shows: `Lantern Post sold for 80g.`
- An invalid placement shows the reason, for example `That cell is not open.`
- Victory title: `Victory`. Body: the exact victory line in section 2.
- Defeat title: `Defeat`. Body: the exact defeat line in section 2.
- Both endings show `Restart` and `Menu`.
- Pause shows `Paused`, `Resume`, `Settings`, and `Menu`.
- Settings shows `Master volume`, `SFX volume`, `Music volume`, `Mute: On/Off`,
  `Reduced motion: On/Off`, `Colourblind patterns: On/Off`, and `Back`.

## 12. Accessibility

The Godot build must preserve the accessible interaction model, not the browser
implementation that hosted it.

### Keyboard path

| Key | Action |
|---|---|
| `1`–`4` | Arm Lantern Post, Cider Barrel, Frost Bell, or Silver Spear; the same key disarms |
| Arrow keys | Move the placement cursor while a tower is armed |
| Enter | Place the armed tower on a valid cursor cell |
| `[` / `]` | Select the previous or next placed tower, wrapping |
| `U` | Upgrade the selected tower |
| `S` | Sell the selected tower |
| `T` | Cycle target mode: First → Last → Closest → Strongest → Weakest |
| `F` | Cycle speed: 1× → 2× → 3× → 1× |
| Space | Call the next wave early during preparation; activate the focused control when a button has focus |
| Escape | Cancel placement; otherwise pause/resume; close the top dialog |
| Tab / Shift+Tab | Move focus through the HUD and dialogs |

Keyboard rules:

- Every build, upgrade, sell, targeting, speed, pause, ending-screen, and settings action
  is reachable without a pointer.
- Focus is visible at all times. A focus ring uses lantern gold on the dark panel.
- Dialogs trap focus. Closing a dialog restores focus to the control that opened it.
- Shortcut repeat is ignored. Shortcuts do not fire while a modal owns input.
- The placement cursor is drawn on the board and uses an invalid-cell pattern when the
  selected cell cannot accept a tower.

### Contrast and non-colour cues

All ordinary text must meet a contrast ratio of at least **4.5:1**. The intended
palette pairs include:

| Foreground / background | Ratio |
|---|---:|
| Snow `#e8f0ff` on panel `#1a2238` | 13.79:1 |
| Snow on card `#202a42` | 12.46:1 |
| Hearth amber `#f2a33c` on panel | 7.58:1 |
| Ink `#070a12` on amber button | 9.50:1 |
| Lantern gold `#ffd166` on panel | 10.95:1 |
| Danger text `#ffb3bd` on panel | 9.35:1 |

`bloodEmber` `#d1495b` is a border and icon accent, not body text, because it does not
meet 4.5:1 on the panel. Status is never conveyed by hue alone.

Colourblind-safe cues:

- Lit windows have a centre dot; dark windows have a diagonal cross.
- Flying enemies have a wing glyph; the boss has a diamond, not merely a red colour.
- Frost slow effects use a jagged snowflake ring.
- Each tower family has a distinct silhouette and a patterned card edge.
- Targeting mode is always written as a word.

### Motion and size

- Reduced motion removes panel slides, screen shake, projectile trails, and ornamental
  pulsing. State changes still occur, but essential information does not depend on
  animation.
- All pointer targets are at least 44 × 44 logical pixels.
- The selected tower, armed build card, and current speed have both a visual outline
  and a text/pressed state.
- Story banners and toasts are announced as status text; continuously changing gold
  and timers are not treated as live announcements.

## 13. Art and audio direction for v0.1.0

### Art

The shipping visual language remains woodcut and stained glass at midwinter night:
flat fills, bold slightly asymmetrical shapes, one ink outline, no gradients, and one
light accent per object. For v0.1.0 the actual assets are deliberately simple
placeholders built from Godot primitives. They must preserve silhouette, colour role,
and readability rather than imitate the old generated PNG set.

| Role | Placeholder treatment | Colour role |
|---|---|---|
| Snow ground | Light grid with sparse snow marks | Snow `#e8f0ff` / snow shade `#c6d6f2` |
| Road | Dark indigo lane strip | Night indigo `#141a2e` |
| Village | Stone block with 20 window panes | Stone `#3c455e`; lit gold `#ffd166`; dark panes `#2a3048` |
| Lantern Post | Tall post with a diamond light | Lantern gold `#ffd166` |
| Cider Barrel | Squat barrel and round splash ring | Hearth amber `#f2a33c` |
| Frost Bell | Hanging bell with an open cyan ring | Frost cyan `#7fdbff` |
| Silver Spear | Diagonal spear with a small pennant | Silver `#dfe7f5` and ink |
| Ground enemies | Dark hound/rider/goblin silhouettes | Ink, iron, moss green |
| Flying Banshee | Floating hooded shape with wing glyph | Frost cyan and snow |
| Barrow Knight | Shield-and-armour silhouette | Iron grey and ember |
| Horned Hunter | Widest silhouette with antlers and a diamond marker | Ink, blood ember, iron |

The board should read at a glance from a desktop view and remain legible when a compact
HUD is present. Avoid relying on delicate detail; each tower and enemy needs a distinct
silhouette at board scale.

### Audio

v0.1.0 may ship silent. If generated tones are included, they must be simple local
oscillator tones with no external files, no network fetch, and no copied audio from
the browser build. Suggested cues:

- A soft click for UI.
- A low wooden knock for build and sell.
- A rising two-note tone for upgrade.
- One distinct shot tick per tower family.
- A dull thud for a leak.
- A low bell toll for wave start and a warmer rise for wave clear.
- Short dawn and defeat motifs for the ending screens.

Music is optional. If present, default it below effects, provide an independent music
volume, and never let it mask the leak or boss cues. All audio starts only after a
player gesture.

## 14. v0.1.0 boundary

The playable concept is complete when one run can move from the menu through all 20
waves to victory or defeat with the documented towers, enemies, economy, targeting,
pacing, HUD, save record, and accessibility modes. The production scope document
turns that boundary into the taken list, exclusions, scenes, cuts, and acceptance
criteria.
