# Targeting

> **Status**: Designed
> **Layer**: Core · **Priority**: MVP
> **Depends On**: Pathing
> **Last Updated**: 2026-12-03

## Overview

Targeting chooses which enemy a tower shoots. Every tower supports five modes:
First, Last, Closest, Strongest, and Weakest. The default is First. A tower
evaluates candidates in range at the moment it fires; it does not permanently
lock a target. Ground-only towers remove flying enemies from the candidate list
before applying either the primary comparison or the tie-break. The chosen mode
is always shown by name, not only by an icon colour.

Targeting changes play more than raw stats do. First punishes the enemy closest
to the gate; Last catches the tail of a rush; Closest concentrates fire near the
tower; Strongest and Weakest let the player choose between deleting a tank and
clearing chaff.

## Player Fantasy

The player is a keeper directing attention. The five modes are five answers to
"what matters right now": the enemy about to leak, the enemy still entering, the
enemy under the guns, the armoured thing that will not die, or the swarm that
will overwhelm the next tower. Switching a mode should feel like a tactical
decision with an immediate, visible effect.

## Detailed Rules

### 1. Candidate set

Each candidate is:

```
{id: int, hp: float, progress: float, position: Vector2, flying: bool}
```

- Candidates are the enemies currently in the tower's range.
- If the tower cannot target air, every candidate with `flying == true` is
  removed before selection. The Cider Barrel is the only ground-only tower.
- A tower with no valid candidate does not fire.

### 2. Modes

| Mode | Primary comparison | Meaning |
|---|---|---|
| First | Greatest lane progress | The enemy nearest the village exit. |
| Last | Least lane progress | The enemy furthest back on the road. |
| Closest | Smallest world distance to the tower | The enemy under the guns. |
| Strongest | Greatest current HP | The toughest enemy in range. |
| Weakest | Least current HP | The easiest enemy to finish. |

First is the default for every newly built tower. A tower keeps its selected
mode until the player changes it, sells the tower, or the run ends.

### 3. Tie-break

Apply the primary comparison first. If two candidates tie on the primary score:

1. Choose the candidate with **greater lane progress**.
2. If still tied, choose the candidate with the **smaller entity ID**.

The tie-break is deterministic. It applies to all five modes, including First
and Last where progress is already the primary score.

### 4. Target selection timing

- A target is chosen when the tower fires, not when an enemy enters range.
- The target is not locked between shots.
- A tower may choose a different enemy on its next shot as positions, HP, and
  the candidate set change.
- The selected mode is a property of the tower, not of the projectile. A
  projectile already in flight continues to its impact.

### 5. Interface contract

```
pick_target(candidates, mode, tower_pos, targets_air) -> Dictionary
```

- Returns `{}` when no valid candidate remains.
- Does not mutate `candidates`.
- `mode` is one of `FIRST`, `LAST`, `CLOSEST`, `STRONGEST`, `WEAKEST`.
- `targets_air == false` filters flying candidates before comparison.

## Formulas

For candidate `e` and tower position `t`:

| Mode | Score | Winner |
|---|---|---|
| First | `e.progress` | maximum |
| Last | `e.progress` | minimum |
| Closest | `distance(e.position, t)` | minimum |
| Strongest | `e.hp` | maximum |
| Weakest | `e.hp` | minimum |

Tie-break key, applied after the primary score:

```
winner = max(progress); if equal then min(id)
```

For the two minimum-score modes, the primary comparison is still "smaller wins";
the tie-break then prefers greater progress and smaller ID.

The ground-only filter is:

```
candidates = [e for e in candidates if targets_air or not e.flying]
```

## Edge Cases

- **No candidates.** Return `{}`; the tower does not fire.
- **Cider Barrel and a Banshee.** The Banshee is removed before selection, so a
  Cider Barrel with only flying enemies in range does not fire.
- **Cider splash.** The same air filter applies to splash targets. A Banshee is
  not damaged by Cider splash even if it is inside the 48 px radius.
- **Two enemies at equal progress.** The smaller entity ID wins.
- **Two enemies at equal HP for Strongest or Weakest.** Greater progress wins;
  then smaller ID.
- **Two enemies equidistant from the tower.** Greater progress wins; then smaller
  ID.
- **Enemy leaves range after selection.** The projectile continues; the next shot
  re-evaluates.
- **Enemy dies before impact.** The shot resolves against the game's hit rules;
  targeting does not retarget a projectile.
- **Tower sold.** Its mode is discarded with the tower.
- **Mode changed mid-wave.** The next shot uses the new mode; no shot in flight is
  changed.
- **Unknown mode value.** The frozen API accepts only the five integer values; an
  invalid value is a caller error, not a gameplay state.
- **Flying enemy on a lane.** It is still a candidate for air-capable towers and
  still has lane progress.

## Dependencies

| Dependency | Type | Contract |
|---|---|---|
| Pathing | Upstream | Supplies `progress`, `position`, and `lane_length`. |
| Combat | Downstream | Supplies candidates with `id`, `hp`, `progress`, `position`, `flying`; consumes the chosen target. |
| UI | Downstream | Shows the mode by name (`Target: First`) and dispatches mode changes. |
| Waves | Downstream | Determines which enemies exist and where they are. |

Targeting does not own damage, range, fire rate, or enemy stats.

## Tuning Knobs

| Knob | Current value | Constraint |
|---|---|---|
| Default mode | First | Must remain the default for a newly built tower. |
| Mode count | 5 | Fixed by the HUD and keyboard cycle. |
| Ground-only filter | Before selection | Must also apply to splash. |
| Tie-break 1 | Greater lane progress | Applies to every mode. |
| Tie-break 2 | Smaller entity ID | Final deterministic key. |

There is no per-tower mode unlock and no global targeting setting. Each tower
owns its mode.

## Acceptance Criteria

| ID | Criterion | Test |
|---|---|---|
| TG-01 | A newly built tower starts in First mode. | Build each of the four towers; read its mode. |
| TG-02 | First selects the candidate with the greatest lane progress, even when another candidate is closer to the tower. | Place two enemies at known progress values; assert the farther-along one is chosen. |
| TG-03 | Last selects the candidate with the least lane progress. | Same fixture as TG-02; assert the trailing enemy. |
| TG-04 | Closest selects the candidate with the smallest world distance to the tower. | Place two candidates at different distances; assert the nearer one. |
| TG-05 | Strongest selects the greatest current HP; Weakest selects the least. | Two candidates with different HP; assert each mode. |
| TG-06 | Equal primary scores break toward greater progress, then smaller entity ID. | Construct a tie at each step; assert the winner. |
| TG-07 | A ground-only tower removes flying candidates before selection and returns `{}` when only flying enemies are in range. | Cider Barrel with a Banshee only; assert no shot and no target. |
| TG-08 | Cider splash does not damage a Banshee inside the radius. | Place a Banshee and a ground enemy within 48 px of impact; assert only the ground enemy loses HP. |
| TG-09 | Target choice is re-evaluated on each shot; a target is not permanently locked. | Change the candidate set between shots; assert a new target. |
| TG-10 | The selected mode is displayed by name. | Read the selected-tower panel for each mode. |
| TG-11 | Switching mode mid-wave affects the next shot, not a projectile already in flight. | Fire, switch mode before impact, observe impact target and next shot target. |
| TG-12 | The picker does not mutate its candidate array. | Unit test with a deep-compared input. |

## Assumptions

- The numeric entity ID is assigned in a stable data-record order. The Godot scope
  document lists the six records as Barghest, Night Rider, Goblin, Banshee, Barrow
  Knight, Horned Hunter; the frozen `EnemyData.ids()` order is Barghest, Night
  Rider, Barrow Knight, Banshee, Goblin, Horned Hunter. This GDD adopts the
  frozen data order in `enemies.gd` and the rules API as the ID order for the
  final tie-break. The tie-break rule itself is unchanged either way.
- The target picker is a pure selection function; hit resolution and projectile
  travel belong to Combat.
- A projectile already fired continues to its impact. Targeting does not retarget
  a shot in flight; this is an implementation assumption because the source
  defines selection timing but not in-flight retargeting.
