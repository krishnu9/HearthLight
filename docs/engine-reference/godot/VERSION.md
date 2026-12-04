# Godot Engine Reference — HearthLight

## Pinned version

- Engine: **Godot 4.7.2.stable.official.ed1daf0bf** (`/opt/homebrew/bin/godot`)
- Language: GDScript 2.0 (typed)
- Project file: `godot/project.godot` (`config_version=5`)

## Project settings baseline

| Setting | Value |
|---|---|
| Main scene | `res://scenes/main.tscn` |
| Autoloads | `GameState` → `res://src/autoload/game_state.gd`; `AudioBus` → `res://src/autoload/audio_bus.gd` |
| Renderer | `gl_compatibility` |
| Viewport | 1280 × 720 |
| Stretch | `canvas_items`, aspect `keep` |
| Input actions | build_1..4, toggle_pause (P), speed_1..3 (Q/W/E), sell_mode (S), upgrade_tower (U), call_early (Enter), ui_cancel (Esc) |

## Rules/data API baseline

- `godot/src/rules/API.md` is the frozen contract:
  `PathRules`, `TargetingRules`, `EconomyRules`, `CombatRules`, `WaveRules`,
  `SaveRules`; `TowerData`, `EnemyData`, `WaveData`, `MapData`.
- `HLRules` is a thin direct-delegation wrapper; it has no fallback rule
  implementations. Any drift fails the facade parity/resolution tests.

## Export state

| Item | State |
|---|---|
| `godot/export_presets.cfg` | Present (macOS, universal, v0.1.0) |
| macOS export templates (`4.7.2.stable`) | Installed |
| `godot --headless --export-release "macOS" build/hearthlight-v0.1.0.zip` | Exit 0; 57 MB zip |
| Artifact | `HearthLight.app` (universal x86_64 + arm64) + `HearthLight.pck` |
| Exported binary smoke | `--headless --quit-after 180` exit 0, 0 `SCRIPT ERROR` |

## Verification commands

```bash
godot --headless --path godot --import
godot --headless --path godot --quit
godot --headless --path godot --script res://tests/test_runner.gd
godot --headless --path godot --quit-after 180
```

Last verified 2026-12-03: import/quit/test/smoke exit 0; tests **483 passed, 0
failed, 0 skipped** (21 tests); 0 `SCRIPT ERROR` lines.
