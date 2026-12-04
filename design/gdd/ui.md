# UI

> **Status**: Designed
> **Layer**: Presentation · **Priority**: MVP
> **Depends On**: Pathing, Waves, Combat, Targeting, Economy, Save
> **Last Updated**: 2026-12-03

## Overview

The UI renders the run and exposes every action. It owns no authoritative gold,
window, wave, tower, or enemy state. It reads a run snapshot, shows gold, lit
windows, wave number, preparation clock or wave state, speed, and pause, and
dispatches player actions back to the rules layer. The same HUD must work with a
keyboard only and with a pointer, at desktop and narrow viewport sizes.

The UI contract covers five surfaces: the top status bar, the build choices, the
selected-tower panel, the next-wave preview, and the overlays for pause,
settings, victory, and defeat. Story banners and toasts are status announcements,
not modal dialogs.

## Player Fantasy

The HUD should make the night readable without memorized rules. The player sees
the purse, the 20 windows, the wave, the clock, and the next threat in one pass.
The build cards feel like calling on four neighbours by name. The selected-tower
panel reads like a keeper's report: damage, range, kills, target mode, upgrade,
sell, and a line of voice.

The interface should disappear into the defence. When it works, the player is
watching the roads, not hunting for a control.

## Detailed Rules

### 1. Screen and surface map

| Surface | Owns | Must not own |
|---|---|---|
| Menu | Title, New Run, best-run summary, Settings, Quit | Combat, wave simulation, tower state |
| Play / Board | Board, lane movement, run clock, wave spawning, placement validation, economy actions, pause/speed state, victory/defeat trigger | HUD layout or bespoke tower visuals |
| HUD | Top bar, build cards, next-wave preview, selected-tower panel, story banners, toasts, settings, pause dialog, focus presentation | Wave simulation or authoritative economy values |
| Tower | Tower silhouette, tier presentation, range indicator, selected/armed state, target-mode display, local shot presentation | Global run state or enemy health totals |
| Enemy | Enemy silhouette, lane movement, health/status visuals, flying and boss markers, hit/leak presentation | Wave composition or reward calculation |
| Projectile | Bolt/glob/ring/spear flight and impact presentation; chain, splash, and slow cues | Target selection, damage economy, or wave completion |
| Victory / Defeat | Ending modal, exact ending copy, final window result, Restart and Menu | Dismissal by Escape or mid-run resume |

Pause, Settings, story banners, and the next-wave preview are HUD states, not
standalone scenes.

### 2. Top bar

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

The window group is a single `role="img"` equivalent with the label
“Windows lit: {lit} of 20”. Lit marks glow; dark marks show a diagonal cross.

### 3. Build and wave controls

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
| Preview group | `{count}× {enemy name}` plus a wing glyph for flying and a diamond for the boss |
| Boss callout | `Boss this wave` |
| New enemy callout | `New this wave: {enemy name}` |

The four build cards are ordered Lantern Post, Cider Barrel, Frost Bell, Silver
Spear and use hotkeys 1–4. An unaffordable card is visibly disabled and shows the
shortfall; clicking it shows the reason and does not arm it. An armed card has
both a visual outline and a pressed state.

### 4. Selected-tower panel

The panel shows:

- Tier name, for example `Lantern Post II`.
- Keeper and role, for example `Wren · Lamplighter`.
- `Damage {damage}`, `DPS {dps}`, `Range {range}`, `Hits air: Yes/No`.
- The tower's special rule in plain language.
- `Kills {kills}`.
- `Target: First`, `Target: Last`, `Target: Closest`, `Target: Strongest`, or
  `Target: Weakest`.
- An upgrade button, for example `Upgrade to Lantern Post III — 100g`; at tier III
  the panel says `Fully upgraded`.
- A sell button, for example `Sell — +80g`, using the floored refund.
- The keeper's voice line.

### 5. Story banners, toasts, and endings

- Story banners appear at waves 1, 10, and 20 with the exact copy from
  `design/gdd/waves.md`. They are status announcements, not modals, and do not
  block play.
- Toasts are polite status announcements. They carry build, upgrade, sell, and
  refusal messages plus keeper voice lines, and do not move focus.
- Action copy:
  - build: `Lantern Post built. Wren: “I will set the lantern where the road turns.”`
  - upgrade: `Lantern Post II ready.`
  - sell: `Lantern Post sold for 80g.`
  - invalid placement: `That cell is not open.`
- Victory title: `Victory`. Body: “Dawn breaks over Emberwick. Every window still
  burns.”
- Defeat title: `Defeat`. Body: “The last window goes dark. The Wild Hunt takes
  the village.”
- Both endings show `Restart` and `Menu`.
- Pause shows `Paused`, `Resume`, `Settings`, and `Menu`.
- Settings shows `Master volume`, `SFX volume`, `Music volume`, `Mute: On/Off`,
  `Reduced motion: On/Off`, `Colourblind patterns: On/Off`, and `Back`.

### 6. Keyboard path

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

Rules:

- Every build, upgrade, sell, targeting, speed, pause, ending-screen, and settings
  action is reachable without a pointer.
- Shortcut repeat is ignored.
- Shortcuts do not fire while a modal owns input.
- The placement cursor is drawn on the board and uses an invalid-cell pattern when
  the selected cell cannot accept a tower.
- There is one global keyboard owner. The scene does not bind a second handler for
  the same keys.

### 7. Screen stack and focus

- Screens behave as a stack: push for an overlay, pop for back.
- Only the top screen takes input.
- Every dialog focuses its first control on open.
- Tab is trapped inside a dialog.
- Closing a dialog restores focus to the control that opened it.
- Escape pops pause and settings normally.
- Escape does not dismiss victory or defeat.
- A gamepad or keyboard user never lands on a screen with no focused control.

### 8. Layout intent

Desktop:

- A top status bar spans the board.
- Build cards and the selected-tower panel share a side region.
- A selected tower replaces the build list in that region, so core controls stay
  visible without a scrollbar at the reference desktop size.
- The next-wave preview stays visible during preparation and during a wave.

Compact / narrow viewport:

- The top bar becomes a two-row arrangement: gold, wave, speed, and pause on the
  first row; the 20 window marks on the second.
- Build controls may move to a bottom sheet or tabbed panel.
- All pointer targets remain at least 44 × 44 logical pixels.
- The board remains readable; the HUD never hides the only copy of a critical
  value.

The exact desktop and compact breakpoints are an implementation/layout decision,
not a rules value. The Godot concept specifies the intent and the 44 px minimum;
the browser build's 700 px breakpoint is not normative for Godot.

### 9. Accessibility

- All ordinary HUD text meets at least 4.5:1 contrast.
- All pointer targets are at least 44 × 44 logical pixels.
- Focus is always visible; the focus ring uses lantern gold on the dark panel.
- Status is never conveyed by hue alone.
- Reduced motion removes panel slides, screen shake, projectile trails, and
  ornamental pulsing. State changes still occur.
- Colourblind mode adds shapes and patterns:
  - lit windows have a centre dot; dark windows have a diagonal cross;
  - flying enemies have a wing glyph; the boss has a diamond;
  - frost slow effects use a jagged snowflake ring;
  - each tower family has a distinct silhouette and patterned card edge;
  - targeting mode is always written as a word.

### 10. Contrast pairs

| Foreground / background | Ratio |
|---|---:|
| Snow `#e8f0ff` on panel `#1a2238` | 13.79:1 |
| Snow on card `#202a42` | 12.46:1 |
| Hearth amber `#f2a33c` on panel | 7.58:1 |
| Ink `#070a12` on amber button | 9.50:1 |
| Lantern gold `#ffd166` on panel | 10.95:1 |
| Danger text `#ffb3bd` on panel | 9.35:1 |

`bloodEmber` `#d1495b` is a border and icon accent, not body text, because it does
not meet 4.5:1 on the panel.

## Formulas

| Quantity | Rule |
|---|---|
| Window marks | 20; lit count `0 .. 20` |
| Wave counter | `Wave {n} / 20` |
| Prep clock | `Next wave in {seconds}s`, counting down from 20 |
| Contrast ratio | WCAG 2.x relative-luminance ratio; pass at `>= 4.5:1` for ordinary text |
| Pointer target | `width >= 44` and `height >= 44` logical pixels |
| Refund display | `floor(totalSpent × 0.7)`, matching the Economy rule |

## Edge Cases

- **No focused control on open.** A screen is not allowed to appear without one;
  the first control receives focus.
- **Modal open.** Focus and pointer input are trapped; the screen below does not
  take input.
- **Dialog closed.** Focus returns to the opener.
- **Escape on victory or defeat.** Ignored; only Restart or Menu leave the ending.
- **Unaffordable card.** Shows the shortfall and a visible reason; clicking does
  not arm it.
- **Tower selected.** The panel replaces the build list on desktop; the build
  controls remain reachable by closing the selection.
- **Wave 20 preview.** Empty; the panel shows no following wave.
- **Story banner.** Non-blocking; play continues while it is visible.
- **Speed change.** The top bar shows the new pressed state; the clock changes,
  not the UI refresh rate.
- **Pause.** The pause dialog remains responsive while the game clock is frozen.
- **Gold changes quickly.** The HUD updates only when the value changes, not on a
  per-frame polling loop.
- **Long translated text.** Containers size to content; fixed-width text that
  clips is a bug.
- **Colourblind mode.** Every colour cue has a shape, pattern, glyph, or word
  alongside it.
- **Reduced motion.** Removing animation must not remove information.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| Pathing | Upstream | Board, range, placement cursor, and cell validity. |
| Waves | Upstream | Wave number, preview tag, groups, flying/boss markers, story waves. |
| Combat | Upstream | Tower tier stats, kills, enemy status, health display. |
| Targeting | Upstream | Selected mode and mode labels. |
| Economy | Upstream | Gold, costs, shortfalls, refunds, clear bonus, early-call bonus. |
| Save | Upstream | Persisted settings, best wave, best windows. |
| Rules actions | Downstream | The UI dispatches actions; it does not mutate run state. |

The UI never calls the wave step directly and never reads a mutable run object as
authority. It renders a snapshot and sends actions.

## Tuning Knobs

| Knob | Current value | Constraint |
|---|---|---|
| Window marks | 20 | Must match the life total. |
| Wave counter | 20 | Must match the wave count. |
| Build hotkeys | 1–4 | Fixed to the four tower families. |
| Target modes | 5 | Fixed order First, Last, Closest, Strongest, Weakest. |
| Speed options | 1×, 2×, 3× | Fixed order; cycles back to 1×. |
| Minimum pointer target | 44 × 44 | Release criterion. |
| Minimum text contrast | 4.5:1 | Release criterion. |
| Prep clock | 20 s | Must match Economy and Waves. |

There is no HUD scaling slider, no remapping UI, and no second keyboard handler in
v0.1.0.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| UI-01 | The top bar shows gold, `Windows lit {lit} / 20` with 20 marks, `Wave {n} / 20`, the prep clock or wave state, speed, and pause. | Inspect at waves 1, 10, and 20. |
| UI-02 | The build area shows four keeper cards with portrait or fallback, name, role, cost, and hotkeys 1–4. | Build and inspect all four cards. |
| UI-03 | An unaffordable card shows `Need {shortfall}g`, is visibly disabled, and does not arm on click. | Drop gold below each build cost; click the card. |
| UI-04 | The selected-tower panel shows tier, keeper, damage, DPS, range, air, kills, target mode, upgrade, sell, and the keeper line. | Select each tower at each tier. |
| UI-05 | Tier III shows `Fully upgraded` and no upgrade action. | Upgrade one tower to tier III. |
| UI-06 | The preview shows the next wave in preparation and the following wave during a wave; wave 20 shows an empty preview. | Inspect waves 1, 10, 19, and 20. |
| UI-07 | Story banners at waves 1, 10, and 20 use the exact copy and do not block play. | Compare copy; act during the banner. |
| UI-08 | Pause shows `Paused`, `Resume`, `Settings`, and `Menu`, and the game clock is frozen. | Pause during a wave; inspect copy and positions. |
| UI-09 | Settings shows Master, SFX, and Music volume, Mute, Reduced motion, Colourblind patterns, and Back; toggles read On/Off. | Open settings; inspect controls. |
| UI-10 | Victory and defeat show the exact copy and only Restart and Menu; Escape does not dismiss them. | Complete and lose runs; press Escape on each ending. |
| UI-11 | A keyboard-only player can arm, move, place, select, upgrade, sell, cycle targeting, change speed, call early, pause, and complete the ending flow. | Full keyboard playthrough with the mouse unplugged. |
| UI-12 | Every dialog focuses a control on open, traps Tab, and restores focus to the opener on close. | Open and close pause, settings, victory, and defeat. |
| UI-13 | All ordinary HUD text meets 4.5:1 contrast. | Measure each documented pair. |
| UI-14 | Every pointer target is at least 44 × 44 logical pixels. | Measure all buttons, tabs, sliders, and cards at desktop and compact sizes. |
| UI-15 | Reduced motion removes non-essential slides, shake, and trails without removing information. | Toggle the setting; compare each transition. |
| UI-16 | Colourblind mode adds window dots/crosses, wing and boss glyphs, tower patterns, and written target modes. | Toggle the setting; inspect each cue. |
| UI-17 | The UI dispatches actions and does not mutate authoritative run state. | Inspect action calls; attempt a UI-only gold change. |
| UI-18 | Story and toast text are announced as status; rapidly changing gold is not announced every frame. | Inspect live-region behaviour. |

## Assumptions

- The Godot UI uses the concept's desktop/compact intent rather than reproducing
  the browser's DOM overlay or its 700 px breakpoint. No Godot breakpoint is
  documented; the layout implementation may choose one while preserving the
  44 × 44 minimum and the readable critical values.
- The concept lists Master, SFX, and Music volume in Settings while the frozen
  save record stores one master `volume`. This GDD keeps the three labels as the
  intended settings surface and records the single-volume persistence gap in
  `design/gdd/save.md`.
- The UI displays a snapshot; it does not own or persist run state.
