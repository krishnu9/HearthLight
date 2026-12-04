# UX Spec: Victory and Defeat

> **Status**: APPROVED (2026-12-05; see `ux-review-2026-12-05.md`)
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Journey Phase(s)**: Run end (dawn or the village falls)
> **Screen / Flow Name**: `Victory` / `Defeat`
> **Platform Target**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base, 16:9
> **Related GDDs**: `docs/GDD.md` §3 Windows, §8 Pacing, §11 UX; `godot/DESIGN-CONCEPT.md` §2 Endings, §3 Windows, §11 Status and endings; `production/godot-v0.1.0-scope.md` §6 Scenes, AC-11, AC-13, AC-17
> **Related UX Specs**: `hud.md`, `waves.md`
> **Accessibility Tier**: Standard (scoped)
> **Source of Truth**: `godot/scenes/ending.gd`, `godot/scenes/play.gd _end_run()`, `godot/scenes/save_service.gd`
> **Template**: UX Spec

---

## 1. Purpose & Player Need

The ending screen closes the night. It must tell the player **what happened, why, and
what they can do next** in one glance, with the exact authored tone of the game.

**The player goal**: understand the outcome and choose to start another run or return to
the menu.

**The game goal**: deliver the payoff of the 20-wave night, record the best run, and make
the restart loop frictionless.

Without it, the run has no closure and the restart path is unclear.

---

## 2. Player Context on Arrival

| Question | Answer |
|---|---|
| What was the player just doing? | Clearing wave 20, or losing the last window |
| What is their emotional state? | Relief/elation on victory; frustration or resolve on defeat |
| What cognitive load are they carrying? | Low; the run is over |
| What information do they already have? | The final wave and window count they just saw |
| What are they most likely trying to do? | Read the outcome, then restart or leave |
| What are they likely afraid of? | Losing progress or being trapped in an unclear menu |

**Emotional design target**: a clean exhale. The screen should feel like the last line of
a story, not a system dialog.

---

## 3. Navigation Position

The ending is a terminal overlay above the play scene:

```
Menu → Play (20 waves) → Victory or Defeat → Restart → Play
                                          └→ Menu
```

It is not reachable from the menu, pause, or settings. It appears only when the run ends.

**Modal behavior**: modal and terminal. The HUD is hidden; only `Restart` and `Menu` are
available. Escape does not dismiss it. Clicking outside the panel does nothing.

---

## 4. Entry & Exit Points

| Entry | Trigger | Context carried in |
|---|---|---|
| Victory | Wave 20 cleared with at least one window lit | Final wave 20, windows ≥1 |
| Defeat | Window count reaches 0 at any time | Current wave, windows 0 |

| Exit | Trigger | Result |
|---|---|---|
| Restart | `Restart` button / Enter | `reset_run()`; phase `build`; load play scene; new run at wave 1 prep with 220 gold and 20 windows |
| Menu | `Menu` button / Enter | `reset_run()`; phase `menu`; load menu scene |

There is no "resume", "retry from wave", or "close" exit. Both exits are one-way and
intentional.

---

## 5. Layout Specification

### 5.1 ASCII Wireframe — 1280×720

```
Full-screen dim: ink #070a12 at 0.86
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│        ┌──────────────────────────────────────────┐          │
│        │              Victory                     │          │  44 px gold
│        │                                          │          │
│        │  Dawn breaks over Emberwick. Every       │          │  22 px snow
│        │  window still burns.                     │          │
│        │                                          │          │
│        │  Wave 20 / 20 · 7 windows lit            │          │  16 px muted
│        │                                          │          │
│        │   ┌ Restart ┐        ┌ Menu ┐            │          │  190×52 each
│        └──────────────────────────────────────────┘          │
│                          660×410 centred                     │
└──────────────────────────────────────────────────────────────┘
```

Defeat replaces the title colour with Danger and the body with the defeat line.

### 5.2 Layout Zones

| Zone | Desktop | Compact contract |
|---|---|---|
| Dim | Full 1280×720, ink 0.86, mouse STOP | Full viewport with safe-area insets |
| Panel | 660×410, centred | Width `min(660, viewport − 32)`, height content-driven |
| Title | 44 px, centred; gold on victory, danger on defeat | 32–36 px |
| Body | 22 px, centred, wrapped | 18–20 px |
| Result | 16 px, centred, muted | 14–16 px |
| Buttons | `Restart` / `Menu`, 190×52, 16 px separation | Stacked full-width ≥44 px, or two equal columns if width allows |

The Godot build does not implement the compact reflow. At 375×667 with `aspect="keep"` the
whole 1280×720 canvas scales to 29.3%, so the 22 px body becomes ≈6.4 physical px. This is
the most severe compact failure in the build; the reflow above is required before the
compact criterion can pass.

### 5.3 Component Inventory

| Component | Type | Content | Interactive |
|---|---|---|---|
| Dim | ColorRect | Ink 0.86 | Blocks pointer |
| Title | Label | `Victory` / `Defeat` | No |
| Body | Label | Exact ending line | No |
| Result | Label | `Wave {n} / 20 · {windows} windows lit` | No |
| Restart | Button | `Restart` | Yes |
| Menu | Button | `Menu` | Yes |

### 5.4 Information Hierarchy

1. **Outcome** — `Victory` or `Defeat`, in words and colour.
2. **Why** — the authored body line.
3. **Run result** — wave and windows.
4. **Next action** — Restart (default) or Menu.

---

## 6. States & Variants

| State | Trigger | What changes |
|---|---|---|
| Victory | Wave 20 cleared, windows ≥1 | Gold `Victory`; dawn body; result shows wave 20 and remaining windows |
| Defeat | Windows reach 0 | Danger `Defeat`; dark body; result shows current wave and `0 windows lit` |
| Fresh best | Result beats stored best wave, or ties with more windows | Save record updates before the overlay appears; no extra badge is shown |
| No best change | Result does not beat the record | Save unchanged; same copy |
| Compact | ≤700 px | Reflow required; **not implemented** |

There is no loading, empty, error or partial state. The run either ends in victory or
defeat.

---

## 7. Interaction Map

### 7.1 Keyboard Path

| Input | Action | Feedback | Outcome |
|---|---|---|---|
| `Tab` / `Shift+Tab` | Move focus between Restart and Menu | Gold focus ring | Focus changes |
| `Enter` / `Space` | Activate the focused button | Scene change | Restart or Menu |
| `Esc` | No action | None | Ending stays |

`Restart` receives focus on open. There is no auto-repeat behaviour and no timed
auto-dismiss.

### 7.2 Focus Order

1. `Restart` (default)
2. `Menu`

The HUD and pause overlay are hidden before the ending is added, so no other control is
focusable. The focus set is effectively confined to these two buttons.

### 7.3 Pointer

Clicking `Restart` or `Menu` activates it. Clicking the dim area does nothing; there is
no click-outside dismissal.

### 7.4 State-Specific Behaviour

- Victory is awarded only after wave 20 is cleared with at least one window.
- Defeat is immediate when windows reach 0, even if enemies remain on the road.
- `SaveService.update_best(wave, windows)` runs before the overlay is shown.
- Escape is intentionally ignored: the run has ended, and only Restart or Menu leave the
  dialog.

---

## 8. Data Requirements

| Data | Source | Read / Write | Notes |
|---|---|---|---|
| Outcome | `play.gd _end_run(victory)` | Read | Boolean |
| Wave | `GameState.wave` | Read | 1–20 |
| Windows | `GameState.windows` | Read | 0 on defeat; ≥1 on victory |
| Best record | `SaveService.best()` | Write | Updated at run end |
| Exact body copy | `ending.gd` | Read | Authored strings |
| Result copy | `ending.gd` | Read | `Wave {n} / 20 · {windows} windows lit` |

The ending owns no gameplay state; it displays the final values and writes the best
record.

---

## 9. Events Fired

| Player action | Event / call | Payload |
|---|---|---|
| Run ends | `SaveService.update_best(wave, windows)` | Final wave, windows |
| Restart | `HLApp.reset_run()`, `HLApp.set_phase("build")`, change scene to `play.tscn` | None |
| Menu | `HLApp.reset_run()`, `HLApp.set_phase("menu")`, change scene to `menu.tscn` | None |

No analytics or telemetry events exist in v0.1.0.

---

## 10. Transitions & Animations

- The ending overlay appears immediately; there is no fade, slide or scale.
- The dim and panel are static.
- Reduced motion has no effect here because there is no motion to remove.
- Scene changes are immediate; no loading screen.

---

## 11. Input Method Completeness Checklist

| Item | Keyboard | Mouse |
|---|---|---|
| All actions reachable | Yes: Tab + Enter/Space | Yes: click |
| Logical order | Restart → Menu | Visual left-to-right |
| Visible focus | Gold ring, default on Restart | Hover style |
| Activation | Enter/Space | Click |
| Cancel | None; Escape is ignored | Click outside does nothing |
| Hit targets | 190×52 | 190×52 |
| No hidden exits | Only two buttons | Only two buttons |
| Modal isolation | HUD hidden | HUD hidden |
| Controller disconnect | N/A: no gamepad target | N/A |

---

## 12. Accessibility

- **Contrast**: `Victory` gold `#ffd166` on panel `#1a2238` is 10.95:1; `Defeat` danger
  `#ffb3bd` is 9.35:1; body Snow is 13.79:1; result Snow shade is 10.75:1; button text
  is 12.46:1.
- **Targets**: both buttons are 190×52, above 44×44.
- **Focus**: Restart is focused on open; gold ring is visible.
- **Non-colour cues**: the words `Victory` / `Defeat` carry the outcome; colour is
  secondary. The body copy differs and is explicit.
- **No timeout**: the ending persists until the player acts.
- **Text size**: body 22 px is comfortable at 720p; the 16 px result line is below the
  18 px PC baseline.
- **Screen reader**: no AccessKit path; the title/body/result are visual Labels only.
- **Motion**: none; reduced motion is not relevant.

---

## 13. Localization Considerations

- The two body lines are the longest copy in the game:
  `Dawn breaks over Emberwick. Every window still burns.` (53 chars) and
  `The last window goes dark. The Wild Hunt takes the village.` (59 chars). At 22 px in a
  660 px panel these wrap to two lines; a 40% expansion may wrap to three and push the
  buttons down. The panel must grow vertically rather than clip.
- `Wave {n} / 20 · {windows} windows lit` uses a middle dot and slash; localize the word
  order and pluralization, not just the numbers.
- `Victory` / `Defeat` are short and should remain one line.
- `Restart` / `Menu` are short; keep them one line.
- Ending copy is authored English; preserve tone rather than literal word count.

---

## 14. Acceptance Criteria

- [ ] Victory shows the exact title `Victory`, body
      `Dawn breaks over Emberwick. Every window still burns.`, and result
      `Wave 20 / 20 · {windows} windows lit`.
- [ ] Defeat shows the exact title `Defeat`, body
      `The last window goes dark. The Wild Hunt takes the village.`, and result
      `Wave {n} / 20 · 0 windows lit`.
- [ ] Both endings show exactly two buttons, `Restart` and `Menu`; no other control is
      focusable.
- [ ] `Restart` is focused on open; Tab moves to `Menu` and back; Enter/Space activates.
- [ ] `Esc` does nothing; clicking the dim area does nothing.
- [ ] `Restart` starts a fresh run at wave 1 preparation with 220 gold and 20 windows.
- [ ] `Menu` returns to the menu and clears run state.
- [ ] The best record updates when the final wave is higher, or equal with more windows.
- [ ] At 1280×720 the 660×410 panel is centred, readable and unclipped.
- [ ] All ending text pairs meet 4.5:1; both buttons are at least 44 px tall.
- [ ] Compact acceptance (blocked until implemented): at 375×667 the panel reflows to the
      viewport, body text stays ≥18 px, and Restart/Menu remain ≥44 px tall.

---

## 15. Open Questions and Gaps

| # | Question / gap | Impact | Owner |
|---:|---|---|---|
| 1 | Compact reflow is not implemented; 375 px scales the whole UI to 29.3% | Ending is unreadable on narrow windows | UI programmer |
| 2 | Result line is 16 px at 720p | Below the PC 18 px baseline | UX / UI programmer |
| 3 | No transition into the ending | Abrupt, but not an accessibility failure | UX |
| 4 | No screen-reader announcement of the outcome | Blind/low-vision players miss the result | Producer |
| 5 | Escape is intentionally ignored; this must be communicated in copy or onboarding, not discovered | Player could feel trapped | UX |
| 6 | Best-run improvement is not surfaced on the ending screen | Player may not notice progress | UX |
