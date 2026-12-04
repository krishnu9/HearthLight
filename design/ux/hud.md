# HUD Design

> **Status**: APPROVED (2026-12-05; see `ux-review-2026-12-05.md`)
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Game**: HearthLight (Godot v0.1.0)
> **Platform Targets**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base viewport, 16:9; no gamepad or touch target configured
> **Related GDDs**: `docs/GDD.md` §8 Pacing and §11 UX and accessibility; `godot/DESIGN-CONCEPT.md` §3 Windows, §11 HUD copy, §12 Accessibility; `production/godot-v0.1.0-scope.md` §6 Scenes and AC-12–AC-14
> **Accessibility Tier**: Standard (scoped; see `design/accessibility-requirements.md`)
> **Source of Truth**: `godot/scenes/hud.gd`, `godot/scenes/play.gd`, `godot/ui/build_card.gd`, `godot/ui/window_marks.gd`, `godot/ui/ui_theme.gd`, `godot/scenes/menu.gd`
> **Template**: HUD Design

> **Scope boundary**: This document covers the persistent overlay during active play:
> the top status bar, the right-hand workbench rail, toasts, story banners, the pause
> overlay and the HUD's settings handoff. The build cards, selected-tower panel and
> wave controls have their own specs: `build.md`, `tower-panel.md`, `waves.md`.

---

## 1. HUD Philosophy

**Screen purpose**: give the player one permanent, edge-anchored status surface and one
workbench for every in-run decision, while leaving the board centre clear.

**What is this game's relationship with on-screen information?**

Minimal but present at the edges, information-dense only in the workbench. HearthLight is
a fixed-lane defence played on one board: the player's attention belongs on the two roads
and the gate, not on the chrome. Status the player must act on — windows, gold, wave,
prep clock, speed, pause — is permanently visible in a single top rail. Everything that
requires a decision — which tower, which upgrade, which target mode, what is coming next —
lives in the right-hand workbench and only expands when the player asks for it. Story is
delivered as a non-blocking banner, never a modal.

**Visibility principle**: SHOW status; CONTEXTUALISE detail. When in doubt, keep the
centre board clear.

**The Rule of Necessity for this game**: A HUD element earns its place when it changes a
decision the player can make in the next 20 seconds — spend gold, place a tower, change
targeting, call the wave, pause, or read the village's remaining life. Flavour belongs in
toasts and keeper lines, not in permanent chrome.

The tone is candlelit folk horror with a warm centre: indigo night, snow, iron, amber and
lantern gold. The HUD is a lit windowsill, not a cockpit.

---

## 2. Information Architecture

### 2.1 Full Information Inventory

| Information | Source | Displayed where |
|---|---|---|
| Gold | run economy (`GameState.gold`) | Top bar: `Gold {gold}` |
| Windows lit / 20 | run life total (`GameState.windows`) | Top bar: `Windows lit {lit} / 20` + 20 marks |
| Wave number / 20 | run clock (`GameState.wave`) | Top bar: `Wave {n} / 20` |
| Preparation clock | `play.gd _prep_clock` | Top bar: `Next wave in {seconds}s` |
| Wave state | `play.gd _phase` | Top bar: `Wave {n} in progress` |
| Story phase | waves 1, 10, 20 | Second line under the clock: `Dusk`, `Midnight`, `First light` |
| Game speed | `GameState.speed` | Top bar: `1×`, `2×`, `3×` toggle buttons |
| Pause state | `GameState.paused` | Top bar button `Pause` / `Resume`; pause dialog |
| Tower catalog | `TowerData` | Build cards: hotkey, name, cost, keeper role, silhouette |
| Affordability | gold vs card cost | Build card `Need {shortfall}g`; toast `Need {shortfall}g more gold.` |
| Armed tower | `play.gd _armed_id` | Build card `ARMED`; board placement preview |
| Wave start / early call | preparation phase | `Start wave`; `Call early +{bonus}g` |
| Next-wave preview | `WaveData` | Preview panel: tag, group counts, fly/boss glyphs, new-enemy callout |
| Selected tower stats | tower instance | Selected-tower panel: tier name, keeper, damage, DPS, range, air, kills, special, quote |
| Targeting mode | tower instance | `Target: First` etc.; target button cycles |
| Upgrade cost / final tier | tower tier data | `Upgrade to {tier} — {cost}g`; `Fully upgraded` |
| Sell refund | cumulative spend | `Sell — +{refund}g` |
| Build / upgrade / sell result | gameplay events | Toast |
| Leak result | gameplay events | Toast + window marks + village panes |
| Wave start / clear | gameplay events | Toast; story banner on waves 1/10/20 |
| Placement refusal | placement validation | Toast with a specific reason |
| Best run | save record | Menu only, not gameplay HUD |
| Settings state | save record | Settings panel |

### 2.2 Categorization

| Information type | Always show | Contextual | On demand | Hidden / diegetic | Reasoning |
|---|---|---|---|---|---|
| Gold | ✓ | | | | Every spend decision needs it |
| Windows lit | ✓ | | | | The life total and failure condition |
| Wave number | ✓ | | | | Run position and boss expectation |
| Prep clock / wave state | ✓ | | | | Tells the player how long they have |
| Speed | ✓ | | | | A run modifier the player sets |
| Pause | ✓ | | | | Safety and interruption |
| Build cards | ✓ (rail) | | | | The primary verb during preparation |
| Start / Call early | | ✓ (preparation only) | | | Disabled during a wave |
| Next-wave preview | | ✓ (build and wave) | | | Planning input; empty after wave 20 |
| Selected tower panel | | ✓ (selection only) | | | Detail only after the player selects |
| Target / Upgrade / Sell | | ✓ (selection only) | | | Directly bound to the selected tower |
| Story banner | | ✓ (three waves) | | | Non-blocking authored beat |
| Toast | | ✓ (event) | | | Transient feedback, never blocks play |
| Pause menu / Settings | | | ✓ | | Explicit player request |
| Ending copy | | | | ✓ (separate overlay) | The run is over; HUD is hidden |

---

## 3. Layout Zones

### 3.1 Zone Diagram — 1280×720

```
 0                                                                        1280
 ┌────────────────────────────────────────────────────────────────────────────┐ 0
 │ 8px  ┌─ TOP BAR  x 8..952, y 8..72  (944×64) ─────────────────────────┐    │
 │      │ Gold 220  ▦ windows  Wave 1/20  Next wave in 20s  1× 2× 3× Pause │    │
 │ 80px └────────────────────────────────────────────────────────────────────┘  │
 │ ┌─ BOARD  960×640  (x 0..960, y 80..720) ────────────────┐ ┌─ RAIL 312×704 ┐ │
 │ │                                                        │ │ x 960..1272   │ │
 │ │   north road ──┐                                       │ │ y 8..712      │ │
 │ │                └──────► gate ──► village               │ │ Build          │ │
 │ │   south road ──┘                                       │ │ [1] Lantern..  │ │
 │ │                                                        │ │ [2] Cider ..   │ │
 │ │              (keep the centre clear)                   │ │ [3] Frost ..   │ │
 │ │                                                        │ │ [4] Silver ..  │ │
 │ │                                                        │ │ Start / Call   │ │
 │ │                                                        │ │ Next: Hounds   │ │
 │ │                                                        │ │ Selected tower │ │
 │ └────────────────────────────────────────────────────────┘ └────────────────┘ │
 │ ┌ TOAST x 16..600, y 624..704 ┐        ┌ STORY BANNER x 320..960, y 84..148 ┐  │
 └────────────────────────────────────────────────────────────────────────────┘ 720
```

The board is the visual field. The top bar sits above it in the 80 px header band; the
rail sits to its right at full height. Neither overlays the playable 30×20 grid at the
base resolution.

### 3.2 Zone Specification

| Zone | Rect at 1280×720 | Contents | Mouse filter | Focusable children |
|---|---|---|---|---|
| Top bar | x 8..952, y 8..72 (944×64) | Gold, window marks, windows text, wave, prep/wave state, speed, pause | STOP | Speed ×3, Pause |
| Board | x 0..960, y 80..720 (960×640) | 30×20 grid at 32 px; roads; village; towers; enemies; placement cursor; range ring | PASS to scene | None (world input) |
| Workbench rail | x 960..1272, y 8..712 (312×704) | Build title, four cards, start/call, preview, selected tower | STOP | Cards ×4, Start, Call, Target, Upgrade, Sell |
| Toast | x 16..600, y 624..704 (584×80 max) | One transient message | IGNORE | None |
| Story banner | x 320..960, y 84..148 (640×64) | One authored story line | IGNORE | None |
| Pause overlay | Full 1280×720 dim (`ink` at 0.78) | `Paused` panel 420×320, centred | STOP | Resume, Settings, Menu |
| Settings overlay | Full 1280×720 dim (`ink` at 0.84) | Settings panel 480×430, centred | STOP | Volume, Mute, Reduced motion, Colourblind, Back |
| Ending overlay | Full 1280×720 dim (`ink` at 0.86) | Victory/Defeat panel 660×410, centred | STOP | Restart, Menu |

The HUD root itself uses `MOUSE_FILTER_IGNORE`; only the top bar, rail, modal layers and
real controls take pointer input. Board clicks pass through the HUD to the scene.

### 3.3 Compact and Other-Size Behaviour

**Current implementation**: `godot/project.godot` sets a 1280×720 viewport, stretch mode
`canvas_items`, aspect `keep`. The layout is therefore scaled and letterboxed, not
reflowed. At 16:9 it fills the window; at 4:3 it adds bars; below 1280×720 the whole UI
scales down, including its logical 44 px targets.

| Window | Scale | Result | 44 px target becomes |
|---|---:|---|---:|
| 1280×720 | 1.00 | Exact base layout | 44 px |
| 1920×1080 | 1.50 | Letterbox-free | 66 px |
| 2560×1440 | 2.00 | Letterbox-free | 88 px |
| 1024×768 (4:3) | 0.80 | 96 px bars top/bottom | 35.2 px |
| 800×600 (4:3) | 0.625 | 75 px bars top/bottom | 27.5 px |

**Compact contract (documented target, not yet implemented)**: at viewport width ≤ 700 px
(reference 375×667), the intended layout from `docs/UI.md` and GDD §11 is:

- Top bar anchored to the viewport in two rows: gold / wave / speed / pause, then the
  window marks. Safe-area insets apply.
- The rail becomes a bottom sheet at 40 vh with `Build`, `Tower`, `Wave` tabs and a
  `Hide` control.
- Build cards reflow to a 2×2 grid; all four fit without a vertical scroll at 375×667.
- Every button, tab, slider and card is at least 44 px tall.

This contract is not present in the Godot HUD. `hud.gd` builds one fixed right rail and
never switches layout. Treat compact acceptance criteria below as failing until a
responsive branch exists.

---

## 4. HUD Element Specifications

### 4.1 Element Overview

| Element | Category | Visible copy | Visual form | Update | Interactive |
|---|---|---|---|---|---|
| Gold | Must show | `Gold {gold}` | 15 px text, min width 75 | Poll, 0.08 s | No (tooltip `Gold: {gold}`) |
| Window marks | Must show | Tooltip `Windows lit: {lit} of 20` | 20 marks, 2 rows × 10; lit gold fill + centre dot; dark pane + diagonal cross | Event/poll | No (tooltip) |
| Windows label | Must show | `Windows lit {lit} / 20` | 14 px text, min width 122 | Poll | No (tooltip `Windows lit: {lit} of 20`) |
| Wave | Must show | `Wave {n} / 20` | 14 px text, min width 90 | Poll | No (tooltip `Wave {n} of 20`) |
| Prep / wave state | Must show | `Next wave in {seconds}s` or `Wave {n} in progress`; optional second line `Dusk` / `Midnight` / `First light` | 13 px text, min width 145 | Poll | No (tooltip repeats text) |
| Speed | Must show | `1×` `2×` `3×` | Three 44×44 toggle buttons | Poll pressed state | Yes |
| Pause | Must show | `Pause` / `Resume` | 68×44 button | Poll | Yes |
| Build rail | Must show | `Build` title | 19 px gold title + scroll column | Static + wallet poll | Cards (see `build.md`) |
| Wave controls | Contextual | `Start wave`; `Call early +{bonus}g` | 120×44 and 125×44 buttons | Prep only | Yes (see `waves.md`) |
| Preview | Contextual | `Next: {tag}` + group lines + `◆ Boss this wave` + `New this wave: {enemy}` | 270×112 panel, 12 px wrapped text | Wave change | No |
| Selected tower | Contextual | `Select a tower to inspect it.` until selected | 270×202 panel | Selection | Yes (see `tower-panel.md`) |
| Toast | Contextual | Event message | Bottom-left panel, 14 px, min height 40 | Event, 2.8 s | No |
| Story banner | Contextual | One authored line | Top-centre panel, 16 px, 640×64 | Wave 1/10/20, 5.0 s | No |
| Pause dialog | On demand | `Paused`, `The night holds its breath.`, `Resume`, `Settings`, `Menu` | 420×320 panel | Pause | Yes |
| Settings | On demand | See `settings.md` | 480×430 panel | Open/close | Yes |

### 4.2 Element Detail

**Gold.** `Gold {gold}` with a coin role implied by the amber text; the tooltip is
`Gold: {gold}`. The label must not clip at four digits. At 1280×720 it is 15 px; at
1080p it scales to 22.5 px.

**Window marks.** Twenty marks are always present, ten per row. A lit window is a gold
pane with a dark centre dot; a lost window is a dark pane with a diagonal cross. The
count and the marks must agree. The 20 marks are the canonical life readout; the village
on the board duplicates them diegetically. No colour-only reading is permitted: the dot
and cross survive a greyscale or colourblind view.

**Wave clock.** During preparation the label reads `Next wave in {seconds}s`; during a
wave it reads `Wave {n} in progress`. On waves 1, 10 and 20 a second line adds `Dusk`,
`Midnight` or `First light`. The prep clock counts down from 20 game-seconds; 2× and 3×
shorten wall-clock time, not the game-time budget.

**Speed.** Three toggle buttons (`1×`, `2×`, `3×`) show the current speed as pressed.
Each has tooltip `Set game speed to {n}× ({key})` where `{key}` is `Q`, `W`, or `E`
(`godot/scenes/hud.gd:99-100`). Pressing a speed never changes damage, fire rate,
spawn spacing or the prep clock's game-time length.

**Pause.** The top-bar button reads `Pause` while running and `Resume` while paused; its
tooltip is `Pause or resume the night (P)`. Activating it hides the main HUD and opens
the pause dialog. Escape and P also toggle pause when no modal is open and no tower is
armed.

**Toasts.** A single bottom-left panel. New text replaces the old text and restarts the
2.8 s timer. Toasts never move focus and never block the board. They carry build,
upgrade, sell, leak, wave-start, wave-clear, early-call, refusal and selection-prompt
messages (exact strings in `build.md`, `tower-panel.md`, `waves.md`).

**Story banner.** A single top-centre panel, shown once at the start of waves 1, 10 and
20 for 5.0 s. It auto-dismisses after 5.0 s (`godot/scenes/hud.gd:249-254`); a left
click anywhere dismisses it early (`godot/scenes/play.gd:199-201`), as does
`Space` during a wave when no Button, CheckButton or HSlider owns focus
(`:244-252`). `Enter` places an armed tower or activates the focused control and does
not dismiss the banner (`:319-325`). It does not block input and does not change focus.
The three lines are normative and appear in `waves.md`.

**Pause dialog.** The main HUD is hidden, not merely dimmed. The dialog contains
`Paused` (36 px gold), `The night holds its breath.` (15 px muted), and three 360×48
buttons: `Resume`, `Settings`, `Menu`. `Resume` receives focus on open. Closing returns
focus to the top-bar Pause button.

**Settings handoff.** Opening Settings from pause hides the pause content and shows the
settings panel. Closing Settings restores the pause content and focuses the pause
`Settings` button. Opening Settings from the menu hides the menu content and restores
focus to the menu `Settings` button. See `settings.md`.

**Ending handoff.** On victory or defeat the HUD is hidden completely; the ending
overlay owns the screen. The HUD must not remain focusable behind it. See `endings.md`.

### 4.3 Control Inventory

| Control | Copy | Size | Action |
|---|---|---|---|
| Speed 1× / 2× / 3× | `1×`, `2×`, `3×` | 44×44 each | Set clock multiplier |
| Pause | `Pause` / `Resume` | 68×44 | Open/close pause |
| Build card ×4 | `{hotkey} {name} — {cost}g` | 270×54 | Arm/disarm a tower |
| Start wave | `Start wave` | 120×44 | Start immediately, no bonus |
| Call early | `Call early +{bonus}g` | 125×44 | Start and grant bonus |
| Target | `Target: {mode}` | 230×44 | Cycle target mode |
| Upgrade | `Upgrade to {tier} — {cost}g` / `Fully upgraded` | 230×44 | Buy next tier |
| Sell | `Sell — +{refund}g` | 230×44 | Remove and refund |
| Pause: Resume | `Resume` | 360×48 | Close pause |
| Pause: Settings | `Settings` | 360×48 | Open settings |
| Pause: Menu | `Menu` | 360×48 | Return to menu |
| Settings: volume | `Master volume` slider | 400×44 | Set master volume |
| Settings: Mute | `Mute: On/Off` | 400×44 | Toggle master mute |
| Settings: Reduced motion | `Reduced motion: On/Off` | 400×44 | Toggle motion reduction |
| Settings: Colourblind | `Colourblind patterns: On/Off` | 400×44 | Toggle card patterns |
| Settings: Back | `Back` | 400×44 | Close settings |
| Ending: Restart | `Restart` | 190×52 | Start a new run |
| Ending: Menu | `Menu` | 190×52 | Return to menu |

---

## 5. HUD States by Gameplay Context

| State | Trigger | What changes |
|---|---|---|
| Menu | Cold launch / Menu | HUD absent; menu owns the screen |
| Preparation | Wave start / wave clear | Clock counts down; `Start wave` and `Call early +{bonus}g` enabled; preview shows the upcoming wave |
| Wave | Clock reaches 0 / player starts | Clock reads `Wave {n} in progress`; start/call disabled; preview shows the following wave |
| Story wave | Wave 1, 10, 20 start | Banner appears for 5 s; a board click or `Space` during the wave dismisses it early; phase word appears under the clock |
| Paused | Pause button / Esc / P | Main HUD hidden; pause dialog shown; Resume focused |
| Settings | Settings from pause or menu | Pause/menu content hidden; settings panel shown; volume focused |
| Ending | Wave 20 cleared with ≥1 window, or 0 windows | HUD hidden; Victory/Defeat overlay shown; Restart focused |
| No towers placed | Run start / all sold | Selected panel reads `Select a tower to inspect it.`; `[`/`]` toast `No towers placed yet.` |
| Low windows | Any loss | Window marks and count update; no additional pulse or colour-only warning |
| Unaffordable card | Gold below cost | Card displays `Need {shortfall}g`; activation refuses with a toast; card remains focusable |
| Compact | Viewport ≤ 700 px | Target contract: bottom sheet with Build/Tower/Wave tabs; **not implemented** |

No separate "combat HUD" density change exists: the rail stays present during waves so
the player can build, upgrade, sell and retarget. The board remains the only centre-screen
surface.

---

## 6. Information Hierarchy

| Tier | Elements | Reason | If hidden, what carries it |
|---|---|---|---|
| MUST KEEP | Windows, gold, wave, prep/wave state, pause | Run survival, spend capacity, position, time pressure, safety | Nothing; these are the run |
| SHOULD KEEP | Speed, build cards, start/call, preview | Core planning and pacing verbs | Keyboard shortcuts 1–4, Space and F; preview detail is lost if hidden |
| CAN HIDE | Selected-tower stats, target/upgrade/sell, story banner, toast | Only relevant on selection or event | Keeper voice/toast; board selection ring; player can reselect |
| ALWAYS HIDE | Internal formulas, entity IDs, save internals, browser-only ARIA state | Not player-facing | Not applicable |

---

## 7. Visual Budget

- Permanent HUD footprint at 1280×720: top bar 944×64 (≈6.6% of screen area) and rail
  312×704 (≈23.8%), for a combined ≈30.4%. The playable board is 960×640 (≈66.7%). The
  board centre receives no permanent HUD.
- Maximum simultaneous transient elements: one toast and one story banner. Pause,
  Settings and endings are full-screen modal states, not simultaneous overlays.
- If a state would exceed the budget, drop in this order: preview group detail → selected
  tower flavour/quote → build-card role line. Never drop windows, gold, wave, prep/wave
  state or pause.
- Placement preview, range ring and selected-tower rings are world-space, transient and
  excluded from the HUD budget.

---

## 8. Feedback and Notification Systems

| Notification | Trigger | Position | Duration | Max simultaneous | Priority | Queue behaviour |
|---|---|---|---|---:|---|---|
| Refusal / affordability | Invalid placement, unaffordable arm/upgrade/sell, no selection | Bottom-left toast | 2.8 s | 1 | Highest | Should pre-empt lower-priority toast; current code replaces unconditionally |
| Leak / window loss | Enemy reaches gate | Bottom-left toast + marks | 2.8 s | 1 | Highest | Should pre-empt build/sell feedback; current code replaces unconditionally |
| Build / upgrade / sell | Successful economy action | Bottom-left toast | 2.8 s | 1 | Medium | Latest wins among medium messages |
| Wave start / clear / early call | Phase transition | Bottom-left toast | 2.8 s | 1 | Medium | Latest wins |
| Selection prompts | U/S/T with no selected tower | Bottom-left toast | 2.8 s | 1 | Low | Latest wins |
| Story beat | Wave 1/10/20 start | Top-centre banner | 5.0 s (early dismissal available) | 1 | High (authored) | Separate surface from toast; a new banner replaces the old; board click or `Space` during a wave dismisses it |
| Window loss | Leak | Window marks + village pane | Immediate, persistent | — | Critical | Never queued; state is permanent for the run |

**Implementation note**: `hud.gd show_toast()` is single-slot and overwrites the current
message. The priority column above is the required contract, not the current behaviour.
A leak message can currently be replaced by a later build message within 2.8 s. This is
an accepted risk only if the window marks themselves remain the authoritative cue.

---

## 9. Platform Adaptation

| Platform / size | Adaptation |
|---|---|
| macOS desktop 1280×720 | Canonical layout above; 44×44 logical targets; keyboard primary |
| 1920×1080 / 2560×1440 | Uniform 1.5× / 2.0× scale; no reflow; targets 66 / 88 px |
| 4:3 window (1024×768, 800×600) | `aspect="keep"` letterboxes; no clipping, but logical 44 px targets become 35.2 / 27.5 px |
| ≤700 px wide | Compact contract: two-row top bar, 40 vh bottom sheet, Build/Tower/Wave tabs, 2×2 cards, 44 px targets; **not implemented** |
| Safe area | No mobile target; macOS window chrome is outside the viewport |
| Pointer vs keyboard | Both supported during play; keyboard path is complete; mouse-only path is allowed but not required |
| Gamepad / touch | Not configured in `project.yaml`; no gamepad glyphs or touch controls |

---

## 10. Accessibility

Cross-reference: `design/accessibility-requirements.md`. This section records the
HUD-specific consequences.

### 10.1 Contrast

Every documented text pair is at least 4.5:1 (measured from the same tokens the theme
uses; full table in `design/accessibility-requirements.md`):

| Pair | Ratio |
|---|---:|
| Snow `#e8f0ff` on panel `#1a2238` | 13.79:1 |
| Snow on card `#202a42` | 12.46:1 |
| Hearth amber `#f2a33c` on panel | 7.58:1 |
| Lantern gold `#ffd166` on panel | 10.95:1 |
| Danger text `#ffb3bd` on panel | 9.35:1 |
| Ink `#070a12` on amber | 9.50:1 |

`bloodEmber` `#d1495b` is a border/icon accent only (3.62:1 on panel); it is never body
text. Danger text uses `#ffb3bd`.

### 10.2 Focus

The theme draws a 2 px lantern-gold focus border with an 8 px radius on Buttons and
CheckButtons; focused button text turns gold. At 1280×720 the focus ring is visible on
the dark panel. The amber primary `New Run` button overrides this with a 3 px ink ring
(`godot/scenes/menu.gd:97-98`) and ink focus text (`:93`); the base gold ring remains
the default on dark surfaces.

### 10.3 Keyboard Path

| Key | Action |
|---|---|
| `1`–`4` | Arm/disarm Lantern Post, Cider Barrel, Frost Bell, Silver Spear |
| Arrow keys | Move the placement cursor while a tower is armed |
| `Enter` | Place the armed tower on a valid cursor cell (when no button owns focus); does not dismiss the story banner |
| `[` / `]` | Select previous/next placed tower in reading order, wrapping |
| `U` | Upgrade the selected tower |
| `S` | Sell the selected tower |
| `T` | Cycle target mode: First → Last → Closest → Strongest → Weakest |
| `F` | Cycle speed: 1× → 2× → 3× → 1× |
| `Space` | Call early during preparation when no button/check/slider owns focus; during a wave, dismiss a visible story banner; otherwise activate the focused control |
| `Esc` | Cancel placement; otherwise close the top dialog; otherwise toggle pause |
| `P` | Toggle pause when no dialog is open |
| `Tab` / `Shift+Tab` | Move focus through the HUD and dialogs |

Key auto-repeat is ignored. Shortcuts do not fire while a modal owns input. Arrow keys
drive the board cursor when a tower is armed; Tab is the explicit way into the HUD focus
ring. The HUD intentionally does not grab focus on open, so the board cursor is never
stolen from a keyboard player mid-placement.

### 10.4 Focus Order

Desktop tree order, with hidden controls skipped:

1. `1×` speed
2. `2×` speed
3. `3×` speed
4. `Pause` / `Resume`
5. Lantern Post card
6. Cider Barrel card
7. Frost Bell card
8. Silver Spear card
9. `Start wave`
10. `Call early +{bonus}g`
11. `Target: {mode}` (when a tower is selected)
12. `Upgrade …` (when a tower is selected)
13. `Sell — +{refund}g` (when a tower is selected)
14. Pause dialog `Resume`
15. Pause dialog `Settings`
16. Pause dialog `Menu`
17. Settings volume, Mute, Reduced motion, Colourblind patterns, Back

Activating a build card deliberately releases focus to the board cursor, because the
next action is arrow movement and Enter placement. Pause focuses `Resume`; closing pause
returns focus to `Pause`. Settings focuses volume; closing returns to the `Settings`
button that opened it. Endings focus `Restart`.

### 10.5 Colour and Non-Colour Cues

- Windows: lit = gold fill + centre dot; dark = dark pane + diagonal cross.
- Flying enemies: wing glyph `ᛉ` in the preview; the boss: diamond `◆`, not a red-only cue.
- Tower families: distinct silhouettes and, in colourblind mode, a family letter
  (`L`, `C`, `F`, `S`) plus a hatch pattern on each card.
- Speed: pressed state plus `1×`/`2×`/`3×` text.
- Targeting: always written as a word (`Target: First`).
- Selected tower: board range ring + selection ring, and the panel text.

### 10.6 Reduced Motion

The settings toggle removes projectile trails, impact sparks/expansion and flying-enemy
bob. It does not remove state changes: impacts still draw a static ring, enemies still
move along the lane, and the HUD still updates. No screen shake is implemented.

### 10.7 Text Size and Screen Reader

HUD labels are 12–16 px at 720p. At 1080p they scale to 18–24 px, which meets the
18 px PC baseline; at 720p several labels are below it. There is no text-size setting.
Godot's AccessKit menu support is not wired in this build; there is no screen-reader
output for the HUD. Both are recorded as known limitations in
`design/accessibility-requirements.md`.

---

## 11. Tuning Knobs

| Knob | Range | Default | Where | Persisted |
|---|---|---|---|---|
| Master volume | 0.0–1.0 (UI maps to 0–100%) | 1.0 | Settings | Yes |
| Mute | On / Off | Off | Settings | Yes |
| Reduced motion | On / Off | Off | Settings | Yes |
| Colourblind patterns | On / Off | Off | Settings | Yes |
| Game speed | 1× / 2× / 3× | 1× | HUD top bar, F | No (run-scoped) |

No HUD scale, opacity, per-element visibility, text-size or remapping controls exist in
v0.1.0.

---

## 12. Acceptance Criteria

- [ ] At 1280×720 the top bar occupies x 8..952, y 8..72 and the rail x 960..1272,
      y 8..712; neither overlaps the 960×640 board.
- [ ] Gold, windows, wave and clock copy match the strings in §4.1 exactly, including
      `Windows lit {lit} / 20` and `Next wave in {seconds}s`.
- [ ] Twenty window marks render; a lit mark has a centre dot and a lost mark has a
      diagonal cross, readable in greyscale, and the marks do not overlap the
      `Windows lit {lit} / 20` label at 1280×720.
- [ ] `Start wave` and `Call early +{bonus}g` are enabled only during preparation; the
      bonus label updates from the remaining prep clock and is clamped to 60.
- [ ] The story banner appears only at waves 1, 10 and 20, lasts at most 5 s, and never
      takes focus or blocks the board; a left click or `Space` during a wave dismisses
      it early.
- [ ] A toast appears bottom-left for 2.8 s, does not move focus, and shows a refusal
      or leak message without being clipped at 1280×720.
- [ ] Pause hides the main HUD, focuses `Resume`, and closing pause restores focus to the
      top-bar `Pause` button.
- [ ] Opening Settings from pause hides the pause content, focuses the volume slider,
      and `Back`/Escape returns to the pause `Settings` button.
- [ ] A keyboard-only player can arm, place, select, upgrade, sell, retarget, change
      speed, pause and complete the ending flow with a visible focus indicator.
- [ ] All documented HUD text pairs are at least 4.5:1; every pointer target is at least
      44×44 logical px at 1280×720.
- [ ] 1920×1080 and 2560×1440 render without letterbox bars or clipping; a 4:3 window
      letterboxes without clipping (physical target-size caveat recorded).
- [ ] Compact acceptance (blocked until implemented): at ≤700 px the top bar is two rows,
      the rail becomes a 40 vh bottom sheet with Build/Tower/Wave tabs and Hide, cards
      are 2×2, and every target is at least 44 px tall.

---

## 13. Open Questions and Gaps

| # | Gap | Impact | Owner |
|---:|---|---|---|
| 1 | Compact layout is specified but not implemented; `aspect="keep"` scales/letterboxes instead | Narrow windows fail the compact acceptance and 44 px physical targets | UI programmer |
| 2 | Settings exposes Master volume only; `docs/DESIGN-CONCEPT` §11 lists Master/SFX/Music | Players cannot balance buses independently | UI programmer / audio |
| 3 | HUD labels are 12–16 px at 720p, below the 18 px PC baseline | Low-vision readability at the base resolution | UX / UI programmer |
| 4 | No screen-reader/AccessKit path for the HUD | Blind/low-vision players cannot read status non-visually | Producer / UI programmer |
| 5 | HUD does not grab focus on open; Tab is required | A gamepad-style user would start with no selection; acceptable for keyboard-first v0.1.0 but should be explicit | UX |
| 6 | Toast has no priority queue; latest message overwrites a leak/refusal | Critical feedback can be missed within 2.8 s | UI programmer |
| 7 | Resolved: `New Run` uses a 3 px ink focus ring (`menu.gd:97-98`) and ink focus text (`:93`); the base gold ring remains on dark surfaces | No remaining low-contrast focus indicator on the main CTA | UI programmer |
| 8 | Resolved: `Space` during a wave dismisses a visible story banner when no control owns focus (`play.gd:244-252`); `Enter` places/activates (`:319-325`); pause is `P` / `Esc` (`:223-238`) | Keyboard contract matches code; no mid-wave pause ambiguity | UX / gameplay |
| 9 | Browser build used `aria-disabled` on unaffordable cards; Godot cards stay focusable and explain the shortfall | Intentional difference; screen-reader semantics absent | UX |
| 10 | All copy is hard-coded English; no `tr()` tables | Localization expansion will break fixed widths | UI programmer |
| 11 | HUD state is polled every 0.08 s rather than event-driven | Minor; may cause stale one-frame displays under pause transitions | UI programmer |
| 12 | No HUD scale, opacity, text-size or remapping controls | Excluded from v0.1.0 scope; recorded as limitations | Producer |
| 13 | `WindowMarks._ready()` sets `custom_minimum_size` to 163×44 (`window_marks.gd:16-18`); the drawn 10×2 grid is 163 px wide in the 944 px top bar | No overlap with the windows label is supported by the code; visual confirmation still pending | UI programmer |
| 14 | `docs/UI.md` gave the story banner a Dismiss button; the Godot banner is `MOUSE_FILTER_IGNORE`, auto-dismisses after 5 s, and can be dismissed early by a board click or `Space` during a wave | A player cannot re-read a story line on demand; intentionally non-blocking | UX / UI programmer |
