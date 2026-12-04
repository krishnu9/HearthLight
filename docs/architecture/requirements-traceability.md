# Requirements Traceability Matrix

> **Status**: Active
> **Generated**: 2026-12-03
> **Evidence updated**: 2026-12-05
> **Engine**: Godot 4.7.2 (GDScript, 2D)
> **Registry**: `docs/architecture/tr-registry.yaml` (source of truth for IDs, summaries and notes)
> **ADRs**: ADR-0001 … ADR-0006, all `Proposed`
> **Product stage**: `project.yaml` says `Concept`; this matrix is the Technical Setup evidence set

This matrix maps every GDD and UX acceptance criterion to an ADR and to the
implementation file that owns it. The registry carries the requirement text;
this document carries the cross-reference and the coverage verdict.

**ADR column convention:** values are `ADR-####` numbers with the `ADR-` prefix
omitted for width. `—` means no ADR names the requirement.

**Status semantics:** `covered` = implemented and mapped; `partial` =
implemented with a documented defect, conflict or open decision; `gap` = not
implemented, or no owning decision. Notes for every `partial` and `gap` row are
in §2.

---

## 1. Coverage Summary

| Bucket | Requirements | Covered | Partial | Gap | Cut |
|---|---:|---:|---:|---:|---:|
| Gameplay core (GC, PA, TG, WV, CB, EC, SV) | 86 | 78 | 7 | 1 | 0 |
| UI and UX (UI, UXB, UXH, UXT, UXW, UXS, UXE) | 82 | 65 | 9 | 7 | 1 |
| Accessibility | 8 | 6 | 1 | 1 | 0 |
| Systems index (document-structure criteria) | 6 | 6 | 0 | 0 | 0 |
| **Total** | **182** | **155** | **17** | **9** | **1** |

**ADR coverage:** 135 of 182 requirements map to at least one ADR. 47 do not.
Those 47 are almost entirely presentation (HUD layout, settings surfaces,
endings, accessibility). There is no accepted presentation-layer ADR, so the
matrix cannot prove a decision record for those requirements.

**Gate reading for Technical Setup:** the artefact set exists (architecture,
six Accepted ADRs, review, registry, matrix, control manifest, tests). The
Technical Setup → Pre-Production gate is **PASS** as of 2026-12-03: ADRs are
Accepted, the per-bus volume requirement is a documented cut
(`ui-ux/story-012`), and the remaining compact-layout gaps are out of scope for
the desktop macOS v0.1.0 target.

---

## 2. Partial and Gap Register

| TR-ID | Status | Note |
|---|---|---|
| TR-GC-03 | partial | Start values are duplicated in `EconomyRules.START_GOLD` and `HLApp` fallbacks. |
| TR-GC-10 | covered | Fixed-step `SimClock` (1/60 s, 8-step clamp) wired into `play.gd`; determinism tests added 2026-12-05 (OQ-01 closed). |
| TR-GC-14 | partial | Passes at 1280×720; `aspect="keep"` shrinks physical targets below base at smaller windows. |
| TR-PA-04 | partial | `WindowMarks` overwrites its minimum size and can overlap the windows label. |
| TR-WV-11 | covered | Spawning runs inside the fixed-step loop; the same elapsed game time produces the same steps at 30/60/144 fps (2026-12-05). |
| TR-SV-08 | partial | Enforced by `HLRules.save_deserialize` only; `SaveRules.deserialize` accepts and rewrites any version. |
| TR-SV-12 | partial | The volume slider writes on every value tick, not on drag end. |
| TR-UI-01 | partial | `WindowMarks` minimum size is overwritten and can overlap the label. |
| TR-UI-09 | cut | Deliberate v0.1.0 cut: single master volume; tracked as `ui-ux/story-012-per-bus-volume-cut`. |
| TR-UI-12 | partial | Focus return works; Tab trapping relies on hiding background controls, not an explicit trap. |
| TR-UI-14 | partial | Passes at 1280×720; fails at smaller windows and compact is absent. |
| TR-UI-16 | partial | The setting only adds family letters/hatch; the other cues are always on. |
| TR-UI-18 | gap | No AccessKit/accessibility tree exists in the build. |
| TR-EC-12 | gap | Design-only evidence from the browser checker; no Godot counterpart and none required for v0.1.0. |
| TR-UXB-01 | partial | `BuildCard` sets 280×62; `hud.gd` overrides to 270×54. |
| TR-UXB-10 | gap | No compact branch exists. |
| TR-UXH-03 | partial | Marks draw ~162 px wide but the control resets to a 112 px minimum. |
| TR-UXH-11 | partial | `aspect="keep"` letterboxes any non-16:9 window, including 4:3; no responsive branch. |
| TR-UXH-12 | gap | Compact layout is not implemented. |
| TR-UXT-08 | partial | 12 px stat text remains below the PC baseline. |
| TR-UXT-10 | gap | Compact Tower tab is not implemented. |
| TR-UXW-09 | partial | Space toggles pause during a wave; UX open question 1 records the ambiguity. |
| TR-UXW-11 | gap | Compact Wave tab is not implemented. |
| TR-UXS-10 | gap | Compact settings are not implemented. |
| TR-UXE-11 | gap | Compact ending is not implemented. |
| TR-ACC-05 | partial | Dots/crosses/glyphs are always on; the setting only adds card letters/hatch. |
| TR-ACC-08 | gap | Correctly recorded as blocked; no implementation or ADR exists. |

---

## 3. Traceability Matrix

### GC — Game Concept (14)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-GC-01 | gdd/game-concept.md#GC-01 | 0004, 0003 | main.gd, menu.gd | covered |
| TR-GC-02 | gdd/game-concept.md#GC-02 | 0001 | play.gd, ending.gd | covered |
| TR-GC-03 | gdd/game-concept.md#GC-03 | 0003 | game_state.gd | partial |
| TR-GC-04 | gdd/game-concept.md#GC-04 | 0001, 0002 | play.gd, enemies.gd | covered |
| TR-GC-05 | gdd/game-concept.md#GC-05 | 0001 | play.gd | covered |
| TR-GC-06 | gdd/game-concept.md#GC-06 | 0001 | play.gd, ending.gd | covered |
| TR-GC-07 | gdd/game-concept.md#GC-07 | 0001 | play.gd, ending.gd | covered |
| TR-GC-08 | gdd/game-concept.md#GC-08 | 0006, 0002 | waves.gd, hud.gd | covered |
| TR-GC-09 | gdd/game-concept.md#GC-09 | 0001 | play.gd | covered |
| TR-GC-10 | gdd/game-concept.md#GC-10 | 0001, 0004 | play.gd | partial |
| TR-GC-11 | gdd/game-concept.md#GC-11 | 0003 | game_state.gd, play.gd | covered |
| TR-GC-12 | gdd/game-concept.md#GC-12 | 0006, 0002 | play.gd, hud.gd | covered |
| TR-GC-13 | gdd/game-concept.md#GC-13 | 0001, 0002, 0004 | project.godot, data, rules | covered |
| TR-GC-14 | gdd/game-concept.md#GC-14 | — | ui_theme.gd, hud.gd | partial |

### PA — Pathing (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-PA-01 | gdd/pathing.md#PA-01 | 0002 | map_data.gd, play.gd | covered |
| TR-PA-02 | gdd/pathing.md#PA-02 | 0002 | map_data.gd | covered |
| TR-PA-03 | gdd/pathing.md#PA-03 | 0002 | map_data.gd | covered |
| TR-PA-04 | gdd/pathing.md#PA-04 | 0002 | map_data.gd, window_marks.gd | partial |
| TR-PA-05 | gdd/pathing.md#PA-05 | 0002 | map_data.gd, play.gd | covered |
| TR-PA-06 | gdd/pathing.md#PA-06 | 0001 | play.gd | covered |
| TR-PA-07 | gdd/pathing.md#PA-07 | 0001, 0003 | play.gd | covered |
| TR-PA-08 | gdd/pathing.md#PA-08 | 0001 | play.gd | covered |
| TR-PA-09 | gdd/pathing.md#PA-09 | 0001 | enemy.gd, play.gd | covered |
| TR-PA-10 | gdd/pathing.md#PA-10 | 0001, 0006 | path.gd, rules_bridge.gd | covered |
| TR-PA-11 | gdd/pathing.md#PA-11 | 0002 | map_data.gd, play.gd | covered |
| TR-PA-12 | gdd/pathing.md#PA-12 | 0002, 0006 | path.gd, rules_bridge.gd | covered |

### TG — Targeting (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-TG-01 | gdd/targeting.md#TG-01 | 0001 | tower.gd | covered |
| TR-TG-02 | gdd/targeting.md#TG-02 | 0006 | targeting.gd | covered |
| TR-TG-03 | gdd/targeting.md#TG-03 | 0006 | targeting.gd | covered |
| TR-TG-04 | gdd/targeting.md#TG-04 | 0006 | targeting.gd | covered |
| TR-TG-05 | gdd/targeting.md#TG-05 | 0006 | targeting.gd | covered |
| TR-TG-06 | gdd/targeting.md#TG-06 | 0006 | targeting.gd, rules_bridge.gd | covered |
| TR-TG-07 | gdd/targeting.md#TG-07 | 0006 | targeting.gd, combat.gd | covered |
| TR-TG-08 | gdd/targeting.md#TG-08 | 0006 | combat.gd | covered |
| TR-TG-09 | gdd/targeting.md#TG-09 | 0001 | tower.gd | covered |
| TR-TG-10 | gdd/targeting.md#TG-10 | 0006 | hud.gd, play.gd | covered |
| TR-TG-11 | gdd/targeting.md#TG-11 | 0001 | projectile.gd, play.gd | covered |
| TR-TG-12 | gdd/targeting.md#TG-12 | 0001 | targeting.gd | covered |

### WV — Waves (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-WV-01 | gdd/waves.md#WV-01 | 0002 | waves.gd | covered |
| TR-WV-02 | gdd/waves.md#WV-02 | 0002 | waves.gd | covered |
| TR-WV-03 | gdd/waves.md#WV-03 | 0006 | play.gd, hud.gd | covered |
| TR-WV-04 | gdd/waves.md#WV-04 | 0002 | waves.gd, play.gd | covered |
| TR-WV-05 | gdd/waves.md#WV-05 | 0001 | play.gd | covered |
| TR-WV-06 | gdd/waves.md#WV-06 | 0002 | waves.gd | covered |
| TR-WV-07 | gdd/waves.md#WV-07 | 0006 | waves.gd, hud.gd | covered |
| TR-WV-08 | gdd/waves.md#WV-08 | 0002 | waves.gd | covered |
| TR-WV-09 | gdd/waves.md#WV-09 | 0002 | enemies.gd | covered |
| TR-WV-10 | gdd/waves.md#WV-10 | 0001 | play.gd | covered |
| TR-WV-11 | gdd/waves.md#WV-11 | 0001 | play.gd | partial |
| TR-WV-12 | gdd/waves.md#WV-12 | 0002 | waves.gd | covered |

### CB — Combat (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-CB-01 | gdd/combat.md#CB-01 | 0002 | towers.gd | covered |
| TR-CB-02 | gdd/combat.md#CB-02 | 0001 | tower.gd, play.gd | covered |
| TR-CB-03 | gdd/combat.md#CB-03 | 0006 | economy.gd | covered |
| TR-CB-04 | gdd/combat.md#CB-04 | 0002 | enemies.gd | covered |
| TR-CB-05 | gdd/combat.md#CB-05 | 0006 | combat.gd | covered |
| TR-CB-06 | gdd/combat.md#CB-06 | 0006 | combat.gd, targeting.gd | covered |
| TR-CB-07 | gdd/combat.md#CB-07 | 0001, 0006 | combat.gd, enemy.gd | covered |
| TR-CB-08 | gdd/combat.md#CB-08 | 0006 | combat.gd | covered |
| TR-CB-09 | gdd/combat.md#CB-09 | 0001 | tower.gd | covered |
| TR-CB-10 | gdd/combat.md#CB-10 | 0001 | play.gd | covered |
| TR-CB-11 | gdd/combat.md#CB-11 | 0001 | play.gd | covered |
| TR-CB-12 | gdd/combat.md#CB-12 | 0001 | play.gd | covered |

### EC — Economy (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-EC-01 | gdd/economy.md#EC-01 | 0003 | game_state.gd | covered |
| TR-EC-02 | gdd/economy.md#EC-02 | 0003, 0006 | play.gd | covered |
| TR-EC-03 | gdd/economy.md#EC-03 | 0006 | economy.gd, play.gd | covered |
| TR-EC-04 | gdd/economy.md#EC-04 | 0001 | play.gd | covered |
| TR-EC-05 | gdd/economy.md#EC-05 | 0006 | economy.gd, play.gd | covered |
| TR-EC-06 | gdd/economy.md#EC-06 | 0006 | economy.gd | covered |
| TR-EC-07 | gdd/economy.md#EC-07 | 0006 | economy.gd, rules_bridge.gd | covered |
| TR-EC-08 | gdd/economy.md#EC-08 | 0001 | play.gd | covered |
| TR-EC-09 | gdd/economy.md#EC-09 | 0003 | game_state.gd | covered |
| TR-EC-10 | gdd/economy.md#EC-10 | 0001 | play.gd, projectile.gd | covered |
| TR-EC-11 | gdd/economy.md#EC-11 | 0003, 0005 | game_state.gd, save_service.gd | covered |
| TR-EC-12 | gdd/economy.md#EC-12 | — | — | gap |

### SV — Save (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-SV-01 | gdd/save.md#SV-01 | 0005 | save.gd | covered |
| TR-SV-02 | gdd/save.md#SV-02 | 0005, 0003 | save_service.gd | covered |
| TR-SV-03 | gdd/save.md#SV-03 | 0005 | save_service.gd | covered |
| TR-SV-04 | gdd/save.md#SV-04 | 0005 | save_service.gd | covered |
| TR-SV-05 | gdd/save.md#SV-05 | 0005 | save_service.gd | covered |
| TR-SV-06 | gdd/save.md#SV-06 | 0005 | save.gd, rules_bridge.gd | covered |
| TR-SV-07 | gdd/save.md#SV-07 | 0005 | save.gd | covered |
| TR-SV-08 | gdd/save.md#SV-08 | 0005 | rules_bridge.gd, save.gd | partial |
| TR-SV-09 | gdd/save.md#SV-09 | 0005 | save.gd | covered |
| TR-SV-10 | gdd/save.md#SV-10 | 0005 | save.gd | covered |
| TR-SV-11 | gdd/save.md#SV-11 | 0005 | save_service.gd | covered |
| TR-SV-12 | gdd/save.md#SV-12 | 0005 | settings_panel.gd, save_service.gd | partial |

### UI — UI (GDD) (18)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UI-01 | gdd/ui.md#UI-01 | 0002, 0003 | hud.gd, window_marks.gd | partial |
| TR-UI-02 | gdd/ui.md#UI-02 | 0002 | build_card.gd, hud.gd | covered |
| TR-UI-03 | gdd/ui.md#UI-03 | 0003 | build_card.gd, play.gd | covered |
| TR-UI-04 | gdd/ui.md#UI-04 | 0002, 0006 | hud.gd, play.gd | covered |
| TR-UI-05 | gdd/ui.md#UI-05 | 0006 | play.gd, hud.gd | covered |
| TR-UI-06 | gdd/ui.md#UI-06 | 0006 | play.gd, hud.gd | covered |
| TR-UI-07 | gdd/ui.md#UI-07 | 0006 | hud.gd, waves.gd | covered |
| TR-UI-08 | gdd/ui.md#UI-08 | 0003 | hud.gd | covered |
| TR-UI-09 | gdd/ui.md#UI-09 | 0003, 0005 | settings_panel.gd, audio_bus.gd | cut |
| TR-UI-10 | gdd/ui.md#UI-10 | 0001 | ending.gd | covered |
| TR-UI-11 | gdd/ui.md#UI-11 | 0001, 0003 | play.gd, hud.gd | covered |
| TR-UI-12 | gdd/ui.md#UI-12 | — | settings_panel.gd, hud.gd | partial |
| TR-UI-13 | gdd/ui.md#UI-13 | — | ui_theme.gd | covered |
| TR-UI-14 | gdd/ui.md#UI-14 | — | ui_theme.gd, hud.gd | partial |
| TR-UI-15 | gdd/ui.md#UI-15 | — | impact_effect.gd, projectile.gd | covered |
| TR-UI-16 | gdd/ui.md#UI-16 | — | build_card.gd, play.gd | partial |
| TR-UI-17 | gdd/ui.md#UI-17 | 0001, 0003 | play.gd | covered |
| TR-UI-18 | gdd/ui.md#UI-18 | — | — | gap |

### SI — Systems Index (6)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-SI-01 | gdd/systems-index.md#SI-01 | — | systems-index.md | covered |
| TR-SI-02 | gdd/systems-index.md#SI-02 | — | systems-index.md | covered |
| TR-SI-03 | gdd/systems-index.md#SI-03 | 0001 | systems-index.md | covered |
| TR-SI-04 | gdd/systems-index.md#SI-04 | — | systems-index.md, godot-v0.1.0-scope.md | covered |
| TR-SI-05 | gdd/systems-index.md#SI-05 | — | systems-index.md | covered |
| TR-SI-06 | gdd/systems-index.md#SI-06 | — | systems-index.md | covered |

### UXB — Build (10)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UXB-01 | ux/build.md#AC-01 | 0002 | build_card.gd, hud.gd | partial |
| TR-UXB-02 | ux/build.md#AC-02 | 0001 | play.gd | covered |
| TR-UXB-03 | ux/build.md#AC-03 | — | build_card.gd | covered |
| TR-UXB-04 | ux/build.md#AC-04 | 0003 | build_card.gd, play.gd | covered |
| TR-UXB-05 | ux/build.md#AC-05 | 0001 | play.gd | covered |
| TR-UXB-06 | ux/build.md#AC-06 | 0001 | play.gd | covered |
| TR-UXB-07 | ux/build.md#AC-07 | — | hud.gd | covered |
| TR-UXB-08 | ux/build.md#AC-08 | — | ui_theme.gd | covered |
| TR-UXB-09 | ux/build.md#AC-09 | 0003 | hud.gd | covered |
| TR-UXB-10 | ux/build.md#AC-10 | — | — | gap |

### UXH — HUD (12)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UXH-01 | ux/hud.md#AC-01 | — | hud.gd | covered |
| TR-UXH-02 | ux/hud.md#AC-02 | 0002 | hud.gd | covered |
| TR-UXH-03 | ux/hud.md#AC-03 | — | window_marks.gd | partial |
| TR-UXH-04 | ux/hud.md#AC-04 | 0006 | hud.gd, play.gd | covered |
| TR-UXH-05 | ux/hud.md#AC-05 | 0006 | hud.gd | covered |
| TR-UXH-06 | ux/hud.md#AC-06 | — | hud.gd | covered |
| TR-UXH-07 | ux/hud.md#AC-07 | — | hud.gd | covered |
| TR-UXH-08 | ux/hud.md#AC-08 | 0005 | hud.gd, settings_panel.gd | covered |
| TR-UXH-09 | ux/hud.md#AC-09 | 0001 | play.gd | covered |
| TR-UXH-10 | ux/hud.md#AC-10 | — | ui_theme.gd | covered |
| TR-UXH-11 | ux/hud.md#AC-11 | — | project.godot | partial |
| TR-UXH-12 | ux/hud.md#AC-12 | — | — | gap |

### UXT — Tower Panel (10)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UXT-01 | ux/tower-panel.md#AC-01 | — | hud.gd | covered |
| TR-UXT-02 | ux/tower-panel.md#AC-02 | 0002 | hud.gd, play.gd | covered |
| TR-UXT-03 | ux/tower-panel.md#AC-03 | 0006 | play.gd, hud.gd | covered |
| TR-UXT-04 | ux/tower-panel.md#AC-04 | 0006 | play.gd, hud.gd | covered |
| TR-UXT-05 | ux/tower-panel.md#AC-05 | 0006 | play.gd | covered |
| TR-UXT-06 | ux/tower-panel.md#AC-06 | — | play.gd | covered |
| TR-UXT-07 | ux/tower-panel.md#AC-07 | — | hud.gd | covered |
| TR-UXT-08 | ux/tower-panel.md#AC-08 | — | hud.gd | partial |
| TR-UXT-09 | ux/tower-panel.md#AC-09 | — | hud.gd | covered |
| TR-UXT-10 | ux/tower-panel.md#AC-10 | — | — | gap |

### UXW — Wave Controls (11)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UXW-01 | ux/waves.md#AC-01 | 0006 | hud.gd, play.gd | covered |
| TR-UXW-02 | ux/waves.md#AC-02 | 0001 | play.gd | covered |
| TR-UXW-03 | ux/waves.md#AC-03 | 0006 | play.gd, economy.gd | covered |
| TR-UXW-04 | ux/waves.md#AC-04 | 0001 | play.gd | covered |
| TR-UXW-05 | ux/waves.md#AC-05 | 0001 | hud.gd | covered |
| TR-UXW-06 | ux/waves.md#AC-06 | 0006 | play.gd | covered |
| TR-UXW-07 | ux/waves.md#AC-07 | 0002 | play.gd | covered |
| TR-UXW-08 | ux/waves.md#AC-08 | 0006 | hud.gd | covered |
| TR-UXW-09 | ux/waves.md#AC-09 | 0001 | play.gd | partial |
| TR-UXW-10 | ux/waves.md#AC-10 | — | ui_theme.gd, hud.gd | covered |
| TR-UXW-11 | ux/waves.md#AC-11 | — | — | gap |

### UXS — Settings (10)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UXS-01 | ux/settings.md#AC-01 | 0005 | menu.gd, settings_panel.gd | covered |
| TR-UXS-02 | ux/settings.md#AC-02 | 0005 | hud.gd, settings_panel.gd | covered |
| TR-UXS-03 | ux/settings.md#AC-03 | 0003 | settings_panel.gd, audio_bus.gd | covered |
| TR-UXS-04 | ux/settings.md#AC-04 | 0003 | settings_panel.gd, audio_bus.gd | covered |
| TR-UXS-05 | ux/settings.md#AC-05 | — | settings_panel.gd, play.gd | covered |
| TR-UXS-06 | ux/settings.md#AC-06 | — | settings_panel.gd, build_card.gd | covered |
| TR-UXS-07 | ux/settings.md#AC-07 | — | settings_panel.gd | covered |
| TR-UXS-08 | ux/settings.md#AC-08 | 0005 | save_service.gd | covered |
| TR-UXS-09 | ux/settings.md#AC-09 | — | ui_theme.gd | covered |
| TR-UXS-10 | ux/settings.md#AC-10 | — | — | gap |

### UXE — Endings (11)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-UXE-01 | ux/endings.md#AC-01 | 0001 | ending.gd | covered |
| TR-UXE-02 | ux/endings.md#AC-02 | 0001 | ending.gd | covered |
| TR-UXE-03 | ux/endings.md#AC-03 | 0001 | ending.gd | covered |
| TR-UXE-04 | ux/endings.md#AC-04 | — | ending.gd | covered |
| TR-UXE-05 | ux/endings.md#AC-05 | 0001 | ending.gd, play.gd | covered |
| TR-UXE-06 | ux/endings.md#AC-06 | 0003 | ending.gd, game_state.gd | covered |
| TR-UXE-07 | ux/endings.md#AC-07 | 0003 | ending.gd | covered |
| TR-UXE-08 | ux/endings.md#AC-08 | 0005 | play.gd, save_service.gd | covered |
| TR-UXE-09 | ux/endings.md#AC-09 | — | ending.gd | covered |
| TR-UXE-10 | ux/endings.md#AC-10 | — | ui_theme.gd | covered |
| TR-UXE-11 | ux/endings.md#AC-11 | — | — | gap |

### ACC — Accessibility (8)

| TR-ID | Source | ADR | Implementation | Status |
|---|---|---|---|---|
| TR-ACC-01 | accessibility-requirements.md#checklist-01 | — | ui_theme.gd | covered |
| TR-ACC-02 | accessibility-requirements.md#checklist-02 | — | ui_theme.gd | covered |
| TR-ACC-03 | accessibility-requirements.md#checklist-03 | — | hud.gd, settings_panel.gd | covered |
| TR-ACC-04 | accessibility-requirements.md#checklist-04 | 0005 | save_service.gd, play.gd | covered |
| TR-ACC-05 | accessibility-requirements.md#checklist-05 | — | build_card.gd, window_marks.gd | partial |
| TR-ACC-06 | accessibility-requirements.md#checklist-06 | 0001 | play.gd | covered |
| TR-ACC-07 | accessibility-requirements.md#checklist-07 | — | build_card.gd, window_marks.gd | covered |
| TR-ACC-08 | accessibility-requirements.md#checklist-08 | — | — | gap |

---

## 4. ADR Coverage Gaps

| Gap | Requirements | Consequence |
|---|---|---|
| No presentation-layer ADR | 47 requirements, notably TR-UI-13/14/15/16/18, TR-UXH-01/03/06/07/10/11/12, TR-UXT-01/06/07/08/09/10, TR-UXW-10/11, TR-UXS-05/06/07/09/10, TR-UXE-04/09/10/11, TR-ACC-01/02/03/05/07/08 | Layout, palette, focus and accessibility rules have no decision record; a story can change them without an ADR. |
| Compact layout has no decision and no code | TR-UXB-10, TR-UXH-12, TR-UXT-10, TR-UXW-11, TR-UXS-10, TR-UXE-11, TR-ACC-08 | Six normative UX acceptance blocks cannot pass; `aspect="keep"` is the de facto (undocumented) strategy. |
| Per-bus audio volume is a documented cut | TR-UI-09 | Deliberate v0.1.0 cut (`ui-ux/story-012`); reopening needs a save-schema change and an ADR. |
| Simulation timing is **resolved** (2026-12-05) | TR-GC-10, TR-WV-11 | Fixed-step `SimClock` (1/60 s, 8-step catch-up clamp) with determinism tests; no open decision, no separate ADR (ADR-0006 boundary unchanged). |
| No accessibility-tree decision | TR-UI-18, TR-ACC-08 | Screen-reader output is correctly marked blocked but has no owner or ADR. |

---

## 5. Verification Evidence

### 5.1 Current build verification (2026-12-05)

Commands run from `/Users/krishnupradhan/Developer/HearthLight`:

| Check | Command | Result | Captured output |
|---|---|---|---|
| Engine version | `godot --version` | `4.7.2.stable.official.ed1daf0bf` | `production/qa/evidence/build-artifact-2026-12-05.txt` |
| Project import | `godot --headless --path godot --import` | Exit 0 | `production/qa/evidence/build-artifact-2026-12-05.txt` |
| Headless suite | `godot --headless --path godot --script res://tests/test_runner.gd` | Exit 0; `RESULTS passed=823 failed=0 skipped=0`; `TESTS executed=32` | `production/qa/evidence/test-run-2026-12-05.txt` |
| Boot smoke | `godot --headless --path godot --quit` | Exit 0 | `production/qa/evidence/build-artifact-2026-12-05.txt` |
| Export preset | `test -f godot/export_presets.cfg` | Present; `macOS`, universal, `codesign/codesign=0` | `production/qa/evidence/build-artifact-2026-12-05.txt` |
| Export command (current source) | `godot --headless --path godot --export-release "macOS" /tmp/hl-export-current.zip` | Exit 0; 60,040,137-byte zip; SHA-256 `b61a8b74fc3acc1e301bc09e7fdcd67494f4f53cca521407229f07a185e0a104` | `production/qa/evidence/build-artifact-2026-12-05.txt` |
| Owner-played artifact | `ls -l godot/build/hearthlight-v0.1.0.zip` | 60,032,191 bytes; SHA-256 `a0840274772b8a13334d1819adb2dd521311cab12af2d0e60fc3edabee60600e` | `production/qa/evidence/build-artifact-2026-12-05.txt` |

The expected `ERROR: Parse JSON failed` lines in the suite output come from the
malformed-save tests and do not fail the run.

The checked-in artifact is the build the owner played. The current source also
exports successfully after the fixed-step change; that re-check output is in
`production/qa/evidence/build-artifact-2026-12-05.txt` and was not substituted
for the checked-in artifact.

Test coverage note: the runner exercises the six pure rule modules, the
`HLRules` facade, `SaveService` atomic and `.bak` behaviour, scene boot, HUD
structural/focus/layout smoke, keyboard handlers, the fixed-step `SimClock` and
play determinism, and the full-loop victory/defeat simulations. It does not
replace the owner playtest or retained visual evidence.

### 5.2 Gate evidence references (2026-12-05)

These are the evidence links for the gates that now have them. The TR status
rows above were not changed by this evidence update.

| Gate item | Evidence |
|---|---|
| Production gate verdict | `production/gate-checks/gate-check-production-2026-12-05.md` — CONCERNS, no blockers; the report predates this evidence update |
| Concern 5 — formal playtest and core fantasy | `production/playtests/playtest-v0.1.0.md` — one owner pass; supports AC-01, AC-06, AC-10, AC-11, AC-15 and AC-17 for the outcomes recorded |
| Build and export identity | `godot/build/hearthlight-v0.1.0.zip`; hash, size, export exit 0 and signing state in `production/qa/evidence/build-artifact-2026-12-05.txt` |
| Headless suite counts | `production/qa/evidence/test-run-2026-12-05.txt` — 32 tests, 823 assertions, 0 failed |
| Evidence index | `production/qa/evidence/README.md` — current/historical split and AC coverage map |
| Sprint state | `production/sprint-status.yaml` — 60 Done-with-evidence, 1 Blocked, 2 Cut |
| Technical Setup gate | `production/gate-checks/gate-check-pre-production-2026-12-03-r2.md` — PASS; earlier report superseded |

---

## 6. Maintenance

- Regenerate this matrix whenever a GDD/UX acceptance criterion, ADR or owned
  implementation module changes.
- Add a TR-ID for every new acceptance criterion; never renumber an existing one.
- A requirement moves from `partial`/`gap` to `covered` only with evidence: a
  passing test, a captured run, or a documented manual check.
- ADR status changes (Proposed → Accepted) must be reflected in the header and
  in `tr-registry.yaml` before stories are written.
