# Story 005: Affordability, refusal and run reset

> **Epic**: Economy
> **Status**: Implemented
> **Layer**: Core
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-03
> **GDD**: `design/gdd/economy.md`, `design/ux/build.md`
> **Requirement**: TR-EC-02, TR-EC-03, TR-EC-09, TR-EC-11, TR-UXB-04, TR-UI-03
> **ADR**: ADR-0003 (Proposed), ADR-0006 (Proposed)
> **ADR Version**: 2026-12-03
> **Engine**: Godot 4.7.2 | **Risk**: LOW

## User Story

As a player, I want an unaffordable card to tell me the shortfall and a new run to
reset only the run, so that the purse is legible and my best night is safe.

## Acceptance Criteria

- [ ] An unaffordable card shows `Need {shortfall}g` and does not arm.
- [ ] Activating it toasts `Need {shortfall}g more gold.`
- [ ] A build or upgrade spends the listed cost once and is refused when unaffordable.
- [ ] Gold changes from kills update affordability without losing the armed state.
- [ ] A new run resets gold to 220 and windows to 20.
- [ ] The best-run record survives a new run.

## Traceability

| TR-ID | Registry summary |
|-------|------------------|
| TR-EC-02 | Build spend/refusal |
| TR-EC-03 | Upgrade spend/refusal |
| TR-EC-09 | Gold never negative |
| TR-EC-11 | New run resets gold, keeps best |
| TR-UXB-04 | `Need {shortfall}g` and refusal toast |
| TR-UI-03 | Unaffordable card shows shortfall and does not arm |

## Control Manifest Rules

- Required: HUD displays affordability; `play.gd` performs the spend.
- Forbidden: never let the UI mutate gold.
- Layer rule: `GameState` is authoritative for gold.

## Allowed Paths

- `godot/scenes/{play,hud,menu,ending}.gd`
- `godot/ui/build_card.gd`
- `godot/src/autoload/game_state.gd`
- `godot/scenes/save_service.gd`
- `godot/tests/test_runner.gd`

## Verification

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Manual: drop gold below each cost; click each card; finish a run then start another
and inspect gold and best run.

## Evidence

Affordability/refusal and run reset are implemented; the registry records the
underlying constants duplication separately.

## Dependencies

- Depends on: `story-001-starting-gold-and-single-owner.md`
- Unlocks: `production/epics/ui-ux/story-003-build-cards.md`
