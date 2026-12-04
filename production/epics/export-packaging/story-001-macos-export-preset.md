# Story 001: macOS export preset

> **Epic**: Export & Packaging
> **Status**: Blocked
> **Layer**: Foundation
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **Review**: H-3 (macOS export preset, BLOCKED)
> **GDD**: `production/godot-v0.1.0-scope.md` DOD-01/02
> **Requirement**: TR-GC-01
> **ADR**: ADR-0004 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a release engineer, I want an export preset named `macOS`, so that the declared
build command has a target.

## Acceptance Criteria

- [ ] `godot/export_presets.cfg` exists with a preset named `macOS`.
- [ ] The preset targets the macOS desktop platform and the project's 2D renderer.
- [ ] The preset produces `build/hearthlight-v0.1.0.zip` at the declared path.
- [ ] The preset does not include browser files, npm output or generated assets.
- [ ] The preset name matches `project.yaml` exactly.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-01 | Cold launch reaches the menu |

## Control Manifest Rules

- Required: the exporter target is a preset named `macOS`.
- Forbidden: never add Forward+/Vulkan-only features to the preset.
- Layer rule: `project.godot` keeps `gl_compatibility`, 1280x720, `canvas_items`/`keep`.

## Allowed Paths

- `godot/export_presets.cfg`
- `godot/project.godot` (read only)

## Verification

```bash
godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip
```

## Evidence

None. `godot/export_presets.cfg` is absent and the command currently fails with
"This project doesn't have an export_presets.cfg file at its root."

## Blockers

- **BLOCKED**: no preset exists. Adding it is the first half of H-3; templates are
  `story-002`.

## Dependencies

- Depends on: None
- Unlocks: `story-002-install-templates-and-verify-artifact.md`
