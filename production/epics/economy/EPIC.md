# Epic: Economy

> **Layer**: Core
> **GDD**: `design/gdd/economy.md`
> **Architecture Module**: `EconomyRules`, `GameState`, `Play` economy actions
> **Status**: In Progress
> **Stories**: 5

## Overview

Owns gold: 220 starting gold, build and upgrade spend, kill bounty, wave clear
bonus, the early-call conversion of skipped preparation time, the floored 70% sell
refund, and the rule that gold never goes negative. Run state is not persisted; a
new run resets gold without touching the best-run record.

## Governing ADRs

| ADR | Decision Summary | Status | Engine Risk |
|-----|------------------|--------|-------------|
| ADR-0003: Autoload split | `GameState` owns run-scoped gold and `HLApp` is the bridge | Proposed | LOW |
| ADR-0006: HLRules facade | Refund, early call and clear bonus are pure rule functions | Proposed | LOW |
| ADR-0002: Data as typed GDScript | Costs and clear bonuses come from data modules | Proposed | LOW |

## Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-EC-01 | A run starts with 220 gold | ADR-0003 ✅ (Proposed) |
| TR-EC-02, TR-EC-03 | Build/upgrade spend once; refuse when unaffordable | ADR-0003, ADR-0006 ✅ (Proposed) |
| TR-EC-04 | Kill pays bounty once; leak pays zero | ADR-0001 ✅ (Proposed) |
| TR-EC-05 | Clear bonuses match the table and pay only while active | ADR-0006 ✅ (Proposed) |
| TR-EC-06 | Sell refunds `floor(totalSpent * 0.7)` | ADR-0006 ✅ (Proposed) |
| TR-EC-07 | Early call `min(floor(game_seconds * 2), 60)` | ADR-0006 ✅ (Proposed) |
| TR-EC-08 | Normal start at zero skipped time pays nothing | ADR-0001 ✅ (Proposed) |
| TR-EC-09 | Gold never goes negative | ADR-0003 ✅ (Proposed) |
| TR-EC-10 | Selling frees the cell; in-flight projectiles resolve | ADR-0001 ✅ (Proposed) |
| TR-EC-11 | New run resets gold, keeps the best record | ADR-0003, ADR-0005 ✅ (Proposed) |
| TR-GC-03 | Every run starts with 20 windows and 220 gold | ADR-0003 ⚠️ partial (duplicated constants) |
| TR-EC-12 | Balance model reproduces 0/0, mean 0.71/0.73, max 0.91 | ❌ No ADR; design-only evidence |

## Story Map

| # | Story | Type | Status |
|---|-------|------|--------|
| 001 | Starting gold and a single owner | Logic | In Progress |
| 002 | Kill bounty and clear bonus | Logic | Implemented |
| 003 | Early call | Logic | Implemented |
| 004 | Sell refund | Logic | Implemented |
| 005 | Affordability, refusal and run reset | Integration | Implemented |

## Definition of Done

- Every value matches `design/gdd/economy.md` and the scope table.
- Refund, early-call and clear-bonus tests pass headlessly.
- No scene repeats `220`, a bounty, a clear bonus or a refund formula.
- AC-09 and AC-11 evidence retained.

## Control Manifest Constraints

- Starting gold, window total and wave count have one owner; presentation reads them.
- Never duplicate a gameplay formula that exists in `src/rules/*.gd`.
- Gold I/O stays in `GameState`/`EconomyRules`; HUD only displays and dispatches.
- Allowed paths: `godot/src/autoload/game_state.gd`, `godot/src/rules/economy.gd`, `godot/scenes/{play,hud}.gd`, `godot/src/data/{towers,waves}.gd`, `godot/tests/test_runner.gd`.
