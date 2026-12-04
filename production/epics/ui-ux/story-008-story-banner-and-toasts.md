# Story 008: Story banner and toasts

> **Epic**: UI / UX
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/ui.md`, `design/ux/hud.md`
> **Requirement**: TR-UI-07, TR-UXH-05, TR-UXH-06
> **ADR**: ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want story and feedback messages that never block me, so that I can
keep placing towers while reading them.

## Acceptance Criteria

- [ ] The story banner appears only at waves 1, 10 and 20, lasts 5 s and never takes focus.
- [ ] The banner uses the exact three authored lines.
- [ ] A toast appears bottom-left for 2.8 s and does not move focus.
- [ ] A refusal or leak toast is not clipped at 1280x720.
- [ ] New toast text replaces the old text and restarts the timer.
- [ ] The banner does not block board clicks or keyboard shortcuts.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-07 | Story banners exact copy, non-blocking |
| TR-UXH-05 | Banner 5 s, never takes focus |
| TR-UXH-06 | Toast 2.8 s, bottom-left, no focus/clip |

## Control Manifest Rules

- Required: status announcements, not modals.
- Forbidden: never let a transient surface take focus.
- Layer rule: HUD-only surface.

## Allowed Paths

- `godot/scenes/hud.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: trigger a refusal, a leak and each story wave; time the surfaces and keep
placing towers during the banner.

## Evidence

Banner and toast are implemented in `hud.gd`. The toast priority queue is still
absent (review: a leak toast can be replaced by a later message within 2.8 s); that
risk is recorded but not part of this story's acceptance.

## Dependencies

- Depends on: `story-001-top-bar-and-status-copy.md`
- Unlocks: `story-010-story-banner-dismissal.md`
