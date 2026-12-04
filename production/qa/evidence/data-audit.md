# Data Audit — HearthLight Godot v0.1.0

Date: 2026-12-03. Scope: `godot/src/data/*.gd` vs `docs/GDD.md`,
`docs/BALANCE.md`, `production/godot-v0.1.0-scope.md`, and `src/game/data/*.json`.

## Results

| Area | Result | Evidence |
|---|---|---|
| Tower tiers | **12/12 exact** | costs, damage, fire rate, DPS, range, air, projectile speed, tier labels, specials |
| Enemies | **6/6 exact** | HP, speed, armour, bounty, flying, windows cost, radius, first wave |
| Waves | **20/20 exact** | groups, counts, spacing, clear bonus, preview tag; 314 enemies total |
| Map | **exact** | 30×20 grid, tile 32, origin (0,80); north/south waypoint lists; 24 village cells; 10 blocked cells; exit (28,11) |
| Economy | **exact** | start 220, sell floor 0.7, early-call 2/s cap 60, clear 30..150 |
| Targeting | **exact** | First default; 5 modes; tie-break more progress then smaller id; ground-only skips flying |
| Save | **exact** | version 1 shape, sanitize clamps, version guard, atomic write |

## Automated evidence

```text
godot --headless --path godot --import                         -> exit 0
godot --headless --path godot --script res://tests/test_runner.gd
  -> RESULTS passed=483 failed=0 skipped=0; TESTS executed=21
```

The CCGS systems lane independently verified 12/12 tier rows, 6/6 enemy
records, 20/20 wave rows, both lane paths, 24 village cells and 10 blocked
cells against the data files.

## Verdict

**PASS** for v0.1.0 data. No discrepancies found.
