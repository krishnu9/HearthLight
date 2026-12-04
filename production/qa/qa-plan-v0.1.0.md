# QA Plan — HearthLight Godot v0.1.0 (Sprints 1–2)

Status: Active. Scope: the 63 stories in `production/sprint-status.yaml`
(10 epics). Generated 2026-12-03 for the standard workflow tier.

## 1. Quality goals

- The 20-wave loop is playable, deterministic and matches the GDD data.
- Pathing, targeting, waves, economy, combat and save are proven headless.
- The HUD, endings and settings are keyboard-reachable and accessible.
- The JS/Phaser build is untouched and no browser asset/code is imported.
- Export is assessed only when matching macOS templates exist; until then it is
  **NOT ASSESSED**, never "passes".

## 2. Test levels

| Level | What | How | Gate |
|---|---|---|---|
| Automated headless (Logic) | rules modules + data | `godot --headless --path godot --script res://tests/test_runner.gd` | must exit 0, 0 skipped |
| Integration / boot | scene load, autoloads, save service | `godot --headless --path godot --import`, `--quit`, `--quit-after 180` | exit 0, no `SCRIPT ERROR` |
| Manual windowed (Integration/Visual) | menu → build → 20 waves → victory; leak → defeat; restart; save/load; targeting/speed/pause | interactive run on Godot 4.7.2 | recorded evidence |
| Visual / UI | HUD layout, focus, contrast, colourblind | screenshots at 1280×720 + inspector | evidence under `production/qa/evidence/` |
| Accessibility | keyboard-only path, focus trap/restore, reduced motion | manual + headless focus probes | AC-13/AC-14 |

## 3. Story classification

| Epic | Logic | Integration | Visual | UI | Notes |
|---|---|---|---|---|---|
| core-loop | waves, spawn, early-call | boot loop | story beats | — | frame-delta caveat tracked |
| towers-combat | targeting, combat, placement | tower firing | towers/projectiles | tower panel | — |
| economy | sell/early-call/clear | gold flow | — | HUD gold | — |
| ui-ux | — | — | HUD screenshots | cards, panel, pause, endings | compact cut |
| save-load | sanitize/version | atomic write, relaunch | — | settings | per-bus volume cut |
| audio | bus math | ducking | — | master slider | optional/local tones |
| accessibility | — | focus probes | contrast/colourblind | keyboard path | screen-reader blocked |
| tests-ci | runner, CI | import+boot | — | — | CI runner not executed here |
| export-packaging | — | bundle contents | — | — | **blocked (templates)** |
| integration-verification | data audit | victory/defeat/keyboard/save | — | — | manual runs pending |

## 4. Automated coverage (current)

`godot/tests/test_runner.gd` — 21 tests, **483 assertions, 0 failed, 0 skipped**:

- pathing: cell center, lane lengths, progress monotonic/clamped/unknown
- targeting: 5 modes, tie-break progress→id, distance tie, air filtering, invalid/empty
- waves: 20 total, clear bonuses 30..150, order, breathers 11/15/19, boss 20
- economy: sell floor 0.7, early-call 2/s cap 60, upgrade costs, invalid inputs
- combat: armor clamp, pierce, slow stronger-wins, 2-jump chain 0.7→0.49, splash skip-flying
- save: shape, round-trip, sanitize clamps/NaN/wrong-type, malformed fallback, version guard
- facade: resolution/parity for all six rule classes; autoload boot
- save service: atomic write + `.bak` recovery

## 5. Manual cases (AC-01..AC-17)

| AC | Case | Status |
|---|---|---|
| AC-01 | cold launch → Menu → New Run → wave-1 prep | pending manual |
| AC-02 | board/lanes/village/blocked/window marks | pending screenshot |
| AC-03 | placement validity + rejection reasons | pending manual |
| AC-04 | 12 tiers, upgrade, sell refund | automated data + pending manual |
| AC-05 | cider ground-only splash, frost slow, spear chain/pierce | automated + pending manual |
| AC-06 | five targeting modes, default First | automated |
| AC-07 | enemy stats/armour/flying/boss 5 windows | automated |
| AC-08 | 20 wave schedules/previews/boss | automated |
| AC-09 | gold/bounty/clear/early-call | automated |
| AC-10 | 20s prep, 1/2/3×, pause | pending manual (frame-delta caveat) |
| AC-11 | leak/defeat/victory + exact copy | pending manual + endings probe |
| AC-12 | HUD copy/controls | pending screenshot |
| AC-13 | keyboard-only full path | pending manual |
| AC-14 | contrast/44px/reduced-motion/colourblind | docs + pending visual |
| AC-15 | save settings/best across relaunch | automated + pending manual |
| AC-16 | no browser assets/code | automated git gate |
| AC-17 | full victory + defeat runs | pending manual |

## 6. Smoke scope

```bash
godot --headless --path godot --import
godot --headless --path godot --quit
godot --headless --path godot --quit-after 180
godot --headless --path godot --script res://tests/test_runner.gd
```

Expected: all exit 0; 0 `SCRIPT ERROR`; 483/0/0 tests. The expected
`Parse JSON failed` lines from malformed-save tests are not failures.

## 7. Entry / exit criteria

Entry: rules/data frozen; test runner green; `project.yaml` engine configured.

Exit (v0.1.0): automated suite green; manual victory and defeat recorded;
save/relaunch recorded; keyboard-only pass recorded; data audit recorded;
export assessed or explicitly accepted as blocked; ADRs accepted; no JS-build
changes.

## 8. Evidence location and ownership

- Automated: terminal output + `production/qa/evidence/` (to be created).
- Manual: screenshots + short run notes under `production/qa/evidence/`.
- Owner: verifier lane; orchestrator owns the final verdict.

## 9. Risks / limitations

- macOS export blocked (no templates/preset); must stay NOT ASSESSED.
- Compact/mobile reflow cut for v0.1.0 (desktop macOS target).
- Per-bus SFX/Music volume cut (single master field).
- Audio optional/silent; generated tones not listening-audited.
- Frame-delta simulation (no fixed-tick ADR); balance tuning should revisit.
- CI workflow not executed on GitHub Actions here.
