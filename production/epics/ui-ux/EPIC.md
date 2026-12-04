# Epic: UI / UX

> **Layer**: Presentation
> **GDD**: `design/gdd/ui.md`; UX specs `design/ux/{hud,build,tower-panel,waves,endings,settings}.md`
> **Architecture Module**: `HUD`, `BuildCard`, `WindowMarks`, `SettingsPanel`, `Ending`
> **Status**: In Progress
> **Stories**: 12

## Overview

Builds the readable night: the top status bar, 20 window marks, four build cards,
the selected-tower panel, wave controls and preview, pause and settings modals,
story banners and toasts, and the ending overlay. The UI renders a snapshot and
dispatches actions; it owns no authoritative gold, window, wave or tower state.

The epic also records the CCGS review findings that belong to the presentation
surface: `WindowMarks` sizing, Space-pause ambiguity, Q/W/E discoverability,
focus-ring contrast, story-banner dismissal, the compact-layout cut, and the
deferred per-bus volume schema.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0001: Rules / presentation boundary | UI calls rules/state; it never mutates run state | Proposed | LOW |
| ADR-0003: Autoload split | `HLApp` snapshots state; `GameState` stays authoritative | Proposed | LOW |
| ADR-0005: Save format | Settings UI writes only the version-1 fields | Proposed | LOW |
| ADR-0006: HLRules facade | Preview/mode labels read through the facade | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-UI-01, TR-UXH-01, TR-UXH-02, TR-UXH-03 | Top bar zones, exact copy, 20 marks that do not overlap the label | ADR-0002; mark sizing ⚠️ partial |
| TR-UI-02, TR-UI-03, TR-UXB-01..TR-UXB-09 | Build cards, affordability, armed state, focus, card size | ADR-0002, ADR-0003; UXB-01 ⚠️ partial |
| TR-UI-04, TR-UI-05, TR-UXT-01..TR-UXT-09 | Selected-tower panel, targeting label, upgrade/sell, focus | ADR-0002, ADR-0006; UXT-08 ⚠️ partial |
| TR-UI-06, TR-UXW-01..TR-UXW-08, TR-UXW-10 | Wave controls, preview, story banner, 44 px buttons | ADR-0006 ✅ (Proposed) |
| TR-UI-08, TR-UI-12, TR-UXH-07, TR-UXH-08, TR-UXS-01..TR-UXS-04, TR-UXS-07 | Pause/settings modals, focus return, volume and toggles | ADR-0003, ADR-0005; UI-12 ⚠️ partial |
| TR-UI-10, TR-UXE-01..TR-UXE-10 | Exact ending copy, two buttons, focus, best record | ADR-0001, ADR-0005 ✅ (Proposed) |
| TR-UI-07, TR-UXH-05, TR-UXH-06 | Story banner and toast behaviour | ADR-0006 ✅ (Proposed) |
| TR-UI-09, TR-UXS-01 | Master/SFX/Music settings surface | ❌ No resolving ADR; deferred cut |
| TR-UI-11, TR-UI-13, TR-UI-14, TR-UI-17 | Keyboard path, contrast, target size, UI dispatch boundary | ADR-0001; UI-14 ⚠️ partial at compact |
| TR-UXB-10, TR-UXH-12, TR-UXT-10, TR-UXW-11, TR-UXS-10, TR-UXE-11 | Compact reflow | ❌ No ADR; cut |
| TR-UXW-09 | Space/F/Tab keyboard contract | ADR-0001 ⚠️ partial |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Top bar and status copy | UI | Implemented |
| 002 | Top bar and WindowMarks sizing (review M-2) | UI | Implemented |
| 003 | Build cards and affordability | UI | In Progress |
| 004 | Selected-tower panel | UI | In Progress |
| 005 | Wave controls and next-wave preview | UI | Implemented |
| 006 | Pause, settings and focus return | UI | In Progress |
| 007 | Victory and defeat overlay | UI | Implemented |
| 008 | Story banner and toasts | UI | Implemented |
| 009 | Q/W/E speed discoverability (review gap) | UI | Not Started |
| 010 | Story-banner dismissal (review gap) | UI | In Progress |
| 011 | Compact layout (review B-3) | UI | Cut |
| 012 | Per-bus volume schema (review H-1) | Config/Data | Cut |

## Definition of Done

- Every screen matches its UX acceptance bullets at 1280x720.
- Focus is visible, trapped in modals and restored to the opener.
- `WindowMarks` and the label do not overlap at 1280x720.
- Compact and per-bus volume are either implemented or explicitly cut, never claimed as passing.
- AC-12, AC-13 and AC-14 evidence retained.

## Control Manifest Constraints

- Never let a modal leave background controls focusable.
- Never convey a gameplay state by hue alone.
- Never claim compact/narrow support until the bottom-sheet layout exists.
- Allowed paths: `godot/scenes/{hud,play,menu,ending}.gd`, `godot/ui/{build_card,window_marks,settings_panel,ui_theme}.gd`, `godot/scenes/{hud,menu,victory,defeat}.tscn`, `godot/tests/test_runner.gd`.
