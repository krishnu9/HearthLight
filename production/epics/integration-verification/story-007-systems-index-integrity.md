# Story 007: Systems index integrity

> **Epic**: Integration & Verification
> **Status**: Not Started
> **Layer**: Release
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/systems-index.md`
> **Requirement**: TR-SI-01, TR-SI-02, TR-SI-03, TR-SI-04, TR-SI-06
> **ADR**: ADR-0001 (Proposed) for the dependency edge
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a producer, I want the systems index to stay a valid, acyclic, fully linked design
map, so that the epics and stories rest on a coherent system decomposition.

## Acceptance Criteria

- [ ] The enumeration names every authored system and uses only the six allowed statuses.
- [ ] Every row with status `Designed` links to an existing `design/gdd/*.md` file.
- [ ] The dependency graph contains no cycle.
- [ ] Every MVP system appears in the v0.1.0 definition of done.
- [ ] The recommended design order starts at the Foundation bottleneck and ends with optional audio.
- [ ] Findings are fixed in the index, not waived.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-SI-01 | Enumeration complete and statuses valid |
| TR-SI-02 | Every Designed row links to an existing GDD |
| TR-SI-03 | No dependency cycle |
| TR-SI-04 | Every MVP system is in the DoD |
| TR-SI-06 | Design order starts at Foundation, ends with audio |

## Control Manifest Rules

- Required: one source per fact; the index links, it does not duplicate.
- Forbidden: never renumber a TR-ID to fix a link.
- Layer rule: read-only on design docs.

## Allowed Paths

- `production/qa/evidence/**`
- `design/gdd/systems-index.md` (read only)

## Verification

```bash
for f in $(grep -oE 'design/gdd/[a-z-]+\.md' design/gdd/systems-index.md | sort -u); do test -f "$f" || echo "MISSING $f"; done
grep -nE '^\| [0-9]+ \|' design/gdd/systems-index.md
```

Manual: walk each `Depends On` edge and confirm it points to an earlier or independent
layer with no cycle.

## Evidence

None yet. The index is authored and the registry marks SI-01..06 `covered`, but this
verification pass has not been retained.

## Dependencies

- Depends on: None
- Unlocks: None
