# UX Spec: Settings

> **Status**: APPROVED (2026-12-05; see `ux-review-2026-12-05.md`)
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Journey Phase(s)**: Menu and pause (any time the player needs to adjust the experience)
> **Screen / Flow Name**: `SettingsPanel`
> **Platform Target**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base, 16:9
> **Related GDDs**: `docs/GDD.md` §11 UX; `godot/DESIGN-CONCEPT.md` §10 Save record, §11 Status and endings, §12 Accessibility; `production/godot-v0.1.0-scope.md` AC-14, AC-15
> **Related UX Specs**: `hud.md`, the menu screen (not yet specced), `endings.md`
> **Accessibility Tier**: Standard (scoped)
> **Source of Truth**: `godot/ui/settings_panel.gd`, `godot/scenes/hud.gd`, `godot/scenes/menu.gd`, `godot/scenes/save_service.gd`, `godot/src/rules/save.gd`
> **Template**: UX Spec

---

## 1. Purpose & Player Need

Settings is the player's control over volume and the two accessibility modes that change
how the night is presented. It must be reachable from both the menu and pause, apply
immediately, and persist without an explicit "Apply" step.

**The player goal**: make the game quieter, stop unwanted motion, or turn on colourblind
patterns, then return to what they were doing.

**The game goal**: keep the session comfortable and legible without forcing a restart or
a trip through a separate options screen.

Without it, players who need reduced motion or colourblind cues cannot use the game
comfortably, and volume cannot be adjusted mid-run.

---

## 2. Player Context on Arrival

| Question | Answer |
|---|---|
| What was the player just doing? | Reading the menu, or paused mid-run |
| What is their emotional state? | Calm; possibly uncomfortable (too loud, motion-sensitive, colour confusion) |
| What cognitive load are they carrying? | Low; this is a utility surface |
| What information do they already have? | Their current volume and whether the game feels too loud/busy |
| What are they most likely trying to do? | Change one setting and leave |
| What are they likely afraid of? | Losing run progress by opening settings mid-run |

**Emotional design target**: relief and control. Opening Settings mid-run must never feel
like abandoning the night.

---

## 3. Navigation Position

Settings is a modal that can be opened from two places:

```
Menu ── Settings
Play ── Pause ── Settings
```

It is never opened directly from the live HUD; pause is the in-run gateway. Opening it
from pause keeps the run paused. Opening it from the menu keeps the menu underneath.

**Modal behavior**: modal. It dims the surface beneath, takes pointer input, and returns
to its origin on `Back` or `Esc`. It cannot be opened while an ending is showing.

---

## 4. Entry & Exit Points

| Entry | Trigger | Context carried in |
|---|---|---|
| Menu → Settings | Menu `Settings` button | Current saved settings; menu content hidden |
| Pause → Settings | Pause `Settings` button | Current saved settings; pause content hidden; run remains paused |

| Exit | Trigger | Result |
|---|---|---|
| Back | `Back` button / Enter | Close; restore origin content; focus returns to the origin `Settings` button |
| Escape | `Esc` | Same as Back |
| Ending | Not reachable | Settings is inaccessible once the run ends |

There is no "Apply" or "Cancel": every change is applied immediately and saved
automatically; volume writes after a 0.25 s debounce (`settings_panel.gd:79-83`). Closing
never reverts a change.

---

## 5. Layout Specification

### 5.1 ASCII Wireframe — 1280×720

```
Full-screen dim: ink #070a12 at 0.84
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│         ┌────────────────────────────────────────┐           │
│         │ Settings                               │  30 px gold
│         │                                        │
│         │ Master volume                          │  16 px muted
│         │ ┌────────────────────────────────────┐ │  400×44 slider
│         │ │────────────●───────────────────────│ │
│         │ └────────────────────────────────────┘ │
│         │ [✓] Mute: Off                          │  400×44
│         │ [ ] Reduced motion: Off                │  400×44
│         │ [ ] Colourblind patterns: Off          │  400×44
│         │ Reduced motion stops slides, shake and │  13 px muted
│         │ trails. Patterns add written shapes to │
│         │ critical states.                       │
│         │ ┌ Back ───────────────────────────────┐ │  400×44
│         └────────────────────────────────────────┘           │
│                       480×430 centred                        │
└──────────────────────────────────────────────────────────────┘
```

### 5.2 Layout Zones

| Zone | Desktop | Compact contract |
|---|---|---|
| Dim | Full 1280×720, ink 0.84, mouse STOP | Full viewport with safe-area insets |
| Panel | 480×430, centred | Width `min(480, viewport − 32)`, height content-driven |
| Title | `Settings`, 30 px gold | 24–28 px |
| Volume label + slider | `Master volume` 16 px; slider 400×44, 0..1 step 0.01 | Label + full-width slider ≥44 px tall |
| Toggles | Three CheckButtons, 400×44, 12 px separation | Full-width, ≥44 px tall |
| Help text | 13 px muted, wrapped | 13–16 px, wrapped |
| Back | 400×44 | Full-width ≥44 px |

The panel is intentionally narrower than the ending panel and sits above the pause/menu
content. At 1280×720 it fits without clipping; a 40% help-text expansion may push the
Back button below 430 px, so the panel must grow or scroll rather than clip.

### 5.3 Component Inventory

| Component | Type | Content | Interactive |
|---|---|---|---|
| Title | Label | `Settings` | No |
| Volume label | Label | `Master volume` | No |
| Volume slider | HSlider | 0.0–1.0, step 0.01 | Yes |
| Mute | CheckButton | `Mute: Off` / `Mute: On` | Yes |
| Reduced motion | CheckButton | `Reduced motion: Off` / `On` | Yes |
| Colourblind patterns | CheckButton | `Colourblind patterns: Off` / `On` | Yes |
| Help | Label | `Reduced motion stops slides, shake and trails. Patterns add written shapes to critical states.` | No |
| Back | Button | `Back` | Yes |

### 5.4 Information Hierarchy

1. **Master volume** — the most frequently changed control.
2. **Mute** — a fast silence switch.
3. **Reduced motion** — the comfort setting.
4. **Colourblind patterns** — the legibility setting.
5. **Help text** — explains the two toggles.
6. **Back** — the exit.

---

## 6. States & Variants

| State | Trigger | What changes |
|---|---|---|
| Default | Fresh save | Volume 1.0, Mute Off, Reduced motion Off, Colourblind patterns Off |
| Saved state | Existing record | Controls load the saved values without emitting change signals |
| Menu origin | Menu → Settings | Menu content hidden; closing restores menu and focuses its `Settings` button |
| Pause origin | Pause → Settings | Pause content hidden; run stays paused; closing restores pause and focuses its `Settings` button |
| Muted | Mute toggled on | Label `Mute: On`; master bus muted; volume value retained |
| Reduced motion on | Toggle | Label `Reduced motion: On`; projectile trails, impact sparks and flying bob removed |
| Colourblind on | Toggle | Label `Colourblind patterns: On`; build cards gain family letter + hatch |
| Volume 0 | Slider at minimum | Silent master output; label still `Master volume`; no numeric readout |
| Save failure | Volume or toggle save returns non-OK | Danger label `Save failed (error N).`; hidden again on the next successful save |
| Compact | ≤700 px | Reflow required; **not implemented** |

There is no loading state. A failed save shows a danger-coloured
`Save failed (error N).` label (`godot/ui/settings_panel.gd:142-147`); volume writes
are debounced by 0.25 s (`:79-83`). The label hides on the next successful save
(`:143-144`).

---

## 7. Interaction Map

### 7.1 Keyboard Path

| Input | Action | Feedback | Outcome |
|---|---|---|---|
| `Tab` / `Shift+Tab` | Move focus: volume → Mute → Reduced motion → Colourblind → Back | Gold focus ring | Focus |
| `Left` / `Right` on slider | Decrease/increase by 0.01 | Grabber moves; audio changes | Volume saved |
| `Space` / `Enter` on a CheckButton | Toggle | Check mark + `On`/`Off` label updates | Setting saved and applied |
| `Enter` / `Space` on Back | Close | Origin content returns | Focus returns to origin `Settings` button |
| `Esc` | Close | Origin content returns | Same as Back |

On open, the volume slider receives focus. The slider has no numeric value display; a
keyboard player must judge volume by ear.

### 7.2 Focus Order

1. Volume slider (default)
2. `Mute`
3. `Reduced motion`
4. `Colourblind patterns`
5. `Back`

The settings panel is the only visible content while open: the menu or pause content is
hidden, so no other control is focusable. Closing restores the origin and its `Settings`
button focus.

### 7.3 Pointer

Dragging the slider sets volume continuously; clicking a CheckButton toggles it; clicking
`Back` closes. Clicking the dim area does not close (the dim has `MOUSE_FILTER_STOP` but
no click handler).

### 7.4 State-Specific Behaviour

- Mute, reduced motion and colourblind changes save immediately; volume saves after a
  0.25 s debounce (`settings_panel.gd:79-83`, `:132-139`). All settings persist to
  `user://hearthlight_save.json` (record version 1).
- Mute is independent of the volume value: muting does not overwrite the saved volume.
- Reduced motion affects projectile trails, impact sparks/expansion and flying-enemy bob.
  It does not remove state changes.
- Colourblind patterns currently affect build cards (family letter + hatch). Window
  dot/cross, flying `ᛉ` and boss `◆` are always present, not conditional on this setting.
- Opening Settings from pause does not unpause the run; closing returns to the pause
  dialog, still paused.
- There is no reset-to-defaults button.

---

## 8. Data Requirements

| Data | Source | Read / Write | Notes |
|---|---|---|---|
| Master volume | save settings `volume` | Read/write | 0.0–1.0; defaults 1.0 |
| Muted | save settings `muted` | Read/write | Boolean |
| Reduced motion | save settings `reduced_motion` | Read/write | Boolean |
| Colourblind patterns | save settings `colorblind` | Read/write | Boolean |
| Record version | save `version` | Read | 1 for v0.1.0 |
| Best run | save `best` | Read (not shown) | Settings does not display it |
| Audio bus | `AudioBus` Master | Write | Volume and mute applied immediately |

Settings does not write best-run values. It writes only the four settings fields.

---

## 9. Events Fired

| Player action | Event / call | Payload |
|---|---|---|
| Move volume | `SaveService.set_volume(value)` | 0.0–1.0 |
| Toggle Mute | `SaveService.set_muted(value)` | Boolean |
| Toggle Reduced motion | `SaveService.set_reduced_motion(value)` | Boolean |
| Toggle Colourblind patterns | `SaveService.set_colorblind(value)` | Boolean |
| Close | `closed` signal | None |

Every change persists automatically; toggles write immediately and volume writes after a
0.25 s debounce (`settings_panel.gd:79-83`). No analytics or telemetry events exist.

---

## 10. Transitions & Animations

- The panel appears and disappears immediately; no fade or slide.
- Toggle labels update in place.
- The slider grabber follows the value.
- Reduced motion does not change this screen because there is no transition to remove.

---

## 11. Input Method Completeness Checklist

| Item | Keyboard | Mouse |
|---|---|---|
| All controls reachable | Yes: Tab through five controls | Yes |
| Logical order | Volume → Mute → Motion → Colourblind → Back | Visual top-to-bottom |
| Visible focus | Gold ring on slider/checks/button | Hover/drag |
| Activation | Arrows, Space/Enter | Drag, click |
| Cancel | `Esc` closes | Click dim does nothing |
| Hit targets | 400×44 controls | 400×44 controls |
| Persistence | Immediate on change | Immediate on change |
| Modal isolation | Origin content hidden | Origin content hidden |
| Controller disconnect | N/A: no gamepad target | N/A |

---

## 12. Accessibility

- **Contrast**: labels Snow on panel 13.79:1; muted hint/help Snow shade on panel
  10.75:1; CheckButton text Snow; focus gold 10.95:1.
- **Targets**: slider and all toggles are 400×44; Back is 400×44.
- **Focus**: gold ring; volume slider focused on open.
- **Non-colour cues**: every toggle shows `On` / `Off` text; the check mark is a second
  cue. The slider has no numeric value, which is a gap for players who cannot judge
  loudness by ear.
- **Reduced motion**: the setting removes non-essential motion; it must remain usable
  with the setting on (it is).
- **Colourblind patterns**: the setting is optional, but the non-colour cues that matter
  most (windows, flying, boss, targeting words) are always on.
- **Text size**: help text is 13 px at 720p, below the 18 px PC baseline; labels are
  16 px.
- **Screen reader**: no AccessKit path; slider value and toggle state are visual only.

---

## 13. Localization Considerations

- Labels: `Settings`, `Master volume`, `Mute: {On/Off}`, `Reduced motion: {On/Off}`,
  `Colourblind patterns: {On/Off}`, `Back`.
- Help text is 94 English characters:
  `Reduced motion stops slides, shake and trails. Patterns add written shapes to critical states.`
  A 40% expansion will add several lines; the 480×430 panel must grow or scroll.
- `On`/`Off` are dynamic; translate both and keep them short.
- `Colourblind` uses British spelling in the source; keep the locale strategy consistent
  with the rest of the UI.
- All copy is hard-coded; no `tr()` tables exist.

---

## 14. Acceptance Criteria

- [ ] Opening Settings from the menu shows a 480×430 panel over the ink 0.84 dim, with
      focus on the volume slider; `Back` and `Esc` return to the menu and focus the menu
      `Settings` button.
- [ ] Opening Settings from pause keeps the run paused; `Back` and `Esc` return to the
      pause dialog and focus its `Settings` button.
- [ ] The volume slider ranges 0.0–1.0 in 0.01 steps and changes the master output
      immediately.
- [ ] Mute shows `Mute: Off` / `Mute: On`, does not overwrite the volume value, and
      silences the master bus.
- [ ] Reduced motion shows `Reduced motion: Off` / `On` and removes projectile trails,
      impact sparks/expansion and flying-enemy bob.
- [ ] Colourblind patterns shows `Colourblind patterns: Off` / `On` and adds the family
      letter + hatch to build cards.
- [ ] Tab moves through volume → Mute → Reduced motion → Colourblind patterns → Back with
      a visible focus ring; every control is at least 44 px tall.
- [ ] All settings persist across relaunch under save record version 1.
- [ ] A failed save shows `Save failed (error N).` in danger text, and the label clears
      on the next successful save.
- [ ] All text pairs meet 4.5:1 at 1280×720.
- [ ] Compact acceptance (blocked until implemented): at 375×667 the panel fits the
      viewport, controls stack full-width, and every target is at least 44 px tall.

---

## 15. Open Questions and Gaps

| # | Question / gap | Impact | Owner |
|---:|---|---|---|
| 1 | Design copy lists `Master volume`, `SFX volume`, `Music volume`; the Godot panel implements only Master | Players cannot balance effects vs music; spec/code mismatch | UI programmer / audio |
| 2 | Save record only stores `volume`, not separate SFX/music values | Implementing the missing sliders needs a save-schema change (version bump or additive migration) | Rules / producer |
| 3 | Slider has no numeric percentage or value text | Players who cannot judge loudness by ear get no feedback; screen readers also get nothing | UI programmer |
| 4 | Colourblind mode only changes build cards; docs describe a broader cue set | The other cues are always on, so the setting under-delivers relative to copy | UX / UI programmer |
| 5 | Help text is 13 px and can overflow 430 px in translation | Layout and readability risk | UI programmer |
| 6 | No reset-to-defaults or text-size/remap controls | Excluded from v0.1.0; record as limitations | Producer |
| 7 | Compact reflow is not implemented; 375 px scales the whole panel to 29.3% | Unusable on narrow windows | UI programmer |
| 8 | Resolved: save write failure shows a `Save failed (error N).` danger label (`settings_panel.gd:142-147`) | Player sees the failure and can retry; no silent loss | UI programmer |
