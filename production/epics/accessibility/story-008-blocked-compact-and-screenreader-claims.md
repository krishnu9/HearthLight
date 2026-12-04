# Story 008: Blocked compact and screen-reader claims

> **Epic**: Accessibility
> **Status**: Blocked
> **Layer**: Presentation
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `design/accessibility-requirements.md`
> **Requirement**: TR-ACC-08, TR-UI-18
> **ADR**: N/A — no accessibility-tree or layout ADR
> **ADR Version**: unversioned
> **Engine**: Godot 4.7.2 | **Risk**: MEDIUM

## User Story

As a producer, I want blocked accessibility claims recorded honestly, so that the
release does not overstate compact or screen-reader support.

## Acceptance Criteria

- [ ] The release checklist records compact reflow as not implemented.
- [ ] The release checklist records screen-reader/AccessKit output as not implemented.
- [ ] No screen or story claims TR-ACC-08 or TR-UI-18 passes.
- [ ] The accessibility tier is recorded as project-scoped Standard with these gaps.
- [ ] A follow-up owner and post-v0.1.0 target are named.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-ACC-08 | Compact/screen-reader blocked, not claimed |
| TR-UI-18 | Story/toast status announcement; no accessibility tree |

## Control Manifest Rules

- Forbidden: never claim compact support until the bottom-sheet layout exists.
- Required: record the accepted scope cut with the accessibility tier.
- Layer rule: custom `_draw()` text has no semantic node; do not imply otherwise.

## Allowed Paths

- `production/qa/evidence/**`
- `production/epics/accessibility/**`

## Verification

```bash
godot --headless --path godot --quit
```

Manual: grep the release claims for compact/screen-reader assertions and confirm each
is marked blocked.

## Evidence

None yet. The build has no AccessKit path and no compact branch; the accessibility
spec already marks both blocked.

## Blockers

- **BLOCKED**: no compact implementation, no ADR for layout adaptation, and no
  accessibility-tree decision. Do not unblock until one exists.

## Dependencies

- Depends on: `production/epics/ui-ux/story-011-compact-layout-cut.md`
- Unlocks: `production/epics/export-packaging/story-004-release-evidence.md`
