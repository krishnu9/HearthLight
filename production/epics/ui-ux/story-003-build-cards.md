# Story 003: Build cards and affordability

> **Epic**: UI / UX
> **Status**: In Progress
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/build.md`
> **Requirement**: TR-UI-02, TR-UI-03, TR-UXB-01, TR-UXB-02, TR-UXB-03, TR-UXB-04, TR-UXB-05, TR-UXB-07, TR-UXB-08, TR-UXB-09
> **ADR**: ADR-0002 (Proposed), ADR-0003 (Proposed), ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want four keeper cards that show cost and tell me when I cannot afford
one, so that I can arm the right tower without wasting gold.

## Acceptance Criteria

- [ ] Four 270x54 cards show `Lantern Post - 60g` / `Wren · Lamplighter`, `Cider Barrel - 75g` / `Osric · Innkeeper`, `Frost Bell - 70g` / `Maren · Bell-ringer`, `Silver Spear - 100g` / `Sir Aldous · Knight`.
- [ ] Keys 1-4 arm the matching card; the same key disarms.
- [ ] An armed card shows a gold outline and the word `ARMED`.
- [ ] An unaffordable card shows `Need {shortfall}g`, does not arm, and toasts the shortfall.
- [ ] Arming by keyboard releases focus to the board cursor.
- [ ] Tab reaches every card in the documented order with visible focus.
- [ ] Card text meets 4.5:1 and cards are at least 44 px tall.
- [ ] Gold changes update affordability without losing the armed state.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-02 | Four keeper cards with name, role, cost, hotkeys |
| TR-UI-03 | Unaffordable shortfall, disabled look, no arm |
| TR-UXB-01 | Exact card copy at 270x54; ⚠️ component/host size mismatch |
| TR-UXB-02 | 1-4 arm/disarm |
| TR-UXB-03 | Gold outline + `ARMED` |
| TR-UXB-04 | Shortfall, refuse, toast |
| TR-UXB-05 | Arming releases focus to board |
| TR-UXB-07 | Tab order and visible focus |
| TR-UXB-08 | Contrast and 44 px height |
| TR-UXB-09 | Affordability updates without losing armed state |

## Control Manifest Rules

- Required: card activation dispatches `tower_card_selected`; `play.gd` arms.
- Forbidden: never mutate gold or armed state from the card.
- Layer rule: colour is the fourth cue after silhouette, name and letter/hatch.

## Allowed Paths

- `godot/ui/build_card.gd`
- `godot/scenes/{hud,play}.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: inspect all four cards at 1280x720; drop gold below each cost; arm and disarm
with 1-4 and with Tab/Enter.

## Evidence

Cards, hotkeys and shortfall are implemented. Review L-1/open question 2 remains:
`BuildCard.setup()` sets 280x62 while `hud.gd` overrides to 270x54; one owner is still
needed.

## Dependencies

- Depends on: `production/epics/economy/story-005-affordability-and-run-reset.md`
- Unlocks: `story-004-tower-panel.md`
