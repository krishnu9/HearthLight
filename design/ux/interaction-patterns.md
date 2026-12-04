# Interaction Patterns — HearthLight v0.1.0

Status: Designed. Scope: the Godot desktop HUD and menus.
This document names the reusable interaction patterns the UX specs share; the
per-screen specs in `design/ux/` remain authoritative for layout and copy.

## Global model

- **Selection is explicit.** A tower type is *armed*, a placed tower is
  *selected*, and a cell is *hovered*. Each state has a visible outline and a
  text label; colour is never the only signal.
- **One modal owner.** Pause, Settings, and endings are modal: the screen below
  stops taking input, focus is trapped in the top modal, and closing restores
  focus to the control that opened it.
- **Focus is visible.** Every keyboard-focusable control shows a high-contrast
  focus ring. The primary amber CTA uses an ink ring so the ring is visible on
  the amber fill.
- **Feedback is transient.** Toasts and the story banner auto-dismiss; they never
  block the top bar permanently. The banner can be dismissed by click or Space.
- **Keyboard parity.** Every build/upgrade/sell/targeting/speed/pause/ending
  action is reachable without a pointer.

## Patterns

### 1. Arm → place → confirm

1. Press `1`–`4` or press a build card to arm a tower type; press the same key
   again to disarm.
2. A placement cursor appears on the board. Arrow keys move it; mouse hover moves
   it to the hovered cell.
3. Valid cells show a range preview; invalid cells show an ink X and a reason
   (`That cell is not open`, `Need Ng more gold`).
4. Enter or click places the tower, spends gold, and clears the armed state.

### 2. Select a placed tower

- Click a placed tower, or press `[` / `]` to cycle placed towers with wrap.
- The tower panel opens with tier, damage, DPS, range, air, kills, targeting,
  upgrade, sell, and the keeper line.

### 3. Cycle targeting

- `T` cycles First → Last → Closest → Strongest → Weakest.
- The mode is always written as a word; the default is First.

### 4. Speed and pause

- `Q` / `W` / `E` select 1× / 2× / 3×; `F` cycles 1→2→3→1.
- `P` or `Esc` toggles pause; `Esc` also cancels placement or closes the top
  modal. Space is *not* a pause key.

### 5. Early call

- During preparation, Space (or the Call early button) starts the wave and pays
  the early-call bonus; Enter also triggers the action when a control is focused.
- During a wave, Space does not pause and does not call a wave.

### 6. Endings

- Victory/defeat are terminal modals. Only Restart and Menu leave them; Escape
  does nothing.
- Restart resets the run; Menu resets to the title. Best wave/windows persist.

### 7. Settings

- Master volume, mute, reduced motion, and colourblind patterns are persisted
  immediately and applied live. Back restores focus to the opener.
- Reduced motion removes slides/shake/trails; colourblind adds window
  dots/crosses, wing/boss glyphs, tower-family letters, and written target modes.

## State and failure vocabulary

| State | Visual | Text |
|---|---|---|
| Armed | amber ring + ARMED | card label |
| Selected | gold range ring | tower panel |
| Unaffordable | dashed border | `Need Ng` |
| Invalid cell | ink X | reason toast |
| Paused | dim overlay | `Paused` |
| Ended | terminal overlay | exact victory/defeat copy |

## Accessibility contract

- Pointer targets ≥ 44×44.
- Ordinary text ≥ 4.5:1 contrast; measured pairs live in
  `design/accessibility-requirements.md`.
- Focus visible at all times; focus trapped in modals; focus restored on close.
- Compact/mobile reflow is **cut for v0.1.0** (desktop macOS target); it must not
  be claimed as passing.

## References

`design/ux/hud.md`, `build.md`, `tower-panel.md`, `waves.md`, `endings.md`,
`settings.md`; `design/accessibility-requirements.md`.
