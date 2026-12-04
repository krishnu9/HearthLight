# Epic: Accessibility

> **Layer**: Presentation
> **GDD**: `design/gdd/ui.md`; `design/accessibility-requirements.md`
> **Architecture Module**: `HLUITheme`, `HUD`, `BuildCard`, `WindowMarks`, `SettingsPanel`
> **Status**: In Progress
> **Stories**: 8

## Overview

Delivers the project-scoped Standard tier: 4.5:1 ordinary-text contrast, 44 x 44
logical pointer targets at 1280 x 720, visible focus with modal focus return, a
complete keyboard-only path, persisted reduced motion, colourblind shape/pattern
cues, and no gameplay state conveyed by hue alone. Compact reflow and screen-reader
output are explicitly blocked and must not be claimed as passing.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0005: Save format | Reduced-motion and colourblind settings persist in version 1 | Proposed | LOW |
| ADR-0001: Rules / presentation boundary | Keyboard actions dispatch to `play.gd`; the UI does not mutate state | Proposed | LOW |
| ADR-0003: Autoload split | Focus and settings read/write through state and `SaveService` | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-ACC-01, TR-UI-13 | All ordinary text pairs at least 4.5:1 | ❌ No ADR; token evidence |
| TR-ACC-02, TR-UI-14 | 44 x 44 logical targets at 1280 x 720 | ❌ No ADR; UI-14 ⚠️ partial at compact |
| TR-ACC-03, TR-UI-12 | Visible focus; modal close restores focus | ❌ No ADR; UI-12 ⚠️ partial (Tab trap by hiding) |
| TR-ACC-04, TR-UI-15 | Reduced motion persists and removes trails/sparks/bob | ADR-0005 ✅ (Proposed) |
| TR-ACC-05, TR-UI-16 | Colourblind shape/pattern cues | ❌ No ADR; ⚠️ partial (setting only adds letters/hatch) |
| TR-ACC-06, TR-UI-11 | Keyboard-only completion of the full run | ADR-0001 ✅ (Proposed) |
| TR-ACC-07 | No gameplay state conveyed by hue alone | ❌ No ADR; covered by shape/glyph/word cues |
| TR-ACC-08, TR-UI-18 | Compact reflow and screen-reader output blocked, not claimed | ❌ No ADR; gap |
| TR-GC-14 | 4.5:1 text and 44 x 44 targets | ❌ No ADR; ⚠️ partial (aspect scaling) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Contrast tokens and documented pairs | UI | Implemented |
| 002 | 44 x 44 target sizes | UI | Implemented |
| 003 | Focus visibility, trap and return | UI | In Progress |
| 004 | Primary-CTA focus-ring contrast (review gap) | UI | Implemented |
| 005 | Reduced motion | Integration | Implemented |
| 006 | Colourblind cues | UI | In Progress |
| 007 | Keyboard-only completion check | Integration | Not Started |
| 008 | Blocked compact and screen-reader claims | Config/Data | Blocked |

## Definition of Done

- All 15 documented contrast pairs measure at least 4.5:1.
- The 44 px floor holds at 1280 x 720; smaller-window scaling is recorded, not hidden.
- A keyboard-only player completes Menu -> 20 waves -> ending -> Restart/Menu.
- ACC-08 remains explicitly blocked until implemented.
- AC-14 evidence retained.

## Control Manifest Constraints

- Never convey a gameplay state by hue alone.
- Never claim compact/narrow support until the bottom-sheet layout exists.
- Never let a modal leave background controls focusable.
- Allowed paths: `godot/ui/ui_theme.gd`, `godot/scenes/{hud,menu,play,ending}.gd`, `godot/ui/{build_card,window_marks,settings_panel}.gd`, `godot/scenes/save_service.gd`, `godot/tests/test_runner.gd`.
