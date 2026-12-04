# Story 003: Dependency audit

> **Epic**: Export & Packaging
> **Status**: Not Started
> **Layer**: Foundation
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `production/godot-v0.1.0-scope.md` DOD-12, AC-16
> **Requirement**: TR-GC-13
> **ADR**: ADR-0002 (Proposed), ADR-0004 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a producer, I want proof that the Godot build has no browser or network dependency,
so that the standalone release claim is true.

## Acceptance Criteria

- [ ] No `package.json`, `node_modules`, Vite config or npm script is referenced by the Godot project.
- [ ] No `.json` data file from the browser build is loaded at runtime.
- [ ] No `http://`, `https://`, `HTTPRequest`, `WebSocket` or network call exists in `godot/`.
- [ ] No browser PNG/SVG/audio asset is imported; only `godot/icon.svg` exists.
- [ ] The audit command and its output are retained as evidence.
- [ ] Any finding is filed against the owning epic, not waived silently.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-GC-13 | No runtime dependency on browser code, JSON, assets or network |

## Control Manifest Rules

- Forbidden: never reintroduce browser JSON, npm packages or a network path.
- Required: Godot 4.7.2 standard library only; no addons.
- Layer rule: placeholder primitives only.

## Allowed Paths

- `production/qa/evidence/**` (audit output)
- `godot/` (read only)

## Verification

```bash
rg -n "HTTPRequest|WebSocket|https?://" godot --glob '!*.uid'
rg -n "package.json|node_modules|vite" godot --glob '!*.uid'
find godot -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.webp' -o -iname '*.ogg' -o -iname '*.wav' \)
```

Expected: the first two produce no matches; the third prints nothing (only
`godot/icon.svg` is a vector file).

## Evidence

The art bible records that only `godot/icon.svg` exists (verified 2026-12-03). A full
network/package audit has not been retained yet.

## Dependencies

- Depends on: None
- Unlocks: `story-004-release-evidence.md`
