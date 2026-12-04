# Story 002: 44 x 44 target sizes

> **Epic**: Accessibility
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`, `design/gdd/ui.md`
> **Requirement**: TR-ACC-02, TR-UI-14, TR-GC-14, TR-UXH-10, TR-UXW-10, TR-UXE-10
> **ADR**: N/A — presentation layout rule with no ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a motor-impaired player, I want every pointer target to be at least 44 x 44, so
that I can hit controls reliably.

## Acceptance Criteria

- [ ] At 1280x720 every button, card, slider, tab and ending button is at least 44 px tall.
- [ ] Speed buttons are 44x44; Pause is 68x44; build cards 270x54.
- [ ] Start/Call are 120x44/125x44; tower actions are 230x44; settings controls 400x44.
- [ ] Ending buttons are 190x52.
- [ ] The 44 px floor is measured at the base resolution, not assumed from the design.
- [ ] Sub-1280 scaling is recorded as a known limitation, not claimed as passing.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-02 | Every pointer target at least 44x44 at 1280x720 |
| TR-UI-14 | 44x44 at desktop and compact; ⚠️ fails at smaller windows |
| TR-GC-14 | 4.5:1 and 44x44; ⚠️ aspect scaling |
| TR-UXH-10 | HUD targets 44x44 at 1280x720 |
| TR-UXW-10 | Start/Call at least 44 px tall |
| TR-UXE-10 | Ending buttons at least 44 px tall |

## Control Manifest Rules

- Required: `HLUITheme.min_button` sets the 44 px floor.
- Forbidden: never shrink a control below 44 px to fit a fixed layout.
- Layer rule: `aspect="keep"` scaling is a platform limitation, recorded separately.

## Allowed Paths

- `godot/ui/ui_theme.gd`
- `godot/scenes/{hud,menu,ending}.gd`
- `godot/ui/{build_card,settings_panel}.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: measure each control at 1280x720; repeat at 1024x768 and record the scaled
physical sizes (35.2 px / 27.5 px).

## Evidence

Control sizes are set in `hud.gd`/`ui_theme.gd` and match the accessibility table.
The compact/scale failure is recorded under `ui-ux/story-011` and TR-ACC-08.

## Dependencies

- Depends on: `story-001-contrast-tokens.md`
- Unlocks: `story-003-focus-visibility-and-return.md`
