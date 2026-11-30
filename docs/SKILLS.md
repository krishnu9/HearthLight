# Skills used by Hearthlight

The project works from the skills in **gamedev-skills/awesome-gamedev-agent-skills**.
The source folders were copied whole into `.claude/skills/` so later agents can load them
without network access and without a dependency on the source checkout.

| Field | Value |
|---|---|
| Source repository | <https://github.com/gamedev-skills/awesome-gamedev-agent-skills> |
| Source commit | `c6ca6c41c839b68319ffc08430b99ab768debc32` |
| Licence | Apache License 2.0 |
| Local licence | `.claude/skills/LICENSE` |
| Local notice | `.claude/skills/NOTICE` |
| Copied | 2026-11-26 |

The skill bodies are copied unmodified. `owner/name`, `description` frontmatter, references,
scripts and assets are all present. The source repository states that its skills are original
works authored from primary documentation; engine and platform names are trademarks of their
owners and are used for identification only.

## Copied skills and why each is in the project

| Skill | Local path | Why it is here | Final use |
|---|---|---|---|
| `router` | `.claude/skills/router/` | The routing algorithm, ownership rules and composition order that selected the skill set below. | Engine, genre and discipline selection; this document. |
| `phaser-core` | `.claude/skills/phaser-core/` | Phaser 4 game config, one scene per screen, the rules/scene split, and HTML over canvas for text-heavy UI. | `src/main.ts`, scenes, snapshot split, overlay roots. |
| `phaser-arcade-physics` | `.claude/skills/phaser-arcade-physics/` | The Phaser physics companion. | Not used. Fixed lanes need no colliders or bodies. |
| `tower-defense` | `.claude/skills/tower-defense/` | Genre owner: fixed-waypoint lanes, data-driven waves, one-wave-ahead preview, five targeting modes, the gold economy, the leftover-carry path update and `td_curve_check.py`. | Map geometry, wave data, targeting, economy and the curve check. |
| `create-game-assets` | `.claude/skills/create-game-assets/` | Deterministic asset production, a manifest per file, provenance and licence rules, and `asset_report.py` / `build_preview_sheet.py`. | 49 textures, manifest, alpha checks, contact sheet. |
| `game-ui-ux` | `.claude/skills/game-ui-ux/` | Screens as a stack, event-driven HUD, focus, safe areas, contrast and colourblind minimums. | DOM overlay, window marks, keyboard focus, compact layout. |
| `game-feel` | `.claude/skills/game-feel/` | Screen shake, hit-stop, squash/stretch, pooling and juice recipes. | Wave-4 polish: shake, hit-stop, collapse, sparks, labels, trails and overlays. |
| `audio-design` | `.claude/skills/audio-design/` | Mixer buses, SFX variation, ducking, adaptive music and the unlock-on-gesture rule. | Three buses, 16 procedural sounds, 8-bar loop, ducking. |
| `input-systems` | `.claude/skills/input-systems/` | Keyboard hotkeys, input buffering, device switching and accessibility. | Hotkey map, keyboard placement, auto-repeat guard. |
| `level-design` | `.claude/skills/level-design/` | Lane layout, pacing and the build/prep rhythm. | Two lanes, merge at the gate, blocked cells, 20-second prep. |
| `game-ai` | `.claude/skills/game-ai/` | Target selection and path/steering concepts behind the targeting modes. | Five targeting modes and the fixed tie-break. |
| `performance-optimization` | `.claude/skills/performance-optimization/` | Frame budgets, draw calls, pooling and profiling. | Stamped board, pools, 10 Hz overlay poll, FPS sample. |
| `save-systems` | `.claude/skills/save-systems/` | Versioned saves, migration and corrupt-data fallback. | Version 1 save, migration, corrupt fallback. |
| `game-docs` | `.claude/skills/game-docs/` | GDD, architecture and documentation rules. | `docs/CONTRACTS.md`, this document, the GDD and the architecture page. |

## How this build used the skills

### The request

> Build a tower defense game using the skills in the repository.

The working method was a fixed sequence. The router picked the engine and the skill set. The
engine skill bound the code. The genre skill owned lanes, waves, targeting and economy. The
discipline skills owned their concepts. The docs skill owned the written deliverables.

### Router decision

| Slot | Choice | Reason |
|---|---|---|
| Engine | Phaser 4.2.1, TypeScript, Vite, web build | A named web engine that runs and can be checked in a browser on this machine. The router takes a named engine over its Godot default. |
| Genre | `tower-defense` | The request names it. The genre owns lanes, waves, targeting and the economy. |
| Disciplines | `game-ui-ux`, `create-game-assets`, `game-feel`, `audio-design`, `input-systems`, `level-design`, `game-ai`, `performance-optimization`, `save-systems` | A HUD and menus, art, juice, sound, input, map layout, target behaviour, frame budget and persistence are all in scope. |
| Workflow | `game-docs` | The project needs a GDD, architecture notes, a skills record and a README. |

The composition order is the router's: engine fundamentals, then discipline concepts, then the
genre glue, then the workflow. `phaser-arcade-physics` was copied as the engine companion and
then left unused: fixed lanes need no physics.

### Per-agent skill use

| Agent | Skills read | Work |
|---|---|---|
| `foundation-1` | `router`, `phaser-core`, `tower-defense`, `game-ui-ux` | Scaffold, contracts, map, scene skeleton and overlay roots. |
| `core-rules-2` | `tower-defense` balancing reference, `save-systems` | Pure rules, save schema, migration and debug helpers. |
| `wave-balance-2` | `tower-defense` and its wave-curve checker | Tower, enemy and wave data; the curve check; balance notes. |
| `art-2` | `create-game-assets` | 49 textures, SVG sources, manifest, gallery and contact sheet. |
| `ui-2` | `game-ui-ux`, `input-systems` | DOM overlay, keyboard path, ARIA, contrast, compact layout. |
| `audio-2` | `audio-design` | Mix model, 16 sounds, music loop, settings and unlock. |
| `integration-3` | `phaser-core`, `performance-optimization` | Scene wiring, render layers, debug handle, RenderTexture and pools. |
| `polish-4` | `game-feel`, `performance-optimization` | Wave-4 juice and the frame budget. |
| `docs-4` | `game-docs` | README, GDD, architecture and this skills record. |
| `qa-5` | `game-docs` for evidence reporting, `create-game-assets` QA scripts, `performance-optimization` for the stress check | Independent verification, `docs/QA.md`, Playwright evidence, asset QA and the curve-check rerun. |
| `reviewer-6` | All deliverables | Final verdict, `docs/REVIEW.md`. |

### What each skill changed

| Skill | Concrete change |
|---|---|
| `tower-defense` | Two fixed lanes that merge at the gate; 20 data-driven waves; one-wave preview; early-call bonus; five targeting modes; leftover-carry movement; a window-lives model with no collision body; one seeded RNG for repeatable runs and tests; the curve checker. |
| `phaser-core` | One game and one scene per screen; rules in plain TypeScript with no Phaser import; scenes render a snapshot only. |
| `game-ui-ux` | The HUD and menus are HTML over the canvas; 20 window marks instead of a health bar; focus, ARIA and contrast rules. |
| `create-game-assets` | A deterministic SVG to PNG pipeline, a 49-key manifest, alpha and size checks, and a contact sheet. |
| `audio-design` | Three buses with decibel volume, a limiter, music ducking and unlock on the first gesture. |
| `input-systems` | The hotkey map, keyboard placement with arrows and Enter, and a guard against key auto-repeat. |
| `game-feel` | Trauma-based camera shake, hit-stop, a sell collapse, spark and ring bursts, floating labels, projectile trails and screen-space overlays; reduced motion removes the motion. |
| `performance-optimization` | One stamped terrain `RenderTexture`, pooled projectiles and effects, a 10 Hz overlay poll and the frame sample. |
| `save-systems` | A version 1 `localStorage` record, migration from an unversioned save and a corrupt-data fallback. |
| `game-ai` | Five target priorities with a documented tie-break. |
| `level-design` | The 30 by 20 board, two roads, ten blocked cells, the village block and the 20-second prep rhythm. |
| `game-docs` | The contracts, balance, art, UI, audio and integration pages, plus the README, GDD and architecture page. |
| `phaser-arcade-physics` | No change. The rules move enemies along waypoints, so no physics body is created. |

### Commands the skills provided

| Command | Source | Output |
|---|---|---|
| `node tools/build-td-spec.mjs` | Project bridge for the genre checker | `tools/td_spec.json` |
| `python3 tools/td_curve_check.py tools/td_spec.json` | `.claude/skills/tower-defense/scripts/td_curve_check.py` | The wave table in `docs/BALANCE.md` |
| `.venv/bin/python .claude/skills/create-game-assets/scripts/asset_report.py assets/*.png --require-alpha --json` | `create-game-assets` | Per-file size and alpha checks, recorded in `docs/ART.md` |
| `.venv/bin/python .claude/skills/create-game-assets/scripts/build_preview_sheet.py assets/*.png --out docs/art-contact-sheet.png --columns 7` | `create-game-assets` | `docs/art-contact-sheet.png` |

The checker copy in `tools/` keeps the upstream model. The converter changes only units and
shape. It does not change a stat.

## How an agent loads a skill

1. Read the skill body directly:
   `.claude/skills/<skill-name>/SKILL.md`.
2. Read a file under `references/` only when the body says the current task needs that depth.
   Paths in the body are relative to the skill directory.
3. The Skill tool catalog refreshes during a session, but it may not list these project
   skills immediately. Do not wait for it: use the Read tool on the path above.
4. Keep the skill folder intact when copying examples or scripts into the project.

## Licence note for generated project assets

The game code and generated textures are original work for this project. The vendored skill
folders remain Apache-2.0. `docs/asset-manifest.json` records each generated texture as
`procedural, this repository, Apache-2.0`.
