# Story 004: Primary-CTA focus-ring contrast

> **Epic**: Accessibility
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **Review**: focus-ring contrast gap
> **GDD**: `design/accessibility-requirements.md`, `design/ux/hud.md`
> **Requirement**: TR-ACC-03, TR-ACC-01
> **ADR**: N/A — presentation token rule with no ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a keyboard player, I want the focus ring on the amber `New Run` button to contrast,
so that I can see where focus is.

## Acceptance Criteria

- [ ] The primary amber CTA uses an ink or snow focus ring, not gold on amber.
- [ ] The ring is at least 2 px and visible at 1280x720.
- [ ] Non-amber buttons keep the gold focus ring, which meets 10.95:1 on panel.
- [ ] Hover and pressed states do not hide the focus ring.
- [ ] No amber CTA is left with a gold-only focus ring.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-03 | Visible focus on every control |
| TR-ACC-01 | Ordinary text pairs at least 4.5:1 |

## Control Manifest Rules

- Required: focus ring must be visible on its own surface.
- Forbidden: never use gold-on-amber as the only focus cue.
- Layer rule: focus styling stays in the theme/menu.

## Allowed Paths

- `godot/scenes/menu.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: launch the menu, Tab to `New Run`, and inspect the ring against the amber fill;
repeat at 1920x1080.

## Evidence

`menu.gd:95-97` overrides the primary button's focus style with an ink 3 px ring
(`HLUITheme.INK`), resolving the gold-on-amber gap for `New Run`. Any other amber CTA
must be checked before this story is closed.

## Dependencies

- Depends on: `story-001-contrast-tokens.md`
- Unlocks: `story-007-keyboard-only-completion.md`
