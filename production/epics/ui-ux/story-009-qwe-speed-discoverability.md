# Story 009: Q/W/E speed discoverability

> **Epic**: UI / UX
> **Status**: Not Started
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **Review**: Q/W/E discoverability (UXW gap 2)
> **GDD**: `design/gdd/ui.md`, `design/ux/waves.md`
> **Requirement**: TR-UXW-09, TR-UXH-09
> **ADR**: ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a keyboard player, I want every speed shortcut shown where I use it, so that I do
not have to guess that Q/W/E exist alongside F.

## Acceptance Criteria

- [ ] `Q`, `W`, `E` remain mapped to 1x, 2x, 3x.
- [ ] Each speed button's tooltip names its key: `Q` for 1x, `W` for 2x, `E` for 3x.
- [ ] `F` remains documented as the cycle key.
- [ ] The menu keyboard hint or HUD help names the direct speed keys.
- [ ] No shortcut fires while a modal owns input.
- [ ] Existing `speed_1/2/3` actions keep working.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UXW-09 | Space/F/Tab contract; Q/W/E hidden |
| TR-UXH-09 | Keyboard-only player completes every HUD action |

## Control Manifest Rules

- Required: one global keyboard owner; no second handler.
- Forbidden: never advertise a shortcut that is not in `project.godot`.
- Layer rule: HUD copy only; input handling stays in `play.gd`.

## Allowed Paths

- `godot/scenes/hud.gd`
- `godot/scenes/menu.gd`
- `godot/project.godot` (read-only confirmation)

## Verification

```bash
godot --headless --path godot --quit
```

Manual: hover/focus each speed button and confirm the tooltip; press Q, W, E and F.

## Evidence

None yet. `project.godot` maps `speed_1/2/3` to physical keys 81/87/69 (Q/W/E) and
`play.gd` handles them, but no HUD copy advertises them (review UXW gap 2).

## Dependencies

- Depends on: `story-001-top-bar-and-status-copy.md`
- Unlocks: `production/epics/integration-verification/story-003-keyboard-only-path.md`
