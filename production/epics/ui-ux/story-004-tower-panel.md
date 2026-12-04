# Story 004: Selected-tower panel

> **Epic**: UI / UX
> **Status**: In Progress
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/tower-panel.md`
> **Requirement**: TR-UI-04, TR-UI-05, TR-UXT-01, TR-UXT-02, TR-UXT-03, TR-UXT-04, TR-UXT-05, TR-UXT-06, TR-UXT-07, TR-UXT-08, TR-UXT-09
> **ADR**: ADR-0002 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want the selected tower's stats, mode, upgrade and refund in one panel,
so that I can decide to upgrade, retarget or sell without leaving the board.

## Acceptance Criteria

- [ ] With no selection the panel reads exactly `Select a tower to inspect it.` and hides three buttons.
- [ ] A tier I Lantern Post shows name, keeper, `Damage 14 · DPS 22.4 · Range 112`, `Hits air: Yes · Kills 0`, the special rule and quote.
- [ ] `T` cycles all five modes in order and the button reads `Target: {mode}`.
- [ ] Tier II shows the next upgrade cost; tier III shows `Fully upgraded` and refuses `U`.
- [ ] Sell shows `Sell - +{refund}g`, removes the tower, adds the floored refund and toasts.
- [ ] `U`, `S`, `T` with no selection show the three exact prompts; brackets with no towers show `No towers placed yet.`
- [ ] Tab reaches Target, Upgrade, Sell in order with visible focus and 44 px height.
- [ ] The panel fits below the preview at 1280x720 without clipping.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-04 | Panel shows tier, keeper, stats, kills, mode, upgrade, sell, quote |
| TR-UI-05 | Tier III `Fully upgraded`, no upgrade action |
| TR-UXT-01 | Empty state exact string, buttons hidden |
| TR-UXT-02 | Tier I Lantern stats/keeper/quote |
| TR-UXT-03 | `T` cycles five modes, button shows name |
| TR-UXT-04 | Tier II cost; tier III final |
| TR-UXT-05 | Sell refund/removal/toast |
| TR-UXT-06 | Exact no-selection prompts |
| TR-UXT-07 | Tab order and focus ring |
| TR-UXT-08 | Contrast at 1280x720; ⚠️ 12 px stats |
| TR-UXT-09 | Panel fits below preview |

## Control Manifest Rules

- Required: mode is a `TargetingRules.Mode` integer; the panel reads a snapshot.
- Forbidden: never write run state from the panel.
- Layer rule: 44 px minimum for every button.

## Allowed Paths

- `godot/scenes/{hud,play,tower}.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: select each tower at each tier; cycle modes; sell; test U/S/T with no selection.

## Evidence

Panel, mode label, upgrade and sell are implemented. TR-UXT-08 remains `partial`:
12 px stat text is below the 18 px PC baseline.

## Dependencies

- Depends on: `story-003-build-cards.md`, `production/epics/towers-combat/story-006-upgrade-and-sell.md`
- Unlocks: `story-005-wave-controls-and-preview.md`
