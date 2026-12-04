# Epic: Core Loop & Waves

> **Layer**: Core
> **GDD**: `design/gdd/game-concept.md`, `design/gdd/pathing.md`, `design/gdd/waves.md`
> **Architecture Module**: `Play` run orchestration (`godot/scenes/play.gd`), `MapData`, `PathRules`, `WaveData`, `WaveRules`
> **Status**: In Progress
> **Stories**: 7

## Overview

Implements the complete single-map night: the 30 x 20 Emberwick board, both lane
polylines, the 20-wave composition, preparation and auto-start, speed and pause,
story beats, and the leak/victory/defeat transitions. `play.gd` owns the run clock,
phase, spawn schedule, tower ticks and projectile resolution; pure calculations stay
in `PathRules`, `WaveRules` and `WaveData`.

The loop is: read the preview, spend gold, start or call the wave, watch both lanes
merge at the gate, clear the wave, prepare again, and reach first light at wave 20
with at least one window lit.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0001: Rules / presentation boundary | Rules are pure `RefCounted`; `play.gd` may orchestrate until a Core run object exists | Proposed | LOW |
| ADR-0002: Data as typed GDScript | Wave/map values are static data modules, never `.tres` | Proposed | LOW |
| ADR-0003: Autoload split | `GameState` owns run state; `HLApp` is the scene bridge | Proposed | LOW |
| ADR-0006: HLRules facade | Presentation reaches rules through exact rule paths; fallbacks are defects | Proposed | LOW |

All six ADRs are `Proposed`. Stories are traced to them, not gated on acceptance;
`production/epics/integration-verification/story-006-adr-acceptance.md` tracks the
acceptance gate.

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-GC-02 | Menu -> 20 waves -> victory/defeat -> Restart/Menu | ADR-0001 ✅ (Proposed) |
| TR-GC-04, TR-GC-05 | Normal leak 1 window, boss leak 5; zero windows defeats immediately | ADR-0001, ADR-0002 ✅ (Proposed) |
| TR-GC-06, TR-GC-07 | Exact victory and defeat copy with Restart/Menu | ADR-0001 ✅ (Proposed) |
| TR-GC-08 | Wave 1/10/20 banner shows once and does not block play | ADR-0006, ADR-0002 ✅ (Proposed) |
| TR-GC-09 | 20 game-second preparation auto-starts at zero | ADR-0001 ✅ (Proposed) |
| TR-GC-10 | 2x/3x shorten wall-clock only | ADR-0001, ADR-0004 ⚠️ partial (frame-delta) |
| TR-GC-11 | Pause freezes prep, spawns, movement, combat, projectiles | ADR-0003 ✅ (Proposed) |
| TR-GC-12 | Preview shows n+1 in prep and during wave n; empty after 20 | ADR-0006, ADR-0002 ✅ (Proposed) |
| TR-PA-01, TR-PA-02, TR-PA-03, TR-PA-12 | 30 x 20 board, lane polylines, 47/45 cells, cell centres | ADR-0002 ✅ (Proposed) |
| TR-PA-04 | Village block and 20 window marks | ADR-0002 ⚠️ partial (mark sizing) |
| TR-PA-05, TR-PA-06, TR-PA-11 | Ten blocked cells; placement refusals; no lane severance | ADR-0002, ADR-0001 ✅ (Proposed) |
| TR-PA-08, TR-PA-09 | North-first alternation; flying keeps lane geometry | ADR-0001 ✅ (Proposed) |
| TR-PA-10 | `progress_at` clamps and returns 0 for unknown lane | ADR-0001, ADR-0006 ✅ (Proposed) |
| TR-WV-01, TR-WV-02, TR-WV-06, TR-WV-08, TR-WV-09, TR-WV-12 | 20 wave rows, wave 20 composition, spans, 54-enemy rush, fixed HP, 314 total | ADR-0002 ✅ (Proposed) |
| TR-WV-03 | Preview source is wave n+1 | ADR-0006 ✅ (Proposed) |
| TR-WV-04, TR-WV-05, TR-WV-10 | Group boundary, lane alternation, wave end condition | ADR-0002, ADR-0001 ✅ (Proposed) |
| TR-WV-07 | Story banner exact copy | ADR-0006 ✅ (Proposed) |
| TR-WV-11 | Speed changes wall-clock spawn time only | ADR-0001 ⚠️ partial (frame-delta) |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Board and lane geometry | Logic | Implemented |
| 002 | 20-wave data and previews | Config/Data | Implemented |
| 003 | Spawn scheduler and lane alternation | Logic | Implemented |
| 004 | Preparation and early call | Logic | Implemented |
| 005 | Speed multipliers and pause | Integration | In Progress |
| 006 | Story beats and phase words | UI | Implemented |
| 007 | Leaks, defeat and victory | Integration | Implemented |

## Definition of Done

- Every story implemented and verified against its acceptance criteria.
- Wave, path and economy values match `production/godot-v0.1.0-scope.md` section 5.
- `godot --headless --path godot --script res://tests/test_runner.gd` exits 0.
- AC-02, AC-08, AC-10, AC-11 and AC-17 evidence retained in the release checklist.

## Control Manifest Constraints

- Rules are pure `RefCounted`; never extend `Node` in `godot/src/rules/` or `godot/src/data/`.
- Game-time values scale by `HLApp.speed()`; wall-clock is never used for game timing.
- Wave totals, story beats and boss flags come from `WaveRules`/`WaveData`, not literals.
- Allowed paths: `godot/scenes/play.gd`, `godot/src/rules/{path,waves}.gd`, `godot/src/data/{map_data,waves,enemies}.gd`, `godot/tests/test_runner.gd`.
