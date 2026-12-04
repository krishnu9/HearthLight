# Story 011: Compact layout (CUT)

> **Epic**: UI / UX
> **Status**: Cut
> **Layer**: Presentation
> **Type**: UI
> **Estimate**: L
> **Manifest Version**: 2026-12-03
> **Review**: B-3 (compact layout, CUT)
> **GDD**: `design/gdd/ui.md`, `design/ux/{hud,build,tower-panel,waves,settings,endings}.md`
> **Requirement**: TR-UXB-10, TR-UXH-12, TR-UXT-10, TR-UXW-11, TR-UXS-10, TR-UXE-11, TR-ACC-08
> **ADR**: N/A — no layout-adaptation ADR exists
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: MEDIUM

## User Story

As a narrow-window player, I want a two-row top bar and a bottom-sheet layout, so that
the HUD and 44 px targets remain usable below 700 px.

## Status Decision

**CUT for v0.1.0.** `godot/project.godot` uses `canvas_items` + `keep`; every screen
is a fixed 1280x720 layout, and no viewport-size branch exists. The UX specs mark
compact as "blocked until implemented" and the accessibility checklist forbids
claiming it as passing. Review B-3 records the coverage failure. This story is kept
as the explicit scope cut so no other story claims compact support.

## Acceptance Criteria

- [ ] ~~At <=700 px the top bar uses two rows: gold/wave/speed/pause, then the 20 window marks.~~
- [ ] ~~The rail becomes a 40 vh bottom sheet with Build/Tower/Wave tabs and Hide.~~
- [ ] ~~Build cards reflow to a 2x2 grid with no vertical scroll at 375x667.~~
- [ ] ~~Every target remains at least 44 px tall in compact.~~
- [ ] The cut is recorded in the release evidence and no screen claims compact support.
- [ ] The accessibility tier is adjusted or the gap is explicitly accepted by the producer.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-UXB-10 | Compact 2x2 grid |
| TR-UXH-12 | Compact two-row bar + bottom sheet |
| TR-UXT-10 | Compact Tower tab |
| TR-UXW-11 | Compact Wave tab |
| TR-UXS-10 | Compact settings |
| TR-UXE-11 | Compact ending |
| TR-ACC-08 | Compact/screen-reader blocked, not claimed |

## Control Manifest Rules

- Forbidden: never claim compact/narrow support until the bottom-sheet layout exists.
- Required: record an accepted scope cut with the accessibility tier.
- Layer rule: project display settings are `canvas_items`/`keep` at 1280x720.

## Allowed Paths

- `godot/project.godot`
- `godot/scenes/{hud,play,menu,ending}.gd`
- `godot/ui/*.gd`

## Verification

```bash
godot --path godot
```

Manual: resize to 1024x768 and 800x600; record the letterboxing and the 35.2/27.5 px
physical target sizes. Do not record this as a pass.

## Evidence

`godot/project.godot` sets `window/stretch/aspect="keep"`; no responsive branch exists
in `godot/`. Review B-3 and TR-ACC-08 record the gap.

## Dependencies

- Depends on: None (explicit cut)
- Unlocks: None
