# Story 002: Top bar and WindowMarks sizing

> **Epic**: UI / UX
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **Review**: M-2 (WindowMarks sizing)
> **GDD**: `design/ux/hud.md`, `design/gdd/pathing.md`
> **Requirement**: TR-UI-01, TR-UXH-03, TR-PA-04
> **ADR**: ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want the 20 window marks to fit their own drawing, so that the marks
never overlap the `Windows lit {lit} / 20` label.

## Acceptance Criteria

- [ ] `WindowMarks._ready()` sets one minimum size from the drawn 10 x 2 grid (about 162 x 44).
- [ ] The host does not override the minimum size after `_ready()`.
- [ ] Twenty marks render, ten per row; lit marks show a centre dot and lost marks a diagonal cross.
- [ ] The marks and label do not overlap at 1280x720.
- [ ] The count and the marks always agree.
- [ ] The control remains readable in greyscale.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UI-01 | Top bar with 20 window marks; ⚠️ sizing recorded |
| TR-UXH-03 | 20 marks, dot/cross cues, no overlap at 1280x720 |
| TR-PA-04 | Village/exit/20 window marks; ⚠️ sizing recorded |

## Control Manifest Rules

- Required: palette tokens only; state by shape, not hue alone.
- Forbidden: never set a min size in both the component and its host.
- Layer rule: HUD presentation only.

## Allowed Paths

- `godot/ui/window_marks.gd`
- `godot/scenes/hud.gd`
- `godot/tests/test_runner.gd` (layout assertion)

## Verification

```bash
godot --headless --path godot --quit
```

Manual: inspect the top bar at 1280x720 and confirm the marks end before the label
starts; repeat at 1920x1080.

## Evidence

`window_marks.gd:15-19` computes the minimum size from `GRID_COLS`, `CELL` and
`MARK_SIZE`; `hud.gd:81-84` adds the control without overriding it. Review M-2's
112 px reset is no longer present. A retained 1280x720 screenshot is still required
for release evidence.

## Residual Risk

No automated layout assertion exists yet; `tests-ci/story-005` adds the regression.

## Dependencies

- Depends on: `story-001-top-bar-and-status-copy.md`
- Unlocks: `production/epics/tests-ci/story-005-hud-and-scene-smoke.md`
