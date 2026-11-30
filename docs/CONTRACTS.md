# Hearthlight contracts

Status: wave 1 (foundation-1), 2026-11-26. This document is the single source for every
wave-2 agent. Do not change a signature or a data shape without telling the coordinator.

## 1. Module map and file ownership

The project is a Phaser 4.2.1 + TypeScript + Vite 8.4 web game. The rules are plain
TypeScript with no Phaser import. Scenes draw state and send actions. The HTML overlay owns
the HUD and menus.

### Foundation (done, frozen)

| Path | What it is |
|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `.gitignore`, `.editorconfig` | Scaffold and scripts. |
| `src/main.ts` | One `Phaser.Game`, scenes `boot`, `menu`, `play`; `window.game` exposed. No physics. |
| `src/game/types.ts` | Every shared type and the event, snapshot and save contracts. Frozen. |
| `src/game/config.ts` | Constants, palette, `cellToWorld`, `worldToCell`, `worldLanes`. Frozen. |
| `src/game/fiction.ts` | Title, keepers, enemy names, story beats, victory and defeat lines. Frozen. |
| `src/game/map.ts` | `parseMap`, `pathCells`, `pathCellList`, `buildableAt`, `laneLength`, `laneLengths`, `cellKey`. Frozen. |
| `src/game/data/map.json` | The Emberwick map (30 x 20). Frozen. |
| `src/game/data/index.ts` | Typed access to `map.json`, `towers.json`, `enemies.json`, `waves.json`. Frozen; the JSON content is owned by wave-balance-2. |
| `src/scenes/BootScene.ts`, `MenuScene.ts`, `PlayScene.ts` | Wave-1 placeholder scenes. `PlayScene` is replaced by integration-3. |
| `src/scenes/GalleryScene.ts` | Placeholder scene with key `gallery`; not registered. Owned by art-2. |
| `src/game/rules/index.ts`, `src/game/rules/save.ts` | Typed stubs. Owned by core-rules-2. |
| `src/ui/index.ts` | UI contract and placeholder `mountUI`. Owned by ui-2. |
| `src/audio/index.ts` | Audio contract and silent stub. Owned by audio-2. |
| `src/types/global.d.ts` | `window.game` and `window.__td` declarations. |
| `tests/map.test.ts` | Map validation tests. |
| `docs/SKILLS.md` | Skill provenance and routing trace. |
| `.claude/skills/**` | Vendored Apache-2.0 skills. Do not edit. |
| `.venv/`, `requirements.txt` | Python 3 + Pillow 13.0.0 for the asset report scripts. |

### Wave 2 ownership

| Agent | Owned paths | Do not edit |
|---|---|---|
| `core-rules-2` | `src/game/rules/**`, `tests/rules/**` | `src/game/types.ts`, data, scenes, UI, audio |
| `wave-balance-2` | `src/game/data/waves.json`, `towers.json`, `enemies.json`, `tests/data.test.ts`, `tools/td_curve_check.py`, `docs/BALANCE.md` | `map.json`, rules, scenes, UI, audio |
| `art-2` | `assets/**`, `tools/assets/**`, `src/scenes/GalleryScene.ts`, `docs/ART.md`, `docs/asset-manifest.json` | rules, data content, UI, audio |
| `ui-2` | `src/ui/**`, `src/styles/**`, `tests/ui/**`, `docs/UI.md` | rules, data, scenes, audio |
| `audio-2` | `src/audio/**`, `tests/audio/**`, `docs/AUDIO.md` | rules, data, scenes, UI |

Wave 3 `integration-3` owns `src/main.ts`, `src/scenes/BootScene.ts`, `MenuScene.ts`,
`PlayScene.ts` and the `window.__td` attachment. Wave 4 `polish-4` owns `src/fx/**` and edits
`PlayScene.ts`. Wave 4 `docs-4` owns the README and the final docs. Wave 5 `qa-5` owns
`docs/QA.md`, `docs/screenshots/**`, `tools/qa/**`.

Rules for every agent:

- Edit only your paths. Report a needed contract change to the coordinator.
- Keep the rules free of Phaser and DOM imports. Keep scenes free of game rules.
- No TODO, skipped test, stub test, `.only` or empty branch in shipped code. A wave-1 stub
  must either throw a clear message or no-op clearly, and wave 2 must replace it.
- `tools/assets/` is absent on purpose. `art-2` creates it. Do not create
  `tools/assets/generate.mjs` before art-2.

### Vite asset serving

`vite.config.ts` sets `publicDir: 'assets'` and `base: './'`. An asset at
`assets/tower.lantern.t1.png` is loaded with
`this.load.image('tower.lantern.t1', `${import.meta.env.BASE_URL}tower.lantern.t1.png`)`.
In dev, `BASE_URL` is `/`. In the build, it is `./`. Do not invent a different URL scheme.

## 2. Data schemas and complete examples

Every data file is UTF-8 JSON. `towers.json`, `enemies.json` and `waves.json` are top-level
arrays. `map.json` is one object. The wave-1 files for towers, enemies and waves are `[]`.

Canonical ids:

- Towers: `lantern`, `cider`, `frost`, `spear`.
- Enemies: `barghest`, `night-rider`, `barrow-knight`, `banshee`, `goblin`,
  `horned-hunter`.
- Keepers: `wren`, `osric`, `maren`, `aldous`.
- Waves: exactly 20. Wave 20 includes `horned-hunter`.

Rules for the three content files:

- `TowerDef.tiers` has exactly three entries, tier 1 to tier 3.
- `TowerDef.tiers[0].upgradeCost` is 0. The build cost is `TowerDef.cost`.
- The top-level `damage`, `range` and `fireRate` must equal `tiers[0]`.
- `EnemyDef.hp` is the base HP at wave 1. The rules do not rescale it per wave; balance
  comes from wave composition and counts. This keeps the curve checker and the game aligned.
- `EnemyDef.armor` is a damage-reduction fraction in `[0, 1)`. Effective damage is
  `damage * (1 - armor)` unless the tower pierces armour.
- Every enemy has at least one counter tower. Every tower has a role. Every wave has a
  preview through the next wave. `horned-hunter` costs 5 windows.
- Leave `storyBeat` out of `waves.json`. The rules read the three beats from
  `src/game/fiction.ts` by wave index. `WaveDef.storyBeat` exists only as a data override.

### towers.json

```json
[
  {
    "id": "lantern",
    "name": "Lantern Post",
    "keeper": "wren",
    "keeperLine": "I will set the lantern where the road turns.",
    "role": "Cheap single-target light bolts. Good against every enemy.",
    "cost": 60,
    "range": 112,
    "damage": 12,
    "fireRate": 1.6,
    "projectileSpeed": 520,
    "targetsAir": true,
    "armorPierce": false,
    "projectileKey": "proj.lantern",
    "tier": ["Lantern Post", "Lantern Post II", "Lantern Post III"],
    "tiers": [
      { "upgradeCost": 0, "damage": 12, "range": 112, "fireRate": 1.6, "label": "Lantern Post" },
      { "upgradeCost": 55, "damage": 20, "range": 128, "fireRate": 1.8, "label": "Lantern Post II" },
      { "upgradeCost": 90, "damage": 32, "range": 144, "fireRate": 2.0, "label": "Lantern Post III" }
    ]
  }
]
```

Optional fields: `splashRadius` (number, world px), `slow` (`{ "factor": 0.55,
"duration": 2.2 }`), `chain` (`{ "jumps": 2, "falloff": 0.7 }`). The values above are shape
examples; wave-balance-2 owns the tuning.

### enemies.json

```json
[
  {
    "id": "barghest",
    "name": "Barghest",
    "hp": 60,
    "speed": 60,
    "armor": 0,
    "bounty": 8,
    "flying": false,
    "windowsCost": 1,
    "radius": 10,
    "spriteKey": "enemy.barghest",
    "cardKey": "card.barghest"
  }
]
```

The Horned Hunter uses `"windowsCost": 5`, high `hp`, and the same schema.

### waves.json

```json
[
  {
    "index": 1,
    "groups": [
      { "enemy": "barghest", "count": 8, "spacing": 0.9 }
    ],
    "clearBonus": 30,
    "previewTag": "Hounds"
  }
]
```

`WaveGroup.delay` is optional. For the first group it is seconds after wave start. For a
later group it is seconds after the previous group's last spawn. The first enemy of a group
spawns at the group start. A group of `count` enemies with `spacing` seconds therefore spans
`(count - 1) * spacing` seconds after its first spawn.

### map.json

The game uses `src/game/data/map.json`. Its geometry is fixed:

- grid 30 x 20, tile 32, origin (0, 80);
- north lane waypoints: `(-1,3) (0,3) (6,3) (6,7) (12,7) (12,2) (17,2) (17,7)
  (24,7) (24,11) (28,11)`, walked length 47 cells;
- south lane waypoints: `(-1,17) (0,17) (6,17) (6,12) (12,12) (12,17) (18,17)
  (18,12) (24,12) (24,11) (28,11)`, walked length 45 cells;
- village cells c26..29, r9..14; `windows` 20; exit (28,11);
- blocked cells: `(3,10) (3,11) (9,14) (15,6) (21,4) (27,4) (2,5) (20,10)
  (10,1) (5,19)`.

Waypoints are sparse. `pathCellList(map)` expands each straight segment into every crossed
cell. The two lanes share the junction (24,11) and one merged tail from (24,11) to the exit.
`parseMap` validates that shared cells form one common tail that ends at the exit.

A smaller complete map that passes the same parser:

```json
{
  "version": 1,
  "grid": { "cols": 12, "rows": 8, "tile": 32 },
  "origin": { "x": 0, "y": 80 },
  "lanes": [
    {
      "id": "north",
      "name": "North Road",
      "spawnSide": "north",
      "cells": [
        { "c": -1, "r": 2 }, { "c": 0, "r": 2 }, { "c": 6, "r": 2 },
        { "c": 6, "r": 5 }, { "c": 10, "r": 5 }
      ]
    },
    {
      "id": "south",
      "name": "South Road",
      "spawnSide": "south",
      "cells": [
        { "c": -1, "r": 6 }, { "c": 0, "r": 6 }, { "c": 6, "r": 6 },
        { "c": 6, "r": 5 }, { "c": 10, "r": 5 }
      ]
    }
  ],
  "village": {
    "cells": [
      { "c": 9, "r": 4 }, { "c": 10, "r": 4 }, { "c": 11, "r": 4 },
      { "c": 9, "r": 5 }, { "c": 10, "r": 5 }, { "c": 11, "r": 5 }
    ],
    "windows": 20,
    "exit": { "c": 10, "r": 5 }
  },
  "blocked": [{ "c": 2, "r": 4 }]
}
```

### Derived map helpers

- `parseMap(raw)` throws an `Error` whose message starts with `Invalid map:` on bad data.
- `pathCells(map)` returns a `Set` of `"c,r"` keys for every crossed board cell.
- `pathCellList(map)` returns the same cells in lane order, without duplicates.
- `buildableAt(map, cell)` is false on a lane, in the village, on a blocked cell or off-board.
- `laneLengths(map)` returns the walked length per lane id.
- `laneLength(map)` returns the shortest lane length in cells. Emberwick returns 45.
- `cellKey(cell)` returns `"c,r"`.
- `cellToWorld(cell)` returns the centre of the cell in world pixels. `worldToCell(point)` is
  its inverse.
- `worldLanes(map)` returns every lane as `{ id, name, points }` with world-space centres.

## 3. Rules API semantics

Signatures are fixed in `src/game/rules/index.ts`. Wave 2 replaces the bodies and keeps the
signatures.

```ts
createRun(opts: RunOptions): RunState
startWave(run): Result
callWaveEarly(run): Result
placeTower(run, typeId: string, cell: Cell): Result
upgradeTower(run, towerId: string): Result
sellTower(run, towerId: string): Result
setTargeting(run, towerId: string, mode: TargetingMode): Result
setSpeed(run, speed: Speed): void
setPaused(run, paused: boolean): void
stepRun(run, realDtSeconds: number): RunEvent[]
snapshot(run): GameSnapshot
getPreview(run): WavePreview | null
```

`RunState` is opaque. The rules module casts its own internal object to it. No other module
reads its fields.

### Time and determinism

- `stepRun` takes **real** seconds. It multiplies by `run.speed` (`1`, `2` or `3`) to get
  game seconds.
- While `run.paused` is true, `stepRun` returns `[]` and advances no game time.
- Advance the game in fixed ticks of `1 / 120` game seconds with a leftover accumulator.
  This makes 1x/2x/3x use the game clock, not the frame rate.
- Clamp an incoming `realDtSeconds` to 0.25 seconds. The scene also clamps frame delta to
  0.1 seconds.
- No `Math.random` in `src/game/rules/**`. Create one seeded RNG from `RunOptions.seed`
  (default 1). Use it for every random choice. Tests must be repeatable from the seed.
- `stepRun` returns events in a stable order: spawn, towerFired, hit, slow, kill, leak,
  waveClear, storyBeat, victory, defeat. The order inside one tick follows entity id order
  when two events do not depend on each other.
- `snapshot(run)` returns a fresh plain object. The caller may keep it; later ticks must not
  mutate it.

### Phases and waves

- `createRun` starts in `build`, `waveIndex = 1`, `gold = START_GOLD`, `windows = 20`,
  `speed = 1`, `paused = false`.
- Each build phase has a prep clock of `PREP_SECONDS = 20` **game** seconds. The player may
  start early. When the clock reaches 0, the next wave starts automatically with no bonus.
- `startWave` is valid only in `build`. It starts the next wave and awards no bonus.
- `callWaveEarly` is valid only in `build` while the prep clock is above 0. It starts the
  next wave and awards
  `min(EARLY_CALL_CAP, floor(EARLY_CALL_GOLD_PER_SEC * prepRemaining))` gold. The cap is 60
  and the rate is 2 gold per second.
- A wave is clear when every group has finished spawning and no enemy remains. Award
  `clearBonus` and emit `waveClear`, even when the wave leaked. Then:
  - after wave 20: `phase = 'victory'`, emit `victory`;
  - otherwise: `waveIndex += 1`, `phase = 'build'`, reset the prep clock and begin the
    next preview.
- If `windows` reaches 0, set `phase = 'defeat'`, stop all updates and emit `defeat`. Do not
  spawn more enemies.
- During `victory` or `defeat`, `stepRun` returns `[]`.
- `waveIndex` is 1-based and names the current wave in `wave`, or the next wave in `build`.
- `getPreview(run)` returns the next wave in `build`, or the following wave during `wave`.
  It returns null on the last wave during `wave`, and on victory/defeat.

### Spawning

- Groups spawn in array order. Each group spawns `count` enemies with `spacing` seconds
  between spawns. The first spawns at the group start after its `delay`.
- Spawn on the game clock with a leftover accumulator. A fast-forward must not drop spawns.
- Spawn at the lane's off-board first waypoint. Emit `spawn` with the world position.
- `EnemyState.progress` starts at 0 at the off-board point.

### Movement and leaks

- Each tick, move an enemy by `speed * slowFactor * tickSeconds` world pixels.
- Use the leftover-carry walk from `tower-defense/references/balancing.md` section 1. Spend
  the whole step; carry the remainder past a waypoint. Never stop at a corner.
- When the enemy passes the last waypoint, remove it, decrement `windows` by
  `windowsCost`, increment `stats.leaks` and `stats.leakedThisWave`, and emit `leak` with
  `windowsLeft`. Award no bounty. Clamp windows at 0.
- `progress` is the distance travelled in world pixels. Snapshot `x` and `y` are the world
  position of the enemy centre.

### Targeting

Filter the enemies by range and by air:
- a tower with `targetsAir = false` skips flying enemies;
- range is the current tier's range, measured from the tower cell centre to the enemy
  centre.

Pick one target with the mode:

| Mode | Picks |
|---|---|
| `first` | largest `progress` |
| `last` | smallest `progress` |
| `closest` | smallest distance to the tower |
| `strongest` | largest current `hp` |
| `weakest` | smallest current `hp` |

Tie-break in this order: larger progress, then smaller entity id string. Default mode is
`first`.

### Projectiles, damage and effects

- A tower fires when `cooldown <= 0`, has a target, and the phase is `wave` (towers also fire
  during a wave while paused? No: paused stops `stepRun`; no firing occurs). Set
  `cooldown = 1 / fireRate`. Emit `towerFired`.
- A projectile homes on its target at `projectileSpeed` world pixels per second. If the
  target dies or leaks, it continues to the last known point. For a splash tower, apply the
  splash there. For a single-target tower, remove it at that point.
- A hit applies when the projectile is within the target's radius plus 2 px, or at the last
  known point. Emit `hit` with the damage.
- Armour: `effectiveDamage = damage * (1 - armor)`, clamped at 0. If `armorPierce` is true,
  use `damage` unchanged. Round the final damage to an integer? Keep floats internally; the
  snapshot may show integers. Document the choice in code.
- Splash: every enemy within `splashRadius` of the impact takes the projectile damage.
  Ground-only towers still splash only the enemies they can target.
- Slow: apply `factor` and `duration` seconds. If the enemy is already slowed, use the lower
  factor (stronger) and the longer remaining time. Emit `slow` when the effect is applied
  or refreshed. When `slowRemaining` reaches 0, `slowFactor` returns to 1.
- Chain: after the primary hit, jump to the nearest enemy not yet hit within the tower's
  current range of the last hit. Repeat up to `jumps` extra targets. Multiply damage by
  `falloff` per jump. Emit one `hit` per target.

### Economy

| Rule | Value |
|---|---|
| Start gold | `START_GOLD = 220` |
| Build | `TowerDef.cost`; refuse when gold is short or the cell is not buildable/occupied |
| Upgrade | next tier's `upgradeCost`; refuse when gold is short, the tower is tier 3, or the id is unknown |
| Sell | `floor(totalSpent * SELL_REFUND)`, `SELL_REFUND = 0.7`; `totalSpent` is build cost plus every upgrade cost paid |
| Kill bounty | `EnemyDef.bounty` on kill |
| Wave clear | `WaveDef.clearBonus` |
| Early call | `min(60, floor(2 * prepRemaining))` |
| Leak | no bounty; lose `windowsCost` windows |

`placeTower` is refused when `typeId` is unknown, gold is short, the cell is off-board, on
a lane, in the village, blocked, or already occupied. `upgradeTower` and `sellTower` are
refused for an unknown id. `setTargeting` is refused for an unknown id or mode. Give each
refusal a short player-facing `reason`.

### Run end and best

- On victory or defeat, update the in-memory best: if the reached wave is greater than the
  stored best wave, take the wave and the remaining windows. If the wave is equal and the
  windows are greater, take the windows. Call `saveBest` (wave 2 implements it).
- `snapshot.best` is the current in-memory best, including the run that just ended.
- `snapshot.message` is a short status message with `text` and `tone` (`info`, `warn` or
  `good`). A new message replaces the old one. Clear it after 2.5 game seconds.
- `snapshot.storyBeat` is the text for wave 1, 10 or 20 while that wave runs. Clear it when
  the wave clears. Emit one `storyBeat` event at wave start.

### Save API

`src/game/rules/save.ts` exports:

```ts
loadSave(storage?: StorageLike): SaveData
saveSettings(settings: Settings, storage?: StorageLike): void
saveBest(best: BestRecord, storage?: StorageLike): void
migrateSave(raw: unknown): SaveData
DEFAULT_SAVE: SaveData
DEFAULT_SETTINGS: Settings
```

Wave 1 returns defaults and no-ops. Wave 2 implements storage, migration and corrupt
fallback. Section 9 fixes the shape.

## 4. Events and payloads

Every event has `type`. Positions are world pixels. Angles are radians.

| Event | Payload |
|---|---|
| `waveStart` | `waveIndex`, `totalWaves` |
| `waveClear` | `waveIndex`, `bonus` |
| `spawn` | `enemyId`, `typeId`, `laneId`, `x`, `y` |
| `towerFired` | `towerId`, `typeId`, `projectileKind`, `x`, `y`, `angle`, `targetId` |
| `hit` | `projectileKind`, `enemyId`, `x`, `y`, `damage` |
| `kill` | `enemyId`, `typeId`, `x`, `y`, `bounty` |
| `leak` | `enemyId`, `typeId`, `x`, `y`, `windowsCost`, `windowsLeft` |
| `slow` | `enemyId`, `x`, `y`, `factor`, `duration` |
| `build` | `towerId`, `typeId`, `cell`, `cost` |
| `upgrade` | `towerId`, `typeId`, `tier`, `cost` |
| `sell` | `towerId`, `typeId`, `cell`, `refund` |
| `storyBeat` | `waveIndex`, `text` |
| `victory` | `waveIndex` |
| `defeat` | `waveIndex` |

`stepRun` returns movement and combat events. The action functions return `Result`; the UI
may synthesize a `build`, `upgrade` or `sell` sound from a successful action. If core-rules
chooses to return action events too, it must keep the same payloads.

## 5. Snapshot fields and units

```ts
GameSnapshot {
  phase: 'menu' | 'build' | 'wave' | 'victory' | 'defeat';
  paused: boolean;
  gold: number;
  windows: number;
  maxWindows: number;
  waveIndex: number;      // 1-based current or next wave
  totalWaves: number;     // 20
  speed: 1 | 2 | 3;
  towers: TowerSnapshot[];
  enemies: EnemySnapshot[];
  projectiles: ProjectileSnapshot[];
  preview: WavePreview | null;
  storyBeat: string | null;
  message: { text: string; tone: 'info' | 'warn' | 'good' } | null;
  stats: { kills: number; leaks: number; leakedThisWave: number };
  best: { wave: number; windows: number };
}
```

| View | Fields and units |
|---|---|
| `TowerSnapshot` | `id`, `typeId`, `name`, `tier` (1..3), `cell`, `range` (px), `targeting`, `damage`, `fireRate` (shots/s), `sellValue` (gold), `upgradeCost` (gold or null at tier 3), `canUpgrade`, `kills` |
| `EnemySnapshot` | `id`, `typeId`, `name`, `hp`, `maxHp`, `x`, `y` (world px), `progress` (lane px), `flying`, `slowed` |
| `ProjectileSnapshot` | `id`, `kind`, `x`, `y` (world px), `angle` (radians) |
| `WavePreview` | `index`, `groups` (`{ enemy, name, count, flying }[]`), `tag?`, `boss` |

`canUpgrade` is true when `tier < 3` and `gold >= upgradeCost`. `sellValue` uses
`floor(totalSpent * 0.7)`. `preview` follows the rule in section 3.

## 6. UI bridge

`src/ui/index.ts` exports the contract. Wave 2 replaces the body of `mountUI` and keeps the
exports.

```ts
interface UIServices {
  snapshot(): GameSnapshot;
  ui(): UIState;
  actions: UIActions;
}

interface UIActions {
  selectTowerType(typeId: string | null): void;
  placeAtCell(cell: Cell): Result;
  upgrade(towerId: string): Result;
  sell(towerId: string): Result;
  setTargeting(towerId: string, mode: TargetingMode): Result;
  startWave(): Result;
  callWaveEarly(): Result;
  setSpeed(speed: Speed): void;
  togglePause(): void;
  restart(): void;
  setSetting(key: SettingKey, value: SettingValue): void;
  toMenu(): void;
}

interface UIState {
  selectedTowerId: string | null;
  placingType: string | null;
  hoverCell: Cell | null;
  tooltip: string | null;
}
```

`mountUI(root: HTMLElement, services: UIServices): () => void` mounts the overlay in `#ui`
and returns a cleanup. The cleanup removes every node and listener the overlay added.

### Merge rule in PlayScene (wave 3)

PlayScene keeps the latest `snapshot()` and the latest `UIState`. On each Phaser update:
1. call `stepRun(run, clampedRealDeltaSeconds)`;
2. pass the returned events to audio and FX;
3. call `snapshot(run)`;
4. pass the snapshot and UI state to the overlay's render function.

The overlay must not call `stepRun` and must not read `RunState`. It may poll `snapshot()`
on animation frames if needed, but it must render from data, not from scene internals.

Canvas alignment: `#ui` is fixed to the viewport. The canvas is letterboxed by
`Scale.FIT`. UI-2 must align the sidebar and HUD to the canvas bounding box and re-measure
on resize. Do not assume the canvas starts at (0, 0) or fills the viewport. The menu
screenshot at 1280x900 shows the canvas offset by 50 px vertically.

### Event flow

```
DOM control -> UIActions method -> rules action -> Result
                                          |
                                          +-- ok: next snapshot shows the change
                                          +-- refused: reason goes to the toast
Run clock -> stepRun -> RunEvent[] -> audio/FX -> snapshot -> overlay render
```

Failure toast: when an action returns `{ ok: false, reason }`, show `reason` in `#toast`
with `warn` styling for 2.5 seconds. Do not steal focus. A successful action clears a stale
warn toast. `snapshot.message` uses the same toast area.

### Keyboard map

| Key | Action |
|---|---|
| `1`..`4` | Select Lantern Post, Cider Barrel, Frost Bell, Silver Spear. |
| `Esc` | Cancel placement. With nothing armed, toggle pause. |
| `Space` | Start the next wave and call it early during `build`. Ignored during a wave. |
| `U` | Upgrade the selected tower. |
| `S` | Sell the selected tower. |
| `T` | Cycle the selected tower's targeting mode. |
| `F` | Cycle speed 1 -> 2 -> 3 -> 1. |

The overlay keeps focus inside an open modal. It returns focus to the previous control when
the modal closes. Critical controls need an accessible name and at least 4.5:1 text
contrast. The settings screen includes reduced motion and colourblind mode.

### Known UI gap

The snapshot has no prep-clock field. The overlay must not show a numeric countdown. The
rules may auto-start the wave at the end of the 20-second prep. Show a "Start wave" button.

## 7. Audio API

`src/audio/index.ts` exports the contract. Wave 2 keeps it and replaces the body.

```ts
type SoundId =
  | 'uiClick' | 'build' | 'upgrade' | 'sell'
  | 'shotLantern' | 'shotCider' | 'shotBell' | 'shotSpear'
  | 'impact' | 'explosion' | 'enemyDeath' | 'leak'
  | 'waveStart' | 'waveClear' | 'victory' | 'defeat';

type AudioBus = 'master' | 'sfx' | 'music';

interface AudioAPI {
  unlock(): void;
  play(id: SoundId): void;
  setBusVolume(bus: AudioBus, value01: number): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  update(settings: AudioSettings): void;
}
```

| Sound | When it plays |
|---|---|
| `uiClick` | Any UI button press. |
| `build` | A tower is placed. |
| `upgrade` | A tower gains a tier. |
| `sell` | A tower is sold. |
| `shotLantern` | `towerFired` with `typeId = lantern`. |
| `shotCider` | `towerFired` with `typeId = cider`. |
| `shotBell` | `towerFired` with `typeId = frost`. |
| `shotSpear` | `towerFired` with `typeId = spear`. |
| `impact` | A non-splash `hit`. |
| `explosion` | A Cider splash hit. |
| `enemyDeath` | `kill`. |
| `leak` | `leak`. |
| `waveStart` | `waveStart`. |
| `waveClear` | `waveClear`. |
| `victory` | `victory`. |
| `defeat` | `defeat`. |

Autoplay rule: create the `AudioContext` only after the first pointer or key gesture. Call
`unlock()` from that gesture. Do not start audio on page load. Buses are master -> sfx and
master -> music. `masterVolume`, `sfxVolume` and `musicVolume` are 0..1; convert to gain or
decibels inside the audio layer. Read mute and volumes from the save. Persist a change with
`saveSettings`. No clicks or clipping.

## 8. Asset keys, sizes and anchors

Every runtime texture has one key. The runtime file is `assets/<key>.png`. The vector source
is `assets/svg/<key>.svg` and is not loaded at runtime. `docs/asset-manifest.json` records
every key.

| Key pattern | Example | Size | Anchor |
|---|---|---|---|
| `tower.<typeId>.t<tier>` | `tower.lantern.t1` | 48 x 48 | bottom-centre (0.5, 1) |
| `enemy.<typeId>` | `enemy.barghest` | 32 x 32 | centre (0.5, 0.5) |
| `portrait.<keeper>` | `portrait.wren` | 96 x 96 | centre |
| `card.<enemyId>` | `card.barghest` | 160 x 96 | centre |
| `proj.<kind>` | `proj.lantern` | 12 x 12 | centre |
| `fx.<name>` | `fx.hit` | 64 x 64 | centre |
| `terrain.<name>` | `terrain.snow` | 32 x 32 | top-left for tiling |
| `village.square` | `village.square` | 128 x 192 (4 x 6 cells) | top-left |
| `ui.<name>` | `ui.pause` | 32 x 32 | centre |
| `backdrop.snow` | `backdrop.snow` | 1280 x 800 | top-left |

Rules:

- Tier is 1, 2 or 3.
- `kind` matches `TowerDef.projectileKey` without the `proj.` prefix, for example `lantern`.
- Village anchor: place at `cellToWorld({ c: 26, r: 9 }) - (16, 16)` to align the top-left
  with the village block.
- Expected `fx` names: `fx.hit`, `fx.explosion`, `fx.slow`, `fx.leak`. Art-2 may add names;
  list every addition in `ART.md` and the manifest.
- Expected `terrain` names: `terrain.snow`, `terrain.path`, `terrain.village`.
- Expected `ui` names: `ui.pause`, `ui.play`, `ui.speed`, `ui.gold`, `ui.window`,
  `ui.target`, `ui.sell`, `ui.upgrade`.
- The wave-1 fallbacks are `fallback.snow`, `fallback.path`, `fallback.enemy` and
  `fallback.tower`. They are built in `BootScene` and never appear in the manifest.
- Palette tokens are in `src/game/config.ts` (`PALETTE`). Art and CSS share them.

Manifest entry shape:

```json
{
  "key": "tower.lantern.t1",
  "file": "assets/tower.lantern.t1.png",
  "source": "assets/svg/tower.lantern.t1.svg",
  "width": 48,
  "height": 48,
  "anchor": "bottom-centre",
  "licence": "procedural, this repository, Apache-2.0",
  "generatedBy": "tools/assets/generate.mjs",
  "status": "checked"
}
```

## 9. Save shape, migration and corrupt fallback

Storage key: `hearthlight.save`. Current version: `SAVE_VERSION = 1`.

```json
{
  "version": 1,
  "best": { "wave": 12, "windows": 7 },
  "settings": {
    "masterVolume": 1,
    "sfxVolume": 1,
    "musicVolume": 0.7,
    "muted": false,
    "reducedMotion": false,
    "colourblind": false
  }
}
```

Rules:

- `best.wave = 0` means no completed run. `best.windows` is the windows left at that wave.
- Read: `localStorage.getItem(STORAGE_KEY)`, parse, then `migrateSave`.
- `migrateSave` never throws. A parse error, a non-object, a missing `version`, or a
  version greater than `SAVE_VERSION` returns a fresh copy of `DEFAULT_SAVE`.
- Version 0 (unversioned) is accepted when it has a settings-like object: fill every missing
  field from `DEFAULT_SETTINGS`, clamp volumes to `[0, 1]`, coerce booleans, and set
  `version = 1`.
- A corrupt save is not overwritten until the next successful save.
- `saveSettings` and `saveBest` merge with the loaded save, write under the key, and
  swallow storage exceptions (private mode, quota). The game must keep working.
- Tests: valid read, unversioned migration, corrupt JSON, newer version, storage throwing.

## 10. Debug API `window.__td`

Declared in `src/types/global.d.ts`. Wave 1 does not attach it. Wave 3 attaches it.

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

Semantics:

- `giveGold(n)` adds gold, clamped at 0.
- `spawn(enemyId, lane?)` spawns one enemy on the named lane or the north lane.
- `killAll` kills every live enemy with no bounty. `leakAll` leaks every live enemy.
- `winWave` removes every live enemy without a leak and lets the normal wave-clear path run.
- `skipToWave(n)` sets `waveIndex` to `n`, clears the field, and enters `build`.
- `fastForward(seconds)` calls the rules loop with simulated time. It must not wait.
- `reset` creates a fresh run and returns the scene to a clean state.
- QA uses this handle for the scripted playthrough. Keep it free of secrets and DOM-only
  state that a test cannot read.

## 11. Ports and dev servers

| Agent / wave | Port |
|---|---|
| foundation-1 | 5172 |
| art-2 | 5173 |
| integration-3 | 5174 |
| qa-5 | 5175 |
| polish-4 | 5176 |
| audio-2 | 5177 |
| ui-2 | 5178 |

Rules:

- Run one dev server per agent. Start it with
  `npm run dev -- --port <port> --strictPort`. Stop it when done.
- Do not use another agent's port. Do not run a second server on the same port.
- Vite preview also needs a unique port. Use `npm run preview -- --port <port + 1000>`.
- The Agentty in-app browser is disabled on this machine by the user setting
  `linkOpener: external`. Do not change that user setting. Playwright 1.65.1 is installed as
  a devDependency. Launch system Chrome with `chromium.launch({ channel: 'chrome' })`.
- Shared screenshot helper (coordinator-owned, do not edit):
  `node tools/dev/shot.mjs <url> <out.png> [width] [height] [waitMs]`. It writes a PNG,
  prints console errors and failed requests as JSON, and exits 1 on a console or page error.
- Never run `pkill agentty`. Never stop another session's server.

### Parallel wave-2 rules

Five agents edit this folder at the same time. Follow these rules:

- Do not edit `package.json` or `package-lock.json`, and do not run `npm install`. Every tool
  is installed. Report a needed dependency to the coordinator instead.
- Edit only your owned paths. If you need a change in `src/game/types.ts`, `config.ts` or
  `map.json`, report it; do not edit those files.
- Run `npm run typecheck` and your own tests (`npx vitest run <paths>`). The full suite may be
  red while another agent is mid-flight. Report that state; do not fix another agent's files.
- Do not run `npm run build`; it writes `dist/` and races. Use
  `npx vite build --outDir .check-<agent> --emptyOutDir` and delete the folder afterward.
- Dev-only demo pages are allowed inside your owned folder, for example
  `src/ui/demo.html` or `tools/assets/gallery.html`. Vite serves them in dev. Do not link
  them from `index.html` and do not register extra scenes in `src/main.ts`.
- One dev server per agent on the port in the table. Stop it when done.

## 12. Definition of done and commands

Every agent runs these before reporting, and shows the output:

```bash
npm run typecheck
npm test
npm run build
```

### Wave 1 (foundation)

- `npm install`, `typecheck`, `test`, `build` pass.
- The map test asserts the lane rules.
- The placeholder menu and map show in a browser with no console errors.
- Screenshots: `docs/screenshots/foundation-menu.png`,
  `docs/screenshots/foundation-map.png`.

### Wave 2

| Agent | Done when |
|---|---|
| `core-rules-2` | Every stub is implemented. No stub remains in `src/game/rules/**`. Tests cover A3 (leftover carry), A4 (targeting), A5 (build/edit/economy) and A11 (save migration and corrupt fallback). `npm test` is green. No Phaser import. |
| `wave-balance-2` | 20 waves, 4 towers x 3 tiers, 6 enemies, all counters covered, preview data present. The curve check reports 0 errors, mean pressure 0.6-0.95 and at least 2 breather waves. `tests/data.test.ts` passes. `docs/BALANCE.md` holds the final output. |
| `art-2` | `npm run assets` regenerates every texture. The manifest covers every runtime key. The contact sheet is built and inspected. The gallery screenshot is saved. Sizes and anchors match section 8. Provenance is recorded. |
| `ui-2` | A9 holds against mock snapshots. Screenshots at 1280x900 and 375x667. No clipped critical UI. ARIA, focus, contrast, reduced motion and colourblind tokens are present. |
| `audio-2` | A10 holds. A unit test covers gain and mute math. The console is silent. Audio unlocks on the first gesture. Settings persist. |

### Wave 3 (integration)

- A2: menu -> waves 1..20 -> dawn victory; 20 leaks -> defeat; restart works.
- A4, A5 and A6 are visible in the browser.
- No console errors. `typecheck`, `test`, `build` pass.
- `window.__td` is attached and usable by QA.

### Wave 4

- `polish-4`: 60 fps in the reference scene, pooling, effects, reduced motion respected.
- `docs-4`: A14. README commands are copy-paste correct. GDD and architecture docs exist.

### Wave 5 and 6

- `qa-5`: evidence for A1-A13 in `docs/QA.md` with screenshot paths. List honest failures.
- `reviewer-6`: a verdict for all 15 criteria in `docs/REVIEW.md`.

### Extra commands

- Assets: `.venv/bin/python .claude/skills/create-game-assets/scripts/asset_report.py`
  and `.venv/bin/python .claude/skills/create-game-assets/scripts/build_preview_sheet.py`.
  The environment has `Pillow==13.0.0` from `requirements.txt`.
- Curve check: `python3 tools/td_curve_check.py <spec>`. The upstream script reads a
  self-contained spec (per-group `hp`, `speed`, `spacing`, `bounty`, `armor`, plus `tower`,
  `kill_zone`, `start_gold`, `efficiency`). The game `waves.json` is content data, not that
  spec. Wave-balance-2 must generate a spec file or extend the copied checker. Record the
  command that passes in `docs/BALANCE.md`. This is a known gap in A7.
- `npm run assets` fails until art-2 creates `tools/assets/generate.mjs`. Do not run it
  before wave 2.

### Known handover risks

1. The content JSON files are empty in wave 1. `createRun` cannot produce a playable wave
   until wave-balance-2 fills them.
2. The curve checker spec does not match the game data shape. See the note above.
3. The snapshot has no prep-clock field. The UI must not show a numeric countdown.
4. `assets/` is Vite's public directory. Keep the flat `<key>.png` file rule.
5. Agentty's in-app browser is off by user setting. Use Playwright or ask the user.
6. TypeScript is pinned to `^5.9.3` for stability while npm `latest` is 7.0.2. Do not
   change the pin without a full typecheck and build.
7. The rules stubs throw the exact message `rules not implemented yet (wave 2:
   core-rules-2)`. Replace them in wave 2; do not catch them in scenes.
8. The map's lanes are sparse waypoints. Do not rewrite `map.json` to full cell paths; use
   `pathCellList` for rendering and `pathCells` for build checks.
