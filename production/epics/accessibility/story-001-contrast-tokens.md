# Story 001: Contrast tokens and documented pairs

> **Epic**: Accessibility
> **Status**: Implemented
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`, `design/gdd/ui.md`
> **Requirement**: TR-ACC-01, TR-UI-13
> **ADR**: N/A — presentation token rule with no ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a low-vision player, I want all ordinary text to meet 4.5:1, so that I can read the
HUD at the base resolution.

## Acceptance Criteria

- [ ] All 15 documented text pairs measure at least 4.5:1.
- [ ] `bloodEmber #d1495b` is never body text; danger text uses `#ffb3bd`.
- [ ] Body text uses `snow #e8f0ff` on panel/card/tost surfaces.
- [ ] Focus/title gold is used only where it meets the large-text or focus rule.
- [ ] Any new colour is a token or a registered derived surface.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-01 | 15 measured pairs at least 4.5:1 |
| TR-UI-13 | All ordinary HUD text meets 4.5:1 |

## Control Manifest Rules

- Required: palette tokens live in `ui_theme.gd`/`ThemeData`; new colours reuse tokens.
- Forbidden: never use `bloodEmber` as body text.
- Layer rule: status is never hue-only.

## Allowed Paths

- `godot/ui/ui_theme.gd`
- `godot/src/autoload/theme.gd`
- `godot/scenes/{hud,menu,ending}.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: sample the rendered pairs at 1280x720 and compare to
`design/accessibility-requirements.md` "Measured Text Contrast Pairs".

## Evidence

The 15 pairs in `design/accessibility-requirements.md` are implemented with the same
hex values in `ui_theme.gd`; no runtime contrast failure is recorded.

## Dependencies

- Depends on: None
- Unlocks: `story-002-target-sizes.md`
