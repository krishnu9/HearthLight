# UX Spec: Build Bar

> **Status**: APPROVED (2026-12-05; see `ux-review-2026-12-05.md`)
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Journey Phase(s)**: Preparation and wave (the player builds between and during waves)
> **Screen / Flow Name**: `BuildBar` / build cards inside the HUD rail
> **Platform Target**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base, 16:9
> **Related GDDs**: `docs/GDD.md` §4 Towers, §6 Economy, §8 Pacing, §11 UX; `godot/DESIGN-CONCEPT.md` §4 Towers, §7 Economy, §11 Build and wave controls; `production/godot-v0.1.0-scope.md` §5.1, §5.6, AC-04, AC-09, AC-12, AC-13
> **Related UX Specs**: `hud.md`, `tower-panel.md`, `waves.md`
> **Accessibility Tier**: Standard (scoped)
> **Source of Truth**: `godot/ui/build_card.gd`, `godot/scenes/hud.gd`, `godot/scenes/play.gd`
> **Template**: UX Spec

---

## 1. Purpose & Player Need

The build bar is the player's tower catalogue and the first half of the core verb: choose
a tower, then place it on an open cell. It must answer four questions at a glance —
**what can I build, what does it cost, who is it, and can I afford it now?** — without
covering the board.

**The player goal**: arm a specific tower and place it on a valid cell before the next
wave becomes unmanageable.

**The game goal**: make the four keeper families legible as distinct answers (generalist,
ground splash, slow, armour-piercing chain) so spend decisions are intentional rather
than a single "best" card.

What goes wrong without it: the player cannot spend gold, cannot answer a lane's threat,
and the run collapses into watching leaks.

---

## 2. Player Context on Arrival

| Question | Answer |
|---|---|
| What was the player just doing? | Reading the board, the next-wave preview, or a leak toast |
| What is their emotional state? | Focused, mildly time-pressured during preparation; reactive during a wave |
| What cognitive load are they carrying? | Gold, upcoming enemy mix, lane coverage, window count |
| What information do they already have? | Gold, wave, preview, current towers and ranges |
| What are they most likely trying to do? | Add coverage, counter a specific enemy, or upgrade instead of building |
| What are they likely afraid of? | Wasting gold on the wrong family; not being able to afford an answer later |

**Emotional design target**: the calm of a craftsperson choosing the right tool, not the
anxiety of a shop screen.

---

## 3. Navigation Position

The build bar is not a separate screen. It is the top of the persistent right-hand
workbench rail:

```
In-run HUD
  └── Workbench rail
        ├── Build (this spec)
        ├── Wave controls + preview (waves.md)
        └── Selected tower (tower-panel.md)
```

On compact (target contract, not implemented) it becomes the `Build` tab of a bottom
sheet, alongside `Tower` and `Wave`.

**Modal behavior**: non-modal. The board remains live; the player can arm, disarm,
place, pause, or start a wave without dismissing the bar.

---

## 4. Entry & Exit Points

| Entry | Trigger | Context carried in |
|---|---|---|
| HUD load | Run starts / returns from pause | Current gold, armed state (none), tower catalog |
| Keyboard | `1`–`4` arms directly from the board | Tower id by hotkey |
| Focus | `Tab` reaches a card and `Enter`/`Space` activates it | Card focus |
| Pointer | Click a card | Card hit target |

| Exit | Trigger | Result |
|---|---|---|
| Arm | Card activation or hotkey | `play.gd` sets `_armed_id`; board placement cursor active; focus released to board |
| Disarm | Same hotkey again / `Esc` | `_armed_id` clears; toast is not shown |
| Place | `Enter` on a valid cursor cell or click a valid cell | Gold spent; tower built and selected; `_armed_id` clears |
| Refuse | Invalid cell or unaffordable cost | Toast with reason; armed state unchanged for invalid cell; unaffordable arm leaves the previous state |
| Pause | `P` / `Esc` / Pause button | Main HUD hidden; build bar not interactive |

---

## 5. Layout Specification

### 5.1 ASCII Wireframe — 1280×720

```
RAIL x 960..1272, y 8..712 (312×704)
┌──────────────────────────────────────┐
│ Build                                │  19 px gold title
│ ┌──────────────────────────────────┐ │
│ │▌  1   Lantern Post — 60g          │ │  270×54, accent bar 8 px
│ │     Wren · Lamplighter            │ │  14 px, second line
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │▌  2   Cider Barrel — 75g          │ │
│ │     Osric · Innkeeper             │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │▌  3   Frost Bell — 70g            │ │
│ │     Maren · Bell-ringer           │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │▌  4   Silver Spear — 100g         │ │
│ │     Sir Aldous · Knight           │ │
│ └──────────────────────────────────┘ │
│ ┌ Start wave ┐ ┌ Call early +40g ┐    │  (waves.md)
│ ┌ Next: Hounds ──────────────────┐    │  (waves.md)
│ ┌ Select a tower to inspect it. ─┐    │  (tower-panel.md)
└──────────────────────────────────────┘
```

### 5.2 Layout Zones

| Zone | Desktop | Compact contract |
|---|---|---|
| Rail / sheet | x 960..1272, y 8..712 | 40 vh bottom sheet, `Build` tab |
| Build title | `Build`, 19 px gold, at the top of the rail | `Build` tab label |
| Card list | Four cards, 270×54, 5 px separation | 2×2 grid; all four fit at 375×667 without vertical scroll |
| Card | 270×54 min; 8 px left accent; silhouette at (34,31); 14 px text; two lines | Same anatomy, cell width ≈ half the sheet |
| Card spacing | 5 px vertical | 5 px gap |
| Rail scroll | Auto vertical scroll if content exceeds 704 px | Sheet itself scrolls only if needed; core four cards do not |

The rail also contains the wave controls, preview and selected-tower panel. In Godot the
build list **stays visible** when a tower is selected; it is not replaced by the tower
panel. The whole column fits at 1280×720 without a scroll in the default state; a long
selected-tower text block can force a scroll.

### 5.3 Component Inventory

| Component | Type | Content | Interactive | Pattern |
|---|---|---|---|---|
| Build title | Heading | `Build` | No | Section heading |
| Tower card ×4 | Button + custom draw | Hotkey, name, cost, keeper role, silhouette, accent, shortfall, armed badge | Yes | Selectable card / arm-and-place |
| Card silhouette | Custom draw | Family shape: lantern diamond, cider barrel, frost bell, silver spear | No | Shape cue |
| Colourblind family mark | Custom draw | `L` / `C` / `F` / `S` + hatch | No | Non-colour cue |
| Shortfall label | Custom draw | `Need {shortfall}g` | No | Affordability feedback |
| Armed badge | Custom draw | `ARMED` | No | Armed state |
| Card tooltip | Godot tooltip | `{name} — {cost}g. {role}` | Hover/focus | Tooltip |

### 5.4 Information Hierarchy

1. **Can I afford it?** — cost and `Need {shortfall}g` must be readable first.
2. **What is it?** — name and silhouette.
3. **Who is it?** — keeper role on the second line.
4. **How do I arm it?** — hotkey `1`–`4`.
5. **Is it armed?** — `ARMED` badge and gold ring.

---

## 6. States & Variants

| State | Trigger | What changes |
|---|---|---|
| Affordable | `gold >= cost` | Normal card; accent by family; no shortfall |
| Unaffordable | `gold < cost` | `Need {shortfall}g` in danger text; card remains focusable and clickable; activation refuses and explains |
| Armed | Card activated / hotkey | Gold 2 px outline, `ARMED` label, card `button_pressed`; board placement cursor appears |
| Disarmed | Same hotkey / `Esc` / placement | Outline and label clear; board cursor stops accepting placement |
| Wallet changed while armed | Kill bounty or other gold gain | Affordability and shortfall redraw; armed state persists |
| Tower selected | A placed tower is selected | Build list remains; selected-tower panel below updates |
| Paused | Pause | Whole main HUD hidden; no card is focusable |
| Empty catalog | Tower data returns no ids | No cards; rail shows only the section title and wave/selected panels. Not expected with v0.1.0 content |
| Compact | ≤700 px | 2×2 grid in a bottom sheet; **not implemented** |

There is no "locked" or "premium" state. All four towers are available from a new run.

---

## 7. Interaction Map

### 7.1 Keyboard Path

| Input | Action | Feedback | Outcome |
|---|---|---|---|
| `1` | Arm/disarm Lantern Post | Card outline + `ARMED`; toast `Lantern Post armed. Choose an open cell.` on arm | `_armed_id = "lantern"` or clear |
| `2` | Arm/disarm Cider Barrel | Same | `_armed_id = "cider"` or clear |
| `3` | Arm/disarm Frost Bell | Same | `_armed_id = "frost"` or clear |
| `4` | Arm/disarm Silver Spear | Same | `_armed_id = "spear"` or clear |
| `Tab` / `Shift+Tab` | Move focus to/from a card | Focus ring | Card focus |
| `Enter` / `Space` | Activate focused card | Arm feedback | Same as hotkey |
| Arrow keys | Move the board placement cursor while armed | Gold/valid or danger/invalid cell outline + range circle | Cursor moves |
| `Enter` | Place on the cursor cell when no button owns focus | Build toast + tower selected | Gold spent; tower built |
| `Esc` | Disarm | Outline clears | `_armed_id` clears |

Arming is refused when the card is unaffordable: the toast reads
`Need {shortfall}g more gold.` and no armed state is entered. Hotkeys ignore auto-repeat.
Shortcuts do not fire while a modal owns input.

### 7.2 Focus Order

`1×` → `2×` → `3×` → `Pause` → **Lantern Post** → **Cider Barrel** → **Frost Bell** →
**Silver Spear** → `Start wave` → `Call early +{bonus}g` → selected-tower controls.

Successfully arming a card releases focus to the board cursor. This is deliberate: the
next keyboard action is arrow movement and `Enter` placement. An unaffordable refusal
leaves focus on the card so the player can read the toast and choose another. To return
to the rail after arming, press `Tab`.

### 7.3 Pointer

Clicking a card arms/disarms it. Clicking an invalid cell while armed shows the refusal
toast and keeps the tower armed. Clicking a valid cell spends gold, builds, selects the
new tower and disarms. Clicking an empty board cell with no tower armed clears the tower
selection.

### 7.4 State-Specific Behaviour

- During a wave the cards remain active while unpaused; the player may build mid-wave.
- While paused the main HUD is hidden, so cards cannot be armed.
- Unaffordable cards are **not disabled**. They remain focusable and explain the
  shortfall, which is more useful than a dead control and avoids a hidden refusal.
- The `ARMED` state is conveyed by both an outline and text; it is not colour-only.

---

## 8. Data Requirements

| Data | Source | Read / Write | Notes |
|---|---|---|---|
| Tower id | `TowerData.ids()` | Read | Stable ids: `lantern`, `cider`, `frost`, `spear` |
| Name, cost, role, keeper line | `TowerData` | Read | Card copy and tooltip |
| Gold | `GameState.gold` via `HLApp.gold()` | Read | Drives affordability |
| Armed id | `play.gd _armed_id` | Read/write | Set by card/hotkey, cleared by placement/disarm |
| Placement validity | `play.gd _placement_reason()` | Read | Lane, village, blocked, occupied, out-of-bounds |
| Tower family colour | `build_card.gd _tower_color()` | Read | Gold / amber / cyan / snow |
| Colourblind setting | `SaveService.colorblind_patterns()` | Read | Family letter + hatch |

The build bar never owns gold. It reflects `GameState`; `play.gd` performs the spend.

---

## 9. Events Fired

| Player action | Event / call | Payload |
|---|---|---|
| Activate card | `tower_card_selected(tower_id)` | Tower id |
| Arm via hotkey | `_arm_tower(id)` | Tower id |
| Place tower | `HLApp.spend(cost)`, `tower.configure(id, cell)` | Cost, cell |
| Refuse placement | `hud.show_toast(reason)` | Exact reason string |
| Disarm | `_disarm()` | None |

No analytics or telemetry events exist in v0.1.0. All effects are local run state.

---

## 10. Transitions & Animations

- Arming/disarming is immediate: the outline and `ARMED` text appear in the same frame.
- The board placement preview is redrawn on cursor move; a valid cell uses a gold corner
  mark, an invalid cell uses a diagonal cross.
- There is no card slide, bounce or pulse. Reduced motion therefore changes nothing in
  this surface; the setting's relevant effects are on projectiles, impacts and flying
  enemy bob.

---

## 11. Input Method Completeness Checklist

| Item | Keyboard | Mouse |
|---|---|---|
| All cards reachable | Yes: `1`–`4` or Tab | Yes: click |
| Logical order | Yes: speed → pause → cards → wave → tower | Visual top-to-bottom |
| Visible focus | Yes: gold 2 px ring + gold text | Hover style; not a focus substitute |
| Activation | Enter/Space | Click |
| Cancel | Esc disarms | Click same card disarms |
| Hit target | Card is 270×54 logical | Card is 270×54 logical |
| No hidden shortcut | `1`–`4` advertised on each card | — |
| Modal isolation | Paused HUD hidden | Paused HUD hidden |
| Controller disconnect | N/A: no gamepad target | N/A |

---

## 12. Accessibility

- **Contrast**: card text Snow `#e8f0ff` on card `#202a42` is 12.46:1; the second-line
  role uses Snow shade `#c6d6f2` on card at 9.72:1; `Need {shortfall}g` uses Danger
  `#ffb3bd` at 8.45:1. Family accents are decorative; the name and role carry meaning.
- **Targets**: each card is 270×54 at 1280×720, above the 44×44 pointer minimum.
- **Focus**: gold ring and gold text; see the primary-CTA caveat in `hud.md` §10.2.
- **Non-colour cues**: family letter and hatch in colourblind mode; silhouettes always
  present; cost is text, not colour.
- **Affordability**: unaffordable cards stay focusable and announce the shortfall via a
  toast; they are not silent dead controls.
- **Armed state**: outline + `ARMED` text, not colour alone.
- **Motion**: no card animation; reduced motion is irrelevant here.
- **Screen reader**: no AccessKit path; card text is drawn partly in `_draw()`, so an
  accessible name would need to be authored before screen-reader support.

---

## 13. Localization Considerations

- Longest line: `Silver Spear — 100g` plus the role line `Sir Aldous · Knight`. A 40%
  German/French expansion will likely exceed 270 px at 14 px; the card uses ellipsis
  clipping, which can hide the role. Treat the role line as **HIGH PRIORITY** for
  localization review.
- `Need {shortfall}g` is short and stable, but the number can grow to four digits in a
  later economy; reserve width.
- Hotkeys `1`–`4` are positional; do not translate them.
- All copy is hard-coded English in `build_card.gd`; no `tr()` tables exist yet.

---

## 14. Acceptance Criteria

- [ ] At 1280×720 the rail shows four cards, each 270×54, with the exact copy
      `Lantern Post — 60g` / `Wren · Lamplighter`, `Cider Barrel — 75g` /
      `Osric · Innkeeper`, `Frost Bell — 70g` / `Maren · Bell-ringer`,
      `Silver Spear — 100g` / `Sir Aldous · Knight`.
- [ ] Pressing `1`–`4` arms the matching card; pressing the same key again disarms it.
- [ ] An armed card shows both a gold outline and the word `ARMED`; disarming removes both.
- [ ] With insufficient gold the card shows `Need {shortfall}g`, does not arm, and shows
      `Need {shortfall}g more gold.` in the toast.
- [ ] Successfully arming a card with the keyboard releases focus to the board cursor;
      arrows move the cursor and `Enter` places the tower on a valid cell.
- [ ] Placing on a lane, village, blocked, occupied or out-of-bounds cell shows the exact
      refusal copy and does not spend gold.
- [ ] `Tab` reaches every card in the documented order with a visible focus indicator.
- [ ] Card text meets 4.5:1 and the card is at least 44 px tall at 1280×720.
- [ ] Gold changes from kills update affordability and shortfall without losing the armed
      state.
- [ ] Compact acceptance (blocked until implemented): at 375×667 the four cards form a
      2×2 grid in the Build tab, all visible without a vertical scroll, each at least
      44 px tall.

---

## 15. Open Questions and Gaps

| # | Question / gap | Impact | Owner |
|---:|---|---|---|
| 1 | Compact 2×2 grid is not implemented | Narrow layout acceptance fails | UI programmer |
| 2 | `BuildCard.setup()` sets 280×62 but `hud.gd` overrides to 270×54 | Inconsistent minimum sizes between component and host | UI programmer |
| 3 | Card role line can clip at 270 px with long localized copy | Keeper identity may be lost | UX / localization |
| 4 | Browser build marked unaffordable cards `aria-disabled`; Godot keeps them focusable | Intentional accessibility choice; screen-reader semantics still absent | UX |
| 5 | Building during a wave is allowed by code; confirm this is intended design, not only preparation | Economy pacing and difficulty | Game designer |
| 6 | No remapping or gamepad bindings for `1`–`4` | Keyboard-only scope | Producer |
