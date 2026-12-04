# Story 006: Colourblind cues

> **Epic**: Accessibility
> **Status**: In Progress
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`, `design/gdd/ui.md`
> **Requirement**: TR-ACC-05, TR-ACC-07, TR-UI-16, TR-UXS-06
> **ADR**: N/A — presentation cue rule with no ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a colourblind player, I want shape, glyph and pattern backups for every colour cue,
so that I never lose state when hues merge.

## Acceptance Criteria

- [ ] Lit windows show a centre dot; lost windows show a diagonal cross.
- [ ] Flying enemies show the wing glyph; the boss shows the diamond.
- [ ] Each tower family has a distinct silhouette and, in colourblind mode, a letter and hatch.
- [ ] Targeting mode is always written as a word.
- [ ] No gameplay state is conveyed by hue alone.
- [ ] The colourblind setting is persisted and applies without a restart.
- [ ] The toggle reads `Colourblind patterns: Off/On` and adds the family letter + hatch to cards.
- [ ] The setting's actual scope is documented honestly (letters/hatch on cards).

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-05 | Shape/pattern cues; ⚠️ setting only adds letters/hatch |
| TR-ACC-07 | No gameplay state conveyed by hue alone |
| TR-UI-16 | Window dot/cross, wing/boss glyphs, tower patterns, written modes; ⚠️ partial |
| TR-UXS-06 | Colourblind patterns toggle adds family letter and hatch |

## Control Manifest Rules

- Required: pair every semantic colour with a shape, glyph, pattern or word.
- Forbidden: never use hue alone for a state change.
- Layer rule: cues live in `BuildCard`, `WindowMarks` and preview text.

## Allowed Paths

- `godot/ui/{build_card,window_marks}.gd`
- `godot/scenes/{hud,play}.gd`
- `godot/ui/ui_theme.gd`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: view a wave in greyscale/colourblind simulation; confirm dot/cross, wing,
diamond, family letter and written target mode remain readable.

## Evidence

Dots/crosses/glyphs are always on; the setting adds family letters/hatch on cards.
TR-ACC-05/TR-UI-16 remain `partial` because the setting does not gate the broader cue
set described in the GDD.

## Dependencies

- Depends on: `story-001-contrast-tokens.md`
- Unlocks: `story-007-keyboard-only-completion.md`
