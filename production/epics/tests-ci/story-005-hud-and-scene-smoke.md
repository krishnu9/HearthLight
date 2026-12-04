# Story 005: HUD/scene smoke and layout checks

> **Epic**: Tests & CI
> **Status**: Not Started
> **Layer**: Presentation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: H-2 (HUD/scene smoke)
> **GDD**: `design/ux/hud.md`, `design/ux/endings.md`
> **Requirement**: TR-UXH-03, TR-UXH-12, TR-UI-12
> **ADR**: N/A — presentation test with no ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a developer, I want the HUD and modal scenes exercised headlessly, so that focus,
layout and sizing regressions fail before a playtest.

## Acceptance Criteria

- [ ] A headless test instantiates `hud.tscn` and asserts the top-bar controls exist.
- [ ] A 1280x720 layout assertion confirms `WindowMarks` does not overlap the windows label.
- [ ] Pause and settings open/close without leaving background controls focusable.
- [ ] The ending overlay exposes exactly `Restart` and `Menu`.
- [ ] A missing scene or script fails the test, not the CI job's timeout.
- [ ] The test leaves no orphan nodes.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UXH-03 | Window marks and label do not overlap |
| TR-UXH-12 | Compact layout; gap (cut, so assertion is not claimed) |
| TR-UI-12 | Dialog focus, trap and return; partial |

## Control Manifest Rules

- Required: a startup check or test asserts the HUD loads and focus is sane.
- Forbidden: never treat a visual inspection as automated coverage.
- Layer rule: tests instantiate scenes; they do not simulate a full run.

## Allowed Paths

- `godot/tests/test_runner.gd`
- `godot/scenes/{hud,play,menu,ending}.gd`
- `godot/ui/window_marks.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

## Evidence

None yet. Review H-2 records that nothing calls the HUD or any scene in the current
runner.

## Dependencies

- Depends on: `story-003-hlrules-resolution-and-parity.md`, `production/epics/ui-ux/story-002-top-bar-and-window-marks-sizing.md`
- Unlocks: `production/epics/integration-verification/story-001-victory-run.md`
