# Interaction Patterns — HearthLight v0.1.0

> **Status**: APPROVED (2026-12-05; 3C revision + post-correction re-review, see `ux-review-2026-12-05.md`).
> **Scope**: Godot desktop build; 1280×720 base viewport, 16:9; keyboard primary, mouse secondary; no gamepad or touch target.
> **Template**: Interaction Pattern Library
> **Platform Target**: macOS desktop; keyboard primary; mouse secondary; 1280×720 base, 16:9; no gamepad or touch target configured
> **Accessibility Tier**: Standard (project-scoped; see `design/accessibility-requirements.md`)
> **Source of Truth**: `design/ux/hud.md`, `build.md`, `tower-panel.md`, `waves.md`, `endings.md`, `settings.md`; `design/accessibility-requirements.md`; `docs/UI.md`; `docs/GDD.md`

This document names the reusable interaction patterns the UX specs share. The
per-screen specs in `design/ux/` remain authoritative for layout and copy. Where
a spec is silent, the row says **Open**; this library does not invent a mechanic,
key, string or number to fill the hole.

**Design direction.** The board is the game; the HUD is a lit windowsill around
it. The tone is candlelit folk horror: indigo night, snow, iron and lantern
gold, with a calm workbench rather than a cockpit. The constraints are a fixed
1280×720 board, keyboard-first play, mouse as an alternate path, and no
gamepad/touch build. The memorable differentiator is that every state is
**legible as a word and a shape, not a hue**: `ARMED`, `Need {shortfall}g`,
`Target: First`, `Victory`, lit-window dots and lost-window crosses.

## Global model

- **Selection is explicit.** A tower type is *armed*, a placed tower is
  *selected*, and a board cell is *hovered*. Each state has a visible outline,
  a shape cue and a text label; colour is never the only signal.
- **One modal owner.** Pause, Settings, and endings are modal: the surface below
  stops taking input, focus is trapped in the top modal, and closing restores
  focus to the control that opened it.
- **Focus is visible.** Every keyboard-focusable control shows a high-contrast
  focus ring. The intended primary amber CTA treatment is an ink or snow outer
  ring so the ring remains visible on the amber fill. The menu overrides the
  amber `New Run` CTA with a 3 px ink ring and ink focus text
  (`godot/scenes/menu.gd:97-98`, `:93`); the base gold ring remains the default
  for dark surfaces.
- **Feedback is transient.** Toasts last 2.8 s and the story banner lasts 5.0 s.
  Neither takes focus or blocks the board. The banner has no controls inside; it
  auto-dismisses at 5.0 s and can be dismissed early by Space during a
  wave or a board click. `hud.md` specifies the same triggers. The browser
  reference's Dismiss control is not carried into this build (`hud.md` gap 14).
- **Keyboard parity.** Every build, upgrade, sell, targeting, speed, pause,
  settings and ending action is reachable without a pointer. Pointer input is
  an alternate path, not a requirement.
- **Two input surfaces, one owner.** The HUD owns keyboard shortcuts while
  gameplay owns the board pointer. When a modal is open, only the top modal
  accepts input; otherwise the HUD and board share input. The screen below a
  modal is hidden or made non-focusable.

### Camera, character, control (3C)

HearthLight has no avatar. Its 3C contract is therefore the board camera, the
player's board presence (placement cursor and selection), and the input/rules
layer that moves both.

| Layer | What it is in HearthLight | Interaction consequence |
|---|---|---|
| **Camera** | Fixed 1280×720 board view. Two roads enter from the west and merge at the gate. No pan, zoom, rotate, follow or screen-shake control is specified. The HUD is edge-anchored. | The camera never takes input. Board clicks pass through the HUD. Placement previews and selection/range rings are world-space and transient; they do not enter the HUD visual budget. |
| **Character** | No avatar. The player's presence is the placement cursor, the armed build card and the selected placed tower. | Arrow keys move the cursor while armed; mouse hover moves it to the hovered cell. `[` / `]` cycle placed towers. The player never walks, aims or collides. |
| **Control** | Keyboard primary, mouse secondary; discrete actions only. No gamepad or touch target. One modal owner. | Every verb has a keyboard path. `Esc`, `P`, `Space`, `Tab`, `Enter` and the letter/number shortcuts have surface-specific precedence. Key auto-repeat is ignored. |

## Pattern index

### Game-specific index

| # | Pattern | Surface | Primary input | Shared feedback |
|---:|---|---|---|---|
| 1 | Arm → place → confirm | Build cards, board cursor | `1`–`4`, arrows, `Enter`; mouse click | Card outline + `ARMED`; valid/invalid cell mark; build toast |
| 2 | Select a placed tower | Board, selected-tower panel | Click tower; `[` / `]` | Selection ring + range ring; panel text |
| 3 | Cycle targeting | Tower panel | `T`; `Target: {mode}` button | Written target mode |
| 4 | Speed and pause | Top bar, pause dialog | `F`, `P`, `Esc`; speed buttons | Pressed speed; `Paused` dialog |
| 5 | Early call | Rail, prep clock | `Space`; `Start wave` / `Call early` | Bonus label; early-call toast |
| 6 | Endings | Terminal overlay | `Tab`, `Enter` / `Space`; click | Exact title/body/result; victory/defeat tone |
| 7 | Settings | Modal from menu or pause | `Tab`, arrows, `Space` / `Enter`; click | `On`/`Off` labels; toggles persist immediately, volume after a 0.25 s debounce |

### Standard-control index

| Control | Variants / instances | Used in |
|---|---|---|
| Buttons | Primary, secondary, ghost, destructive/removal | All surfaces |
| Build card | Four selectable tower cards | Build rail |
| Segmented control | `1×` / `2×` / `3×` speed | Top bar |
| Slider | `Master volume` | Settings |
| Toggle | Mute, reduced motion, colourblind patterns | Settings |
| Modal / dialog | Pause, Settings, ending | Pause, menu, run end |
| Focus ring and traversal | Global focus order | HUD, all modals |
| Toast / banner | Event toast; authored story banner | Bottom-left, top-centre |
| Tooltip / keyboard hint | Hover/focus tooltips; menu shortcut hint | Build cards, speed, pause, early call; menu |
| List / cycle | Placed-tower cycle; target-mode cycle | Board, tower panel |

## Standard controls

These are the shared control contracts. "Immediate" means the state swaps in the
same frame; v0.1.0 specifies no UI tween, slide or bounce. Hover and pressed
transition styling is not itemised in the Godot specs; those cells say **Open**
rather than inventing a colour or duration.

### 3.1 Buttons — primary, secondary, ghost, destructive

**Anatomy.** A rectangular hit target with a single-line label, an optional
tooltip and an optional focus ring. Real sizes in this build: 44×44 (speed),
68×44 (top-bar Pause), 120×44 (`Start wave`), 125×44 (`Call early +{bonus}g`),
190×52 (ending), 230×44 (tower actions), 360×48 (pause dialog) and 400×44
(settings). Primary is defined by role and focus order, not by a required fill.

**Use when / Avoid when.** Use a button for a discrete, labelled action. Avoid a
button for a continuous value (slider), a small mutually exclusive set with a
persistent current value (segmented control) or a binary setting (toggle).

| Variant | Role | Real instances | Emphasis / notes |
|---|---|---|---|
| **Primary** | Commits the current intent; first focus in a modal when it is the safe default | `Resume`, `Restart`; `Start wave` and `Call early +{bonus}g` are a paired prep decision | The amber primary `New Run` uses a 3 px ink focus ring (`menu.gd:97-98`); the base gold ring remains for dark surfaces. Primary is a role, not a mandated fill. |
| **Secondary** | Alternate or exit action | `Settings`, `Menu`, `Back` | Same hit target, lower emphasis than the primary action. |
| **Ghost** | Utility action in a dense rail or top bar | `Pause` / `Resume` top-bar button, `Target: {mode}` | Still a full 44 px target; the label carries the action. |
| **Destructive / removal** | Removes a placed object; reversible only by rebuilding | `Sell — +{refund}g` | Sells for the exact floored refund and clears selection. There is no confirmation dialog. |

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default | No pointer/focus | Theme base fill and label | Button label | None |
| Hover | Pointer over | Theme hover cue (exact tint **Open**); tooltip where defined | Button label | None specified |
| Focus | `Tab` / `Shift+Tab`, or a modal opens on this control | 2 px lantern-gold ring, 8 px radius; focused text turns gold | Button label | None |
| Pressed | Pointer/key held, or a toggle is active | Theme pressed cue (exact tint **Open**); toggles stay visibly pressed | Button label | None specified (generic UI tone exists; trigger set **Open**) |
| Disabled | Action unavailable on this surface | Muted theme; skipped by `Tab`; no pointer activation | `Fully upgraded` for the final tower tier; Start/Call are visibly disabled during a wave | None |
| Selected | Toggle/segment only | Persistent pressed state plus a text cue | `1×` / `2×` / `3×`; `On` / `Off` | None specified |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Tab` / `Shift+Tab` | Move focus in the documented traversal order; disabled and hidden controls are skipped. |
| `Enter` / `Space` | Activate the focused button once. Key auto-repeat is ignored. |
| `Esc` | Closes the parent modal or cancels placement; it does not "press" a button. Ending modals ignore `Esc`. |
| Pointer click | Activate on click. Hover shows the tooltip; pointer hover is not a focus substitute. |
| Pointer outside | Does nothing. Settings and ending dims do not close on outside click; pause outside-click behaviour is **Open**. |

**Accessibility.** Every button is at least 44×44 logical px at 1280×720; the
smallest is the 44×44 speed button. Focus is visible and returns to the opener
on modal close. Disabled buttons are skipped by keyboard traversal and do not
need a refusal toast because they cannot be activated. The unaffordable build
card is deliberately **not** disabled: it remains focusable and explains the
shortfall. There is no screen-reader/AccessKit output in this build.

**Animation and sound.** State changes are immediate; no press animation or
focus tween is specified, and any hover transition is **Open**. Reduced motion
changes nothing in the button surface. The only generic UI cue in the 16-sound
list is `UI`; its per-button trigger set is **Open**. Successful build, upgrade
and sell actions use their own tones below.

### 3.2 Build card

**Anatomy.** 270×54 logical card: 8 px left accent, family silhouette, hotkey,
`{name} — {cost}g` on the first line, keeper role on the second line, optional
`Need {shortfall}g`, optional `ARMED` badge, and a tooltip
`{name} — {cost}g. {role}`. Four cards in the rail: `Lantern Post — 60g` /
`Wren · Lamplighter`, `Cider Barrel — 75g` / `Osric · Innkeeper`,
`Frost Bell — 70g` / `Maren · Bell-ringer`, `Silver Spear — 100g` /
`Sir Aldous · Knight`.

**Use when / Avoid when.** Use a build card to choose one tower family to arm
and place. Avoid using a card for maintenance of an existing tower; that is the
selected-tower panel.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default / affordable | `gold >= cost` | Family accent, silhouette, normal border | `{hotkey} {name} — {cost}g`; keeper role | None |
| Hover | Pointer over | Theme hover cue (**Open**) + tooltip | Tooltip `{name} — {cost}g. {role}` | None |
| Focus | `Tab` reaches the card | 2 px gold ring; focused text gold | Card copy | None |
| Pressed / armed | Card activation or `1`–`4` | Gold 2 px outline, `ARMED`, `button_pressed`; board cursor appears | `ARMED`; hotkey arm toast e.g. `Lantern Post armed. Choose an open cell.` | None specified for arming; placement uses build tone |
| Unaffordable | `gold < cost` | Danger `Need {shortfall}g`; card remains focusable and clickable | `Need {shortfall}g`; activation toast `Need {shortfall}g more gold.` | None |
| Wallet changed while armed | Kill bounty or other gold gain | Affordability/shortfall redraw; armed state persists | `ARMED` remains | None |
| Disabled | None in v0.1.0 | Unaffordable cards are not disabled | — | — |
| Selected | A placed tower is selected | Build list stays visible; no card is selected by tower selection | — | — |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `1`–`4` | Arm the matching tower; the same key again disarms. Auto-repeat is ignored. |
| `Tab` / `Shift+Tab` | Reach a card; activation with `Enter` / `Space`. |
| `Enter` after arming | Place on the current cursor cell when no button owns focus. |
| `Esc` | Disarm; no toast. |
| Pointer click | Arm/disarm. Clicking an invalid cell while armed refuses and keeps the tower armed; clicking a valid cell spends gold, builds, selects and disarms. |

**Accessibility.** Card text pairs are documented at 12.46:1 (Snow on card),
9.72:1 (role line) and 8.45:1 (`Need {shortfall}g`). The card is 270×54, well
above 44×44. Arming is conveyed by outline + `ARMED`, not colour. Family
identity has a silhouette at all times and a letter/hatch in colourblind mode.
The card's text is partly custom-drawn, so an accessible name would need to be
authored before screen-reader support; none exists in v0.1.0.

**Animation and sound.** Arming/disarming is immediate; there is no card slide,
bounce or pulse. Board previews redraw on cursor move: a valid cell uses a gold
corner mark, an invalid cell a diagonal cross. Reduced motion changes nothing
here. Arm feedback has no specified sound; a successful placement uses the
build tone.

### 3.3 Segmented control — speed

**Anatomy.** Three 44×44 toggle buttons in a row, labelled `1×`, `2×`, `3×`. The
current speed is pressed. Each has tooltip `Set game speed to {n}× ({key})`
where `{key}` is `Q`, `W`, or `E` (`godot/scenes/hud.gd:99-100`).

**Use when / Avoid when.** Use a segmented control for a tiny, mutually
exclusive set with a persistent current value. Avoid it for more than a few
options, free-form values, or actions that fire once rather than set a state.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default | Run starts at 1× | `1×` pressed; `2×` / `3×` unpressed | `1×` | None |
| Hover | Pointer over a speed | Theme hover cue (**Open**) + tooltip | `1×` / `2×` / `3×` | None |
| Focus | `Tab` reaches the segment | Gold focus ring on the segment | `1×` / `2×` / `3×` | None |
| Pressed / selected | Click, `F`, or a direct speed key | Current segment stays pressed; other segments release | `1×` / `2×` / `3×` | None specified |
| Disabled | Modal open / ending | Main HUD hidden; no speed control is focusable | — | — |
| Selected | Current speed | Persistent pressed state + label | `1×` / `2×` / `3×` | None |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `F` | Cycle 1× → 2× → 3× → 1×. This is the advertised cycle. |
| `Tab`, then `Enter` / `Space` | Focus and activate a speed segment. |
| Pointer click | Set that speed. |
| `Q` / `W` / `E` | **Advertised.** Physical Q/W/E are bound to `speed_1` / `speed_2` / `speed_3` and handled by the play input handler. They are named in the speed tooltip (`godot/scenes/hud.gd:100`) and in the menu hint `Q/W/E speed` (`godot/scenes/menu.gd:72`). `F` remains the documented cycle. |

**Accessibility.** Speed is conveyed by both a pressed state and the text
`1×` / `2×` / `3×`. Tooltips repeat the number. Each target is 44×44. There is
no screen-reader state announcement. Speed changes never change damage, fire
rate, spawn spacing or the prep clock's game-time length (`hud.md` §4.2).

**Animation and sound.** Immediate; no transition. No speed-change cue is
specified in the 16-sound list. Reduced motion changes nothing here.

### 3.4 Slider — master volume

**Anatomy.** `Master volume` label above a 400×44 horizontal slider with a
grabber, range 0.0–1.0 and step 0.01. There is no numeric percentage readout in
v0.1.0.

**Use when / Avoid when.** Use a slider for a bounded continuous value whose
result is immediately perceivable (volume). Avoid it when the player needs an
exact numeric entry; v0.1.0 has no such control.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default | Settings opens | Grabber at the saved value | `Master volume` | None |
| Hover | Pointer over track/grabber | Theme hover cue (**Open**) | `Master volume` | None |
| Focus | Settings opens (default focus) or `Tab` | Gold focus cue on the slider; exact ring geometry **Open** | `Master volume` | None |
| Pressed / dragging | Drag or arrow key | Grabber follows the value; audio changes immediately | `Master volume` | Audio output itself changes; no UI cue specified |
| Disabled | None in v0.1.0 | — | — | — |
| Selected | Not applicable | — | — | — |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Left` / `Right` | Decrease/increase by 0.01. |
| `Tab` / `Shift+Tab` | Move to Mute, Reduced motion, Colourblind patterns, Back. |
| Pointer drag / click | Set volume continuously; the grabber follows. |
| `Home` / `End` / `Page Up` / `Page Down` | Not bound in the project input map and not handled by the play input handler; whether Godot's `HSlider` defaults implement them is **Open**. |

**Accessibility.** The control is 400×44 and focused on open. The slider has no
numeric value, so a player who cannot judge loudness by ear gets no feedback;
this is a documented gap. There is no screen-reader value output. Volume and
mute are separate: muting does not overwrite the saved volume.

**Animation and sound.** The grabber tracks the value immediately; no tween.
Reduced motion changes nothing. No UI cue is specified; the audible result is
the feedback.

### 3.5 Toggle — mute, reduced motion, colourblind patterns

**Anatomy.** Three `CheckButton` rows, each 400×44, with a check mark and an
`On` / `Off` label: `Mute: Off` / `Mute: On`, `Reduced motion: Off` / `On`,
`Colourblind patterns: Off` / `On`.

**Use when / Avoid when.** Use a toggle for a binary setting that applies and
persists immediately. Avoid a toggle for a one-shot action; use a button.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default / off | Fresh save or saved off | Empty check mark; normal row | `Mute: Off`, `Reduced motion: Off`, `Colourblind patterns: Off` | None |
| Hover | Pointer over row | Theme hover cue (**Open**) | Same | None |
| Focus | `Tab` reaches the row | Gold focus ring | Same | None |
| Pressed / on | `Space` / `Enter` or click | Filled check mark; row stays on | `Mute: On`, `Reduced motion: On`, `Colourblind patterns: On` | None specified |
| Disabled | None in v0.1.0 | — | — | — |
| Selected | The setting is on | Persistent check mark + `On` | `…: On` | None |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Space` / `Enter` | Toggle the focused setting; save and apply immediately. |
| `Tab` / `Shift+Tab` | Move volume → Mute → Reduced motion → Colourblind → Back. |
| Pointer click | Toggle; immediate save. |
| `Esc` | Close Settings via Back; does not toggle. |

**Behaviour.**

| Toggle | Off | On | Effect |
|---|---|---|---|
| Mute | Audible at saved volume | Master bus muted | Volume value is retained; does not overwrite it |
| Reduced motion | Normal motion | Reduced motion | Removes projectile trails, impact sparks/expansion and flying-enemy bob; state changes remain |
| Colourblind patterns | Normal card treatment | Family letter + hatch on build cards | Window dot/cross, flying `ᛉ` and boss `◆` are always on, not conditional on this setting |

**Accessibility.** Every toggle shows `On` / `Off` text and a check mark, so
state is not colour-only. Rows are 400×44. Changes persist immediately; there is
no Apply or Cancel. No screen-reader state output exists. The help text explains
the two accessibility toggles:
`Reduced motion stops slides, shake and trails. Patterns add written shapes to critical states.`

**Animation and sound.** Immediate; labels and check marks update in place.
No toggle cue is specified. Reduced motion does not change the Settings panel
because the panel has no transition to remove.

### 3.6 Modal / dialog

**Anatomy.** A full-screen dim, a centred `PanelContainer`, a title, optional
body/help text, and one or more actions. The surface below is hidden or made
non-focusable; focus is trapped in the top modal.

| Modal | Panel | Dim | Initial focus | Actions |
|---|---|---|---|---|
| Pause | 420×320, centred | Ink at 0.78 | `Resume` | `Resume`, `Settings`, `Menu` (360×48 each) |
| Settings | 480×430, centred | Ink at 0.84 | Volume slider | Volume, Mute, Reduced motion, Colourblind patterns, `Back` (400×44) |
| Ending | 660×410, centred | Ink at 0.86 | `Restart` | `Restart`, `Menu` (190×52 each) |

**Use when / Avoid when.** Use a modal when the player must resolve or
acknowledge the state before returning to play (pause, settings, ending). Avoid
a modal for transient feedback, toasts or information that can coexist with the
board.

**States.**

| State | Trigger | Visual | Copy | Focus |
|---|---|---|---|---|
| Closed | Normal play/menu | No dim, no panel | — | Origin control remains focused |
| Hover | Pointer over the dim/panel | No modal-level hover; child actions own their hover cue | — | Unchanged |
| Opening | Opener activated | Appears immediately; no fade/slide | Modal title | First control receives focus |
| Open | Modal owns input | Dim + panel; origin hidden/non-focusable | Modal copy | Focus trapped inside |
| Focus | `Tab` inside the modal | Gold ring on the focused child action | Child label | Trapped inside |
| Pressed | A modal action is activated | Theme pressed cue | Button label | Remains on the pressed action until the surface changes |
| Disabled | No modal action is disabled in v0.1.0 | — | — | — |
| Closing | `Back`, `Resume`, `Esc`, `Restart`, `Menu` | Disappears immediately | — | Focus returns to opener; terminal endings have no return |
| Terminal | Victory/Defeat | Static panel; `Esc` ignored; outside click ignored | Exact ending copy | Restart or Menu only |
| Selected | Not applicable at the modal level | — | — | — |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Tab` / `Shift+Tab` | Cycle within the top modal only; hidden origin controls are skipped. |
| `Enter` / `Space` | Activate the focused action. |
| `Esc` | Pause: close. Settings: same as Back. Ending: no action. |
| Pointer click | Activate panel controls. Clicking the dim does not close Settings or the ending; pause outside-click is **Open**. |

**Accessibility.** The origin surface is hidden before the modal opens, so no
control behind it is focusable. Closing restores focus to the opener:
`Pause` → top-bar Pause; Settings from pause → pause `Settings`; Settings from
menu → menu `Settings`. Pause hides the main HUD; Settings hides the pause/menu
content; endings hide the HUD completely. All modal text pairs are at least
9.35:1 on the panel. There is no screen-reader dialog announcement.

**Animation and sound.** Modal open and close are immediate; there is no fade,
slide or scale, and reduced motion changes nothing. No modal open/close cue is
specified. Victory/defeat tones fire at run end, not on the dialog's first frame.

### 3.7 Focus ring and traversal order

**Anatomy.** A 2 px lantern-gold border with an 8 px radius on Buttons and
CheckButtons; focused button text turns gold. The amber primary CTA uses a 3 px
ink outer ring (`godot/scenes/menu.gd:97-98`) and ink focus text (`:93`); the
base gold ring remains the default on dark surfaces. The slider uses a gold
focus cue; its exact ring geometry is **Open**.

**Use when / Avoid when.** Use the focus ring on every keyboard-operable
control. Never use hover as the only focus indicator, and never hide focus in a
modal.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default / unfocused | No focus | Theme base | — | None |
| Hover | Pointer over | Theme hover cue; not a focus substitute | — | None |
| Focus | `Tab`, `Shift+Tab`, or modal open | 2 px gold ring; gold text on buttons | — | None |
| Pressed | Focused control activated | Theme pressed cue | — | None specified (generic UI tone exists; trigger set **Open**) |
| Disabled | Control unavailable | Muted; skipped by traversal | — | None |
| Selected | Toggle/segment/card active | Persistent pressed/armed state | `ARMED`, `1×` / `2×` / `3×`, `On` | None |

**Traversal order (desktop, hidden controls skipped).**

| Order | Control |
|---:|---|
| 1–3 | `1×`, `2×`, `3×` speed |
| 4 | `Pause` / `Resume` |
| 5–8 | Lantern Post, Cider Barrel, Frost Bell, Silver Spear cards |
| 9 | `Start wave` |
| 10 | `Call early +{bonus}g` |
| 11 | `Target: {mode}` (selection only) |
| 12 | `Upgrade to {tier} — {cost}g` / `Fully upgraded` (selection only) |
| 13 | `Sell — +{refund}g` (selection only) |
| 14–16 | Pause `Resume`, `Settings`, `Menu` |
| 17–21 | Settings volume, Mute, Reduced motion, Colourblind patterns, `Back` |
| Ending 1–2 | `Restart`, `Menu` (separate terminal surface) |

**Keyboard and pointer.** `Tab` / `Shift+Tab` traverse; arrow keys adjust the
focused slider; `Enter` / `Space` activate. Selection shortcuts (`[` / `]`,
`U`, `S`, `T`) work without moving focus. Arming a build card deliberately
releases focus to the board cursor; `Tab` is the explicit way back into the
rail. Pointer focus does not replace the focus ring; clicking a control may
also focus it, but hover is not a focus substitute.

**Accessibility.** The focus ring is 10.95:1 on the dark panel. The amber
primary CTA overrides it with a 3 px ink ring (`godot/scenes/menu.gd:97-98`).
Focus is trapped in modals and restored on close. Disabled controls are
skipped. There is no screen-reader focus announcement.

**Animation and sound.** The ring appears immediately; no transition. No focus
sound is specified.

### 3.8 Toast and story banner

**Anatomy.** Two separate, non-blocking surfaces:

- **Toast:** bottom-left panel, x 16..600, y 624..704, 584×80 max, 14 px text,
  minimum height 40, single slot, 2.8 s.
- **Story banner:** top-centre panel, x 320..960, y 84..148, 640×64, 16 px text,
  auto-dismisses at 5.0 s, once at the start of waves 1, 10 and 20. It has no
  controls inside; a board click or Space during a wave dismisses it early.

**Use when / Avoid when.** Use a toast for transient, non-blocking feedback and
the banner for one authored story beat. Avoid either surface for a decision, a
required instruction or information that must persist; use the HUD or a modal.

**States.**

| State | Trigger | Visual | Copy | Focus |
|---|---|---|---|---|
| Hidden | No event | No surface | — | None |
| Entering | Event fires | Appears immediately; no transition | Event message | Never takes focus |
| Visible | Message active | Toast bottom-left or banner top-centre | Exact event/story copy | None |
| Dismissed early | Board click, or Space during a wave | Disappears immediately; timer stops | — | None |
| Refreshed | A new toast replaces the old | Text replaces in place; 2.8 s timer restarts | New message | None |
| Replaced | A new story beat arrives | New banner replaces the old | Authored story line | None |
| Exiting | Timer expires | Disappears immediately | — | None |
| Disabled | — | Not applicable | — | — |
| Selected | — | Not applicable | — | — |

The toast and banner contain no controls: hover, focus and pressed are not
applicable inside them, and neither surface ever owns focus. The banner is
dismissible from the play scene (board click, or Space during a wave); the
toast is not dismissible.

**Keyboard and pointer.** The banner has no controls inside and its panel is
pointer-transparent. A left click anywhere in the play scene dismisses it before
board handling; Space during a wave dismisses it when no
Button/CheckButton/HSlider owns focus. `Enter` activates the focused control or
places an armed tower; it does not dismiss the banner (`play.gd:319-325`). The
toast is not dismissible. `hud.md` specifies the same triggers.

**Accessibility.** The toast never moves focus and never blocks the board. The
banner never takes focus. Both use Snow on panel/toast pairs above 4.5:1. The
2.8 s toast duration is a risk for slow readers on refusals and leaks; the
persistent window marks carry the critical state. Godot has no AccessKit live
region; the browser reference used `role="status"` / `aria-live="polite"`. The
banner's early dismissal is a scene-level shortcut, not a focusable control.

**Priority and queue.**

| Priority | Messages | Current behaviour |
|---|---|---|
| Highest | Refusal / affordability, leak / window loss | Contract says pre-empt lower-priority toasts; current code replaces unconditionally. |
| Medium | Build / upgrade / sell, wave start / clear / early call | Latest wins. |
| Low | Selection prompts | Latest wins. |
| Authored | Story banner | Separate surface; a new banner replaces the old. |

The single-slot overwrite is a known gap: a leak or refusal can be replaced by a
later build message within 2.8 s. The window marks remain the authoritative
leak cue.

**Animation and sound.** Appears immediately; no fade/slide. Early dismissal
stops the 5.0 s timer immediately. Reduced motion changes nothing. No dedicated
toast cue is specified. The story banner coincides with the wave-start tone at
waves 1, 10 and 20.

### 3.9 Tooltip and keyboard hint

**Anatomy.** A small hover/focus label attached to a control, plus the menu's
one-block keyboard hint. Tooltips never take focus and never replace visible
text. Exact tooltip delay and hide delay are **Open**.

**Use when / Avoid when.** Use a tooltip to repeat or expand a visible label.
Avoid hiding required instructions or a sole shortcut in a tooltip.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Hidden | No hover/focus | No tooltip | — | None |
| Hover-shown | Pointer rests on a control | Tooltip appears; exact delay **Open** | Control-specific copy | None |
| Focus-shown | Keyboard focus reaches a control | Tooltip appears; no focus change | Control-specific copy | None |
| Pressed | Focused/hovered control activated | Tooltip remains or hides by theme rule (**Open**) | Control-specific copy | None |
| Disabled | Unavailable control | Tooltip may explain availability; exact treatment **Open** | — | None |
| Selected | — | Not applicable | — | — |

**Real tooltip copy.**

| Control | Tooltip |
|---|---|
| Gold | `Gold: {gold}` |
| Window marks / label | `Windows lit: {lit} of 20` |
| Wave | `Wave {n} of 20` |
| Speed | `Set game speed to {n}× ({key})`, `{key}` = `Q` / `W` / `E` |
| Pause | `Pause or resume the night (P)` |
| Build card | `{name} — {cost}g. {role}` |
| Call early | `Start now. Earn 2 gold per whole prep second skipped, up to 60.` |

**Keyboard and pointer.** Hover shows a tooltip; keyboard focus shows the same
tooltip. Pointer leave or focus loss hides it. No keyboard dismissal key is
specified. The menu keyboard hint is one block; its implemented copy is
`Keyboard: 1–4 arm towers · arrows move · Enter builds / [ ] select · U upgrade · S sell · T target / Q/W/E speed · F cycle speed · Space early call · P or Esc pause`
(`godot/scenes/menu.gd:71-72`). The menu screen itself has no UX spec, so that
spec is **Open**.

**Accessibility.** Tooltips repeat visible information; no critical action is
tooltip-only. Text pairs are Snow shade on panel/card at 10.75:1 / 9.72:1.
There is no screen-reader tooltip output. The menu hint is the only persistent
shortcut recall; there is no in-game help screen.

**Animation and sound.** Appearance is immediate unless a theme delay is added;
no delay is specified. No tooltip sound is specified.

### 3.10 List / cycle control

**Anatomy.** HearthLight does not use a dropdown in the Godot build. Two cycle
patterns replace it:

- **Placed-tower cycle:** `[` / `]` moves through placed towers in reading order
  with wrap.
- **Target-mode cycle:** `T` or the `Target: {mode}` button cycles First → Last
  → Closest → Strongest → Weakest.

**Use when / Avoid when.** Use a cycle for a small ordered set where the current
value is always visible. Avoid it for large sets, multi-select or a comparison
that needs all options visible at once.

**States.**

| State | Trigger | Visual | Copy | Sound |
|---|---|---|---|---|
| Default / no selection | Run start or empty board | Empty tower panel | `Select a tower to inspect it.` | None |
| Hover | Pointer over a placed tower | Board hover cue (**Open**) | — | None |
| Focus | `Tab` reaches `Target: {mode}` | Gold focus ring | `Target: First` … `Target: Weakest` | None |
| Pressed | `T` / click / `[` / `]` | Selection ring, range ring, or target word updates | New mode or tower | None specified |
| Disabled | No placed towers / no selection | Cycle prompts instead of dead controls | `No towers placed yet.`; `Select a tower to change targeting.` | None |
| Selected | A tower is selected | Gold range/selection ring; panel text | Tower name + tier | None |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `[` / `]` | Select previous/next placed tower; wrap; selection does not move keyboard focus. |
| `T` | Cycle the selected tower's targeting; no selection gives `Select a tower to change targeting.` |
| `Tab`, `Enter` / `Space` | Reach and activate `Target: {mode}`. |
| Pointer click | Select a tower; click `Target` to cycle; click empty board clears selection. |

**Accessibility.** The current target mode is always a word, never a colour.
The selection is a board ring plus panel text. There is no screen-reader
announcement of the new mode. The five modes and their meanings are listed in
`docs/GDD.md` §7; this library does not re-define targeting logic.

**Animation and sound.** Immediate text/ring swap; no slide or fade. No cycle
sound is specified. Reduced motion changes nothing.

### 3.11 Standard controls not used in v0.1.0

| Control | Status | Reason / replacement |
|---|---|---|
| Dropdown / select | Not used | The browser reference used a five-option targeting `select`; Godot uses one `Target: {mode}` cycle button (`tower-panel.md` gap 9). |
| Text input | Not used | No player-entered text in the run. |
| Progress bar | Not used | No loading state is specified; scene changes are immediate. |
| Tab bar | Cut for v0.1.0 | Compact bottom-sheet `Build` / `Tower` / `Wave` tabs are the documented target, not implemented. |
| Grid | Cut for v0.1.0 | Compact 2×2 build-card grid is documented, not implemented. |
| Scroll | Used for rail overflow | The rail auto-scrolls when content exceeds 704 px; custom scrollbar styling is **Open**. |
| Gamepad focus | Not configured | No gamepad target is configured per `hud.md`; no glyphs or d-pad order. |
| Touch | Not configured | No touch target; mobile reflow is cut for v0.1.0. |

## Game-specific patterns

The seven patterns below are the whole in-run vocabulary. Each state table names
the trigger, the visual, the real copy, the audio cue and the focus owner.

### 4.1 Arm → place → confirm

**Category**: Input / construction
**Used in**: Build rail, board, placement preview

**Description.** Choosing a tower is a two-stage verb: arm a family, then commit
it to a cell. The armed state is visible on the card and on the board; a valid
cell previews the range, and an invalid cell explains the refusal.

**When to use**: During preparation or a live wave when the player can afford a
tower and wants to add coverage.
**When NOT to use**: When the player is inspecting or upgrading an existing
tower; use selection instead. When no cell can accept the tower, the refusal
belongs in a toast, not in an armed state.

| State | Trigger | Visual | Copy / toast | Audio | Focus |
|---|---|---|---|---|---|
| Idle | No tower armed | No outline, no placement cursor | — | None | Wherever the player left it |
| Armed | `1`–`4` or a card | Gold 2 px card outline + `ARMED`; placement cursor appears | Hotkey arm toast `Lantern Post armed. Choose an open cell.` (family name substituted) | None specified | Released to board cursor |
| Cursor moving | Arrows or mouse hover | Cursor moves; range circle previews | — | None | Board cursor |
| Valid cell | Cursor over a buildable cell | Gold corner mark + range ring | — | None | Board cursor |
| Invalid cell | Lane, village, blocked, occupied or out-of-bounds | Ink X / danger outline | Refusal toast; exact cell-reason strings are **Open** in `build.md` | None | Board cursor; armed state unchanged |
| Unaffordable | `gold < cost` | Card `Need {shortfall}g`; no arm | `Need {shortfall}g more gold.` | None | Stays on the card after refusal |
| Placed | `Enter` on a valid cell, or click | Tower appears; new tower selected; `ARMED` clears | Build result toast (exact build copy **Open**); tower panel opens | Build tone | Board cursor; no button focus |
| Cancelled | Same hotkey again, `Esc`, or placing | `ARMED` clears; cursor stops | No toast on disarm | None | Unchanged |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `1`–`4` | Arm/disarm the matching family; auto-repeat ignored; shortcuts do not fire in a modal. |
| Arrow keys | Move the placement cursor while armed. |
| `Enter` | Place on the cursor cell when no button owns focus. |
| Pointer | Hover moves the cursor; click a valid cell places; click an invalid cell refuses and stays armed; click the same card disarms. |
| `Esc` | Disarm before it reaches pause or modal-close handling. |

**Accessibility.** The armed state is outline + text. Valid/invalid cells use a
corner mark/X plus a toast, not colour alone. The card is 270×54; the board
cursor has no separate hit target. The refusal toast does not take focus. There
is no screen-reader board description; placement is a visual-only interaction
in this build.

**Animation and sound.** Arming, cursor movement, preview redraw and placement
are immediate; no card/board tween. Reduced motion changes nothing on this
surface. Placement uses the build tone; arming/refusal have no specified cue.

### 4.2 Select a placed tower

**Category**: Data display / selection
**Used in**: Board, selected-tower panel

**Description.** Selecting a tower opens its current tier, stats, keeper line
and three actions. It is inspection and maintenance, not construction.

**When to use**: The player wants to upgrade, sell, retarget or read a tower's
contribution.
**When NOT to use**: While a tower is armed; placement owns the board cursor.
`Esc` intentionally does not clear selection.

| State | Trigger | Visual | Copy / toast | Audio | Focus |
|---|---|---|---|---|---|
| Empty | No tower selected; run start / sell / click empty board | Panel shows only the prompt; action buttons hidden | `Select a tower to inspect it.` | None | Unchanged |
| Selected | Click a tower or place a new one | Gold selection ring + range ring; panel fills | Tier name, keeper, `Damage {d} · DPS {dps} · Range {r}`, `Hits air: {Yes/No} · Kills {n}`, special, quote | None | Unchanged; shortcuts work without focus |
| Cycled | `[` / `]` | Ring and panel swap to previous/next tower | Same panel copy; wrap | None | Unchanged |
| Tier upgraded | `U` / `Upgrade` | Tier label and stats update | Success toast `{Tower II} ready.`; `Upgrade to {tier} — {cost}g` changes | Upgrade tone | Unchanged (**Open**) |
| Sold | `S` / `Sell` | Tower and rings removed; panel returns to empty | `{Tower} sold for {refund}g.` | Sell tone | Selection controls removed from traversal |
| Paused | Pause | Main HUD hidden; panel preserved for resume | `Paused` dialog | None | Pause dialog |
| Ended | Victory/Defeat | HUD hidden; panel gone | Ending copy | Victory/defeat tone | Ending actions |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `[` / `]` | Previous/next placed tower, wrapping. With no towers: `No towers placed yet.` |
| `U` | Upgrade; with no selection: `Select a tower to upgrade.`; at tier III: `Fully upgraded.`; unaffordable: `Need {shortfall}g more gold.` |
| `S` | Sell; with no selection: `Select a tower to sell.` |
| `T` | Cycle targeting; with no selection: `Select a tower to change targeting.` |
| `Tab`, `Enter` / `Space` | Reach and activate Target, Upgrade, Sell. |
| Pointer | Click a tower to select; click Target/Upgrade/Sell; click empty board clears. |

**Accessibility.** Stats use 12 px at 720p, below the 18 px PC baseline; this is
a recorded limitation. The unaffordable upgrade is disabled with no on-panel
shortfall or tooltip; the shortcut toast gives the reason, the disabled button
does not. The final-tier `Fully upgraded` label is text, not colour. The keeper
quote is decorative and lower priority than the stats. No screen-reader output.

**Animation and sound.** Panel content swaps immediately; no slide or fade.
Selection has no specified sound; upgrade and sell use their tones. Reduced
motion changes nothing.

### 4.3 Cycle targeting

**Category**: Input / data display
**Used in**: Selected-tower panel, tower behaviour

**Description.** A single button cycles the selected tower through five target
rules. The current rule is always written as a word; the player never has to
decode an icon.

**When to use**: A tower is selected and the player wants to answer air, armour,
or a lane's front/back pressure differently.
**When NOT to use**: No tower selected; show the prompt instead of a dead cycle.

| State | Trigger | Visual | Copy | Audio | Focus |
|---|---|---|---|---|---|
| First (default) | Tower placed | Button/label reads First | `Target: First` | None | Unchanged |
| Last | `T` / click | Label changes; tower behaviour changes immediately | `Target: Last` | None specified | Unchanged |
| Closest | `T` / click | Same | `Target: Closest` | None specified | Same |
| Strongest | `T` / click | Same | `Target: Strongest` | None specified | Same |
| Weakest | `T` / click | Same | `Target: Weakest` | None specified | Same |
| Wrap | `T` from Weakest | Returns to First | `Target: First` | None | Same |
| No selection | `T` without a selected tower | No cycle | `Select a tower to change targeting.` | None | Unchanged |

**Keyboard and pointer.** `T` cycles; the `Target: {mode}` button cycles on
click or `Enter` / `Space` when focused; `Tab` reaches the button only when a
tower is selected. Selection itself does not move focus.

**Accessibility.** The mode is a word at all times. The button is 230×44. The
five rule meanings live in `docs/GDD.md` §7; they are not duplicated here. There
is no screen-reader announcement of the changed mode.

**Animation and sound.** Immediate; no transition. No targeting cue is
specified. Reduced motion changes nothing.

### 4.4 Speed and pause

**Category**: Pacing / modal
**Used in**: Top bar, pause dialog

**Description.** Speed is a three-way run modifier in the top bar. Pause is a
modal safety and interruption surface. They are separate: changing speed never
opens a dialog, and pause freezes the clock without changing the selected speed.

**When to use**: During preparation or a live wave when the player wants to
change the run's wall-clock pace or interrupt it with the pause dialog.
**When NOT to use**: Do not use speed as a balance or difficulty lever; it
changes only wall-clock pacing, not damage, spawn spacing or the 20 game-second
prep budget. Do not use pause as a wave-start control; `Space` calls early
during preparation and dismisses a visible banner during a wave.

**Top-bar copy.**

| Element | Exact copy | Behaviour |
|---|---|---|
| Gold | `Gold {gold}` | Live run total; tooltip `Gold: {gold}` |
| Windows | `Windows lit {lit} / 20` | Live life total; 20 marks; tooltip `Windows lit: {lit} of 20` |
| Wave | `Wave {n} / 20` | Run position; tooltip `Wave {n} of 20` |
| Prep clock | `Next wave in {seconds}s` | Preparation only; counts down from 20 game-seconds |
| Wave state | `Wave {n} in progress` | Wave only |
| Story phase | `Dusk` / `Midnight` / `First light` | Second line under the clock on waves 1 / 10 / 20 |
| Speed | `1×` / `2×` / `3×` | Current speed pressed |
| Pause | `Pause` / `Resume` | Running / paused |

**Speed states.**

| State | Trigger | Visual | Copy | Audio |
|---|---|---|---|---|
| 1× (default) | Run start | `1×` pressed | `1×` | None specified |
| 2× | Click / `F` | `2×` pressed; `1×` releases | `2×` | None specified |
| 3× | Click / `F` | `3×` pressed | `3×` | None specified |
| Modal open | Pause / Settings / ending | Main HUD hidden; no speed control | — | None |

**Pause states.**

| State | Trigger | Visual | Copy | Audio | Focus |
|---|---|---|---|---|---|
| Running | Normal play | Top-bar button reads `Pause` | `Pause` | None | Whatever the player was using |
| Paused | Pause button, `P`, or `Esc` with no placement/modal | Dim 0.78; main HUD hidden; 420×320 panel | `Paused`, `The night holds its breath.`, `Resume`, `Settings`, `Menu` | None specified | `Resume` |
| Settings from pause | Pause `Settings` | Pause content hidden; Settings panel shown | Settings copy | None | Volume slider |
| Resumed | `Resume` / `Esc` / pause button | Pause panel closes; HUD returns | `Pause` | None | Returns to top-bar `Pause` |
| Ended | Victory/Defeat | Terminal overlay; pause gone | Ending copy | Victory/defeat tone | `Restart` |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `F` | Cycle speed 1× → 2× → 3× → 1×. |
| Speed buttons | `Tab` to a segment; `Enter` / `Space` or click sets it. |
| `P` | Toggle pause when no dialog is open. |
| `Esc` | Cancel placement first; otherwise close the top dialog; otherwise toggle pause. Ending ignores `Esc`. |
| `Space` | During preparation, call early when no Button/CheckButton/HSlider owns focus; otherwise activate the focused control. During a wave, dismiss a visible story banner when no control owns focus. It is **not** a pause key. |
| `Enter` | Activate the focused control; place an armed tower when no button owns focus. It does not dismiss the story banner (`play.gd:319-325`). |
| Pointer | Click `Pause` / `Resume`, speed segments and pause actions. |

**Accessibility.** Speed has a pressed state plus text. Pause hides the main HUD
so no background control is focusable. `Resume` is focused on open and closing
returns focus to the top-bar Pause. The pause dialog uses 360×48 actions and
the documented text pairs. No screen-reader announcement of pause/speed exists.

**Animation and sound.** The clock freezes on pause and resumes on close; no UI
animation or shake is used. No pause/speed cue is specified. Reduced motion
changes nothing in this surface.

**Open.** The documented contract covers Space as early-call during preparation,
focused-control activation, and wave-time banner dismissal. `Q`/`W`/`E` are
advertised in the speed tooltip and menu hint; `F` remains the documented cycle.
No open item remains for these behaviours.

### 4.5 Early call

**Category**: Pacing / economy
**Used in**: Rail wave controls, top-bar prep clock, story banner

**Description.** During preparation the player may start the wave with the
normal button, let the clock auto-start it, or call it early for gold. The
trade-off is time versus gold; the bonus is visible on the button.

**When to use**: Preparation, after the player has spent what they intend to
spend.
**When NOT to use**: During a wave; Start/Call are disabled.

| State | Trigger | Visual | Copy / toast | Audio | Focus |
|---|---|---|---|---|---|
| Preparation waiting | Run start / wave clear | Clock counts down from 20; both buttons enabled | `Next wave in {seconds}s`; `Start wave`; `Call early +{bonus}g` | None | Unchanged |
| Bonus counting down | Clock runs | Bonus label falls as whole game-seconds are skipped; at 20 s prep it reads `Call early +40g`; cap 60 | `Call early +{bonus}g` | None | Unchanged |
| Call early | `Space` with no control focused, or `Call early` | Wave starts; toast | `Called early: +{bonus}g.` | Wave-start tone | Unchanged |
| Start wave | `Start wave` / focused `Enter` | Wave starts; no bonus | Wave state | Wave-start tone | Unchanged |
| Auto-start | Clock reaches 0 | Wave starts; no bonus | `Wave {n} in progress` | Wave-start tone | Unchanged |
| Wave active | Start / call / auto | Clock changes; Start/Call disabled and skipped by `Tab` | `Wave {n} in progress` | Wave-start tone | Unchanged |
| Story wave | Wave 1 / 10 / 20 start | Banner top-centre; auto-dismiss 5.0 s or early by board click / Space during a wave; phase word under clock | `Dusk` / `Midnight` / `First light`; authored line | Wave-start tone | None; banner never focuses |
| Paused | Pause | Clock freezes; HUD hidden | `Paused` | None | Pause dialog |
| Wave 20 clear | Final enemy resolved | Victory or defeat | Ending copy | Victory/defeat tone | Ending actions |

**Preview copy.**

| Condition | Exact copy |
|---|---|
| Build phase | `Next: {preview tag}`; group lines `{marker}{count}× {enemy name}`; optional `◆ Boss this wave`; optional `New this wave: {enemy name}` |
| Wave phase | Same preview, showing the following wave |
| After wave 20 | `Next: —` |
| No preview | `Next: —` (the spec's empty state is written this way) |

**Story banner copy.**

| Wave | Phase word | Exact line |
|---:|---|---|
| 1 | `Dusk` | `The square is lit. Emberwick holds the gate until dawn.` |
| 10 | `Midnight` | `Midnight. The Wild Hunt circles the gate.` |
| 20 | `First light` | `First light comes near. The Horned Hunter rides.` |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Space` | Call early during preparation when no Button/CheckButton/HSlider owns focus; if a control owns focus, Space activates that control. |
| `Enter` / `Space` on `Start wave` | Start now with no bonus. |
| `Enter` / `Space` on `Call early` | Start and grant the bonus. |
| Pointer click | `Start wave` starts with no bonus; `Call early` starts and adds the bonus. No confirmation dialog. |
| `F` | Cycle speed; speed shortens wall-clock prep but not the 20 game-second budget. |

**Accessibility.** Start/Call are 44 px tall and visibly disabled during a wave.
The early-call tooltip explains the 2 gold per whole skipped second and the
60 cap. The countdown is visual text only and has no screen-reader live
announcement; there is no non-text prep cue. The story banner is authored
flavour, not an instruction, and never takes focus.

**Animation and sound.** The clock updates in place; no pulse, flash or colour
urgency. The banner appears for 5.0 s with no transition, or until dismissed
early. Reduced motion changes nothing. Wave start uses the wave-start tone; no
countdown tick is specified.

### 4.6 Endings

**Category**: Modal / terminal
**Used in**: End of run

**Description.** Victory and defeat close the night. They are terminal modals:
only Restart or Menu leave them, and `Esc` does nothing. The result is exact
authored copy, not a generic system dialog.

**When to use**: Wave 20 cleared with at least one lit window (Victory), or any
time the window count reaches zero (Defeat).
**When NOT to use**: Never from menu, pause or Settings; the ending is reachable
only when the run ends.

| State | Trigger | Visual | Copy | Audio | Focus |
|---|---|---|---|---|---|
| Victory | Wave 20 cleared, windows ≥1 | Gold `Victory`; dawn body; result line | `Victory`; `Dawn breaks over Emberwick. Every window still burns.`; `Wave 20 / 20 · {windows} windows lit` | Victory tone | `Restart` |
| Defeat | Windows reach 0 | Danger `Defeat`; dark body; result line | `Defeat`; `The last window goes dark. The Wild Hunt takes the village.`; `Wave {n} / 20 · 0 windows lit` | Defeat tone | `Restart` |
| Fresh best | Result beats best wave, or ties with more windows | Save updates before the overlay; no extra badge | Same ending copy | Same | Same |
| No best change | Result does not beat the record | Save unchanged | Same ending copy | Same | Same |
| Terminal | Overlay open | Static 660×410 panel; dim 0.86; `Esc`/outside click do nothing | Same | None after the run-end cue | Restart / Menu only |
| Selected | `Tab` moves focus | Gold focus ring; default on Restart | `Restart` / `Menu` | None specified (generic UI tone exists; trigger set **Open**) | Restart or Menu |

`Restart` starts a fresh run at wave 1 preparation with 220 gold and 20
windows. `Menu` returns to the title and clears run state. Best wave/windows
persist.

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Tab` / `Shift+Tab` | Move between Restart and Menu. |
| `Enter` / `Space` | Activate the focused button. |
| `Esc` | No action; the ending stays. |
| Pointer click | Restart or Menu; clicking the dim does nothing. |
| Outside click | No dismissal. |

**Accessibility.** `Restart` is focused on open; both buttons are 190×52. The
words `Victory` / `Defeat` carry the outcome; colour is secondary. Bodies are
22 px and the result line is 16 px, below the 18 px PC baseline. There is no
screen-reader announcement of the outcome. The ending cannot be dismissed
accidentally.

**Animation and sound.** The overlay appears immediately; no fade, slide or
scale. Reduced motion changes nothing. Victory/defeat tones fire at run end.

**Open.** The best-run improvement is not surfaced on the ending screen. `Esc`
being ignored is intentional but is not explained in copy; a player can feel
trapped without onboarding (`endings.md` gaps 5–6).

### 4.7 Settings

**Category**: Modal / configuration
**Used in**: Menu and pause

**Description.** Settings is a modal for master volume and the two
accessibility presentation modes. Every change applies immediately; toggles
persist immediately and volume persists after a 0.25 s debounce
(`settings_panel.gd:79-83`). There is no Apply or Cancel.

**When to use**: The player needs to change volume/mute, reduce motion, or turn
on colourblind card patterns.
**When NOT to use**: During an ending; Settings is inaccessible once the run
ends. It is never opened directly from the live HUD; pause is the in-run
gateway.

| State | Trigger | Visual | Copy | Audio | Focus |
|---|---|---|---|---|---|
| Default | Fresh save | Volume 1.0; all toggles Off | `Master volume`; `Mute: Off`; `Reduced motion: Off`; `Colourblind patterns: Off` | None | Volume slider |
| Saved state | Existing record | Controls load saved values without emitting change signals | Same with saved `On` / `Off` | None | Volume slider |
| Menu origin | Menu → Settings | Menu content hidden; 480×430 panel over ink 0.84 | Settings copy | None | Volume slider; close returns to menu `Settings` |
| Pause origin | Pause → Settings | Pause content hidden; run stays paused | Settings copy | None | Volume slider; close returns to pause `Settings` |
| Muted | Mute toggled on | `Mute: On`; master bus muted | Volume retained | Silence | Stays on Mute |
| Reduced motion on | Toggle | `Reduced motion: On`; trails/sparks/bob removed | Same | None specified | Stays on the toggle |
| Colourblind on | Toggle | `Colourblind patterns: On`; card letter + hatch | Same | None specified | Stays on the toggle |
| Volume 0 | Slider at minimum | Silent master output; no numeric readout | `Master volume` | Silence | Stays on slider |
| Compact | ≤700 px | Reflow target not implemented; **cut for v0.1.0** | — | — | — |

**Keyboard and pointer.**

| Input | Behaviour |
|---|---|
| `Tab` / `Shift+Tab` | Volume → Mute → Reduced motion → Colourblind patterns → Back. |
| `Left` / `Right` on slider | ±0.01; audio changes immediately. |
| `Space` / `Enter` on a toggle or Back | Toggle; close. |
| `Esc` | Same as Back. |
| Pointer | Drag slider; click toggles and Back; click dim does nothing. |

**Accessibility.** Controls are 400×44; the slider is focused on open. Every
toggle has a check mark and `On` / `Off` text. No numeric volume value exists,
which is a gap for players who cannot judge loudness by ear. There is no
screen-reader value/state output. Changes persist under save record version 1.

**Animation and sound.** Panel open/close and label updates are immediate; no
fade or slide. The slider grabber follows the value. No settings cue is
specified. Reduced motion changes nothing in the panel.

**Open.** Per-bus SFX/Music volume is cut for v0.1.0: the master bus is the only
exposed control even though SFX and music buses exist. The design copy lists
`Master volume`, `SFX volume`, `Music volume`; the Godot panel implements only
Master (`settings.md` gap 1).

## Cross-pattern state and failure vocabulary

| State | Visual | Text | Sound | Used by |
|---|---|---|---|---|
| Armed | Gold 2 px card outline + `ARMED` | `ARMED`; arm toast | None specified | Arm/place |
| Selected | Gold selection + range ring | Tower panel | None | Select |
| Hovered cell | Gold corner or ink X | Refusal toast if clicked | None | Arm/place |
| Unaffordable | Danger shortfall text; card remains focusable | `Need {shortfall}g`; `Need {shortfall}g more gold.` | None | Build, upgrade |
| Invalid cell | Ink X / danger outline | Refusal reason; exact strings **Open** | None | Arm/place |
| Paused | Ink 0.78 dim; HUD hidden | `Paused`; `The night holds its breath.` | None specified | Speed/pause |
| Ended | Ink 0.86 dim; terminal panel | `Victory` / `Defeat` + exact body | Victory/defeat tone | Endings |
| Focused | 2 px gold ring; gold text | — | None | All |
| Pressed / on | Persistent toggle/segment state | `1×` / `2×` / `3×`; `On` | None specified | Speed, toggles |
| Disabled | Muted; skipped by `Tab` | `Fully upgraded`; Start/Call during wave | None | Tower, wave |
| No selection | Empty panel | `Select a tower to inspect it.`; U/S/T prompts | None | Tower panel |
| No towers | Empty panel + toast | `No towers placed yet.` | None | Tower cycle |
| Muted | `Mute: On` | `Mute: On` | Silence | Settings |

## Animation standards

The UI motion language is **state, not travel**. v0.1.0 changes labels, rings,
marks and panels in place; it does not slide, bounce or fade the HUD. Motion
belongs to the board and is reduced-motion-gated.

| Surface / event | Timing | Motion | Reduced motion | Source |
|---|---|---|---|---|
| Control state change | Immediate, same frame | No tween, no hover transition specified | No change | `hud.md`, `build.md`, `settings.md`, `endings.md` |
| Arming / disarming | Immediate | No card slide/bounce/pulse | No change | `build.md` §10 |
| Panel content swap | Immediate | No slide/fade | No change | `tower-panel.md` §10 |
| Modal open / close | Immediate | No fade/slide/scale | No change | `settings.md` §10, `endings.md` §10 |
| Ending overlay | Immediate | Static dim and panel | No change | `endings.md` §10 |
| Toast | Appears immediately; 2.8 s visible | No transition | No change | `hud.md` §4.1, §8 |
| Story banner | Appears immediately; 5.0 s visible | No transition; no focus change | No change | `hud.md` §4.2 |
| Wave start / clear | Immediate | No slide, shake or flash | No change | `waves.md` §10 |
| Prep clock | Text updates on the HUD poll (0.08 s) | No pulse, flash or colour-only urgency | No change | `hud.md` §4.1, §10.6 |
| Focus ring | Immediate | No transition | No change | `hud.md` §10.2 |
| Projectile trails / impact sparks / flying bob | Per gameplay | Board VFX, not UI | Removed | `hud.md` §10.6 |
| Screen shake | None implemented | — | No change | `hud.md` §10.6 |
| Strobe / full-screen flash | None | — | — | `design/accessibility-requirements.md` |

Hover and pressed transition styling is not itemised in the Godot specs. The
theme owns those states; their exact timing is **Open**. No UI animation may
exceed the photosensitivity limit of three flashes per second if one is added
later.

## Sound standards

The 16-sound list is: UI, build, upgrade, sell, four shots, impact, explosion,
enemy death, leak, wave start, wave clear, victory and defeat. Audio is optional;
silence is a valid v0.1.0 delivery.

| Event | Cue | When | Notes |
|---|---|---|---|
| Generic UI activation | UI tone | Button/toggle activation where the theme uses it | Exact trigger set is **Open**; no per-control UI sounds are itemised. |
| Tower placed | Build tone | Successful placement | The toast and new tower are the visual backups. |
| Tower upgraded | Upgrade tone | Successful upgrade | Panel stats and `{Tower II} ready.` toast. |
| Tower sold | Sell tone | Successful sell/refund | Tower disappears; `{Tower} sold for {refund}g.` |
| Tower shot | Four shot tones (one per tower) | Automatic fire | Projectile is visible. |
| Hit | Impact tone | Projectile connects | Impact ring/arc visible. |
| Splash | Explosion tone | Cider Barrel splash | Explosion VFX visible. |
| Enemy dies | Enemy-death tone | Non-boss death | Enemy removed. |
| Boss dies | No separate boss cue listed | The Horned Hunter dies | `The Horned Hunter falls. +100g`; identity of the boss cue is **Open**. |
| Window lost | Leak tone | Enemy reaches the gate | Window mark cross + toast + village pane. |
| Wave starts | Wave-start tone | Start / call / auto | Clock changes; banner on 1/10/20. |
| Wave clears | Wave-clear tone | Last enemy resolved | `Wave {n} cleared. +{bonus}g`. |
| Victory | Victory tone | Run ends in victory | Ending overlay. |
| Defeat | Defeat tone | Run ends in defeat | Ending overlay. |
| Hover / focus / tooltip / speed / pause / toggle | None specified | — | **Open**; do not invent cue sounds. |

Master, SFX and music buses exist. The music loop ducks 5 dB under a wave.
Settings exposes the master bus only; per-bus volume is cut for v0.1.0.

## Godot control mapping

This section names engine controls and techniques only; it is not
implementation code and does not prescribe file paths.

| Pattern | Godot control / technique | Notes |
|---|---|---|
| HUD shell and rail | `Control`, `PanelContainer`, `MarginContainer`, `VBoxContainer`, `HBoxContainer` | Edge-anchored top bar and right rail; board stays clear. |
| Top-bar labels | `Label` | Gold, windows, wave, clock; polled at 0.08 s. |
| Buttons | `Button` | Theme states for default/hover/focus/pressed/disabled; `focus_neighbor_*` fixes the documented order where automatic neighbours are wrong. |
| Build card | `Button` or `TextureButton` with custom draw; `toggle_mode` | Single-armed logic; do not use a `ButtonGroup` that prevents disarming. `270×54`. |
| Speed segmented control | `Button` with `toggle_mode`; `ButtonGroup`; `HBoxContainer` | Three 44×44 segments; exactly one pressed. |
| Volume slider | `HSlider` | Range 0.0–1.0, step 0.01; 400×44. |
| Toggles | `CheckButton` | 400×44; `button_pressed` + `On`/`Off` label. |
| Modal / dialog | `ColorRect` dim + `PanelContainer` + `VBoxContainer`; recursive focus and mouse blocking | Hide or disable the origin; trap focus; restore the opener on close. |
| Focus ring | Theme `StyleBoxFlat` focus style; 2 px gold border, 8 px radius | Primary amber CTA uses a 3 px ink outer ring (`menu.gd:97-98`); slider ring geometry **Open**. |
| Toast / banner | `PanelContainer` + `Label`; `MOUSE_FILTER_IGNORE` | No focus, no pointer; single-slot toast. |
| Tooltip | `Control.tooltip_text` | Hover/focus; no focus change. |
| Keyboard hint | `Label` in a `PanelContainer` | Menu-only one-block shortcut recall; copy implemented at `menu.gd:71-72`; menu spec still **Open**. |
| Placed-tower cycle | `Button` + `Label`, custom input actions | Not `ItemList` / `OptionButton`; `[` / `]` wrap in reading order. |
| Target cycle | `Button` + `Label` | Not a dropdown; one button cycles five written modes. |
| World-space preview | `Node2D` custom draw | Placement cursor, valid/invalid mark, range and selection rings. |
| Rail overflow | `ScrollContainer` | Auto-scroll when content exceeds 704 px; custom scrollbar styling **Open**. |
| Settings persistence | Save service / `ConfigFile`-style record (technique) | Record version 1; volume, muted, reduced motion, colourblind. |

## Accessibility contract

The committed tier is **Standard (project-scoped)**. The feature list, not the
label alone, is the commitment.

| Requirement | Status | Evidence / limit |
|---|---|---|
| Pointer targets ≥44×44 at 1280×720 | Implemented in the documented layout | Speed 44×44; Pause 68×44; cards 270×54; tower actions 230×44; settings 400×44; endings 190×52. At 4:3 windows `aspect="keep"` shrinks physical targets. |
| Ordinary text ≥4.5:1 | Implemented | Snow on panel 13.79:1; Snow on card 12.46:1; Snow shade 10.75:1; Danger 9.35:1; gold 10.95:1; ink on amber 9.50:1. |
| Visible focus | Implemented | 2 px gold ring, 8 px radius; the amber primary CTA uses a 3 px ink ring (`menu.gd:97-98`). |
| Keyboard-only path | Implemented in code; not yet run as a full QA pass | Menu → 20 waves → ending → restart/menu; no chords or holds. |
| Focus trap and return | Implemented by hiding the origin; documented return targets | Pause → Pause; Settings → origin `Settings`; ending has no return. |
| Non-colour cues | Implemented | Window dot/cross, flying `ᛉ`, boss `◆`, family letter/hatch, written target modes, `On`/`Off`, pressed speed labels. |
| Reduced motion | Implemented | Removes projectile trails, impact sparks/expansion and flying bob; state changes remain; no screen shake exists. |
| Colourblind patterns | Implemented | Adds family letter + hatch to build cards; other critical cues are always on. |
| Screen reader / AccessKit | Not implemented | No HUD/menu tree; custom-drawn card text has no semantic node. |
| Text size / 200% resize | Not implemented | 12–16 px at 720p, below the 18 px PC baseline; fixed labels. |
| Compact / narrow-window reflow | Cut for v0.1.0 | ≤700 px target contract is documented, not implemented. |
| Per-bus volume | Cut for v0.1.0 | Master only; SFX/Music buses exist but are not exposed. |
| Gamepad / touch | Not configured | No glyphs, d-pad order or touch controls. |

## Known gaps / cut

| # | Gap | Status | Impact | Owner |
|---:|---|---|---|---|
| 1 | Compact / mobile reflow (two-row top bar, 40 vh bottom sheet, Build/Tower/Wave tabs, 2×2 cards) | **Cut for v0.1.0** | ≤700 px scales/letterboxes to 29–55%; 44 px targets shrink; not claimed as passing | UI programmer |
| 2 | Per-bus SFX/Music volume | **Cut for v0.1.0** | Players can balance only master; save schema stores one volume | UI programmer / audio |
| 3 | Screen reader / AccessKit | Not implemented | VoiceOver gets no HUD/menu output; critical information is visual only | Producer / UI programmer |
| 4 | Adjustable text size / 200% | Not implemented | 12–16 px labels at 720p are below the PC baseline | UX / UI programmer |
| 5 | Primary amber CTA focus ring | Resolved | 3 px ink outer ring and ink focus text on `New Run` (`menu.gd:97-98`, `:93`); base gold ring remains for dark surfaces | UI programmer |
| 6 | Toast priority queue | Open | A leak/refusal can be overwritten by a later message within 2.8 s; window marks remain authoritative | UI programmer |
| 7 | Unaffordable upgrade reason | Open | The disabled button has no shortfall text/tooltip; the `U` shortcut toast explains | UI programmer |
| 8 | Slider numeric value | Open | No percentage/readout; players who cannot judge loudness by ear get no feedback | UI programmer |
| 9 | `Q` / `W` / `E` speed keys | Implemented, advertised | Physical Q/W/E are in the input map and handled; the speed tooltip (`hud.gd:100`) and menu hint (`menu.gd:72`) name them; `F` remains the documented cycle. | UX / UI programmer |
| 10 | `Space` during a wave | Resolved in this doc | Dismisses a visible story banner when no control owns focus; it does not toggle pause (`play.gd:244-252`). `Enter` places/activates instead (`:319-325`). | UX |
| 11 | Story banner early dismissal | Resolved in this doc | Board click (`play.gd:199-201`) or Space during a wave (`:244-252`) dismisses it; 5 s auto-dismiss remains (`hud.gd:249-254`). | UX / UI programmer |
| 12 | Build list vs tower panel | Implemented differently | Browser reference replaces the build list with the tower panel; Godot keeps both in the rail | UI programmer |
| 13 | Toast duration | Resolved in this doc | Browser reference 2.5 s; Godot HUD is 2.8 s; this library uses 2.8 s | UX |
| 14 | Menu spec | Open | Menu screen is not yet specced; the one-block hint's exact copy is recorded at `menu.gd:71-72` | UX |
| 15 | Cell refusal reason strings | Open | `build.md` requires a specific reason but does not enumerate the strings; do not invent them | UX |
| 16 | Hover / pressed styling | Open | Godot specs name the states but not the exact tint/transition | UI programmer |
| 17 | Boss-death cue identity | Open | The 16-sound list has enemy death but no separate boss cue; the accessibility audit names a boss-death tone | Audio / UX |
| 18 | Gamepad / touch | Cut / not configured | No gamepad or touch target in v0.1.0 | Producer |
| 19 | Input remapping | Cut for v0.1.0 | Fixed bindings; no rebind screen | Producer |
| 20 | Localization expansion | Open | All copy is hard-coded English; 40% expansion will stress 230–270 px controls | UI programmer |
| 21 | Save write failure | Resolved | A failed save shows `Save failed (error N).` in a danger label (`settings_panel.gd:142-147`); volume writes are debounced by 0.25 s (`:79-83`) | UI programmer |
| 22 | Best-run improvement on ending | Open | The best record updates but no badge/notice is shown | UX |
| 23 | Ending `Esc` explanation | Open | `Esc` is intentionally ignored; copy/onboarding does not explain it | UX |
| 24 | Prep clock source note | Resolved in this doc | `docs/GDD.md` §8's "no numeric countdown" describes the browser snapshot; `waves.md` and `hud.md` specify the Godot `Next wave in {seconds}s` clock | UX |

## Library acceptance

- [ ] The index matches the standard-control and game-pattern sections.
- [ ] Every control has default, hover, focus, pressed, disabled and selected
      states where applicable, plus keyboard, pointer, accessibility, animation
      and sound.
- [ ] Every game pattern has a state table with visual, copy, audio and focus.
- [ ] All quoted HUD copy matches `hud.md`, `build.md`, `tower-panel.md`,
      `waves.md`, `endings.md` and `settings.md`.
- [ ] No interaction requires a pointer; every documented verb has a keyboard
      path.
- [ ] Modal focus traps and focus return are specified for pause, settings and
      endings.
- [ ] Compact/mobile reflow and per-bus volume are recorded as cut, not claimed
      as passing.
- [ ] No GDScript, gameplay code path or invented mechanic/key/number is present.

## References

- `design/ux/hud.md`
- `design/ux/build.md`
- `design/ux/tower-panel.md`
- `design/ux/waves.md`
- `design/ux/endings.md`
- `design/ux/settings.md`
- `design/accessibility-requirements.md`
- `docs/UI.md` (browser reference; Godot specs win where they differ)
- `docs/GDD.md`
- `production/gate-checks/gate-check-production-2026-12-05.md`
