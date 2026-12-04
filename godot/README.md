# HearthLight — Godot 4 build

A midwinter tower defense rebuilt in Godot 4.7.2 from the HearthLight concept.
The original JavaScript/Phaser tree at the repository root is legacy; it is not
required to run, test or build this Godot project.

## Requirements

- Godot 4.7.2 stable (verified: `4.7.2.stable.official.ed1daf0bf`)
- macOS for the exported build; the preset targets universal x86_64 + arm64
- Godot export templates for 4.7.2 when rebuilding the macOS artifact

The installed binary is at `/opt/homebrew/bin/godot` or
`/Applications/Godot.app/Contents/MacOS/Godot`.

## Start from source

From the repository root:

```bash
cd /Users/krishnupradhan/Developer/HearthLight
godot --path godot
```

Or open the editor and press F5:

```bash
cd /Users/krishnupradhan/Developer/HearthLight
godot --path godot --editor
```

The entry scene is `godot/scenes/main.tscn`, which loads the menu.

For a non-interactive boot check:

```bash
godot --headless --path godot --quit
```

## Run the exported v0.1.0 build

The artifact is `godot/build/hearthlight-v0.1.0.zip`. To run it:

```bash
cd /Users/krishnupradhan/Developer/HearthLight/godot/build
unzip -o hearthlight-v0.1.0.zip
open HearthLight.app
```

The export does not sign or notarize the app bundle
(`codesign/codesign=0` in `godot/export_presets.cfg`); Gatekeeper assessment
rejects the extracted bundle in this environment. If macOS blocks the first
launch, right-click `HearthLight.app` and choose Open, or clear the quarantine
flag:

```bash
xattr -dr com.apple.quarantine HearthLight.app
```

## Controls

| Input | Action |
|---|---|
| `1`–`4` | Arm tower 1–4 for placement |
| Arrow keys | Move the placement cursor |
| `Enter` | Place the armed tower |
| Mouse | Click to select or place |
| `[` / `]` | Cycle the selected tower |
| `U` | Upgrade the selected tower |
| `S` | Sell the selected tower |
| `T` | Cycle targeting mode |
| `F` | Cycle game speed |
| `Q` / `W` / `E` | Set speed 1x / 2x / 3x |
| `Space` | Start the wave early or dismiss a banner |
| `P` or `Esc` | Pause / close a modal |
| `Esc` | Close settings or disarm placement |

## Import and test

Import the project on a fresh checkout so `class_name` types and imported
assets resolve:

```bash
godot --headless --path godot --import
```

Run the headless suite:

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

Last verified on 2026-12-05: exit 0, `RESULTS passed=823 failed=0 skipped=0`,
`TESTS executed=32`.

`ERROR: Parse JSON failed` lines in the suite output are expected from the
malformed-save tests; they are not test failures. The runner reports failure
through its own exit code.

## Build the export

Godot 4.7.2 export templates must be installed. From the repository root:

```bash
godot --headless --path godot --export-release "macOS" /Users/krishnupradhan/Developer/HearthLight/godot/build/hearthlight-v0.1.0.zip
```

The command writes the zip to the path you pass. The current artifact at
`godot/build/hearthlight-v0.1.0.zip` is the 2026-12-05 fixed-tick rebuild
(60,040,137 bytes) and contains `HearthLight.app` with a universal
`Contents/MacOS/HearthLight` binary and `Contents/Resources/HearthLight.pck`.
The earlier build the owner played is preserved next to it as
`hearthlight-v0.1.0-owner-playtest.zip` (60,032,191 bytes).

## Project layout

```
godot/
  project.godot          Godot 4.7.2 project, entry scene, input map
  export_presets.cfg     macOS universal release preset
  scenes/                menu, play, HUD, towers, enemies, projectiles, endings
  ui/                    build cards, tower panel, settings, window marks, theme
  src/rules/             pure rules: path, targeting, economy, combat, waves, save, sim clock
  src/data/              typed design data: towers, enemies, waves, map
  src/autoload/          GameState, AudioBus, theme
  tests/                 headless test runner
  build/                 exported v0.1.0 artifact
```

Studio documentation lives at `design/gdd/`, `design/ux/`, `design/art/`,
`docs/architecture/` and `production/`.

## Status

v0.1.0 is feature-complete for the desktop macOS target:

- The headless suite passes: 32 tests, 823 assertions, 0 failed, 0 skipped.
- The macOS export is built and the export command exits 0. The artifact is
  not project-signed or notarized.
- The project owner completed a single full-loop playtest of the exported build
  on 2026-12-05: menu → build → 20 waves → dawn victory, plus defeat by window
  leaks, restart, save/load, targeting, speed and pause.

The playtest record is `production/playtests/playtest-v0.1.0.md`. It is one
owner pass with no independent tester, recording or telemetry.

The Production gate is **CONCERNS**, with no blockers. The formal playtest
report and current build/suite evidence are indexed in
`production/qa/evidence/README.md`.

The checked-in artifact is the build the owner played. The current source also
contains the fixed-step simulation work; rebuild the zip if you need that work
in a distributable artifact.

Known scope limits:

- Compact/mobile reflow is cut for the desktop v0.1.0 target.
- Per-bus SFX/Music volume is cut; the version-1 save stores one master volume.
- The screen-reader/compact accessibility claim is blocked, not delivered.
- Current source uses a fixed-step `SimClock` (`godot/src/rules/sim_clock.gd`);
  the OQ-01 traceability row is left for the orchestrator.
