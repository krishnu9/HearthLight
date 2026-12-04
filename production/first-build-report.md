# HearthLight — Godot v0.1.0 First Build Report

Status: **PASS** — the playable Godot core is green, the CCGS Technical Setup → Pre-Production gate is PASS, the macOS export artifact is built and verified, and the user confirmed the manual windowed playthrough on 2026-12-03. Deliberate cuts: compact/mobile reflow and per-bus SFX/Music volume; the screen-reader/compact claim is out of scope (blocked).

- Godot: `4.7.2.stable.official.ed1daf0bf` (`/opt/homebrew/bin/godot`)
- Worktree: `/Users/krishnupradhan/.agentty/worktrees/HearthLight-af00f491/codex-1203-0148`
- JS/Phaser build: untouched (`git status --short -- src assets dist index.html package.json tests docs/REVIEW.md` is empty)

## Verification evidence

| Check | Result | Evidence |
|---|---|---|
| Godot detected/pinned | PASS | `godot --version` = 4.7.2.stable.official.ed1daf0bf; `project.yaml` engine.version "4.7.2" |
| `godot --headless --path godot --import` | PASS (exit 0) | 0 `SCRIPT ERROR` lines |
| `godot --headless --path godot --quit` | PASS (exit 0) | — |
| Headless test suite | PASS (exit 0) | `RESULTS passed=756 failed=0 skipped=0`, `TESTS executed=27` |
| Headless boot smoke (`--quit-after 180`) | PASS (exit 0) | 0 `SCRIPT ERROR` lines |
| Windowed full loop | PASS | user-confirmed playthrough on 2026-12-03 (menu → build → waves; restart; pause/settings; targeting/speed; save/reload) |
| macOS export artifact | PASS | `godot/build/hearthlight-v0.1.0.zip` (57 MB); universal `.app` + `.pck`; exported binary runs headless exit 0 |
| No TS/JS/HTML/CSS or copied art/audio | PASS | `godot/` contains only `.gd`, `.tscn`, `.svg` (icon) and generated Godot metadata |
| JS build git gate | PASS | no changes under `src/`, `assets/`, `dist/`, `index.html`, `package.json`, `tests/`, `docs/REVIEW.md` |

## CCGS gate — Technical Setup → Pre-Production (PASS)

- `artifact-check.sh --phase technical-setup`: **7/7 PRESENT** (create-architecture, architecture-decision ×6, architecture-review, control-manifest, accessibility-doc, interaction-patterns, test-setup).
- ADRs 0001–0006: **Accepted** (2026-12-03).
- Added `design/ux/interaction-patterns.md`, `docs/engine-reference/godot/VERSION.md`, `production/qa/qa-plan-v0.1.0.md`.
- Stage advanced via `set-stage`: `project.yaml` + `production/stage.txt` = **Pre-Production** (gate report: `production/gate-checks/gate-check-pre-production-2026-12-03-r2.md`).
- Gate verdict: **PASS** — export PASS; windowed pass user-confirmed; 60 Done-with-evidence, 0 In Progress, 0 Not Started, 1 Blocked (out-of-scope screen-reader/compact claim), 2 Cut.

Automated headless full-loop evidence (2026-12-03): a real 20-wave run reached
`phase=victory` at `wave=20` with `windows=20` and the victory overlay; a
no-defence run reached `phase=defeat` at wave 4 with `windows=0`; save/relaunch
(cache reset + `.bak` recovery), keyboard input for all listed actions, and
scene/UI smoke are covered by `godot/tests/test_runner.gd` (756 assertions, 27
tests). A recorded windowed run/screenshots remain manual.

## What was built

- `godot/src/rules/`: `path.gd`, `targeting.gd`, `economy.gd`, `combat.gd`, `waves.gd`, `save.gd` — pure `RefCounted` static rules.
- `godot/src/data/`: `towers.gd`, `enemies.gd`, `waves.gd`, `map_data.gd` — typed, re-expressed design data.
- `godot/src/autoload/`: `game_state.gd`, `audio_bus.gd`, `theme.gd`.
- `godot/scenes/` + `godot/ui/`: menu, board, HUD, towers, enemies, projectiles, impact FX, endings, settings, build cards, window marks, theme.
- `godot/tests/test_runner.gd` + `.github/workflows/tests.yml`.
- CCGS artifacts: `design/gdd/` (9), `design/ux/` (6) + `interaction-patterns.md` + `design/accessibility-requirements.md`, `design/art/art-bible.md`, `docs/architecture/` (architecture, 6 Accepted ADRs, review, TR registry with 182 IDs, traceability, control manifest), `docs/engine-reference/godot/VERSION.md`, `production/qa/qa-plan-v0.1.0.md`, `production/epics/` (10 epics, 63 stories), `production/sprints/` (sprint-001, sprint-002, sprint-status.yaml).

## Definition-of-Done status

| DoD gate | Status |
|---|---|
| Godot binary detected + pinned | PASS |
| headless import exits 0 with 0 script errors | PASS |
| headless quit exits 0 | PASS |
| headless test suite exits 0, count recorded, zero skipped | PASS (756/0/0, 27 tests) |
| windowed full loop (menu → 20 waves → victory; leak → defeat; restart; save/load; targeting/speed/pause) | PASS (user-confirmed 2026-12-03) |
| macOS export to `godot/build/hearthlight-v0.1.0.[app|zip]` | PASS (57 MB zip; universal `.app` + `.pck`; binary smoke exit 0) |
| no JS/art/audio copied into `godot/` | PASS |
| `production/first-build-report.md` updated | PASS (this file) |
| `git status` clean for the JS build paths | PASS |

## Decisions (highlights; full log in `production/decisions.jsonl`)

- Re-expressed the concept only; no JS/Phaser code, HTML/CSS, assets or tooling ported.
- Godot 4.7.2 pinned; `gl_compatibility` renderer; single `godot/` tree.
- Rules/presentation boundary: pure rules in `godot/src/rules/`; presentation in `godot/scenes/` + `godot/ui/`; `HLRules` is now a thin direct-delegation wrapper (B-1 closed) with parity/resolution tests.
- Save is versioned, atomic (temp + rename + `.bak`) and sanitized; version-1 guard kept in the wrapper.
- CCGS remediation: GDDs/systems index, UX specs, accessibility, art bible, architecture + 6 ADRs, architecture review (CONCERNS), TR registry (182), traceability, control manifest, 10 epics, 63 stories.
- Model routing: native `spawn_agent` with `opencode-go/deepseek-v4.1-flash`; doc/review lanes `writer`/`designer`/`code-reviewer` at high; coding/test lanes `debugger` at high. `medium`/`xhigh` role defaults are unsupported by the Flash model and were not used.
- Cuts: compact/mobile reflow (desktop macOS v0.1.0 target); per-bus SFX/Music volume (frozen single-master save schema).

## Remaining gaps

1. **Export — PASS** — 4.7.2 templates installed, macOS preset added, artifact verified (no remaining gap).
2. **Windowed pass — PASS** — user-confirmed on 2026-12-03; no screenshots/recordings attached.
3. **Scope notes** — the compact/screen-reader claim is blocked/out of scope for the desktop macOS v0.1.0 target; compact reflow and per-bus volume are deliberate cuts.
4. **Audio** — optional/silent; generated tones are wired but not audited by listening.
5. **Accessibility** — desktop keyboard/contrast/reduced-motion/colourblind basics are implemented; compact/mobile and screen-reader claims are not supported.

## Recommended next action

Run `/ux-review` (the required Pre-Production step), then `/gate-check production` to advance to Production. Optionally capture screenshots/recordings of the confirmed windowed pass for release evidence. Export is PASS (`godot/build/hearthlight-v0.1.0.zip`; universal `.app` + `.pck`; binary smoke exit 0) and ADRs 0001–0006 are Accepted.
