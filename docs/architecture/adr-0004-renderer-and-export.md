# ADR-0004: Renderer and macOS Export Choice

## Status
Accepted

## Date
2026-12-03

## Last Verified
2026-12-03

## Decision Makers
Architecture author (CCGS writer lane). Acceptance authority: the user or the
technical director on the user's explicit confirmation.

## Summary
HearthLight is a 2D game with placeholder geometry and a macOS release target.
The project uses Godot's `gl_compatibility` renderer at 1280 × 720 with
`canvas_items` stretch and `keep` aspect. The renderer choice is working; the
macOS export path is not, because no export preset exists and no export
templates are installed.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Rendering |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW — `gl_compatibility`, stretch modes, and macOS export are documented 4.x features |
| **References Consulted** | `godot/project.godot`, `godot/scenes/play.gd`, `godot/scenes/*.tscn`, `project.yaml`, `.agents/skills/godot-nodes-scenes/SKILL.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Boot headlessly; confirm `renderer/rendering_method="gl_compatibility"`; after adding the preset and templates, export and launch the macOS artifact. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | None |
| **Enables** | Any distribution, signing, notarisation, or release-evidence work |
| **Blocks** | The `project.yaml` build command and the v0.1.0 release artifact |
| **Ordering Note** | The renderer decision is settled; the export decision is not executable until the preset and templates exist. |

## Context

### Problem Statement
The project needs a renderer that runs the 2D board reliably on ordinary macOS
hardware and a release command that produces a distributable artifact. The
renderer is configured; the export path is declared but cannot run.

### Constraints
- 2D only; no 3D scene, lighting, or post-processing.
- Placeholder geometry drawn with `_draw()` and primitive nodes.
- Target platform is macOS.
- `project.yaml` declares:
  `godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip`.
- The worktree has no `godot/export_presets.cfg`.
- `~/Library/Application Support/Godot/export_templates/` exists but is empty.

### Requirements
- The game must boot and draw at 1280 × 720.
- The renderer must work without Vulkan-specific hardware requirements.
- The release command must produce a runnable macOS artifact.
- The export must include the project data and scripts, not the browser build.

## Decision

Keep `gl_compatibility` as the renderer for v0.1.0. Keep the 1280 × 720
viewport with `canvas_items` stretch and `keep` aspect.

Add a macOS export preset named `macOS` and install the Godot 4.7.2 export
templates before treating the build command as valid. Until both exist, the
export command is a declared intention, not a working build step.

### Architecture Diagram

```
project.godot
├── display/window/size/viewport_width  = 1280
├── display/window/size/viewport_height = 720
├── display/window/stretch/mode         = "canvas_items"
├── display/window/stretch/aspect       = "keep"
└── rendering/renderer/rendering_method = "gl_compatibility"

play.tscn
├── Towers      z_index 4
├── Enemies     z_index 6
├── Projectiles z_index 8
├── Effects     z_index 9
└── HUDLayer    CanvasLayer 10

release path
godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip
        │
        ├── requires godot/export_presets.cfg          (absent)
        └── requires 4.7.2 macOS export templates       (absent)
```

### Key Interfaces

The renderer is configured in `project.godot`:

```ini
[display]
window/size/viewport_width=1280
window/size/viewport_height=720
window/stretch/mode="canvas_items"
window/stretch/aspect="keep"

[rendering]
renderer/rendering_method="gl_compatibility"
```

The board is drawn by `Play._draw()`: grid, lane polylines, spawn arrows,
blocked cells, village, windows, gate, placement preview, and range rings.

### Implementation Guidelines

- The renderer **must** remain `gl_compatibility` for v0.1.0 unless a new ADR
  changes it.
- The project **must not** add 3D nodes or renderer features that require
  Forward+.
- Drawing **must** stay in 2D nodes and `_draw()`; no custom `RenderingDevice`
  code.
- The export preset **must** be named `macOS` to match `project.yaml`.
- The export **must** be tested by launching the produced artifact, not by
  checking the command's exit code alone.
- The project **must not** package the browser build, its assets, or its
  tooling.

## Alternatives Considered

### Alternative 1: Forward+ (Vulkan)
- **Description**: Use Godot's default high-end renderer.
- **Pros**: More rendering features; better future 3D path.
- **Cons**: Requires Vulkan-capable hardware; adds no value to a 2D
  immediate-mode board.
- **Rejection Reason**: The game has no 3D or advanced rendering need.

### Alternative 2: Mobile renderer
- **Description**: Use the mobile-optimised renderer.
- **Pros**: Lower overhead on some hardware.
- **Cons**: Tuned for mobile GPUs and 3D; the target is macOS desktop and the
  game is 2D.
- **Rejection Reason**: No measured benefit for this project.

### Alternative 3: Web export instead of macOS
- **Description**: Ship the Godot build to the browser.
- **Pros**: Easy distribution.
- **Cons**: The scope explicitly targets a native macOS build and forbids a
  browser dependency; the browser project is reference only.
- **Rejection Reason**: Conflicts with the product target.

## Consequences

### Positive
- Broad hardware compatibility for a 2D game.
- No Vulkan requirement.
- Simple, predictable 2D drawing.
- One declared release target.

### Negative
- Advanced 3D and some high-end rendering features are unavailable; the project
  does not need them.
- The release path is currently blocked by missing preset and templates.
- macOS signing and notarisation are still undefined.

## Risks
- **Risk**: A wrapper pipeline reports success because it returns the exit code
  of `tail` instead of Godot. Godot itself exits 1 here, but the first command
  used while writing this ADR (`godot ... | tail`) reported 0.
  **Mitigation**: Check `export_presets.cfg`, check the artifact exists, and
  launch it; use `pipefail` or `PIPESTATUS` around the export.
- **Risk**: A template version mismatch produces a broken export.
  **Mitigation**: Install templates for exactly 4.7.2.
- **Risk**: The board is redrawn too often because `_draw()` is expensive at
  600 cells.
  **Mitigation**: Keep `queue_redraw()` tied to state changes, not every frame
  for the static board.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| `game-concept.md` | GC-01: cold launch reaches the menu without missing-asset errors | The project boots headlessly and uses primitive drawing, so no external asset load is required |
| `game-concept.md` | GC-13: no browser dependency | The native macOS target and native 2D renderer satisfy this |
| `ui.md` | HUD and board remain legible at 1280 × 720 | `canvas_items` stretch and `keep` aspect preserve the design canvas |
| `pathing.md` | PA-01: board renders 30 × 20 cells at 32 px from `(0, 80)` | `Play._draw()` draws the grid from `MapData` constants |
| `production/godot-v0.1.0-scope.md` | AC-01 and AC-16: standalone Godot build, original placeholder presentation | Renderer and export target use only the Godot project |

## Performance Implications
- **CPU**: The static board is immediate-mode drawn only when
  `queue_redraw()` is called (placement, selection, window loss, wave changes).
  Towers, enemies, projectiles, and effects redraw their own small shapes.
- **Memory**: No textures or imported art; geometry and `Color` values only.
- **Load Time**: No asset import or texture upload; script parse and scene load
  dominate.
- **Network**: None.

## Migration Plan

1. Open the project in the Godot 4.7.2 editor and create an export preset named
   `macOS` for macOS desktop.
2. Install the matching 4.7.2 export templates into
   `~/Library/Application Support/Godot/export_templates/4.7.2.stable/`.
3. Run the declared export command and confirm the zip contains the project.
4. Launch the exported app and complete the smoke path: menu → new run → wave 1.
5. Record the artifact path and launch result in release evidence.

## Validation Criteria

- `godot --headless --path godot --quit` exits 0.
- `godot/project.godot` still declares `gl_compatibility`.
- `godot/export_presets.cfg` exists and contains a preset named `macOS`.
- The export command produces `build/hearthlight-v0.1.0.zip`.
- The exported app launches and reaches the menu.

## Related
- ADR-0003 — autoload boot flow.
- `docs/architecture/architecture.md` — rendering and build/export sections.
- `project.yaml` — declared build command.
- `production/godot-v0.1.0-scope.md` — release evidence requirements.
