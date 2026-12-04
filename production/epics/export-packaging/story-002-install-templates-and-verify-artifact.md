# Story 002: Install templates and verify the artifact

> **Epic**: Export & Packaging
> **Status**: Blocked
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **Review**: H-3 (templates/artifact, BLOCKED)
> **GDD**: `production/godot-v0.1.0-scope.md` section 9
> **Requirement**: TR-GC-01, TR-GC-13
> **ADR**: ADR-0004 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a release engineer, I want the macOS artifact built and launched, so that the
release command is proven, not just configured.

## Acceptance Criteria

- [ ] Godot 4.7.2 export templates are installed for the build machine.
- [ ] The export command exits 0 and writes the zip.
- [ ] The artifact launches on macOS and reaches the menu.
- [ ] `New Run` reaches wave-1 preparation in the artifact.
- [ ] The artifact runs with network disabled.
- [ ] No browser asset, JSON or package file is inside the artifact.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-01 | Cold launch reaches the menu and New Run reaches prep |
| TR-GC-13 | No browser/network dependency |

## Control Manifest Rules

- Required: verify by launching the artifact, not by exit code alone.
- Forbidden: never ship the browser build or its tooling.
- Layer rule: 2D `gl_compatibility` only.

## Allowed Paths

- `build/` (artifact output)
- `godot/export_presets.cfg`

## Verification

```bash
godot --headless --path godot --export-release "macOS" build/hearthlight-v0.1.0.zip
unzip -l build/hearthlight-v0.1.0.zip
```

Manual: launch the exported app, start a run, and repeat with the network off.

## Evidence

None. The export template directory is empty; the command cannot run.

## Blockers

- **BLOCKED**: no Godot 4.7.2 export templates installed. Do not mark H-3 closed
  until the artifact launches.

## Dependencies

- Depends on: `story-001-macos-export-preset.md`
- Unlocks: `story-004-release-evidence.md`
