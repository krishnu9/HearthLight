# Story 010: Story-banner dismissal

> **Epic**: UI / UX
> **Status**: In Progress
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **Review**: story-banner dismissal gap
> **GDD**: `design/ux/hud.md`, `docs/UI.md` (reference)
> **Requirement**: TR-UI-07, TR-UXH-05
> **ADR**: ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want a visible way to dismiss or re-read a story line, so that a
five-second banner is not the only chance to read it.

## Acceptance Criteria

- [ ] The banner auto-dismisses after 5 s without taking focus.
- [ ] Space dismisses the banner when it is visible and no control owns focus.
- [ ] A board click dismisses the banner without placing a tower or changing selection.
- [ ] The banner panel does not swallow board input.
- [ ] A visible affordance or hint communicates that the banner can be dismissed.
- [ ] Dismissal never pauses or blocks the run.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-07 | Story banner exact copy and non-blocking |
| TR-UXH-05 | Banner 5 s, never takes focus |

## Control Manifest Rules

- Required: the banner is a status announcement, not a modal.
- Forbidden: never make the banner focusable or trapping.
- Layer rule: `play.gd` handles dismissal; `hud.gd` owns display.

## Allowed Paths

- `godot/scenes/{hud,play}.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: trigger the wave-1 banner, dismiss with Space and with a click, then confirm
the run and placement state are unchanged.

## Evidence

`play.gd:226-235` dismisses the banner on Space when no control owns focus;
`play.gd` also dismisses it on a left click via `hud.dismiss_banner()`. There is no
visible affordance or hint, so the finding is only partly closed.

## Dependencies

- Depends on: `story-008-story-banner-and-toasts.md`
- Unlocks: `production/epics/integration-verification/story-001-victory-run.md`
