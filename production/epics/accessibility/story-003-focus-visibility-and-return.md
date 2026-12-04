# Story 003: Focus visibility, trap and return

> **Epic**: Accessibility
> **Status**: In Progress
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`, `design/gdd/ui.md`
> **Requirement**: TR-ACC-03, TR-UI-12
> **ADR**: N/A — presentation focus rule with no ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a keyboard player, I want visible focus, a trapped modal and focus returned to the
opener, so that I never get lost in the UI.

## Acceptance Criteria

- [ ] Every interactive control has a visible focus indicator.
- [ ] Tab is trapped inside pause, settings, victory and defeat dialogs.
- [ ] Closing a dialog restores focus to the control that opened it.
- [ ] Pause focuses `Resume`; settings focuses the volume slider; endings focus `Restart`.
- [ ] Background controls are not focusable while a modal is open.
- [ ] Escape pops the top dialog and restores the correct origin.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-03 | Visible focus; modal close restores focus |
| TR-UI-12 | Dialog focus, Tab trap and return; ⚠️ trap relies on hiding |

## Control Manifest Rules

- Required: hide the surface below or trap Tab explicitly.
- Forbidden: never leave a dialog with no focused control.
- Layer rule: focus is presentation-only.

## Allowed Paths

- `godot/scenes/{hud,menu,ending}.gd`
- `godot/ui/settings_panel.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: Tab through each dialog twice and Shift+Tab back; close with Escape and with
`Back`; confirm the origin control regains focus.

## Evidence

Focus return and first-control focus are implemented. TR-UI-12 remains `partial`
because the Tab trap relies on hiding background controls rather than an explicit
trap; an automated focus test is absent.

## Dependencies

- Depends on: `story-002-target-sizes.md`, `production/epics/ui-ux/story-006-pause-settings-and-focus.md`
- Unlocks: `story-007-keyboard-only-completion.md`
