# Story 006: ADR-0001..0006 acceptance gate

> **Epic**: Integration & Verification
> **Status**: Blocked
> **Layer**: Release
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: 2026-12-03
> **GDD**: `docs/architecture/architecture.md`
> **Requirement**: N/A — process gate, no TR-ID applies
> **ADR**: ADR-0001, ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0006 (all Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a technical director, I want the six foundation ADRs accepted or explicitly
waived, so that the manifest, registry and stories rest on decisions someone owns.

## Acceptance Criteria

- [ ] ADR-0001..0006 are each marked `Accepted` or formally superseded.
- [ ] The `TD-ARCHITECTURE` verdict is recorded in `docs/architecture/architecture.md`.
- [ ] The control manifest is regenerated with the accepted statuses.
- [ ] ADR-0001 is amended to match the direct `class_name` read rule, or the rule is removed.
- [ ] Any ADR left Proposed has a named owner and date.
- [ ] No story claims an ADR is Accepted while it is Proposed.

## Traceability

No TR-ID applies. This is the process gate recorded as review B-4; do not invent a
registry ID for it.

## Control Manifest Rules

- Required: accepted ADR status before the manifest is treated as normative.
- Forbidden: never claim acceptance without a recorded owner and date.
- Layer rule: all six are Foundation.

## Allowed Paths

- `docs/architecture/adr-0001..0006*.md`
- `docs/architecture/architecture.md`
- `docs/architecture/control-manifest.md`

## Verification

```bash
grep -n "^## Status" docs/architecture/adr-000*.md
grep -n "TD-ARCHITECTURE" docs/architecture/architecture.md
```

## Evidence

None. All six ADRs read `Proposed`; the manifest header records that acceptance is
pending.

## Blockers

- **BLOCKED**: acceptance authority is the user or technical director. The agent
  cannot self-accept.

## Dependencies

- Depends on: None
- Unlocks: None (release gate)
