# Hearthlight integration

Status: wave 3 (`integration-3`), 2026-11-26. Owner: `src/main.ts`, `src/scenes/**`. This
document records the wiring, the render seams, the contract gaps and the verification output.

## 1. Files and responsibility

| File | Responsibility |
|---|---|
| `src/main.ts` | One Phaser game, one audio engine on the registry, boot settings, first-gesture unlock, canvas label. |
| `src/scenes/BootScene.ts` | Loads the 39 runtime textures with a progress bar, shows a load-error screen, starts the menu. |
| `src/scenes/MenuScene.ts` | Hearthlight menu: backdrop, title, premise, best run, Start, controls, audio state. |
| `src/scenes/PlayScene.ts` | Owns the run, the one `UIState`, the actions, the input, the update loop, the debug handle and the flow. |
| `src/scenes/render/assets.ts` | Runtime key list, texture lookups, palette helper, the frost-to-bell projectile map. |
| `src/scenes/render/audio.ts` | Returns the one audio engine from the game registry. |
| `src/scenes/render/theme.ts` | Applies reduced-motion and colourblind classes to `<html>`. |
| `src/scenes/render/board.ts` | Backdrop, one stamped terrain `RenderTexture`, village sprite, placement hover and ghost. |
| `src/scenes/render/windows.ts` | The 20 village panes: dark covers and a smoke puff per lost window. |
| `src/scenes/render/towers.ts` | Tower sprite map, tier textures, range ring and selected ring. |
| `src/scenes/render/enemies.ts` | Enemy sprite map, flying lift and shadow, damaged health bars, slow tint. |
| `src/scenes/render/projectiles.ts` | Projectile pools per texture, rotation, no per-shot allocation. |
| `src/scenes/render/fx.ts` | `SpritePool`: the cheapest pooled effect primitive, one image per effect key. |
| `src/fx/FxLayer.ts` (+ `src/fx/**`) | Game-feel recipes: trauma shake, hit-stop, sparks, rings, trails, labels, banner, ending wash. |
| `src/scenes/render/snow.ts` | 22 drifting flakes, capped and disabled under reduced motion. |
| `tools/integration/verify.mjs` | Playwright proof: menu, build, 20 waves, victory, defeat, restart, menu, settings, mobile, FPS. |
| `tools/integration/audio-context.mjs` | Playwright proof for A10: no context before a gesture, exactly one running context after one click. |
| `tools/integration/keyboard.mjs` | Playwright proof: mouse-free place, cycle, upgrade and sell, plus the three menu audio labels. |
| `docs/screenshots/integration-*.png` | Evidence images listed in section 6. |

## 2. Flow

1. `main.ts` reads the save, applies the root classes, creates the one audio engine and seeds the
   game registry. It adds one pointer listener and one key listener. The first gesture unlocks
   audio and the engine starts the music. Phaser runs with `audio: { noAudio: true }`, so it
   never creates an AudioContext of its own.
2. `BootScene` loads every runtime key. A missing key shows an error screen. Success starts the
   menu.
3. `MenuScene` shows the best run from the save. Start or Enter unlocks audio, plays `uiClick`
   after the resume, and starts `play`.
4. `PlayScene.create` calls `createRun({})` once, builds the world, creates the actions and mounts
   the overlay once. It attaches `window.__td`.
5. Each update clamps `delta` to 0.1 s, calls `stepRun`, sends events to audio and effects, reads
   one `snapshot`, and syncs the sprites. The overlay polls the same snapshot.
6. Wave 20 clear stops the step and shows the dawn modal. Zero windows stops the step and shows
   the defeat modal. Restart from either modal resets the run in place. Menu leaves the scene and
   the shutdown hook removes the overlay and the debug handle.

## 3. Player actions

- Click a build card, or press 1 to 4, to arm a tower.
- Click a buildable cell to place it. The red ghost and the game toast refuse a bad cell.
- Click a placed tower to open its panel. Click empty ground to close it.
- Press U to upgrade, S to sell, T to cycle targeting and F to cycle speed.
- Press Space to call the next wave early during build.
- Press Escape to cancel placement, or to pause when nothing is armed.
- Use the settings screen for volumes, mute, reduced motion and colourblind mode.

## 4. Wiring

### Rules to scene

`PlayScene` imports only the rules API and `src/game/rules/debug.ts`. It never imports the rules
internals. The scene never re-implements targeting, economy or wave logic.

### Events to audio and effects

| Event | Scene reaction |
|---|---|
| `towerFired` | Shot sound by `typeId`; rate-limited per id. |
| `hit` | `fx.hit`, or `fx.explosion` for cider; `impact` or `explosion` sound. |
| `slow` | `fx.slow`. |
| `kill` | `enemyDeath`; boss kill adds camera trauma. |
| `leak` | `fx.leak` at the enemy, a pane puff in the windows module, `leak` sound, trauma. |
| `waveStart`, `waveClear` | Wave sounds. The engine ducks and unducks its own music. |
| `build`, `upgrade`, `sell` | Matching sounds. The action does not play them. |
| `victory`, `defeat` | Stop the step, play the ending, keep the board and let the modal show. |
| `storyBeat`, `spawn` | The overlay reads the beat from the snapshot; sprites already sync from it. |

`playSound(id, gapMs, now)` rate-limits every id. A debug `fastForward` returns many events at one
real instant, so the gap keeps the mixer inside the audio design's guidance.

### UI to rules

The `UIActions` object is a set of thin wrappers. Each wrapper calls the rules function and
returns its `Result` unchanged. `selectTowerType` writes `uiState.placingType`. `placeAtCell`
places the armed type. `setSetting` writes the save, updates audio and applies the root classes.
`restart` calls `resetRun` in place. `toMenu` starts the menu scene.

The overlay is mounted once, from `#ui`. On a shutdown it is cleaned up. A canvas tower click sets
`uiState.selectedTowerId` and dispatches `hearthlight:select-tower` on `#ui`. The overlay's `[`
and `]` keys dispatch `hearthlight:cycle-tower`; the scene cycles the selection in stable id order,
clears the armed placement, and selects through `selectTower`.

## 5. Rendering

### Layers

| Depth | Layer |
|---|---|
| -20 | Backdrop |
| 0 | Stamped terrain `RenderTexture` (600 cells, built once) |
| 1 | Board frame |
| 2 | Village sprite |
| 3 | Dark window covers |
| 4 | Tower range ring |
| 9 | Flying shadows |
| 80..720 | Towers and enemies, depth by ground line |
| 900 | Selected tower ring |
| 950 / 951 | Placement highlight and ghost |
| 1800 | Snow |
| 2000 | Projectiles |
| 2100 | Health bars |
| 3000 | Event effects |

### Restart and teardown

`resetRun` creates a fresh run, clears every view and the window covers, resets the camera, and
refreshes the snapshot. It updates `__td.run`. The overlay is never remounted on a restart, so a
double mount cannot occur. The shutdown hook removes the overlay, clears the toast timer and
deletes `window.__td`.

## 6. Verification

Commands:

```bash
npm run typecheck
npm test
npm run build
npm run dev -- --port 5174 --strictPort
node tools/integration/verify.mjs
node tools/integration/audio-context.mjs
node tools/integration/keyboard.mjs
```

Results on 2026-11-26:

- `npm run typecheck`: pass.
- `npm test`: 17 files, 216 tests, all pass.
- `npm run build`: pass. `dist/assets/index-BwDy195I.js` is 1486 kB, gzip 395 kB.
- `node tools/integration/verify.mjs`: exit 0.
- `node tools/integration/audio-context.mjs`: pass. Before the gesture: 0 AudioContext
  instances, engine `uninitialized`, music silent. After one click on Start: 1 context, state
  `running`, engine unlocked, music playing. One SFX call, no console or page error.
- `node tools/integration/keyboard.mjs`: pass. 1 arms, arrows move, Enter places at 1,1. `]`
  selects `t000001` and the panel shows Lantern Post. U upgrades to tier II. S sells and clears
  the selection. The menu labels read "Audio: starts on your first click", "Audio: on" and
  "Audio: muted".

Playthrough JSON (trimmed):

```json
{
  "steps": ["menu", "start:build:wave-1", "build:10-towers+selected",
    "start-wave:1", "...", "wave-5-mid-combat:wave-5:enemies-5",
    "...", "start-wave:20", "end:victory:wave-20:windows-20",
    "defeat:windows-0", "modal-restart:clean", "menu-round-trip:clean",
    "interactive:place-refuse-upgrade-start-pause",
    "debug-api:gold-skip-fastforward-reset-spawn-kill-win",
    "settings:mute-reduced-motion-persist", "mobile:sheet-hidden",
    "mobile:touch-place:2->3", "pass"],
  "phases": {
    "start": { "booted": true, "phase": "build", "wave": 1, "gold": 220, "windows": 20 },
    "victory": { "phase": "victory", "wave": 20, "windows": 20, "towers": 10 },
    "defeat": { "beforeEnemies": 20, "beforeWindows": 20, "phase": "defeat", "windows": 0 },
    "restart": { "phase": "build", "wave": 1, "windows": 20, "towers": 0,
      "enemies": 0, "overlays": 1, "legacy": true }
  },
  "selection": { "selected": true, "cleared": true },
  "fps": 60.2,
  "mobileTouch": true,
  "consoleErrors": [],
  "pageErrors": [],
  "failedRequests": []
}
```

The frame sample runs for 3 s during wave 13, the 54-enemy rush. It reports 60.2 fps. The measured
run has no console error, no page error and no failed request. A touch tap on the 390x844 board
places a tower (2 -> 3 towers).

Screenshots, at 1280x900 unless noted:

| File | Shows |
|---|---|
| `docs/screenshots/integration-menu.png` | Menu: backdrop, title, premise, Start, controls, audio state. |
| `docs/screenshots/integration-build.png` | Ten towers, a selected tower with range and selection rings, tower panel. |
| `docs/screenshots/integration-wave.png` | Wave 5 mid-combat: five enemies, cider splash effects, lit village. |
| `docs/screenshots/integration-victory.png` | Dawn modal, wave 20, 20/20 windows. |
| `docs/screenshots/integration-defeat.png` | Defeat modal, 0/20 windows, every pane dark. |
| `docs/screenshots/integration-mobile.png` | 390x844, compact sheet hidden by the Show/Hide control. |

## 7. Contract gaps and resolutions

1. **Frost projectile kind.** `towers.json` sets `projectileKey: "proj.bell"`. The rules emit the
   kind `bell`, and the art key is `proj.bell`. The lookup in `src/scenes/render/assets.ts` maps
   `bell` straight through. No alias remains.
2. **Canvas label.** `index.html` has no label on the canvas. Phaser creates the canvas, so it
   cannot be labelled statically. `src/main.ts` sets `role="img"` and an aria-label after the game
   is created. `index.html` was not edited.
3. **No prep clock in the snapshot.** The scene does not show a countdown. The rules auto-start at
   zero. The overlay's Start and early-call buttons stay the honest controls.
4. **Action events flush on the next step.** The rules queue `build`, `upgrade` and `sell`. The
   scene plays their sounds when `stepRun` returns them. The action wrapper never synthesizes a
   duplicate.
5. **Overlay selection.** The overlay tracks new towers itself. The scene shows its range ring and
   selected ring only for a canvas-selected tower or a hovered tower. This follows the UI
   contract; no new UI export was needed.
6. **`fx.leak` for window loss.** The contract's effects cover a leak. The windows module calls
   `FxLayer.windowLost`, which reuses `fx.leak` at half scale. The set has no separate smoke key.

## 8. Notes for polish-4

Seams ready to extend:

- `src/fx/FxLayer.ts` owns the recipes; `src/scenes/render/fx.ts` is the `SpritePool` primitive.
  Add a recipe in `src/fx`, then call it from `PlayScene.handleEvents`.
- `TowerRenderer`, `EnemyRenderer` and `ProjectileRenderer` each keep their own sprite map or pool.
  Add juice (recoil, squash, trails) inside these modules.
- `VillageWindows.setCount` is the only window writer. Keep the pane rectangles and the one puff
  per lost window.
- `FxLayer.applyShake` owns the trauma value and its decay. Tune it in `src/fx/FxLayer.ts`.
  Reduced motion already disables shake, hit-stop, trails and squash.
- `SnowLayer` is capped at 22 flakes and toggles with reduced motion.
- The deployment plan in `verify.mjs` is a merge-cluster defence. The boss dies and the run ends
  with 20/20 windows.

Weak spots:

- Wave 5 is easy for a tier-3 defence, so the mid-combat frame shows about five enemies. A richer
  frame would need weaker towers or a later wave.
- The mobile board is small because of `Scale.FIT`. Layout changes are a scene-side concern.
- Audio runs in a headless browser with no speaker. The verification proves no error and a clean
  console, not the mix.

## 9. Notes for qa-5

`window.__td` has the contract shape. It exists only while `play` is active. It is removed on
menu entry.

```js
const td = window.__td;
td.giveGold(1000);
td.placeTower('lantern', { c: 7, r: 4 });
const state = td.snapshot();          // phase, gold, windows, towers, enemies, ...
td.startWave();                       // only valid in build
td.fastForward(10);                   // simulates 10 real seconds; events are handled
td.skipToWave(10);                    // build at wave 10
td.spawn('banshee', 'north');         // one enemy on a lane
td.killAll();                         // remove enemies, no bounty
td.leakAll();                         // leak enemies; can end the run
td.winWave();                         // clear the current wave
td.reset();                           // fresh run, same scene and overlay
```

`fastForward` processes audio, FX, window loss and ending events. `reset` is synchronous. The
overlay stays mounted once. Use `docs/screenshots/integration-*.png` as the integration baseline.
