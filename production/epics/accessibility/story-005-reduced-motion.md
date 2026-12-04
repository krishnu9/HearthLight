# Story 005: Reduced motion

> **Epic**: Accessibility
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`, `design/ux/settings.md`
> **Requirement**: TR-ACC-04, TR-UI-15, TR-UXS-05
> **ADR**: ADR-0005 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a motion-sensitive player, I want to remove non-essential motion and keep every
state readable, so that the game is comfortable without losing information.

## Acceptance Criteria

- [ ] `Reduced motion: Off/On` persists across relaunch.
- [ ] Enabling it removes projectile trails, impact sparks/expansion and flying-enemy bob.
- [ ] Lane movement, projectiles, impacts and state changes remain visible.
- [ ] Toggling it mid-wave takes effect without restarting.
- [ ] The setting does not remove information (impact ring remains static).
- [ ] There is no screen shake or panel slide to remove.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-04 | Reduced motion persists; removes trails/sparks/bob |
| TR-UI-15 | Removes non-essential motion without losing information |
| TR-UXS-05 | Toggle Off/On and effect |

## Control Manifest Rules

- Required: reduced motion reads from the save record.
- Forbidden: never remove state changes, only decoration.
- Layer rule: `play.gd`/entities read the flag; settings writes it.

## Allowed Paths

- `godot/ui/settings_panel.gd`
- `godot/scenes/{play,projectile,impact_effect,enemy}.gd`
- `godot/scenes/save_service.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: enable, play a wave, fire all four towers, take a leak; compare with the
setting off.

## Evidence

Reduced motion is implemented and persisted; save tests pass (347 assertions, 0 failed
on 2026-12-03). A retained comparison screenshot is still required.

## Dependencies

- Depends on: `story-001-contrast-tokens.md`
- Unlocks: `production/epics/integration-verification/story-004-save-relaunch.md`
