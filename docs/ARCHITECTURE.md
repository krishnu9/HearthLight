# Hearthlight architecture

Status: wave 4 (`docs-4`), 2026-11-26. This page describes the shipped code. The binding
contracts are in `docs/CONTRACTS.md`. The wiring notes are in `docs/INTEGRATION.md`.

## 1. Shape

Hearthlight is a Phaser 4.2.1 game in TypeScript, built by Vite 8.4 and tested by Vitest 5.1.
It has three layers:

1. **Rules.** Plain TypeScript in `src/game/rules/`. No Phaser import, no DOM access and no
   `Math.random`. This is the only layer that changes a run.
2. **Scenes.** Phaser scenes in `src/scenes/`. They read a `GameSnapshot`, draw it, and send
   player actions to the rules.
3. **Overlay.** Plain DOM in `src/ui/` and `src/styles/ui.css`. It renders the HUD, build bar,
   tower panel and modals from the same snapshot.

The dependency direction is one way: scenes and the overlay call the rules API. The rules never
call a scene, the overlay or the audio engine. The rules do not know that a browser exists.

## 2. Module map

| Layer | Path | Responsibility |
|---|---|---|
| Entry | `src/main.ts` | One `Phaser.Game`, the audio engine on the registry, boot settings, first-gesture unlock, canvas label. |
| Rules | `src/game/rules/index.ts` | The public API: create, actions, `stepRun`, `snapshot`, `getPreview`, save re-exports. |
| Rules | `src/game/rules/world.ts` | Run state, phases, prep clock, spawning, movement, leaks, wave clear, messages, preview. |
| Rules | `src/game/rules/combat.ts` | Tower fire cadence, projectiles, armour, splash, slow, chain and kills. |
| Rules | `src/game/rules/targeting.ts` | The five target modes and the tie-break, as pure helpers. |
| Rules | `src/game/rules/internal.ts` | Private state, constants and the seeded RNG. Internal to the rules. |
| Rules | `src/game/rules/save.ts` | Versioned `localStorage` read, migration, merge writes and corrupt fallback. |
| Rules | `src/game/rules/debug.ts` | Extra helpers for `window.__td`: gold, spawn, kill, leak, win, skip and fast-forward. |
| Data | `src/game/data/*.json` | `map.json`, `towers.json`, `enemies.json` and `waves.json`. |
| Data | `src/game/data/index.ts` | Typed loaders for the four data files. The map is parsed and validated at load; content is checked by `tests/data.test.ts`. |
| Map helpers | `src/game/map.ts` | `parseMap`, `pathCells`, `pathCellList`, `buildableAt`, lane lengths, cell keys. |
| Config | `src/game/config.ts` | Canvas and grid constants, economy constants, palette, `cellToWorld`, `worldToCell`, `worldLanes`. |
| Fiction | `src/game/fiction.ts` | Title, subtitle, village, player title, four keepers, enemy names, story beats, ending lines. |
| Types | `src/game/types.ts` | Every shared type: data defs, `GameSnapshot`, `RunEvent`, `Result`, `SaveData`, `UIState`. |
| Scenes | `src/scenes/BootScene.ts` | Loads the 39 canvas textures, shows progress and a load-error screen, starts the menu. |
| Scenes | `src/scenes/MenuScene.ts` | Backdrop, title, premise, best run, Start, controls and audio state. |
| Scenes | `src/scenes/PlayScene.ts` | Owns the run, one `UIState`, the actions, canvas input, the update loop, the game-feel layer, the debug handle and the ending flow. |
| Scenes | `src/scenes/GalleryScene.ts` | Asset inspection at native scale. Dev only: it boots from `tools/assets/gallery.html` and is not registered in the game. |
| Render | `src/scenes/render/board.ts` | Backdrop, one stamped terrain `RenderTexture`, village sprite, placement hover and ghost. |
| Render | `src/scenes/render/windows.ts` | The 20 village panes, the dark covers and one smoke puff per lost window. |
| Render | `src/scenes/render/towers.ts` | Tower sprites, tier textures, range ring and selected ring. |
| Render | `src/scenes/render/enemies.ts` | Enemy sprites, flying lift, shadows, slow tint and damaged health bars. |
| Render | `src/scenes/render/projectiles.ts` | Projectile pools per texture, rotation, no per-shot allocation. |
| Render | `src/scenes/render/fx.ts` | `SpritePool`: one pooled image per effect key. The cheapest primitive under the game-feel layer. |
| FX | `src/fx/FxLayer.ts` | The game-feel layer: trauma shake, hit-stop, flashes, sparks, rings, labels, trails, building dust, the wave banner, the ending wash and the mobile hint. |
| FX | `src/fx/index.ts` | Public export of `FxLayer` and its options. |
| Render | `src/scenes/render/snow.ts` | 22 drifting flakes, capped and disabled under reduced motion. |
| FX | `src/fx/collapse.ts` | Sell collapse: a fading copy of the tower that sinks into the snow. Three reusable images. |
| FX | `src/fx/rings.ts` | Expanding rings for splash, frost and upgrade pulses. Eight records, one graphics object. |
| FX | `src/fx/sparks.ts` | Spark and dust particles. A fixed array of 64 records in one graphics object. |
| FX | `src/fx/text.ts` | Floating gold and loss labels from a fixed pool of 20 text objects. |
| FX | `src/fx/trails.ts` | Short projectile trails from a pool of 24 ghost sprites. |
| FX | `src/fx/overlays.ts` | Screen-space wave banner, ending wash and mobile hint. No pointer input. |
| Render | `src/scenes/render/assets.ts` | Runtime key list, texture lookups, palette helper and the projectile kind to texture map. |
| Render | `src/scenes/render/audio.ts` | Returns the one audio engine from the game registry. |
| Render | `src/scenes/render/theme.ts` | Applies reduced-motion and colourblind classes to the document. |
| UI | `src/ui/index.ts` | Frozen overlay contract: `UIActions`, `UIServices`, `UIState`, `mountUI`. |
| UI | `src/ui/overlay.ts` | Shell, render diff, canvas measure, keyboard, modals, toasts and tooltips. |
| UI | `src/ui/tokens.ts` | Overlay colours, contrast maths and the documented text pairs. |
| UI | `src/ui/fixtures.ts` | Tower catalog, mock snapshots and wave table for the demo and tests. |
| Styles | `src/styles/ui.css` | All overlay styling, compact reflow, focus, reduced motion, colourblind patterns. |
| Audio | `src/audio/index.ts` | Public exports and the `createAudio` factory. |
| Audio | `src/audio/engine.ts` | Graph, unlock gate, bus volumes, mute, settings and music transport. |
| Audio | `src/audio/mix.ts` | Pure volume curve, dB conversion, mute maths and limiter constants. |
| Audio | `src/audio/sounds.ts` | The sixteen sound ids and their design entries. |
| Audio | `src/audio/synth.ts` | Oscillator, noise, filter and envelope primitives; one function per sound. |
| Audio | `src/audio/music.ts` | The eight-bar loop and its lookahead scheduler. |
| Assets | `tools/assets/generate.mjs` | Deterministic SVG generation, PNG rasterisation, checks and manifest output. |
| Assets | `assets/*.png`, `assets/svg/*.svg` | Runtime textures and their vector sources. |
| Tools | `tools/build-td-spec.mjs` | Converts the game data to the curve checker's spec. |
| Tools | `tools/td_curve_check.py` | The copied tower-defense wave-curve checker. |
| Tools | `tools/integration/verify.mjs` | Playwright proof: menu, waves 1 to 20, victory, defeat, restart, debug API, settings, mobile, FPS. |
| Tools | `tools/dev/shot.mjs` | Shared screenshot helper. |
| Tests | `tests/**` | Vitest suites for rules, data, UI and audio. |

The wave-4 polish pass replaces the wave-3 `FxLayer` with `src/fx/FxLayer.ts` and extends
`PlayScene.ts`. `SpritePool` in `render/fx.ts` stays as the cheapest primitive.

## 3. Data flow

```text
Player input
  DOM control (src/ui)                Canvas pointer (PlayScene)
        |                                      |
        +------------------+-------------------+
                           |
                           v
                   UIActions method
   placeTower / upgradeTower / sellTower / setTargeting /
   startWave / callWaveEarly / setSpeed / setPaused
                           |
                           v
                     rules function
                           |
                           v
                     RunState changes
                           |
                           v
                 Result { ok } or { ok: false, reason }
                           |
             refusal goes to the toast, no state change
```

A canvas click with a tower armed calls `placeAtCell`. A canvas click on a tower sets the
selection and dispatches `hearthlight:select-tower`. Canvas pointer input never changes the
run without a `UIActions` call.

```text
Every scene update (PlayScene.update)
  dt = min(frame delta / 1000, 0.1)
        |
        v
  stepRun(run, dt)  -> RunEvent[]  (spawn, towerFired, hit, slow, kill,
        |                            leak, waveClear, storyBeat, victory, defeat,
        |                            build, upgrade, sell)
        +--> audio.play(id)          (rate-limited per sound id)
        +--> FxLayer recipes           (shot, impact, slow, kill, leak, build, upgrade, sell)
        +--> window covers, camera trauma and the wave banner
        |
        v
  snapshot(run)  -> GameSnapshot   (fresh plain object, safe to keep)
        |
        +--> PlayScene sprite sync: board is static, towers / enemies /
        |    projectiles / windows sync from the snapshot
        |
        +--> UI overlay poll (every 100 ms) reads snapshot() and ui()
             and writes the HUD, build bar, tower panel and preview
```

The overlay also renders at once after every action, so a click reads as instant. The scene
never calls a render function on the overlay. The overlay never calls `stepRun` and never reads
a `RunState`.

## 4. Fixed tick, speed and determinism

- `stepRun(run, realDt)` takes **real** seconds. It clamps the input to 0.25 seconds, multiplies
  by the speed (1, 2 or 3) to get game time, and adds it to an accumulator.
- The engine advances in fixed ticks of `1 / 120` game seconds. A leftover accumulator keeps
  the remainder. Speed therefore changes the game clock, not the frame rate.
- One call simulates at most 240 ticks, which is 2 game seconds. A resumed tab cannot spiral
  past this cap. `PlayScene` also clamps a frame delta to 0.1 seconds.
- While the run is paused, or in the victory or defeat phase, `stepRun` returns an empty array
  and advances no game time.
- The rules contain no `Math.random`. One mulberry32 RNG starts from `RunOptions.seed`, default
  1. The spawn lane is the random choice. The same seed and the same action order produce the
  same run, so tests repeat.
- Entity ids are zero-padded and increase in creation order. Event output uses a stable order
  per tick. Tests can assert exact sequences.
- `snapshot(run)` builds a new plain object on every call. Earlier snapshots are never mutated,
  so the overlay may keep one.

The relevant constants are in `src/game/rules/internal.ts`: `TICK_SECONDS = 1/120`,
`MAX_TICKS_PER_STEP = 240`, `MAX_REAL_DT = 0.25`, `PREP_SECONDS = 20` and
`MESSAGE_SECONDS = 2.5`.

## 5. UI bridge and the one-mount rule

- `PlayScene.create` calls `mountUI(document.getElementById('ui'), services)` exactly once. The
  services object exposes three functions: `snapshot()`, `ui()` and `actions`.
- The returned cleanup removes every node, listener, observer and timer the overlay added.
  `PlayScene` calls it on shutdown and before any second mount.
- The overlay polls `snapshot()` and `ui()` every 100 ms. It also renders after every UI action.
  A canvas created after mount is picked up by the next poll.
- The overlay accepts optional host fields (`towers`, `settings`, `waves`). The game supplies
  none of them, so the overlay reads `towers.json`, `waves.json` and the save itself. Tests and
  the demo pass all three.
- A canvas tower click sets `uiState.selectedTowerId` and dispatches
  `hearthlight:select-tower` on `#ui`. A later change of `UIState.selectedTowerId` is also
  adopted.
- The overlay must not be mounted twice. A second mount would double every listener. The scene
  defends against this and the debug `reset` keeps the same overlay.

### Canvas letterbox alignment

`#ui` is fixed to the viewport. The canvas is letterboxed by `Scale.FIT`, so it does not start
at (0, 0) and does not fill the window. At mount, on resize, on orientation change and in a
`ResizeObserver`, the overlay measures `#game canvas` and writes five custom properties:

```text
--canvas-left   --canvas-top   --canvas-width   --canvas-height   --canvas-scale
```

The top bar, sidebar, story banner and keyboard placement outline all use these values. The
overlay never assumes the canvas size or offset. On a 1280x900 window the canvas sits 50 px
below the top edge.

### Keyboard ownership

The split is strict:

- The **overlay** owns the global keyboard: `1` to `4`, `Esc`, `Space`, `U`, `S`, `T`, `F`,
  the arrow keys and `Enter`. It ignores key auto-repeat, ignores modifiers, and ignores keys
  while a text field or a modal has focus.
- The **scene** owns canvas pointer input only: click, tap, hover and pointer-out.
- No second handler binds the same keys. The scene does not listen for `U`, `S` or `F`.

## 6. Asset pipeline

1. `tools/assets/generate.mjs` is pure Node with `sharp` 0.35.5. It uses fixed seeds, no
   network, no image model, no system font and no timestamp. Two runs produce identical bytes.
2. Each asset is built as SVG, then rasterised at its exact size on a transparent background.
3. The generator writes `assets/<key>.png`, `assets/svg/<key>.svg` and
   `docs/asset-manifest.json`. Every manifest entry records the key, file, source, size,
   anchor, licence, generator and `status: "checked"`.
4. `vite.config.ts` sets `publicDir: 'assets'` and `base: './'`. The game loads a texture from
   `${import.meta.env.BASE_URL}<key>.png`. In dev the base is `/`; in the build it is `./`.
5. `BootScene` loads every key in `RUNTIME_TEXTURES` from `src/scenes/render/assets.ts`, which
   is 39 canvas textures. The other 10 keys are the 4 keeper portraits and 6 enemy cards; the
   HTML overlay loads those with plain `<img>` URLs, so the canvas never holds them. A missing
   canvas key shows a readable error screen.

Key shapes and anchors are fixed in `docs/CONTRACTS.md` section 8: towers 48 x 48 at
bottom-centre, enemies 32 x 32 at centre, portraits 96 x 96, cards 160 x 96, projectiles
12 x 12, effects 64 x 64, terrain 32 x 32 at top-left, the village block 128 x 192 at top-left,
UI icons 32 x 32 and the backdrop 1280 x 800. There are 49 runtime keys.

### How to add an asset

1. Add the key and its family entry to the matching module in `tools/assets/` (`towers.mjs`,
   `enemies.mjs`, `portraits.mjs`, `cards.mjs`, `terrain.mjs` or `ui.mjs`).
2. Run `npm run assets`. Check the new entry in `docs/asset-manifest.json`.
3. Add the key to `RUNTIME_TEXTURES` in `src/scenes/render/assets.ts` if the game draws it.
4. Check size and alpha with
   `.venv/bin/python .claude/skills/create-game-assets/scripts/asset_report.py assets/*.png --require-alpha --json`.
5. Rebuild the contact sheet with
   `.venv/bin/python .claude/skills/create-game-assets/scripts/build_preview_sheet.py assets/*.png --out docs/art-contact-sheet.png --columns 7`
   and inspect it.

## 7. Debug API and QA

`window.__td` is attached in `PlayScene` and removed on scene shutdown and on entry to the menu.
It exists only while the play scene is active. The handle contains:

```ts
interface DebugApi {
  game: Phaser.Game;
  run: RunState;
  snapshot(): GameSnapshot;
  uiState(): UIState;
  actions: UIActions;
  startWave(): Result;
  callWaveEarly(): Result;
  setSpeed(speed: Speed): void;
  giveGold(amount: number): void;
  placeTower(typeId: string, cell: Cell): Result;
  upgrade(towerId: string): Result;
  sell(towerId: string): Result;
  selectType(typeId: string | null): void;
  spawn(enemyId: string, lane?: string): void;
  killAll(): void;
  leakAll(): void;
  winWave(): void;
  skipToWave(waveIndex: number): void;
  fastForward(seconds: number): void;
  reset(): void;
}
```

`fastForward` feeds `stepRun` in chunks of at most 0.25 seconds, so it honours the frame clamp
and processes audio, effects, window loss and ending events. It does not wait.

QA uses the handle for a scripted playthrough. `tools/integration/verify.mjs` drives the menu,
a ten-tower build, waves 1 to 20, the dawn screen, the defeat screen, restart, the settings and
a mobile touch placement. It reads `snapshot()` after each step and records console errors,
page errors and failed requests. `docs/INTEGRATION.md` holds the playthrough JSON.

## 8. Testing strategy

- **Vitest** runs in jsdom with `tests/**/*.test.ts`.
- At the last check (re-run on 2026-11-26 during this wave), the suite has **17 files and 216
  tests, all passing**.
- Coverage by area:
  - `tests/map.test.ts`: map parsing, lane validation, buildable cells.
  - `tests/rules/path.test.ts`: leftover-carry movement, the four-corner path.
  - `tests/rules/targeting.test.ts`: all five modes and the tie-break.
  - `tests/rules/build.test.ts`, `events.test.ts`, `waves.test.ts`, `combat.test.ts`: economy,
    phases, spawning, armour, splash, slow, chain, leaks and endings.
  - `tests/rules/save.test.ts`: valid read, unversioned migration, corrupt JSON, newer version
    and storage that throws.
  - `tests/data.test.ts`: data schema, counter coverage, preview presence.
  - `tests/ui/**`: render, keyboard, modal, accessibility, contrast and injection.
  - `tests/audio/**`: volume curve, mute maths, sound list, engine unlock and music scheduler.
- **Curve check.** `node tools/build-td-spec.mjs` converts the game data to the checker spec.
  `python3 tools/td_curve_check.py tools/td_spec.json` reports `0 errors`, a mean pressure of
  0.71 early and 0.73 late, and three breather waves. The output is in `docs/BALANCE.md`.
- **Browser proof.** Playwright launches system Chrome and runs `tools/integration/verify.mjs`.
  The helper `tools/dev/shot.mjs` takes screenshots and fails on a console or page error.
- The unit tests do not prove the browser render, the audio mix or touch input. Those need the
  Playwright pass and the QA report.

## 9. Performance approach

- **Board.** Terrain is stamped once into a single `RenderTexture`: 600 cells at create time.
  The board is never rebuilt per frame. The backdrop is one image. The village is one sprite.
- **Snow.** 22 flakes in a capped layer. Reduced motion disables the layer.
- **Projectiles.** Sprites are pooled per texture key. The pool grows only when needed and
  unused sprites are hidden. A projectile does not allocate an image after the first shots.
- **Effects.** The `SpritePool` primitive keeps a fixed pool per effect key. A busy frame
  reuses the oldest instance instead of allocating.
- **Game feel.** The wave-4 modules use fixed pools: 3 sell collapses, 8 rings, 64 sparks,
  20 labels and 24 trail ghosts. Reduced motion turns them off or removes their motion.
- **Enemies and towers.** One sprite per entity id, reused across frames. Shadows and damaged
  health bars use two shared `Graphics` objects, cleared and redrawn from the snapshot.
- **Snapshot cadence.** The scene takes one snapshot per update and syncs the sprites. The
  overlay polls at 10 Hz, not per frame. A snapshot is a small plain object, not the run state.
- **Depth.** One depth value per object by ground line, so the renderer sorts cheaply and tall
  towers overlap enemies correctly.
- `integration-3` measured 60.2 fps during wave 13, the 54-enemy rush, on the reference scene.
  The method and the JSON are in `docs/INTEGRATION.md`. The QA pass re-measures.

## 10. Known gaps

1. **No prep clock in the snapshot.** The rules own a 20-second prep clock and auto-start the
   wave at zero. `GameSnapshot` has no field for the remaining time, so the overlay shows no
   countdown. The UI shows Start wave and Call early instead.
2. **Curve checker spec bridge.** The upstream `td_curve_check.py` reads a self-contained spec,
   not the game data. `tools/build-td-spec.mjs` converts the three data files to
   `tools/td_spec.json`. The checker is a curve model, not a simulation. `docs/BALANCE.md`
   section "Model limits" records what it does not model.
3. **Mobile board size.** `Scale.FIT` keeps the 1280x800 logical canvas. At 375x667 the canvas
   is about 375x234, so the board is about 281x187, and the bottom sheet covers part of it.
   The overlay is correct; the small board is a scene-side limit.
4. **Overlay data access.** The snapshot has no tower catalog, settings or wave table. The
   overlay reads `towers.json`, `waves.json` and the save directly, with optional overrides for
   tests and the demo.
5. **Gallery scene.** `GalleryScene` is not registered in `src/main.ts`. It boots only from
   `tools/assets/gallery.html`, so it cannot leak into a player build.
6. **Audio in the headless check.** The Playwright run proves a silent console and a running
   context. It cannot judge the mix, because the headless browser has no speaker.
