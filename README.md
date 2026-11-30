# Hearthlight

A midwinter tower defense for the browser.

Every midwinter night the Wild Hunt rides through the village of Emberwick. The villagers light
the square and hold the gate until dawn. You are the Keeper of the Hearth. Build towers, keep
the twenty lit windows burning, and survive twenty waves.

![Wave 5 of Hearthlight: towers hold the two roads while the village windows stay lit](docs/screenshots/integration-wave.png)

*Wave 5: towers cover both roads. The village square keeps all 20 windows lit.*

## Quick start

Requirements: Node.js 26 or newer, and npm 11 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:5172>. The port comes from `vite.config.ts`.

Other commands:

```bash
npm run build     # typecheck, then build to dist/
npm run preview   # serve the production build
npm test          # Vitest unit tests
npm run typecheck # TypeScript check only
npm run assets    # regenerate every PNG and SVG asset
```

## Controls

Mouse and touch:

- Click or tap a build card to arm a tower. The same card disarms it.
- Click or tap a buildable cell to place the armed tower.
- Click or tap a placed tower to open its panel. Click empty ground to close it.
- Every button, tab and slider works with mouse or touch.

Keyboard:

| Key | Action |
|---|---|
| `1` to `4` | Arm the Lantern Post, Cider Barrel, Frost Bell or Silver Spear. The same key disarms it. |
| Arrow keys | Move the keyboard placement cell while a tower is armed. |
| `Enter` | Place the armed tower on the highlighted cell. |
| `Esc` | Cancel placement. With nothing armed, pause or resume. |
| `Space` | Start the next wave early during a build phase. |
| `U` | Upgrade the selected tower. |
| `S` | Sell the selected tower. |
| `T` | Cycle the selected tower's targeting mode. |
| `[` / `]` | Select the previous or next placed tower. The tower panel opens. |
| `F` | Cycle speed 1x, 2x, 3x. |

Shortcuts are ignored while a modal is open or a text field has focus. Escape closes the top
modal, except defeat and victory, which offer Restart and Menu.

## How to play

On the menu, click Start or press `Enter`.

**Build.** You start with 220 gold and 20 lit windows. Each build phase has a 20-second clock.
The next wave starts when the clock ends. Press `Space` or the Start wave button to start it
now.

**Call early.** A wave called before the clock ends pays 2 gold for each second left, up to 60.

**Fight.** Towers fire on their own. Each tower has a range ring, three tiers and one of five
targeting modes: first, last, closest, strongest and weakest. Upgrade a tower twice. Sell it
for 70 percent of the gold you spent.

**Survive.** Each enemy that reaches the gate darkens one window. The Horned Hunter darkens
five. Kill bounty and wave clear bonuses pay for the next defence.

**Win.** Twenty waves are one night. Wave 1 is dusk, wave 10 is midnight and wave 20 is first
light. Clear wave 20 with at least one window lit to see dawn. Zero windows means defeat.

The top bar shows gold, lit windows, wave and speed. Use the speed buttons or `F` for 1x, 2x or
3x. Pause with the pause button, or with `Esc` when no tower is armed.

## Screens

![Build phase with a selected Lantern Post, its range ring and the tower panel](docs/screenshots/integration-build.png)

*Build phase: the selected tower shows its range, tier and upgrade price.*

![Dawn victory at wave 20 with all 20 windows lit](docs/screenshots/integration-victory.png)

*Dawn: wave 20 cleared with 20 of 20 windows lit.*

![Defeat screen with every village window dark](docs/screenshots/integration-defeat.png)

*Defeat: every window is dark.*

![The generated asset gallery](docs/screenshots/art-gallery.png)

*The generated asset set in the gallery scene.*

## Project structure

```text
src/
  main.ts            one Phaser game, the audio engine, first-gesture unlock
  game/
    config.ts        canvas, grid, economy constants and palette
    types.ts         shared types and contracts
    fiction.ts       title, keepers, story beats and ending lines
    map.ts           map parser, path expansion and build checks
    data/            map, towers, enemies and waves (JSON)
    rules/           pure rules: waves, combat, targeting, save, debug
  scenes/            boot, menu, play and the render modules
  ui/                HTML overlay: HUD, build bar, tower panel, modals
  audio/             procedural WebAudio: buses, 16 sounds, music loop
  styles/ui.css      overlay styling
assets/              generated PNG textures and SVG sources
tools/               asset generator, curve checker, Playwright checks
docs/                contracts, balance, art, UI, audio, integration, skills
tests/               Vitest unit tests
```

## Built with the gamedev skills

Hearthlight uses the skills in
[gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)
(Apache-2.0, source commit `c6ca6c41c839b68319ffc08430b99ab768debc32`). The router chose Phaser
4.2.1 for a browser target. It added the genre skill `tower-defense`. It also added nine
disciplines:

- `game-ui-ux`, `create-game-assets`, `game-feel`
- `audio-design`, `input-systems`, `level-design`
- `game-ai`, `performance-optimization`, `save-systems`

The workflow skill `game-docs` produced this document set.

The skill bodies are copied unmodified into `.claude/skills/`. `docs/SKILLS.md` records the
routing trace, the per-agent use and what each skill changed.

## Verification status

Checked in this workspace on 2026-11-26:

- `npm run typecheck` passes.
- `npm test` passes: 17 test files, 216 tests.

The browser evidence — a full wave 1 to 20 playthrough, desktop and mobile screenshots, a
console check and a frame sample — lives in `docs/QA.md`, which the QA pass writes. This page
quotes no browser figure before that pass records it.

## Known limitations

- One map. Emberwick is 30 by 20 cells. There is no map select and no maze building.
- Classic rules only. There is no endless mode, no hero unit and no meta-progression.
- The canvas is letterboxed to a 16:10 shape. On a 375x667 phone the canvas is about 375x234,
  and the board inside it is about 281x187. The overlay reflows, but the board stays small.
- The HUD has no prep-clock countdown. The snapshot has no field for it. The wave starts after
  20 seconds or when you start it.
- The game is local to the browser. There is no deployment, account or leaderboard. The save
  holds volume settings and a best-wave record in `localStorage`.
- All art is generated SVG and PNG. All sound is procedural WebAudio. The project ships no
  external image or audio file.

## Licence

Game code and the generated textures are original work for this project.
`docs/asset-manifest.json` records each texture as `procedural, this repository, Apache-2.0`.

The vendored gamedev skills in `.claude/skills/` are Apache License 2.0. See
`.claude/skills/LICENSE` and `.claude/skills/NOTICE`. `docs/SKILLS.md` records the upstream
repository and commit.
