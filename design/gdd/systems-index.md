# HearthLight — Systems Index

> **Status**: Designed
> **Scope**: Godot v0.1.0, one map, one 20-wave night
> **Last Updated**: 2026-12-03

## Overview

HearthLight decomposes into seven authored systems plus optional audio. Pathing
and save are Foundation systems: the board and the local record can exist before
any combat. Targeting, combat, waves, and economy are Core systems: together they
answer what shoots, what walks, what arrives, and what the player can afford. The
UI is Presentation: it renders the run and exposes every action but owns no
authoritative state. Audio is optional presentation for v0.1.0 and may ship
silent.

The dependency chain is deliberately acyclic. Pathing has no dependencies.
Targeting depends on Pathing for progress and distance. Combat depends on Pathing
and Targeting. Waves depend on Pathing and feed Combat and Economy. Economy
depends on Waves and Combat. Save stands alone. UI depends on every gameplay
system and on Save. Audio depends on Combat, UI, and Save.

## Systems Enumeration

| # | System | Category | Layer | Priority | Status | Depends On | Design Doc |
|---:|---|---|---|---|---|---|---|
| 1 | Pathing | Gameplay | Foundation | MVP | Designed | None | `design/gdd/pathing.md` |
| 2 | Targeting | Gameplay | Core | MVP | Designed | Pathing | `design/gdd/targeting.md` |
| 3 | Combat | Gameplay | Core | MVP | Designed | Pathing, Targeting | `design/gdd/combat.md` |
| 4 | Waves | Gameplay | Core | MVP | Designed | Pathing | `design/gdd/waves.md` |
| 5 | Economy | Economy | Core | MVP | Designed | Waves, Combat | `design/gdd/economy.md` |
| 6 | Save | Persistence | Foundation | MVP | Designed | None | `design/gdd/save.md` |
| 7 | UI | UI | Presentation | MVP | Designed | Pathing, Waves, Combat, Targeting, Economy, Save | `design/gdd/ui.md` |
| 8 | Audio | Audio | Presentation | Full Vision | Not Started | Combat, UI, Save | Not yet authored |

Audio is outside the v0.1.0 definition of done: the release may ship silent. It is
indexed so a later audio pass has an owner and a dependency edge, not because a
Godot audio GDD exists today.

## Dependency Map

### Foundation

- **Pathing** — no dependencies. Owns the 30 × 20 board, both lane polylines, lane
  progress, the village block, blocked cells, and placement validity. It is the
  bottleneck: every gameplay system reads its coordinates or progress.
- **Save** — no dependencies. Owns the version-1 settings and best-run record,
  including sanitization and version fallback. It does not depend on the run.

### Core

- **Targeting** — depends on Pathing for `progress` and world distance. Chooses one
  candidate from a list already filtered by range and air validity.
- **Combat** — depends on Pathing for positions and Targeting for the chosen
  target. Owns tower tiers, enemy stats, damage, armour, splash, slow, chain, and
  kill/leak outcomes.
- **Waves** — depends on Pathing for lane assignment and spawn position. Owns the
  20-wave composition, group order, spacing, preview tag, and story-beat wave IDs.
- **Economy** — depends on Waves for clear bonuses and on Combat for kill bounty.
  Owns gold, build and upgrade spend, early call, and sell refund.

### Presentation

- **UI** — depends on all gameplay systems and Save. Renders the snapshot and
  dispatches actions; it owns no authoritative gold, window, wave, or tower state.
- **Audio** — depends on Combat for shot, impact, and leak cues, on UI for the
  settings surface, and on Save for persisted volume and mute. Optional in
  v0.1.0.

### Bottlenecks and risks

| Item | Risk | Why |
|---|---|---|
| Pathing | High fan-in | Targeting, Combat, Waves, and UI all read its coordinates or progress. A geometry error propagates everywhere. |
| Combat | Rules density | Twelve tower tiers, six enemies, armour, splash, slow, chain, and leak costs meet in one system. |
| Economy | Balance | The night's difficulty is the product of income and wave pressure; a small refund or bonus error compounds. |
| Waves | Content volume | Twenty ordered compositions and previews must match the table exactly. |
| UI | Accessibility | Contrast, 44 × 44 targets, focus, reduced motion, and colourblind cues are release criteria. |

No circular dependency exists. Targeting reads Pathing; Combat reads both;
Economy reads Waves and Combat. Pathing never reads a higher layer.

## Priority Tiers

| Tier | Systems | Rationale |
|---|---|---|
| MVP | Pathing, Targeting, Combat, Waves, Economy, Save, UI | Each is required for the v0.1.0 definition of done: a complete 20-wave run with a HUD, keyboard path, and persisted best run. |
| Vertical Slice | None | v0.1.0 is already the complete single-map night; there is no smaller vertical slice in the taken list. |
| Alpha | None | No additional gameplay system is scheduled; the remaining work is implementation and presentation. |
| Full Vision | Audio | Optional for v0.1.0; silence is a valid delivery. |

## Recommended Design Order

| Order | System | Why now |
|---:|---|---|
| 1 | Pathing | Every later system needs coordinates and lane progress. |
| 2 | Targeting | Combat needs a selected target before it can resolve a shot. |
| 3 | Combat | Defines tower and enemy values that Waves and Economy consume. |
| 4 | Waves | Defines what arrives, when, and in what order. |
| 5 | Economy | Ties bounty, clear bonuses, spend, and refund to the run. |
| 6 | Save | Independent; can be authored in parallel, placed here for review order. |
| 7 | UI | Wraps the finished gameplay contract and Save. |
| 8 | Audio | Optional; after UI and Save expose settings. |

## Source and Authority

| Source | Use |
|---|---|
| `production/godot-v0.1.0-scope.md` | Normative content tables, map geometry, scene responsibilities, acceptance criteria. |
| `godot/DESIGN-CONCEPT.md` | Godot re-expression of fiction, rules, HUD copy, and accessibility. |
| `godot/src/rules/API.md` | Frozen rules and data contract for the Godot implementation. |
| `godot/src/data/towers.gd`, `enemies.gd`, `waves.gd`, `map_data.gd` | Frozen in-repo data values. |
| `docs/GDD.md`, `docs/BALANCE.md`, `docs/UI.md` | Browser-build design and balance evidence, used as reference. |

When two sources disagree, the Godot scope document and the frozen rules API win.

## Progress Tracker

| System | Status | Design Doc |
|---|---|---|
| Pathing | Designed | `design/gdd/pathing.md` |
| Targeting | Designed | `design/gdd/targeting.md` |
| Combat | Designed | `design/gdd/combat.md` |
| Waves | Designed | `design/gdd/waves.md` |
| Economy | Designed | `design/gdd/economy.md` |
| Save | Designed | `design/gdd/save.md` |
| UI | Designed | `design/gdd/ui.md` |
| Audio | Not Started | Not yet authored |

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| SI-01 | The enumeration table names every authored system and uses only the six allowed status values. | Read the table; grep for statuses outside the allowed set. |
| SI-02 | Every row with status **Designed** links to an existing file under `design/gdd/`. | Resolve each Design Doc path. |
| SI-03 | The dependency graph contains no cycle: Pathing and Save have no dependencies; Targeting depends on Pathing; Combat on Pathing and Targeting; Waves on Pathing; Economy on Waves and Combat; UI on the gameplay systems and Save. | Walk each `Depends On` edge. |
| SI-04 | Every MVP system appears in the v0.1.0 definition of done, and no MVP system is optional. | Cross-check against `production/godot-v0.1.0-scope.md` section 2. |
| SI-05 | Audio is indexed as **Not Started** and is explicitly not required for v0.1.0. | Read the Audio row and the v0.1.0 boundary note. |
| SI-06 | The recommended design order starts with the Foundation bottleneck and ends with optional audio. | Read the order table. |

## Assumptions

- Audio is the only system intentionally left without a GDD in this pass because
  v0.1.0 accepts silence.
- The systems index treats the seven authored GDDs as the complete systems design
  for the concept gate; implementation detail belongs in architecture and ADRs.
