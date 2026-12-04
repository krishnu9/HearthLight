# Story 006: Story beats and phase words

> **Epic**: Core Loop & Waves
> **Status**: Implemented
> **Layer**: Core
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/waves.md`, `design/gdd/ui.md`
> **Requirement**: TR-GC-08, TR-WV-07, TR-UI-07, TR-UXH-05, TR-UXW-08
> **ADR**: ADR-0006 (Proposed), ADR-0002 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want one authored line at dusk, midnight and first light, so that the
night has a rhythm without stopping play.

## Acceptance Criteria

- [ ] Wave 1 shows "The square is lit. Emberwick holds the gate until dawn."
- [ ] Wave 10 shows "Midnight. The Wild Hunt circles the gate."
- [ ] Wave 20 shows "First light comes near. The Horned Hunter rides."
- [ ] Each banner appears once, lasts 5 s and does not block input.
- [ ] The phase word `Dusk`, `Midnight` or `First light` appears only on its story wave.
- [ ] No other wave shows a story banner.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-08 | Waves 1/10/20 banner once, non-blocking |
| TR-WV-07 | Exact banner copy |
| TR-UI-07 | Story banners use exact copy |
| TR-UXH-05 | Banner 5 s, never takes focus |
| TR-UXW-08 | Banner only at 1/10/20 |

## Control Manifest Rules

- Required: story beats come from `WaveRules`, not a literal list in `play.gd`.
- Forbidden: never make the banner modal or focusable.
- Layer rule: HUD renders the banner; `play.gd` owns the timing.

## Allowed Paths

- `godot/src/rules/waves.gd`
- `godot/scenes/play.gd`
- `godot/scenes/hud.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: advance to waves 1, 10 and 20; compare copy and confirm movement continues
while the banner is visible.

## Evidence

Story-beat lookup and HUD banner are implemented; `test_waves_metadata` covers the
wave data. A screenshot at each story wave is still required for release evidence.

## Dependencies

- Depends on: `story-002-wave-data.md`
- Unlocks: `production/epics/ui-ux/story-008-story-banner-and-toasts.md`
