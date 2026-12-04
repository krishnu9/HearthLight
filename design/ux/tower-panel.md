# UX Spec: Selected Tower Panel

> **Status**: APPROVED (2026-12-05; see `ux-review-2026-12-05.md`)
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Journey Phase(s)**: Preparation and wave (inspection and spend decisions)
> **Screen / Flow Name**: `TowerPanel`
> **Platform Target**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base, 16:9
> **Related GDDs**: `docs/GDD.md` §4 Towers, §6 Economy, §7 Targeting, §11 UX; `godot/DESIGN-CONCEPT.md` §4 Towers, §6 Targeting, §7 Economy, §11 Selected tower panel; `production/godot-v0.1.0-scope.md` §5.1, §5.5, §5.6, AC-04–AC-06, AC-12, AC-13
> **Related UX Specs**: `hud.md`, `build.md`, `waves.md`
> **Accessibility Tier**: Standard (scoped)
> **Source of Truth**: `godot/scenes/play.gd _refresh_selected()`, `godot/scenes/tower.gd`, `godot/scenes/hud.gd`
> **Template**: UX Spec

---

## 1. Purpose & Player Need

The selected-tower panel is the inspection and maintenance surface for one placed tower.
It answers: **what did I build, what is it doing, what does the next tier buy, what will
I get back if I sell, and who is behind it?**

**The player goal**: decide whether to upgrade, sell, or change targeting for the tower
under inspection, without leaving the board.

**The game goal**: make tier value and targeting legible so the player can convert gold
into the right kind of coverage and recover spend when a placement is wrong.

Without this panel, towers become fire-and-forget and the economy loses its second half:
the player can build but cannot reason about upgrades or refunds.

---

## 2. Player Context on Arrival

| Question | Answer |
|---|---|
| What was the player just doing? | Placing a tower, clicking an existing tower, or cycling with `[` / `]` |
| What is their emotional state? | Evaluative; possibly correcting a mistake or preparing for the next wave |
| What cognitive load are they carrying? | Gold, wave preview, lane pressure, the tower's current contribution |
| What information do they already have? | The tower's position and visible range ring; gold; wave |
| What are they most likely trying to do? | Upgrade a carry tower, retarget for air/armour, or sell a misplaced tower |
| What are they likely afraid of? | Spending on the wrong tier or losing value on a sale |

**Emotional design target**: clarity and permission — the panel should make the next
spend feel obvious, and the refund feel fair.

---

## 3. Navigation Position

Part of the persistent workbench rail, below the build list and wave controls:

```
In-run HUD
  └── Workbench rail
        ├── Build (build.md)
        ├── Wave controls + preview (waves.md)
        └── Selected tower (this spec)
              ├── Stats and keeper line
              └── Target / Upgrade / Sell
```

On compact (target contract, not implemented) it becomes the `Tower` tab of the bottom
sheet.

**Modal behavior**: non-modal. The board stays live; selecting another tower, clicking
empty board, pausing, or selling updates the panel in place.

---

## 4. Entry & Exit Points

| Entry | Trigger | Context carried in |
|---|---|---|
| Place a tower | Successful build | New tower becomes selected |
| Click a tower | Pointer on an occupied cell | That tower |
| `[` / `]` | Cycle placed towers in reading order, wrapping | Previous/next tower |
| Return from pause | Resume | Selection preserved |

| Exit | Trigger | Result |
|---|---|---|
| Click empty board | Pointer on an unoccupied, non-tower cell | Selection clears; panel returns to empty prompt |
| Sell | Sell button / `S` | Tower removed, refund added, selection clears |
| Pause / ending | Pause / run end | Main HUD hidden; panel not interactive |
| Select another tower | Click / `[` / `]` | Panel swaps to the new tower |

`Esc` does **not** clear a tower selection; it cancels placement, closes a modal, or
toggles pause. This is intentional so a player can keep inspecting while dismissing
other states.

---

## 5. Layout Specification

### 5.1 ASCII Wireframe — 1280×720

```
RAIL x 960..1272 (below build cards, wave row and preview)
┌──────────────────────────────────────┐
│ Lantern Post II                      │  tier label, 12 px
│ Wren · Lamplighter                   │  keeper role
│ Damage 22 · DPS 37.4 · Range 128     │  stats, one line
│ Hits air: Yes · Kills 0              │  air + kills
│ Single target light bolt             │  special rule
│ “I will set the lantern where the    │  keeper voice, curly quotes
│  road turns.”                        │
│ ┌ Target: First ───────────────────┐ │  230×44
│ ┌ Upgrade to Lantern Post III — 100g┐ │  230×44, 12 px
│ ┌ Sell — +80g ─────────────────────┐ │  230×44
└──────────────────────────────────────┘
```

Empty state:

```
┌──────────────────────────────────────┐
│ Select a tower to inspect it.        │
└──────────────────────────────────────┘
```

### 5.2 Layout Zones

| Zone | Desktop | Compact contract |
|---|---|---|
| Panel | x 960..1272, 270×202 minimum; sits below preview | `Tower` tab of a 40 vh bottom sheet |
| Text block | 12 px, min width 76, word-wrap on | Same, full sheet width |
| Action buttons | Three 230×44 buttons, 4 px separation | Three full-width buttons ≥44 px tall |
| Panel margins | 8 px all sides | 12–16 px sheet margins |
| Scroll | Rail auto-scrolls if the text block grows | Sheet scrolls if needed |

The panel is not a floating tooltip. It stays in the rail so the board and the range ring
remain visible while the player decides.

### 5.3 Component Inventory

| Component | Type | Content | Interactive |
|---|---|---|---|
| Tier label | Label | `{Tower} {II/III}` or base name | No |
| Keeper role | Label | `Wren · Lamplighter`, etc. | No |
| Stat line | Label | `Damage {d} · DPS {dps} · Range {r}` | No |
| Air/kills line | Label | `Hits air: {Yes/No} · Kills {n}` | No |
| Special rule | Label | Family-specific sentence | No |
| Keeper quote | Label | `“{keeper_line}”` | No |
| Target button | Button | `Target: First` … `Target: Weakest` | Yes |
| Upgrade button | Button | `Upgrade to {tier} — {cost}g` or `Fully upgraded` | Yes / disabled |
| Sell button | Button | `Sell — +{refund}g` | Yes |

### 5.4 Information Hierarchy

1. **Tier and identity** — what is this tower now?
2. **Damage / DPS / range** — is it contributing?
3. **Hits air / kills** — is it answering the right enemies?
4. **Special rule** — why this family exists.
5. **Upgrade cost** — what does the next spend buy?
6. **Sell refund** — what is the exit cost?
7. **Keeper quote** — flavour, lowest priority.

---

## 6. States & Variants

| State | Trigger | What changes |
|---|---|---|
| Empty | No tower selected | `Select a tower to inspect it.`; target/upgrade/sell hidden |
| Selected, tier I | Tower placed | Base label; upgrade shows the tier II cost; sell shows tier I refund |
| Selected, tier II | Upgrade purchased | Label `… II`; stats update; upgrade shows tier III cost; sell shows tier II refund |
| Selected, tier III | Second upgrade purchased | Label `… III`; `Fully upgraded` on a disabled upgrade button |
| Upgrade unaffordable | Gold below next cost | Upgrade button disabled, label still shows the cost; **no shortfall text** |
| Target changed | `T` / Target button | Button word changes; board tower behaviour changes immediately |
| Sold | Sell | Panel returns to empty; toast `{Tower} sold for {refund}g.` |
| Paused | Pause | Main HUD hidden; panel preserved for resume |
| Compact | ≤700 px | `Tower` tab; **not implemented** |

---

## 7. Interaction Map

### 7.1 Keyboard Path

| Input | Action | Feedback | Outcome |
|---|---|---|---|
| `[` | Select previous placed tower (wraps) | Board selection/range ring; panel text | Selection changes |
| `]` | Select next placed tower (wraps) | Same | Selection changes |
| `U` | Upgrade selected tower | Success toast `{Tower II} ready.`; stats update | Gold spent; tier increases |
| `S` | Sell selected tower | Toast `{Tower} sold for {refund}g.`; selection clears | Gold gained; tower removed; cell freed |
| `T` | Cycle targeting | Button word updates | Target mode advances |
| `Tab` | Reach Target / Upgrade / Sell | Focus ring | Focus |
| `Enter` / `Space` | Activate the focused button | Same as shortcut | Action |

When no tower is selected:

- `U` → `Select a tower to upgrade.`
- `S` → `Select a tower to sell.`
- `T` → `Select a tower to change targeting.`
- `[` / `]` with no placed towers → `No towers placed yet.`

At tier III, `U` → `Fully upgraded.` If the next upgrade is unaffordable, `U` →
`Need {shortfall}g more gold.` The disabled button itself does not state the shortfall.

### 7.2 Focus Order

Within the rail: build cards → `Start wave` → `Call early +{bonus}g` → **Target** →
**Upgrade** → **Sell**.

Target, Upgrade and Sell appear only when a tower is selected. Selecting a tower with
the mouse or `[` / `]` does not move focus; the shortcuts work without focus, and `Tab`
is the explicit way to reach the buttons. Selling removes the three buttons from the
focus order because the panel returns to its empty state.

### 7.3 Pointer

Clicking a placed tower selects it and shows its range ring. Clicking an empty,
non-tower cell clears selection. Clicking Target cycles the mode; clicking Upgrade
spends and updates; clicking Sell removes the tower and refunds.

### 7.4 State-Specific Behaviour

- The panel reflects the tower's **current tier**, not its base tier.
- DPS is `current_damage × current_fire_rate`, displayed to one decimal.
- Selling is always available, including during a wave; the refund is
  `floor(total_spent × 0.7)`.
- Upgrading during a wave is allowed if the player can afford it.
- The keeper quote is the same line used in the build/upgrade toast.

---

## 8. Data Requirements

| Data | Source | Read / Write | Notes |
|---|---|---|---|
| Selected tower | `play.gd _selected_tower` | Read | Null clears the panel |
| Tier label | `tower.display_name()` | Read | `Lantern Post`, `… II`, `… III` |
| Keeper role | `HLUITheme.keeper_title(tower_id)` | Read | `Wren · Lamplighter`, etc. |
| Damage / range / fire rate | `tower.current_*()` | Read | Current tier values |
| DPS | damage × fire rate | Read | One decimal |
| Air coverage | `TowerData.targets_air` | Read | `Yes` / `No` |
| Kills | `tower.kills` | Read | Incremented on kill by this tower |
| Special rule | `tower.special_text()` | Read | Family-specific sentence |
| Keeper line | `TowerData.keeper_line` | Read | Curly-quoted |
| Target mode | `tower.targeting_mode` | Read/write | Index 0–4; `T` cycles |
| Next upgrade cost | `tower.next_upgrade_cost()` | Read | 0 at tier III |
| Refund | `tower.refund_value()` | Read | Cumulative spend × 0.7, floored |
| Gold | `GameState.gold` | Read | Upgrade affordability |

The panel reads; `play.gd` performs spend, gain, removal and targeting writes.

---

## 9. Events Fired

| Player action | Event / call | Payload |
|---|---|---|
| Select tower | `_select_tower(tower)` / `hud.update_selected(info)` | Tower info dictionary |
| Upgrade | `tower.upgrade()`, `HLApp.spend(cost)` | New tier |
| Sell | `HLApp.gain(refund)`, `tower.queue_free()` | Refund, cell |
| Cycle targeting | `tower.cycle_targeting()` | New mode index |
| Selection prompt | `hud.show_toast(text)` | Exact prompt |

No analytics or telemetry events exist in v0.1.0.

---

## 10. Transitions & Animations

- Panel content swaps immediately on selection; there is no slide or fade.
- The board draws a gold range circle and selection ring around the selected tower.
- Upgrade updates the text and stats in the same frame; the toast confirms.
- Sell removes the tower and clears the panel in the same frame.
- Reduced motion has no effect here; no panel animation exists.

---

## 11. Input Method Completeness Checklist

| Item | Keyboard | Mouse |
|---|---|---|
| All actions reachable | Yes: `[`/`]`, `U`, `S`, `T`; Tab + Enter | Yes: click buttons and towers |
| Logical order | Target → Upgrade → Sell | Visual top-to-bottom |
| Visible focus | Gold ring on buttons | Hover style |
| Activation | Enter/Space | Click |
| Cancel | `Esc` closes modal/pause, not selection | Click empty board clears |
| Hit targets | 230×44 buttons | 230×44 buttons |
| Context prompts | U/S/T without selection show exact prompts | Buttons hidden until selection |
| Modal isolation | Paused HUD hidden | Paused HUD hidden |
| Controller disconnect | N/A: no gamepad target | N/A |

---

## 12. Accessibility

- **Contrast**: stats and labels use Snow `#e8f0ff` on panel `#1a2238` at 13.79:1;
  the keeper quote uses Snow shade at 10.75:1. The upgrade button text is 12 px and
  inherits the button colours; disabled text uses muted text at 0.62 alpha, which may
  drop below 4.5:1 against card and should be verified.
- **Targets**: three 230×44 buttons; above 44×44.
- **Focus**: gold ring; visible on the dark panel.
- **Non-colour cues**: targeting is always a word; tier is written (`II` / `III`);
  `Fully upgraded` is text, not a colour.
- **Disabled state**: the final-tier upgrade is disabled but labelled; the
  unaffordable state is disabled **without** an on-panel reason, which is a usability
  gap for keyboard and low-vision players.
- **Text size**: the stat block is 12 px at 720p, below the 18 px PC baseline; it scales
  to 18 px at 1080p.
- **Screen reader**: no AccessKit path; the panel is plain Labels read visually only.

---

## 13. Localization Considerations

- Longest strings: `Upgrade to Silver Spear III — 140g` and
  `‘One bell for the frost. One bell for the gate.’` (curly quotes). A 40% expansion will
  overflow 230 px at 12–16 px; the upgrade button is the highest-risk control.
- `Damage`, `DPS`, `Range`, `Hits air`, `Kills`, `Target`, `Upgrade`, `Sell` and the five
  target modes need translated labels with fixed maximum lengths.
- `DPS 37.4` uses `%.1f`, which always emits a dot; locales that use a comma need
  formatting review.
- Gold suffix `g` is a compact unit; preserve it or localize consistently with the build
  cards.
- All copy is hard-coded English; no `tr()` tables exist.

---

## 14. Acceptance Criteria

- [ ] With no selection the panel reads exactly `Select a tower to inspect it.` and the
      three buttons are hidden.
- [ ] Selecting a tier I Lantern Post shows `Lantern Post`, `Wren · Lamplighter`,
      `Damage 14 · DPS 22.4 · Range 112`, `Hits air: Yes · Kills 0`,
      `Single target light bolt`, and the keeper quote.
- [ ] `T` cycles all five modes in order and the button reads
      `Target: First`, `Target: Last`, `Target: Closest`, `Target: Strongest`,
      `Target: Weakest`.
- [ ] At tier II the panel shows the tier II stats and `Upgrade to {tower} III — {cost}g`;
      at tier III it shows `Fully upgraded` on a disabled button and `U` shows
      `Fully upgraded.`
- [ ] Selling shows `Sell — +{refund}g`, removes the tower, adds the exact floored refund,
      clears the selection and toasts `{Tower} sold for {refund}g.`
- [ ] `U`, `S` and `T` with no selection show the three exact prompts; `[`/`]` with no
      towers shows `No towers placed yet.`
- [ ] Tab reaches Target, Upgrade and Sell in that order with a visible focus ring;
      each button is at least 44 px tall.
- [ ] Text pairs meet 4.5:1 at 1280×720; the 12 px stat-size caveat is recorded.
- [ ] The panel fits below the preview at 1280×720 without clipping; long content scrolls
      the rail rather than overlapping the board.
- [ ] Compact acceptance (blocked until implemented): the panel appears in the `Tower`
      tab with full-width controls and no clipping at 375×667.

---

## 15. Open Questions and Gaps

| # | Question / gap | Impact | Owner |
|---:|---|---|---|
| 1 | Unaffordable upgrade is disabled with no shortfall text or tooltip | Player cannot tell why the button is dead | UI programmer |
| 2 | Stat block is 12 px at 720p | Below the PC 18 px baseline; low-vision readability | UX / UI programmer |
| 3 | Upgrade button uses 12 px while Target/Sell use 16 px | Inconsistent hierarchy and legibility | UI programmer |
| 4 | Long upgrade labels can overflow 230 px at 12 px | Localization risk | UI programmer |
| 5 | Panel does not auto-scroll into view after selection on a short window | Player may not see the panel update | UI programmer |
| 6 | DPS decimal always uses `.` | Locale formatting | UI programmer |
| 7 | No screen-reader announcement of selection or stats | Blind/low-vision players cannot inspect towers | Producer |
| 8 | Compact `Tower` tab is not implemented | Narrow layout acceptance fails | UI programmer |
| 9 | `docs/UI.md` used a five-option targeting `select`; Godot uses one button that cycles with `T`/click, and the upgrade label has no `+stats` delta hint | Players must cycle to discover a mode and cannot compare the next tier's gains directly | UX / UI programmer |
