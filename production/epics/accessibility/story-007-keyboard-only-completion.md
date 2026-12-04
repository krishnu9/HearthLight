# Story 007: Keyboard-only completion check

> **Epic**: Accessibility
> **Status**: Not Started
> **Layer**: Presentation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`, `design/gdd/ui.md`
> **Requirement**: TR-ACC-06, TR-UI-11, TR-UXH-09
> **ADR**: ADR-0001 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a keyboard-only player, I want to complete Menu -> 20 waves -> ending -> Restart/
Menu with the mouse unplugged, so that no action requires a pointer.

## Acceptance Criteria

- [ ] `New Run` is reachable and activatable from the keyboard.
- [ ] Arm with 1-4, move with arrows, place with Enter, select with `[`/`]`.
- [ ] Upgrade with `U`, sell with `S`, cycle targeting with `T`, change speed with `F`.
- [ ] Call early with Space, pause with Escape/`P`, complete the ending with Restart/Menu.
- [ ] Focus is visible at every step and never lands on a screen with no focused control.
- [ ] Shortcut auto-repeat is ignored and shortcuts do not fire under a modal.
- [ ] No key chord or hold is required.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-06 | Keyboard-only player completes the full run |
| TR-UI-11 | Every action and the ending flow reachable |
| TR-UXH-09 | Every HUD action keyboard-only |

## Control Manifest Rules

- Required: one global keyboard owner; no second handler.
- Forbidden: never require a pointer-only action.
- Layer rule: `play.gd` owns gameplay keys; dialogs own their focus.

## Allowed Paths

- `godot/scenes/{play,hud,menu,ending}.gd`
- `production/qa/evidence/**` (retained evidence)

## Verification

```bash
godot --path godot
```

Manual: perform a full run with the mouse disconnected; record keystrokes and
screenshots at the menu, prep, a selection, pause, settings and the ending.

## Evidence

None yet. The accessibility test plan marks the keyboard-only run "Not yet executed";
code inspection is not a pass.

## Dependencies

- Depends on: `story-003-focus-visibility-and-return.md`, `story-004-primary-cta-focus-ring-contrast.md`, `story-006-colourblind-cues.md`
- Unlocks: `production/epics/integration-verification/story-003-keyboard-only-path.md`
