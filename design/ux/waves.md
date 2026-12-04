# UX Spec: Wave Controls and Preview

> **Status**: APPROVED (2026-12-05; see `ux-review-2026-12-05.md`)
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Journey Phase(s)**: Preparation and wave; the run's pacing loop
> **Screen / Flow Name**: `WaveControls` / preparation clock, start/early-call, next-wave preview
> **Platform Target**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base, 16:9
> **Related GDDs**: `docs/GDD.md` §5 Enemies, §6 Economy, §8 Pacing, §11 UX; `godot/DESIGN-CONCEPT.md` §5 Enemies, §7 Economy, §9 Pacing and run flow, §11 Build and wave controls; `production/godot-v0.1.0-scope.md` §5.3, §5.6, AC-08–AC-10, AC-12, AC-13
> **Related UX Specs**: `hud.md`, `build.md`, `tower-panel.md`
> **Accessibility Tier**: Standard (scoped)
> **Source of Truth**: `godot/scenes/hud.gd`, `godot/scenes/play.gd _preview_text()`, `godot/src/data/waves.gd`, `godot/src/data/enemies.gd`
> **Template**: UX Spec

---

## 1. Purpose & Player Need

The wave surface answers two questions continuously: **what is coming, and how long do I
have?** It then gives the player two ways to begin: wait for the clock, or start now.

**The player goal**: read the next threat, finish spending, and decide whether to bank
prep time (wait), start now (`Start wave`), or convert remaining time into gold
(`Call early`).

**The game goal**: make the 20-second preparation rhythm legible and make the early-call
trade-off explicit — gold now versus setup time.

Without it, waves arrive as surprises and the economy's early-call lever is invisible.

---

## 2. Player Context on Arrival

| Question | Answer |
|---|---|
| What was the player just doing? | Placing/upgrading towers, or watching a wave resolve |
| What is their emotional state? | Planning under a soft clock; reactive during a wave |
| What cognitive load are they carrying? | Gold, lane coverage, upcoming enemy mix, windows |
| What information do they already have? | Current wave, remaining gold, placed towers |
| What are they most likely trying to do? | Decide whether the current defence can handle the preview |
| What are they likely afraid of? | Being surprised by air/armour, or wasting prep time |

**Emotional design target**: a held breath before the next assault, not a countdown
panic. The clock is present but not loud.

---

## 3. Navigation Position

Wave information is split across two places, both persistent:

```
In-run HUD
  ├── Top bar: Wave {n} / 20 · Next wave in {s}s / Wave {n} in progress
  └── Workbench rail
        └── Wave controls (this spec)
              ├── Start wave / Call early +{bonus}g
              └── Next-wave preview
```

On compact (target contract, not implemented) the controls and preview live in the
`Wave` tab of the bottom sheet; the clock stays in the two-row top bar.

**Modal behavior**: non-modal. Starting a wave does not dismiss the rail; the preview
switches to the following wave and the controls disable.

---

## 4. Entry & Exit Points

| Entry | Trigger | Context carried in |
|---|---|---|
| Preparation begins | Run start / wave clear | Wave number, 20 s prep clock, upcoming wave |
| Wave begins | Clock reaches 0 / Start / Call early | Wave number, spawn schedule |
| Wave clears | Last enemy killed or leaked | Next wave number, clear bonus toast |

| Exit | Trigger | Result |
|---|---|---|
| Start now | `Start wave` button / focused Enter | Wave begins immediately; no bonus |
| Call early | `Call early +{bonus}g` / Space | Wave begins; bonus gold added; toast |
| Auto-start | Prep clock reaches 0 | Wave begins; no bonus |
| Pause | Pause / Esc / P | Clock and wave freeze; HUD hidden |
| Ending | Victory/defeat | HUD hidden; no wave controls |

---

## 5. Layout Specification

### 5.1 ASCII Wireframe — 1280×720

```
TOP BAR (x 8..952, y 8..72)
┌────────────────────────────────────────────────────────────────────────────┐
│ Gold 220  ▦▦▦▦▦▦▦▦▦▦  Windows lit 20 / 20  Wave 1 / 20  Next wave in 20s  │
│                                                    1× 2× 3×  Pause         │
└────────────────────────────────────────────────────────────────────────────┘

RAIL (x 960..1272)
┌──────────────────────────────────────┐
│ [build cards]                        │
│ ┌ Start wave ┐ ┌ Call early +40g ┐   │  120×44 + 125×44
│ ┌──────────────────────────────────┐ │
│ │ Next: Hounds                     │ │  270×112, 12 px wrapped
│ │ 5× Barghest                      │ │
│ └──────────────────────────────────┘ │
│ [selected tower panel]               │
└──────────────────────────────────────┘
```

Story banner (top-centre, x 320..960, y 84..148):

```
┌──────────────────────────────────────────────────────────────┐
│ The square is lit. Emberwick holds the gate until dawn.      │  16 px, 5 s
└──────────────────────────────────────────────────────────────┘
```

### 5.2 Layout Zones

| Zone | Desktop | Compact contract |
|---|---|---|
| Wave label | Top bar, min width 90, 14 px | Top row of two-row top bar |
| Prep / wave state | Top bar, min width 145, 13 px, optional second line | Top row |
| Start button | Rail, 120×44 | `Wave` tab, full-width ≥44 px |
| Call early button | Rail, 125×44 | `Wave` tab, full-width ≥44 px |
| Preview panel | Rail, 270×112, 12 px, word-wrap | `Wave` tab, full sheet width |
| Story banner | x 320..960, y 84..148, 16 px, 640×64 | Safe-area-inset banner, full width |

The preview and controls are in the rail, not over the board. The player can read the
preview while the board remains visible.

### 5.3 Component Inventory

| Component | Type | Content | Interactive |
|---|---|---|---|
| Wave label | Label | `Wave {n} / 20` | No (tooltip `Wave {n} of 20`) |
| Prep/wave state | Label | `Next wave in {seconds}s` or `Wave {n} in progress`; optional phase line | No (tooltip repeats) |
| Start button | Button | `Start wave` | Yes during prep |
| Call early button | Button | `Call early +{bonus}g` | Yes during prep |
| Call tooltip | Tooltip | `Start now. Earn 2 gold per whole prep second skipped, up to 60.` | Hover/focus |
| Preview title | Label | `Next: {preview tag}` or `Next: —` | No |
| Preview group | Label line | `{marker}{count}× {enemy name}` | No |
| Boss callout | Label line | `◆ Boss this wave` | No |
| New-enemy callout | Label line | `New this wave: {enemy name}` | No |
| Story banner | Status panel | One authored line | No |

### 5.4 Information Hierarchy

1. **Wave number** — where am I in the 20-wave night?
2. **Time remaining / wave in progress** — can I still spend?
3. **Preview tag** — what kind of wave is next?
4. **Group counts and fly/boss markers** — what do I need to answer?
5. **New-this-wave callout** — what have I not seen before?
6. **Start / Call early** — the pacing decision.
7. **Story banner** — flavour, lowest priority, never blocking.

---

## 6. States & Variants

| State | Trigger | What changes |
|---|---|---|
| Preparation | Run start / wave clear | Clock counts down from 20; `Start wave` and `Call early +{bonus}g` enabled; preview shows the upcoming wave |
| Preparation ending | Clock < 1 s | Bonus label falls toward `+0g`; auto-start at zero |
| Wave | Start / call / auto | Clock reads `Wave {n} in progress`; start/call disabled; preview shows the following wave |
| Story wave | Wave 1, 10, 20 start | Banner appears for 5 s; a board click or `Space` during the wave dismisses it early; phase word (`Dusk` / `Midnight` / `First light`) appears under the clock |
| Wave clear | Last enemy resolved | Toast `Wave {n} cleared. +{bonus}g`; next preparation begins |
| Wave 20 | Final wave | No following preview: `Next: —`; clearing with ≥1 window ends in Victory |
| Defeat | Windows reach 0 | HUD hidden; Defeat overlay |
| Paused | Pause | Clock freezes; HUD hidden; no start/call |
| Compact | ≤700 px | `Wave` tab; **not implemented** |

The Godot HUD **does** show a numeric prep countdown (`Next wave in {seconds}s`). The
`docs/GDD.md` §8 note about "no numeric prep countdown" describes the browser snapshot
limitation, not this build; `godot/DESIGN-CONCEPT.md` §11 explicitly specifies the
countdown.

---

## 7. Interaction Map

### 7.1 Keyboard Path

| Input | Action | Feedback | Outcome |
|---|---|---|---|
| `Space` | Call early during preparation when no Button/CheckButton/HSlider owns focus | Toast `Called early: +{bonus}g.` | Wave starts; bonus added |
| `Enter` / `Space` on focused `Start wave` | Start now | Wave starts; no bonus | Wave begins |
| `Enter` / `Space` on focused `Call early` | Call early | Bonus toast | Wave begins; bonus added |
| `F` | Cycle speed 1× → 2× → 3× → 1× | Pressed speed button updates | Game clock multiplier changes |
| `P` / `Esc` | Pause | Pause dialog | Clock freezes |
| `Tab` / `Shift+Tab` | Reach Start / Call | Focus ring | Focus |

`Space` while a focused control owns input is left to the GUI, so it activates that
control rather than calling the wave. During a wave, `Space` dismisses a visible
story banner when no control owns focus (`godot/scenes/play.gd:244-252`). `Enter`
places an armed tower or activates the focused control; it does not dismiss the
banner (`:319-325`). Auto-repeat is ignored.

### 7.2 Focus Order

`1×` → `2×` → `3×` → `Pause` → build cards → **Start wave** → **Call early +{bonus}g** →
Target → Upgrade → Sell.

When the phase is `wave`, Start and Call are disabled and skipped by Tab. When paused,
the main HUD is hidden and only the pause dialog is focusable.

### 7.3 Pointer

Clicking `Start wave` starts immediately with no bonus. Clicking `Call early` starts and
adds the bonus. Both are single-click actions; there is no confirmation dialog. During a
wave both buttons are visibly disabled and do nothing.

### 7.4 State-Specific Behaviour

- Early-call bonus: 2 gold per **whole game-time prep second skipped**, clamped to 60.
  At the start of a 20 s prep the label reads `Call early +40g`; it decreases as the
  clock runs.
- Starting normally with no time skipped grants no bonus.
- Speed changes shorten wall-clock preparation and waves but not the 20 game-second
  prep budget, damage, fire rate or spawn spacing.
- Pause freezes the prep clock, spawns, movement, combat and projectiles.
- The preview uses the **following** wave during a wave, so the player can plan the next
  spend.

---

## 8. Data Requirements

| Data | Source | Read / Write | Notes |
|---|---|---|---|
| Wave number | `GameState.wave` | Read | 1–20 |
| Phase | `play.gd _phase` | Read | `build` or `wave` |
| Prep clock | `play.gd _prep_clock` | Read | 20.0 → 0.0 game-seconds |
| Rounded prep seconds | `ceili(_prep_clock)` | Read | Displayed as `{seconds}` |
| Early-call bonus | `HLRules.early_call_bonus(prep_clock)` | Read | 2 per whole second, cap 60 |
| Speed | `GameState.speed` | Read/write | 1/2/3 |
| Paused | `GameState.paused` | Read/write | Freezes clock |
| Preview wave | current wave in build; next wave in wave | Read | 21 → empty |
| Preview tag | `WaveData.preview_tag(wave)` | Read | `Hounds`, `Riders`, … |
| Groups | `WaveData.get_wave(wave).groups` | Read | Counts, enemy ids |
| Enemy names / flying / boss | `EnemyData` | Read | Markers and callouts |
| Story line | `HLRules.story_beat(wave)` | Read | Waves 1/10/20 |

---

## 9. Events Fired

| Player action | Event / call | Payload |
|---|---|---|
| Start wave | `start_wave_requested(false)` | None |
| Call early | `start_wave_requested(true)` | None |
| Early bonus | `HLApp.gain(bonus)` | Bonus gold |
| Wave clear | `HLApp.gain(clear_bonus)` | Clear bonus |
| Speed change | `speed_requested(value)` | 1.0 / 2.0 / 3.0 |
| Pause | `pause_changed(bool)` | Paused state |

No analytics or telemetry events exist in v0.1.0.

---

## 10. Transitions & Animations

- Prep clock updates in place; no pulsing, flashing or colour-only urgency.
- Story banner appears and disappears without focus change; the 5 s timer is fixed,
  and a board click or `Space` during a wave can dismiss it early.
- No wave-start slide, shake or flash. Reduced motion has no effect here.
- The preview swaps text when the wave changes; no transition.

---

## 11. Input Method Completeness Checklist

| Item | Keyboard | Mouse |
|---|---|---|
| All actions reachable | Yes: Space, F, Tab + Enter, P/Esc | Yes: buttons |
| Logical order | Speed → pause → cards → Start → Call | Visual top-to-bottom |
| Visible focus | Gold ring | Hover style |
| Activation | Enter/Space | Click |
| Cancel | Pause only; starting is immediate | No confirmation |
| Hit targets | 120×44 / 125×44 | 120×44 / 125×44 |
| Disabled state | Start/Call disabled during a wave | Visibly disabled |
| Modal isolation | Paused HUD hidden | Paused HUD hidden |
| Controller disconnect | N/A: no gamepad target | N/A |

---

## 12. Accessibility

- **Contrast**: wave and clock text use Snow / Snow shade on panel (13.79:1 / 10.75:1);
  the story banner uses Snow on panel. Buttons use Snow on card (12.46:1).
- **Targets**: Start/Call are 44 px tall; speed buttons are 44×44.
- **Focus**: gold ring on buttons; Start/Call are skipped when disabled.
- **Non-colour cues**: flying `ᛉ` and boss `◆` glyphs; boss callout is text; wave phase
  is a word; no red-only urgency.
- **Countdown**: the clock is visual text only. There is no screen-reader announcement,
  and it changes frequently, so it is not a live region. A low-vision player must read
  the number or use the `Call early` tooltip.
- **Banner**: 5 s auto-dismiss with authored flavour, not actionable instructions. It
  does not take focus; a board click or `Space` during a wave dismisses it
  early (`play.gd:199-201`, `:244-252`).
- **Text size**: preview is 12 px and clock 13 px at 720p; below the 18 px PC baseline.
- **Motion**: none on this surface; reduced motion irrelevant.

---

## 13. Localization Considerations

- Clock strings: `Next wave in {seconds}s`, `Wave {n} in progress`; phase words `Dusk`,
  `Midnight`, `First light`. A 40% expansion can overflow the 145 px clock label.
- Preview strings: `Next: {tag}`, `{count}× {enemy name}`, `◆ Boss this wave`,
  `New this wave: {enemy name}`. The 270 px panel wraps, but 12 px text plus long German
  names will increase height; the rail must scroll, not clip.
- Button copy `Start wave` / `Call early +{bonus}g`; the bonus number changes width.
- `×` (multiplication sign) and the `ᛉ` / `◆` glyphs require font coverage in every
  locale; do not substitute ASCII `x` without checking meaning.
- Story lines are authored English; translation must preserve the calm folk-horror tone,
  not add urgency.
- All copy is hard-coded; no `tr()` tables exist.

---

## 14. Acceptance Criteria

- [ ] At the start of preparation the clock reads `Next wave in 20s` and
      `Call early +40g`; both wave buttons are enabled.
- [ ] `Start wave` begins the wave immediately with no gold bonus.
- [ ] `Call early` begins the wave and grants 2 gold per whole skipped prep second,
      clamped to 60; the toast reads `Called early: +{bonus}g.`
- [ ] Letting the clock reach 0 auto-starts the wave with no bonus.
- [ ] During a wave the clock reads `Wave {n} in progress`, and Start/Call are disabled.
- [ ] During preparation the preview shows the upcoming wave; during a wave it shows the
      following wave; after wave 20 it reads `Next: —`.
- [ ] Wave 7 preview includes the flying marker `ᛉ` before the Banshee group; wave 20
      includes `◆`, `◆ Boss this wave`, and `New this wave: The Horned Hunter`.
- [ ] Story banners appear only at waves 1, 10 and 20 with the exact three lines, last
      at most 5 s, and never take focus; a left click or `Space` during a wave
      dismisses one early.
- [ ] `Space` calls early during preparation when no control owns focus; `F` cycles speed
      1× → 2× → 3× → 1×; Tab reaches Start/Call in that order.
- [ ] Start/Call are at least 44 px tall and their text meets 4.5:1 at 1280×720.
- [ ] Compact acceptance (blocked until implemented): the `Wave` tab shows the clock,
      Start/Call and preview without clipping at 375×667.

---

## 15. Open Questions and Gaps

| # | Question / gap | Impact | Owner |
|---:|---|---|---|
| 1 | Resolved: `Space` during a wave dismisses a visible story banner when no control owns focus (`play.gd:244-252`); `Enter` places/activates (`:319-325`); pause is `P` / `Esc` (`:223-238`) | Keyboard contract matches code; no mid-wave pause ambiguity | UX / gameplay |
| 2 | Resolved: `Q` / `W` / `E` are mapped to speed 1/2/3 and advertised in the speed tooltip (`hud.gd:100`) and menu hint (`menu.gd:72`) | Shortcuts are discoverable; `F` remains the documented cycle | UX / UI programmer |
| 3 | Preview text is 12 px at 720p | Below the PC 18 px baseline | UX / UI programmer |
| 4 | `Next: —` is shown after wave 20 while docs say the preview is "empty" | Minor copy/spec mismatch | UX |
| 5 | No screen-reader announcement of the clock or preview | Blind/low-vision players miss pacing | Producer |
| 6 | Countdown has no non-text cue (audio tick or shape) | A player not looking at the top bar can miss the start | UX / audio |
| 7 | Compact `Wave` tab is not implemented | Narrow layout acceptance fails | UI programmer |
| 8 | Early-call bonus label changes every 0.08 s poll | Could be visually busy; not live-announced | UI programmer |
