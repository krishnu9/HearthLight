# Accessibility Requirements

> **Status**: In Design
> **Author**: user + designer
> **Last Updated**: 2026-12-03
> **Accessibility Tier Target**: Standard (project-scoped; see the commitment below)
> **Platform(s)**: macOS desktop (Godot 4.7.2)
> **External Standards Targeted**:
> - WCAG 2.1 Level AA — contrast, focus visibility, keyboard operation
> - Game Accessibility Guidelines — keyboard, colour, motion, readability
> - Xbox Accessibility Guidelines (XAG) — reference only; Xbox is not a target
> - Apple / macOS accessibility — reference only; no platform certification target
> **Accessibility Consultant**: None engaged
> **Linked Documents**: `docs/GDD.md` §11, `godot/DESIGN-CONCEPT.md` §12, `production/godot-v0.1.0-scope.md` DOD-09/AC-14, `design/ux/hud.md`, `design/ux/build.md`, `design/ux/tower-panel.md`, `design/ux/waves.md`, `design/ux/endings.md`, `design/ux/settings.md`
> **Template**: Accessibility Requirements

> **Scope**: This document is the project-wide accessibility commitment for the
> Godot v0.1.0 build. Per-screen consequences live in the UX specs; this file
> defines the floor, the audit method, and the known gaps. It does not cover the
> browser/Phaser build, which is a design reference only.

---

## Accessibility Tier Definition

### Tier Definitions

This project uses the CCGS tier labels with an explicit, testable feature list. The
commitment is the feature list, not the label alone.

| Tier | Core commitment | Typical effort |
|---|---|---|
| **Basic** | Readable text at the target resolution; no information conveyed by colour alone; master volume and mute; no strobe/photosensitivity risk. | Low |
| **Standard** (chosen) | All of Basic, plus: a complete keyboard-only path through build, upgrade, sell, targeting, speed, pause, settings and endings; 4.5:1 text contrast; 44×44 logical pointer targets at the base resolution; visible focus with focus return from modals; reduced-motion mode; colourblind shape/pattern cues; settings persisted across relaunch. | Medium |
| **Comprehensive** | All of Standard, plus: full input remapping, screen-reader support for menus and HUD, adjustable text size, independent SFX/music volume, mono audio, HUD repositioning, visual indicators for every gameplay-critical sound. | High |
| **Exemplary** | All of Comprehensive, plus: full subtitle/caption customization, high-contrast mode, cognitive-load assist tools, tactile alternatives for audio-only cues, external third-party audit. | Very high |

> **Important scope note**: The generic CCGS Standard tier often includes remapping and
> adjustable text size. This project's Standard is deliberately scoped to the feature
> list above. If the pipeline applies the generic definition, this build is below that
> generic bar; the producer must either approve this scoped definition or schedule the
> missing features. The gap is recorded in Known Intentional Limitations and Open
> Questions.

### This Project's Commitment

**Target Tier**: **Standard (project-scoped)**

**Rationale**: HearthLight is a fixed-lane tower defence played with a keyboard on
macOS, with no voice acting, no gamepad target, no touch target, and a 20-wave run that
can be paused at any time. The genre's main barriers are not twitch execution but
legibility: colour-coded window/enemy states, small status text at 720p, projectile and
impact motion, and the need to inspect several values while spending gold. The Standard
scope addresses those barriers directly: the full game is completable without a pointer,
all documented text pairs meet 4.5:1, every pointer target is 44×44 at the base
resolution, focus is visible and restored, reduced motion is a persistent setting, and
colourblind cues add shape and pattern rather than hue alone. Comprehensive/Exemplary
features (remapping, screen reader, text scaling, independent buses, external audit) are
not achievable within v0.1.0's placeholder-presentation budget. Dropping to Basic would
remove the keyboard-only path, reduced motion and colourblind cues — the three features
most likely to determine whether a player can finish the night.

**Features explicitly in scope (beyond the Basic baseline)**:
- Full keyboard-only completion of Menu → 20 waves → Victory/Defeat → Restart/Menu.
- Reduced-motion and colourblind-pattern settings, persisted with save record version 1.
- Focus visibility and focus return from pause/settings modals.
- 44×44 logical targets at 1280×720.

**Features explicitly out of scope**:
- Full input remapping (including gamepad), screen-reader/AccessKit output, adjustable
  text size, independent SFX/music buses, mono audio, high-contrast mode, HUD
  repositioning, difficulty assists, one-hand mode, and an external audit. Each is listed
  in Known Intentional Limitations with its impact and mitigation.

---

## Visual Accessibility

| Feature | Target tier | Scope | Status | Implementation notes |
|---|---|---|---|---|
| Text contrast — body and UI | Standard | All HUD, menus, dialogs | Implemented | 4.5:1 minimum; measured pairs below |
| Large text / icon contrast | Standard | Titles, icons, focus rings | Implemented | 3:1 minimum; `Victory`/`Defeat`/gold titles exceed it |
| Minimum text size — PC | Standard | All UI | Partial | 12–16 px at 720p; 18–24 px after 1.5× scale at 1080p; no text-size setting |
| No colour-only information | Standard | All gameplay states | Implemented | Window dot/cross, fly/boss glyphs, family letters/hatch, written target modes |
| Colourblind patterns | Standard | Build cards; always-on cues elsewhere | Implemented | Setting adds family letter + hatch; windows/glyphs are always on |
| Visible focus | Standard | All interactive controls | Implemented | 2 px gold focus ring; primary amber CTA caveat below |
| Reduced motion | Standard | Projectiles, impacts, flying bob | Implemented | Setting removes trails, sparks/expansion and bob; movement/state changes remain |
| Text resizing to 200% | Comprehensive | All UI | Not implemented | No text-size setting; fixed labels |
| High-contrast mode | Comprehensive | Menus/HUD | Not implemented | Palette is fixed |
| HUD scale / opacity / repositioning | Comprehensive | HUD | Not implemented | No controls |
| Photosensitivity / strobe | Basic | All VFX | Implemented | No strobe or full-screen flashes; impact arcs are brief and low-frequency |
| Subtitles / captions | Basic | Spoken content | N/A | No voice or dialogue in v0.1.0 |

### Measured Text Contrast Pairs

The values below are the documented pairs used by the theme and the browser reference
tokens; the same hex values are used in `godot/ui/ui_theme.gd`. Every ordinary-text pair
is at least 4.5:1.

| Text | Background | Ratio | Use |
|---|---|---:|---|
| Snow `#e8f0ff` | Panel `#1a2238` | 13.79:1 | Body and HUD text |
| Snow | Card `#202a42` | 12.46:1 | Build card and button text |
| Snow shade `#c6d6f2` | Panel | 10.75:1 | Secondary text, tooltips, help |
| Snow shade | Card | 9.72:1 | Card role line |
| Hearth amber `#f2a33c` | Panel | 7.58:1 | Kicker and amber labels |
| Hearth amber | Card | 6.85:1 | Amber accent text |
| Danger `#ffb3bd` | Panel | 9.35:1 | `Defeat`, shortfall, refusal |
| Danger | Card | 8.45:1 | `Need {shortfall}g` |
| Frost `#7fdbff` | Panel | 10.14:1 | Frost accents |
| Lantern gold `#ffd166` | Panel | 10.95:1 | Titles, focus ring, lit windows |
| Ink `#070a12` | Amber button `#f2a33c` | 9.50:1 | Primary button text |
| Ink | Lantern gold `#ffd166` | 13.72:1 | Text on gold |
| Snow | Toast `#121a2c` | 15.16:1 | Toast text |
| Snow | Danger badge `#7c2030` | 8.71:1 | Danger badge text |
| Ink | Snow `#e8f0ff` | 17.28:1 | Text on snow |

**Non-text accent**: `bloodEmber` `#d1495b` is 3.62:1 on the panel. It is used for
borders, icons, spawn arrows and danger accents only; it is never body text. Danger body
text uses `#ffb3bd`.

**Focus-ring caveat**: the global focus ring is lantern gold. On the dark panel this is
10.95:1 and clearly visible. The amber primary `New Run` button overrides it with a
3 px ink ring (`godot/scenes/menu.gd:97-98`) and ink focus text (`:93`); the base gold
ring remains the default on dark surfaces. Resolved.

### Colour-as-Only-Indicator Audit

| Location | Colour signal | What it communicates | Non-colour backup | Status |
|---|---|---|---|---|
| Window marks | Gold vs dark | Lit vs lost window | Lit has a centre dot; lost has a diagonal cross; count text | Resolved |
| Village panes | Gold vs dark | Lit vs lost window | Same dot/cross plus count | Resolved |
| Flying enemies | Marker/colour | Air target | Wing glyph `ᛉ` in preview | Resolved |
| Boss | Red accent | Boss enemy | Diamond `◆`, `◆ Boss this wave`, boss name | Resolved |
| Tower cards | Family accent | Which tower family | Silhouette + name; colourblind letter `L/C/F/S` + hatch | Resolved |
| Armed card | Gold outline | Armed state | `ARMED` text + outline | Resolved |
| Affordability | Danger text | Cannot afford | `Need {shortfall}g` text + toast | Resolved |
| Targeting mode | None | Current target rule | Always a word (`Target: First`) | Resolved |
| Speed | Pressed tint | Current speed | `1×`/`2×`/`3×` text + pressed state | Resolved |
| Selected tower | Gold ring | Selection | Board range ring + panel text | Resolved |
| Victory vs defeat | Gold vs danger title | Outcome | Words `Victory` / `Defeat` + different body copy | Resolved |
| Leak / low windows | Red toast | Window lost | Count text + marks + village pane | Resolved |

### Motion and Size

- **Reduced motion** removes projectile trails, impact sparks/expansion and flying-enemy
  bob. It does not remove lane movement, projectiles or state changes; those are necessary
  to read the game.
- No screen shake is implemented. No panel slides, parallax or looping menu animation
  exist.
- **Pointer targets at 1280×720**:

| Control | Size |
|---|---|
| Speed buttons | 44×44 |
| Pause | 68×44 |
| Build card | 270×54 |
| Start wave | 120×44 |
| Call early | 125×44 |
| Target / Upgrade / Sell | 230×44 |
| Pause dialog buttons | 360×48 |
| Settings slider / toggles / Back | 400×44 |
| Ending buttons | 190×52 |

All meet 44×44 at the base resolution. With `aspect="keep"`, a 1024×768 window scales
the UI to 0.80 and a 44 px target becomes 35.2 physical px; at 800×600 it becomes
27.5 px. This is a platform-adaptation failure, not a token failure, and is recorded
below.

---

## Motor Accessibility

| Feature | Target tier | Scope | Status | Implementation notes |
|---|---|---|---|---|
| Full keyboard-only path | Standard | Entire run | Implemented | `1`–`4`, arrows, Enter, `[`/`]`, U/S/T/F, Space, Esc/P, Tab |
| Pointer targets ≥44×44 | Standard | All controls | Implemented at 1280×720 | Physical size shrinks below base; compact not implemented |
| Full input remapping | Comprehensive | All inputs | Not implemented | Fixed bindings; no rebind screen |
| Input method switching | Standard | PC | Partial | Keyboard and mouse both work; no gamepad target |
| Toggle vs hold | Standard | All actions | N/A | No hold inputs; all actions are discrete |
| Rapid-input alternatives | Standard | Combat | N/A | No mashing or combo inputs; towers fire automatically |
| Timing adjustments | Standard | Prep clock | Implemented | Prep clock is 20 game-seconds, pauses, and can be skipped; no QTEs |
| One-hand mode | Comprehensive | All actions | Partial | No chords; keys are spread across the keyboard; no dedicated one-hand layout |
| Gamepad / touch | N/A | — | Not supported | `project.yaml` primary input is Keyboard; macOS target |
| HUD repositioning | Comprehensive | HUD | Not implemented | Fixed rail |

**Keyboard-only path**: Menu → `New Run` → preparation → arm with `1`–`4` → arrows →
`Enter` → select with `[`/`]` → `U`/`S`/`T` → `F` speed → `Space` early call → `Esc`/`P`
pause → Tab to Settings → Back → ending Restart/Menu. Every primary verb is reachable
without a pointer. There are no required chords and no hold durations.

---

## Cognitive Accessibility

| Feature | Target tier | Scope | Status | Implementation notes |
|---|---|---|---|---|
| Pause anywhere | Basic | All gameplay | Implemented | `P`/`Esc`; pause freezes prep, spawns, movement, combat and projectiles |
| Persistent help / tutorial recall | Standard | Keyboard help | Partial | Menu shows a one-block keyboard hint; no in-game help screen or recall |
| Objective clarity | Standard | Wave/prep | Implemented | Wave number, clock, preview tag and group counts |
| Reading time for auto-dismissing messages | Standard | Toasts | Partial | Toasts last 2.8 s; refusals and leaks are actionable and can disappear before a slow reader finishes |
| Difficulty options | Standard | Run | Not implemented | One tuned night, no difficulty selection (intentional scope) |
| Cognitive-load visibility | Comprehensive | HUD | Partial | Four families, five target modes, 20 waves; preview and pause reduce load; no explicit load indicator |
| Navigation assists | Standard | World map | N/A | One fixed map, no navigation system |
| No timed input that cannot be paused | Standard | All | Implemented | Pause is available; prep clock pauses |

**Cognitive load note**: the game asks the player to track gold, windows, wave number,
prep time, four tower families, five target modes and the next enemy mix. The preview,
the selected-tower panel and pause are the load-reduction tools. No system requires
simultaneous tracking of more than four values at once during a wave; the top bar is the
highest-density surface.

---

## Auditory Accessibility

| Feature | Target tier | Scope | Status | Implementation notes |
|---|---|---|---|---|
| Visual equivalent for gameplay-critical sound | Standard | All critical SFX | Implemented | Every sound has a visual state change (see audit) |
| Independent volume controls | Basic (scoped) | Master / SFX / Music | Partial | Master volume + mute only; SFX/Music buses exist but are not exposed |
| Mono audio | Comprehensive | Global | N/A | No spatial audio; tones are mono `Vector2(sample, sample)` |
| Subtitles | Basic | Voice | N/A | No voice or dialogue |
| Closed captions for SFX | Comprehensive | Critical SFX | N/A | No speech; visual backups cover critical sounds |
| Hearing-aid frequency compatibility | Standard | Tones | Partial | Generated tones are simple sine waves; no high-frequency-only critical cue |

### Gameplay-Critical SFX Audit

| Sound | What it communicates | Visual backup | Caption required | Status |
|---|---|---|---|---|
| Build tone | A tower was placed | Tower appears; build toast; gold changes | No | Resolved |
| Upgrade tone | Tier increased | Panel stats/label update; toast | No | Resolved |
| Sell tone | Tower removed and refunded | Tower disappears; refund toast | No | Resolved |
| Shot tone | A tower fired | Projectile visible; impact | No | Resolved |
| Impact tone | A hit landed | Impact ring/arc visible | No | Resolved |
| Leak tone | A window was lost | Window mark darkens with cross; leak toast; village pane | No | Resolved |
| Wave-start tone | A wave began | Clock changes; wave toast; story banner on 1/10/20 | No | Resolved |
| Wave-clear tone | A wave ended | Clear toast; prep clock returns | No | Resolved |
| Victory / defeat tones | The run ended | Ending overlay with title/body | No | Resolved |
| Boss-death tone | The Horned Hunter died | Boss removed; `The Horned Hunter falls. +100g` toast | No | Resolved |

No sound carries information that is absent from the screen. Audio is optional; silence
is a valid v0.1.0 delivery.

---

## Platform Accessibility API Integration

| Platform | API / standard | Features planned | Status | Notes |
|---|---|---|---|---|
| macOS (desktop) | macOS Accessibility / VoiceOver | Menu/HUD labels and values exposed to the system | Not started | Godot 4.7 AccessKit integration is not wired into this build; VoiceOver receives no UI tree |
| macOS (system) | Reduce Motion / Increase Contrast | Read the OS preference and mirror it into the in-game setting | Not started | The game exposes its own toggles but does not read the OS preference |
| Windows / Linux (PC) | AccessKit / Narrator / Orca | Menu announcements | N/A | Not target platforms |
| Xbox / PlayStation / Switch | XAG / Sony / Nintendo guidelines | — | N/A | Not target platforms |
| Steam | Steam Input / accessibility features | — | N/A | Not a target distribution surface |

No platform accessibility API is required for macOS distribution, but the absence of a
UI accessibility tree is a real limitation for VoiceOver users and is recorded below.

---

## Per-Feature Accessibility Matrix

| System | Visual concerns | Motor concerns | Cognitive concerns | Auditory concerns | Addressed | Notes |
|---|---|---|---|---|---|---|
| HUD / status | 12–16 px labels at 720p; colour-coded window marks | None (read-only) | Gold/windows/wave/clock density | Leak/wave sounds | Partial | Contrast and non-colour cues pass; text size and screen reader do not |
| Build bar | Family accents; shortfall colour | 44×54 cards; hotkeys | Four families and costs | Build tone | Partial | Keyboard path works; compact grid absent |
| Tower panel | 12 px stats; disabled upgrade | 230×44 buttons | Stats + upgrade + refund + target | Upgrade/sell tones | Partial | Disabled affordability has no reason; text size gap |
| Wave controls / preview | 12 px preview; fly/boss glyphs | 44 px buttons; Space/F | Preview mix + clock + early-call trade-off | Wave tones | Partial | Keyboard path works; no countdown announcement |
| Pause / settings | 13 px help; slider has no value | 44 px controls | Four controls, save with 0.25 s volume debounce | None critical | Partial | Focus return works; missing SFX/Music; slider feedback gap |
| Endings | 16 px result; colour title | 190×52 buttons | Low | Victory/defeat tones | Partial | Exact copy and focus pass; compact and screen reader fail |
| Combat / board | Enemy/projectile motion; colour cues | Keyboard placement; no pointer required | Lane coverage + targeting | Shot/impact/leak tones | Partial | Reduced motion works; no screen reader description of board state |
| Save / persistence | — | — | Settings recall | — | Implemented | Versioned local record; `Save failed (error N).` label on write failure (`settings_panel.gd:142-147`) |

---

## Accessibility Test Plan

| Feature | Test method | Test cases | Pass criteria | Responsible | Status |
|---|---|---|---|---|---|
| Text contrast | Automated measurement from theme tokens | All 15 documented pairs | All body text ≥4.5:1; large text/icons ≥3:1 | UX | Measured (see table) |
| Keyboard-only run | Manual, no pointer | Menu → 20 waves → ending → restart/menu | Every action reachable; visible focus; no unreachable control | QA | Not yet executed |
| Focus order and return | Manual | HUD, pause, settings from menu and pause, ending | Focus order matches specs; modal close restores origin; no focus escape | QA | Not yet executed |
| 44×44 targets | Manual/automated at 1280×720 | Every button, card, slider, tab | All ≥44×44 logical px | UX | Inspected in code; runtime not captured |
| Reduced motion | Manual | Enable, play a wave, fire all four towers, take leaks | No trails, impact sparks/expansion or flying bob; state still readable | QA | Not yet executed |
| Colourblind simulation | Manual simulation on captures | HUD, build cards, preview, endings | No information lost without hue; dot/cross, glyphs, letters, words present | UX | Not yet executed |
| Resolution sweep | Manual at 1280×720, 1920×1080, 2560×1440, 1024×768, 800×600 | All screens | No clipping/overlap; letterbox only where expected | QA | Not yet executed |
| Compact 375×667 | Manual | HUD, sheet tabs, settings, ending | Reflow present; 44 px targets; no scroll for four cards | QA | Blocked: not implemented |
| Screen reader | Manual with VoiceOver | Menu, settings, HUD, ending | Controls announced with role/name/state | UX | Blocked: no AccessKit |
| Save/relaunch | Manual | Change all settings, relaunch | Values persist; best run persists | QA | Not yet executed |
| User testing — keyboard/motor | User testing | Full run with keyboard-only participant | Completes the run without pointer; no key chord required | Producer | Not scheduled |
| User testing — low vision | User testing | Full run at 720p and 1080p | Reads status and preview without zoom | Producer | Not scheduled |

### v0.1.0 Compliance Checklist

- [ ] All ordinary text pairs are at least 4.5:1 (15 measured pairs in this document).
- [ ] Every pointer target is at least 44×44 logical px at 1280×720.
- [ ] Every interactive control has a visible focus indicator; modal close restores focus
      to the control that opened it.
- [ ] Reduced motion is a persisted setting that removes projectile trails, impact
      sparks/expansion and flying-enemy bob.
- [ ] Colourblind cues use shape/pattern: window dot/cross, flying wing `ᛉ`, boss diamond
      `◆`, tower family letter/hatch, written target modes.
- [ ] A keyboard-only player can complete Menu → 20 waves → Victory/Defeat → Restart/Menu.
- [ ] No gameplay state is conveyed by hue alone.
- [ ] Compact reflow and screen-reader output are explicitly **blocked** until implemented;
      they must not be claimed as passing.

---

## Known Intentional Limitations

| Feature | Tier required | Why not included | Risk / impact | Mitigation |
|---|---|---|---|---|
| Compact / narrow-window reflow | Comprehensive | v0.1.0 builds one 1280×720 layout with `aspect="keep"`; no responsive branch | At ≤700 px the UI scales to 29–55% and becomes unreadable; 44 px targets shrink | Documented as a release gap; implement the bottom-sheet contract before claiming compact support |
| Adjustable text size / 200% resize | Comprehensive | No text-size system; labels are fixed | Low-vision players cannot enlarge 12–16 px HUD text at 720p | Use 1080p window for 1.5× scale; record for post-v0.1.0 |
| Full input remapping | Comprehensive | No rebind screen; fixed `InputMap` | Players who cannot reach default keys cannot remap | Keyboard path uses no chords; record as a limitation |
| Screen reader / AccessKit | Comprehensive | No accessibility tree wired; custom `_draw()` card text has no semantic node | VoiceOver users get no HUD/menu output | Ensure all critical information is also visible text; record as a limitation |
| Independent SFX/music volume | Basic (generic) | Save record stores only `volume`; settings exposes only Master | Players cannot balance effects vs music; only global mute | Master + mute; plan schema change for separate buses |
| High-contrast mode | Comprehensive | Fixed palette | Players needing stronger contrast cannot switch | All documented pairs already ≥4.5:1; record as a limitation |
| HUD repositioning / opacity | Comprehensive | Fixed rail | Players with reduced peripheral vision cannot move status | HUD is edge-anchored; record as a limitation |
| Mono audio | Comprehensive | No spatial audio; tones are already mono | No impact for v0.1.0 | N/A |
| Tutorial/help recall | Standard | Menu hint only; no help screen | Players who forget shortcuts must return to menu | Keyboard hint is on the menu; add an in-game help screen post-v0.1.0 |
| Actionable toast duration | Standard | Toasts are 2.8 s | Slow readers may miss a refusal/leak message | Window marks and board state persist; consider 5 s for actionables |
| Primary CTA focus ring | Standard | Resolved: `New Run` uses a 3 px ink ring (`menu.gd:97-98`) with ink focus text (`:93`); the base gold ring remains for dark surfaces | No remaining low-contrast focus gap | Keep the ink override on amber primary buttons |
| Gamepad / touch | N/A | Not target inputs | Players who need a gamepad cannot play | Scope decision; record as a limitation |
| External accessibility audit | Exemplary | No budget/consultant | Unknown unknowns remain | Internal checklist only; schedule an audit post-v0.1.0 |

---

## Audit History

| Date | Auditor | Type | Scope | Findings summary | Status |
|---|---|---|---|---|---|
| 2026-12-03 | Internal — designer | Code and document audit | Contrast pairs, target sizes, keyboard path, reduced motion, colourblind cues, compact behavior | Contrast passes on all 15 documented pairs; keyboard path is complete in code; 44 px targets pass at 1280×720; compact reflow, screen reader, text scaling, SFX/Music sliders and primary-CTA focus ring are open | In Progress |

No external audit or user testing has been performed.

---

## External Resources

| Resource | URL | Relevance |
|---|---|---|
| WCAG 2.1 | https://www.w3.org/TR/WCAG21/ | Contrast, focus, keyboard, resize |
| Game Accessibility Guidelines | https://gameaccessibilityguidelines.com | Game-specific checklist by category and cost |
| Xbox Accessibility Guidelines (XAG) | https://learn.microsoft.com/gaming/accessibility/guidelines | Reference for text size/contrast targets |
| AbleGamers Player Panel | https://ablegamers.org/player-panel/ | User testing with disabled players |
| Colour Blindness Simulator (Coblis) | https://www.color-blindness.com/coblis-color-blindness-simulator/ | Verify colourblind cues on captures |
| Apple Accessibility | https://www.apple.com/accessibility/ | macOS VoiceOver / Reduce Motion reference |
| Godot accessibility | https://docs.godotengine.org/en/stable/tutorials/ui/accessibility.html | Engine accessibility status and AccessKit notes |

---

## Open Questions

| Question | Owner | Deadline | Resolution |
|---|---|---|---|
| Does the producer accept the project-scoped Standard tier, or is the generic Standard (remapping + text scaling) required? | producer | Before Pre-Production gate | Unresolved |
| When will the compact bottom-sheet layout be implemented? | UI programmer | Before release | Unresolved |
| Should the save schema add `sfx_volume` / `music_volume` in v0.1.0 or defer? | rules / producer | Before release | Unresolved |
| Can Godot 4.7 AccessKit expose the HUD/menu tree on macOS in this build? | UI programmer | Before release | Unresolved |
| Should actionables (refusals, leaks) stay for 5 s instead of 2.8 s? | UX | Before release | Unresolved |
| Should the game read macOS Reduce Motion / Increase Contrast and mirror the in-game toggles? | UI programmer | Post-v0.1.0 | Unresolved |
| What is the localization budget for 40% text expansion in cards, panel and help text? | producer | Before localization | Unresolved |
| Will an external accessibility audit be scheduled? | producer | Post-v0.1.0 | Unresolved |
