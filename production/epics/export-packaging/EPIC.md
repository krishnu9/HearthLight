# Epic: Export & Packaging

> **Layer**: Foundation (release)
> **GDD**: `production/godot-v0.1.0-scope.md` sections 1, 2 and 9; `project.yaml`
> **Architecture Module**: `godot/project.godot`, macOS export preset, CI release lane
> **Status**: Blocked
> **Stories**: 4

## Overview

Produces the standalone macOS v0.1.0 artifact. The renderer (`gl_compatibility`,
1280 x 720, `canvas_items`/`keep`) is configured, but no `export_presets.cfg` exists
and no Godot 4.7.2 export templates are installed, so the declared build command
cannot run. This epic is blocked until the preset and templates exist. It also owns
the dependency audit that proves no browser asset, JSON, package or network path
ships, and the release-evidence checklist.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0004: Renderer and macOS export | `gl_compatibility`, 2D, preset named `macOS` | Proposed | LOW |
| ADR-0002: Data as typed GDScript | No browser JSON or `.tres` design data ships | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-GC-01 | Cold launch reaches the menu without missing-asset errors | ADR-0004 ✅ (Proposed) |
| TR-GC-13 | No runtime dependency on browser code, JSON, assets or network | ADR-0001, ADR-0002, ADR-0004 ✅ (Proposed) |
| TR-SI-05 | Audio optional; silence valid | ✅ (documented boundary) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | macOS export preset named `macOS` (review H-3) | Config/Data | Blocked |
| 002 | Install templates and verify the artifact (review H-3) | Integration | Blocked |
| 003 | Dependency audit | Config/Data | Not Started |
| 004 | Release evidence checklist | Integration | Not Started |

## Definition of Done

- `godot/export_presets.cfg` contains a preset named `macOS`.
- `godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip` exits 0.
- The artifact launches and reaches the menu on a machine without the browser build.
- Dependency audit and AC-01..AC-17 checklist retained.

## Blockers

- **BLOCKED**: no `godot/export_presets.cfg` and no Godot 4.7.2 export templates in
  `~/Library/Application Support/Godot/export_templates/`. Do not mark the build
  command working until both exist.

## Control Manifest Constraints

- Never ship the browser build, its assets or its tooling in the macOS export.
- Never add Forward+/Vulkan-only features or 3D nodes.
- Allowed paths: `godot/export_presets.cfg`, `godot/project.godot`, `build/` (artifact output only).
