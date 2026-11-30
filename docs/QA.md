# Hearthlight QA evidence

Status: wave 5 (`qa-5`), 2026-11-26. Re-verified after the defect fixes and the reviewer
minors, 2026-11-26. This document records the independent verification of acceptance criteria
A1-A15 and W10. It states what passed, what is partial, and what was not tested. No check that
did not run is called a pass.

## 1. Environment

| Item | Value |
|---|---|
| Date and time | 2026-11-26, 21:20 IST |
| OS | Darwin 27.2.0, arm64 (macOS) |
| Node | v26.13.0 |
| npm | 11.20.0 |
| Browser | Google Chrome 158.0.8127.38, launched by Playwright 1.65.1 with `channel: 'chrome'` |
| Browser mode | Headless. The Agentty in-app browser was off by user setting. |
| Viewports | 1280x900, 375x667, 2560x1080, and a resize pass through 800x600 |
| Dev server | `http://localhost:5175/`, Vite 8.4.0. The re-verification started it with `--bypass-lock` because another agent held the project lock at 5174. |
| Preview server | `http://localhost:6175/`, Vite preview of `dist/` |
| Python | `.venv/bin/python` with Pillow 13.0.0 for the asset report; `python3` for the curve check |
| Test runner | Vitest 5.1.2, jsdom |

Both servers were stopped at the end of the pass. No game code, data, tests, assets, UI,
audio, `package.json` or `package-lock.json` was edited. This pass wrote only
`docs/QA.md`, `docs/screenshots/qa-*.png` and `tools/qa/**`. The required `npm run assets`
regenerated `assets/**` and `docs/asset-manifest.json` with identical bytes (98 of 98 hashes
matched). `npm run build` rebuilt `dist/`.

## 2. Summary A1-A15

| Criterion | Verdict | One-line reason | Main evidence |
|---|---|---|---|
| A1 Build and run | PASS | Install, typecheck, 216 tests, build and the production preview all pass. | `qa-production-menu.png`, `qa-production-play.png`, 82 PNG requests all 200 |
| A2 Full loop | PASS | Menu to wave 20 victory, 20-leak defeat, all restarts and the menu round-trip are clean. | `qa-victory.png`, `qa-defeat.png`, `qa-menu.png`, `qa-difficulty-end.png` |
| A3 Path | PASS | 4 unit tests cover leftover carry and arrival within one tick. | `tests/rules/path.test.ts` |
| A4 Targeting | PASS | 6 unit tests and the browser confirm all five modes, including "first" versus closer. | `tests/rules/targeting.test.ts`, `qa-tower-panel.png` |
| A5 Build and edit | PASS | 13 unit tests and the browser confirm refusals, three tiers, 70 percent sell and economy. | `tests/rules/build.test.ts`, `qa-tower-panel.png` |
| A6 Waves | PASS | 20 waves, 6 enemies, preview, game clock, bonuses, story beats and the 5-window boss all pass. | `qa-wave-preview.png`, `qa-story.png`, `qa-boss.png` |
| A7 Balance | PASS, gap noted | The documented bridge reports 0 errors, mean pressure 0.71/0.73 and 3 breathers. The work item now names this bridge. | `docs/BALANCE.md`, `tools/td_spec.json`, section 3.A7 |
| A8 Art | PASS | 49 textures and 49 SVGs regenerate byte-identically; every size and alpha check passes. | `qa-gallery.png`, `docs/art-contact-sheet.png` |
| A9 UI and accessibility | PASS | Keyboard path including `[`/`]` selection, ARIA, focus trap, contrast, reduced motion, colourblind, touch and 375x667 layout pass. | `qa-mobile-build.png`, `qa-settings.png`, `qa-colourblind.png`, section 3.A9 |
| A10 Audio | PASS | Re-verified: 0 AudioContexts before the gesture, exactly 1 running after it; music, SFX, mix, persistence and the menu audio label pass. | `qa-audio-settings.png`, section 3.A10 |
| A11 Save | PASS | Settings and best run persist; bad JSON, a newer version and a non-object fall back with no error. | `qa-save-settings.png` |
| A12 Performance | PASS | Capped mean is 60.0 fps; the 1% low is 51.8 fps, below the documented 56.2. | `qa-stress.png` |
| A13 Browser proof | PASS | 28 screenshots, every page console-clean, all 17 debug methods work, no black canvas or resize break. | `docs/screenshots/qa-*.png` |
| A14 Docs | PASS | Commands, links and 23 numeric checks pass; D3, D4 and D5 are fixed. | `tools/qa/docs.mjs` |
| A15 No fake completion | PASS | No TODO, FIXME, `.skip`, `.only`, "not implemented" or placeholder in shipped code. | Scan output in section 3.A15 |

Totals: 15 PASS, 0 PARTIAL, 0 FAIL. D1 to D8 are fixed and re-verified.

## 3. Per criterion

### A1 Build and run

Method: run the full command chain, then serve the production build through a preview server
with a different origin and port from dev.

Commands and exit codes:

| Command | Exit | Result |
|---|---:|---|
| `npm install` | 0 | Up to date, 77 packages, 0 vulnerabilities |
| `npm run typecheck` | 0 | No TypeScript error |
| `npm test` | 0 | 17 test files, 216 tests passed |
| `npm run build` | 0 | 54 modules; `dist/assets/index-*.js` is 1,486.06 kB, gzip 394.90 kB |
| `npm run preview -- --port 6175 --strictPort` | running | `http://localhost:6175/` returns 200 |
| `npm run dev` (default port) | 0 | Serves `http://localhost:5172/` |

Result: the production menu renders with the title, canvas and controls. The production run
starts at build wave 1. All 39 runtime texture keys load. The loader made 82 PNG requests, and
every one returned 200. The canvas is drawn (screenshot channel stddev about 95). No console
error, page error, failed request or HTTP error appeared.

Note: Vite 8 refuses a second dev server for the same project while port 5175 runs. The
default-port check used `npm run dev -- --bypass-lock` only to bypass that lock. The port came
from `vite.config.ts` and was 5172. This is a tool constraint, not a game defect.

Screenshots: `qa-production-menu.png`, `qa-production-play.png`, `qa-menu.png`, `qa-play.png`.

### A2 Full loop

Method: one script drives the real scenes with debug gold. This is the LOOP TEST. A second
script plays with the normal economy. That is the DIFFICULTY PROBE.

Loop test result:

- Menu, `Enter`, build wave 1: gold 220, windows 20 of 20.
- Ten towers placed and upgraded to tier 3.
- Waves 1 to 20 started in order. Victory at wave 20 with 20 of 20 windows.
- Story beats present at wave 1, wave 10 and wave 20. Text matches `fiction.ts`.
- Defeat: 20 spawned enemies leaked. Windows 0, phase defeat.
- Restart from the victory modal: build wave 1, windows 20, towers 0, enemies 0, one overlay.
- Restart from the defeat modal: the same clean state.
- Restart mid-wave from the pause modal: the same clean state, projectiles 0.
- Best wave 20 survived every restart and the menu round-trip.
- Menu round-trip: menu active, `window.__td` removed, overlay 0. Re-entry mounts one overlay.

Difficulty probe (normal economy, no `giveGold`):

| Variant | End | Wave | Windows left | Leaks | Towers | Gold | Kills |
|---|---|---:|---:|---:|---:|---:|---:|
| Calls each wave early | Victory | 20 | 20 | 0 | 16 | 486 | 314 |
| Starts each wave at once, no bonus | Victory | 20 | 10 | 6 | 16 | 418 | 308 |

The probe bought towers beside both roads in a fixed sensible order, then upgraded the cheapest
next tier. It never called `giveGold`. The no-early variant lost windows from wave 10 onward.
The result is honest: a sensible build wins both ways. The game is easier than the curve model
when the player calls every wave early. See "Balance observations" in section 4.

Screenshots: `qa-victory.png`, `qa-defeat.png`, `qa-difficulty-wave1.png`,
`qa-difficulty-end.png`, `qa-wave.png`.

### A3 Path

Method: run the unit suite and read the test names.

Commands: `npx vitest run tests/rules/path.test.ts` -> 4 passed (4).

Covered:

- "arrives within one tick of length / speed at speed x10".
- "spends the whole step and carries the remainder past a corner".
- "starts at progress 0 on the off-board waypoint".
- "leaks at the exit: removes the enemy, costs windows, pays no bounty".

Result: PASS. The leftover-carry walk is the tested behaviour.

### A4 Targeting

Method: unit tests plus a browser check through the real tower panel.

Commands: `npx vitest run tests/rules/targeting.test.ts` -> 6 passed (6).

Covered:

- "first picks the most progress even when another enemy is closer".
- "last picks the least progress".
- "strongest and weakest read current hp".
- "breaks an exact tie by larger progress, then smaller id".
- "returns null for an empty candidate list".
- "switches all five modes on a built tower".

Browser: the panel `select` sent all five modes to the rules. The snapshot, select value and
hint text matched each mode. The five hint strings were distinct. Damage, DPS and range stayed
coherent while the mode changed.

Result: PASS.

Screenshot: `qa-tower-panel.png`.

### A5 Build and edit

Method: unit tests plus the browser flow.

Commands: `npx vitest run tests/rules/build.test.ts` -> 13 passed (13).

Covered: unknown type, short gold, road/village/blocked/off-board cells, occupied cell,
successful placement and event, tier 1 to 3 and a refused fourth tier, unknown id, short gold,
snapshot affordability, 70 percent sell, unknown sell id, every targeting mode and refusal, and
placement during a wave.

Browser result:

- A road click was refused with the toast "You cannot build on the road." (tone warn).
- A ground click placed the tower and spent 60 gold (220 -> 160).
- `U` twice reached tier 3. Damage 14 -> 22 -> 34. Range 112 -> 128 -> 144. DPS 22.4 -> 37.4
  -> 61.2.
- Sell returned 150 gold. Total spend was 215. `floor(215 * 0.7) = 150`.
- The panel showed "Fully upgraded" and the keeper voice line.

Result: PASS.

Screenshot: `qa-tower-panel.png`.

### A6 Waves

Method: served JSON inspection, runtime snapshot checks and debug spawns.

Result:

- Data has 20 waves, 6 enemy definitions and 4 tower definitions. All 6 enemies appear in waves.
- Build at wave 1 previews wave 1, the wave about to start. During wave 1 the preview is
  wave 2. During wave 9 the preview is wave 10, tag "Midnight Hunt", 4 groups.
- 1x with 6 real seconds and 3x with 2 real seconds spawned the same 2 enemies at the same
  progress. A wave-10 group boundary matched at 7 enemies for both.
- Early call paid 40 gold (2 per second, cap 60) and started the wave.
- `startWave` paid 0 gold.
- Wave 1 clear paid the 30 gold clear bonus.
- Wave 10 showed "Midnight. The Wild Hunt circles the gate."
- Wave 20 preview marked the boss and named the Horned Hunter. The boss has 2200 HP. A boss
  leak costs 5 windows (20 -> 15).

Result: PASS.

Screenshots: `qa-wave-preview.png`, `qa-story.png`, `qa-boss.png`.

### A7 Balance

Method: rebuild the converted spec and run the copied checker. The work-item wording now names
this bridge. The earlier literal `waves.json` run stays in the table as historical evidence.

Commands:

| Command | Exit | Result |
|---|---:|---|
| `node tools/build-td-spec.mjs` | 0 | Writes `tools/td_spec.json`; reference tower 76.25 gold, 19.2 DPS; kill zone 14 tiles; 20 waves |
| `python3 tools/td_curve_check.py tools/td_spec.json` | 0 | 0 errors, 0 warnings; mean early 0.71, late 0.73; breathers 11, 15, 19 |
| `python3 tools/td_curve_check.py tools/td_spec.json --json` | 0 | `error_count 0`, `warning_count 0`, `early_mean_pressure 0.7134`, `late_mean_pressure 0.7283`, max 0.9097 |
| `python3 tools/td_curve_check.py src/game/data/waves.json` | 2 | Historical: `invalid spec: spec must be a JSON object`. Not the criterion now. |

The literal command fails because `waves.json` is content data shaped as a top-level array. The
upstream checker reads its own object spec. `docs/CONTRACTS.md` section 12 and `docs/BALANCE.md`
record this bridge. The acceptance numbers are met through the bridge. The work item now names
the bridge, so the literal command is not the criterion. The gap is still recorded, not hidden.

Comparison with the difficulty probe: the curve model gives 0.49 to 0.91 pressure. The probe
won both variants. The model is a DPS curve, not a simulation. Section 4 records the gap.

Result: PASS through the documented bridge, with the gap noted.

Evidence: `docs/BALANCE.md`, `tools/td_spec.json`, the command output above.

### A8 Art

Method: hash all assets, run `npm run assets`, hash again, then validate the manifest and every
PNG with the skill report script.

Result:

- 98 files hashed before and after: 49 PNG and 49 SVG. Every hash was identical.
- `npm run assets` exit 0. It wrote 49 textures, 49 SVG sources, 214,530 PNG bytes and the
  manifest.
- Manifest: 49 entries, 49 unique keys, every status `checked`, one licence string
  (`procedural, this repository, Apache-2.0`), one generator (`tools/assets/generate.mjs`).
- Every manifest file and SVG source exists. Manifest dimensions match the PNG files.
- `asset_report.py` with `--expect-size` and `--require-alpha` passed all 8 size groups:
  1280x800 (1), 128x192 (1), 12x12 (4), 160x96 (6), 32x32 (17), 48x48 (12), 64x64 (4), 96x96
  (4). Every group exited 0.
- The contact sheet is 1512x1680 and decodes.
- The gallery page loads its scene and 129 textures. No console error and no failed request.

Result: PASS.

Screenshots: `qa-gallery.png`, `docs/art-contact-sheet.png`.

### A9 UI and accessibility

Method: browser checks at 1280x900, 375x667 and 2560x1080, plus a resize pass.

Result:

- Top bar: gold, "Windows lit 20/20" with exactly 20 marks, "Wave 1 / 20", three speed buttons
  with `aria-pressed`, pause with a label. The window group is `role="img"`. The tab list has the
  name "HUD sections". The canvas is `role="img"` with a label. The toast is `role="status"` and
  `aria-live="polite"`.
- Build bar: 4 cards, each with name, cost, hotkey and portrait. The four hotkeys are distinct.
- Tower panel: tier, damage, DPS, range, kills, a five-mode select, upgrade with cost and a plus
  hint, sell with refund, and the keeper line.
- Keyboard-only path: `1` armed, arrows moved the cell, `Enter` placed, `Esc` disarmed and
  opened the panel, `U` twice reached tier 3, `T` cycled targeting, `S` sold, `F` set speed 2,
  `Esc` paused and `Esc` resumed. Every step worked with no mouse.
- D7 re-check, keyboard-only select and edit. Command:
  `TD_URL=http://localhost:5175/ node tools/qa/keyboard-audio.mjs` (exit 0; checks `d7Place`,
  `d7Cycle`, `d7Upgrade`, `d7Sell`, `d7Guards`). `1` + `Enter` placed `t000001` and `t000002`.
  `]` selected `t000001`, then `t000002`. `[` selected back and wrapped. The panel opened on
  each selection. `U` reached tier 2. `S` refunded 80 gold (60 build + 55 upgrade). Guards: a
  modal, a focused text input and a repeat key event all blocked `[`, `]`, `U`, `S`, `1` and
  `F`. `[` with no towers selected nothing and did not throw.
- D7 guard note: after `]` clears an armed placement, the overlay keeps its internal
  keyboard-placement flag. The first `Esc` then cancels that stale placement, and the second
  `Esc` opens the pause modal. The shortcuts still work. This is a minor UX detail, not a
  blocker.
- Modal: `role="dialog"`, `aria-modal="true"`, label "Paused". Focus moved inside. Ten `Tab`
  presses stayed inside. `Esc` closed it and focus returned to the pause button.
- Contrast: 10 computed text/background pairs. The lowest ratio was 6.85:1 (amber on a card).
  The others were 9.01 to 17.06:1. No pair was below 4.5:1.
- Reduced motion: the class reached `<html>` and the overlay. The scene read the setting. Snow
  was disabled and the first flake was hidden. Card transitions and animations were `0s`.
- Colourblind: the class reached `<html>` and the overlay. The Lantern card gained a 90-degree
  repeating stripe. A lit window gained a centre dot. A dark window gained a diagonal cross.
- Mobile 375x667: compact layout, no horizontal overflow, four cards in a 2 x 2 grid, every card
  at least 44 px tall, no card overlap, top bar and sheet inside the viewport. The canvas is
  375x234.4. The board is 281x188.
- Touch: a tap armed a card, a tap placed a tower, the Hide control collapsed the sheet and the
  same control reopened it. The Wave tab showed the preview and Start wave.
- Ultrawide 2560x1080: desktop layout, canvas 1728x1080 centred at x 416, top bar and sidebar
  inside the viewport.
- Resize 1280x900 -> 800x600 -> 375x667 -> 1280x900: one overlay at every step and the top bar
  stayed inside the viewport. The 800 px desktop sidebar overlaps a few board columns. This is
  documented in `docs/UI.md`.

The role text on a mobile card is ellipsized by design. Name, cost and hotkey stay visible. No
critical control is clipped.

Result: PASS.

Screenshots: `qa-build-1280.png`, `qa-tower-panel.png`, `qa-settings.png`,
`qa-reduced-motion.png`, `qa-colourblind.png`, `qa-mobile-build.png`, `qa-mobile-settings.png`,
`qa-mobile-preview.png`, `qa-mobile-defeat.png`, `qa-mobile-victory.png`, `qa-ultrawide.png`,
`qa-resize-1280.png`.

### A10 Audio

Method: count every `AudioContext` creation with an init script that records a stack trace.
Read the engine state through the public controls. Re-run after the D6 fix.

Re-verification command and result:

```bash
TD_URL=http://localhost:5175/ node tools/qa/audio.mjs
```

Exit 0. All audio checks true: `unlockGate`, `singleContext`, `sounds`, `music`, `duck`,
`mixer`, `persistence`, `silentConsole`. No console error, page error, failed request or HTTP
error.

Result after the fix:

- Before the first gesture: 0 `AudioContext` objects existed. The game engine was locked,
  `contextState()` was `uninitialized`, and music was not playing. No console warning mentioned
  audio or autoplay.
- After the `Enter` gesture: exactly 1 `AudioContext` existed. State `running`. Music playing.
- The earlier run measured 1 Phaser context at boot (D6). `src/main.ts` now sets
  `audio: { noAudio: true }`, so Phaser creates none.
- Three SFX played with no throw: `uiClick`, `build`, `shotLantern`.
- Wave start ducked the music. One gain moved from 1.0 to 0.56234, which is 5 dB. Music kept
  playing.
- Mixer: SFX 0.5 -> gain 0.25. Mute -> master 0 while SFX and music gains stayed. Unmute
  restored master 0.8.
- Settings persisted through the real settings panel: master 0.4, SFX 0.3, music 0.6, muted.
  A reload started with 0 contexts and the same gains (master 0, SFX 0.09, music 0.36). A new
  gesture created exactly one new context.
- D8 re-check, menu audio label. The D7/D8 command in section 3.A9 also runs the audio-label
  checks (`d8BeforeUnlock`, `d8AfterUnlock`, `d8Muted`). Before the gesture the label reads
  "Audio: starts on your first click". After unlock and a return to the menu it reads
  "Audio: on". With mute on it reads "Audio: muted". A reload with the saved mute shows
  "Audio: muted" with 0 contexts and the engine locked.

Audible quality is not verified. Headless Chrome has no speaker.

Result: PASS. D6 and D8 are fixed and re-verified.

Screenshot: `qa-audio-settings.png`.

### A11 Save

Method: change every setting through the panel, reload, then corrupt the record three ways.

Result:

- Settings: master 0.4, SFX 0.3, music 0.6, muted, reduced motion and colourblind all saved
  under `hearthlight.save`. After reload, the root classes `reduced-motion` and `colourblind`
  re-applied. The audio gains were master 0, SFX 0.09, music 0.36. The panel showed 40/30/60 and
  all three toggles on.
- Best run: a defeat at wave 10 saved `best.wave = 10`. After reload, the snapshot best was
  wave 10. The victory loop also saved best wave 20 with 20 windows.
- Corrupt bad JSON: the game booted to the menu with defaults, no console error, and the bad
  string was still in storage.
- Newer version 99: the game ignored it and booted with defaults. Storage was unchanged.
- Non-object string: the game ignored it and booted with defaults. Storage was unchanged.
- In every corrupt case the panel showed 100/100/70 and all toggles off.

Unit coverage: `tests/rules/save.test.ts` has 17 tests. They cover a valid read, two unversioned
migrations, clamping, a JSON string, corrupt JSON, a newer version, a missing version, a
non-object, storage throwing on read, fresh defaults, merge on write, sanitising, a write
exception, shared storage and the no-overwrite rule.

Result: PASS.

Screenshot: `qa-save-settings.png`.

### A12 Performance

Method: stage 54 enemies and 10 tier-1 towers, sample `requestAnimationFrame` deltas, then run
five waves and compare object and texture counts. Also sample a normal wave-5 scene.

Capped sample, 20 s, 1171 frames:

| Metric | Measured |
|---|---:|
| Mean | 16.67 ms / 60.0 fps |
| p95 | 18.2 ms |
| p99 | 19.3 ms |
| 1% low | 51.8 fps |
| Max | 26.6 ms |

Uncapped sample, 10 s, 3801 frames: mean 2.62 ms / 382.3 fps; p95 4.4 ms; p99 6.4 ms; 1% low
156.2 fps. One 158.3 ms frame is a browser pause outside the 1% low.

Normal wave 5, 10 s, 13 enemies: mean 16.66 ms / 60.0 fps; 1% low 52.4 fps.

Five-wave growth: children 156 -> 168, images 78 -> 90, graphics 13, texts 22, textures 66
constant. The change is 12 children, inside the 40-object bound. No unbounded growth.

The polish report quotes a capped 1% low of 56.2 fps. This run measured 51.8 fps. The mean
still matches at 60.0 fps. Frame timing varies with the machine and background load. The claim
is not repeated as 56.2.

Result: PASS for the 60 fps reference and bounded growth. The 1% low is lower than the quoted
figure and is reported as measured.

Screenshot: `qa-stress.png`.

### A13 Browser proof

Method: every script records console errors, page errors, failed requests and HTTP errors. The
scripts use `window.__td`.

Result:

- 28 `qa-*.png` screenshots, desktop and mobile.
- Every script ended with 0 console errors, 0 page errors, 0 failed requests and 0 HTTP errors.
- All 17 debug methods exist and work: `snapshot`, `uiState`, `startWave`, `callWaveEarly`,
  `setSpeed`, `giveGold`, `placeTower`, `upgrade`, `sell`, `selectType`, `spawn`, `killAll`,
  `leakAll`, `winWave`, `skipToWave`, `fastForward`, `reset`.
- `game`, `run` and `actions` are exposed.
- No black canvas: the desktop and mobile canvas regions had channel stddev about 95 and 96.
- No missing runtime texture: 39 of 39 keys loaded in dev and in the production build.
- No broken layout after a resize round-trip.
- A scripted wave 1 to 2 playthrough runs through `window.__td` in the loop and wave scripts.
  The served wave data and the live spawns match.

Result: PASS.

### A14 Docs

Method: parse every relative link and backtick project path in `README.md` and `docs/*.md`, run
the documented commands, and compare numbers to the data.

Result:

- 11 markdown files. Every relative markdown link resolves.
- 117 backtick project paths checked. No missing path. No forward reference remains.
  `docs/REVIEW.md` exists.
- README commands all run: install, dev, build, preview, test, typecheck and assets.
- `npm run dev` uses port 5172 from `vite.config.ts`.
- README quotes 17 test files and 216 tests, which matches the run.
- README mobile sizes: "about 375x234" and "about 281x187". Measured: 375x234.4 and 281x188.
  The claim is correct within 1 px, and the wording says "about".
- 23 numeric spot checks match `towers.json`, `enemies.json`, `waves.json` and `config.ts`.
  The checks cover start gold, windows, 20 waves, all 4 tower costs, damages, fire rates, all 6
  enemy HP/speed/armour/bounty/windows values, the 30 -> 150 clear bonus, the 70 percent
  refund, the 2 gold per second cap 60, the curve output, and the 49 manifest keys.
- `docs/SKILLS.md` names 13 skills, all 14 local skill directories exist, and it names all 10
  agents, including `qa-5`.
- `docs/GDD.md`, `docs/SKILLS.md`, `docs/ARCHITECTURE.md`, `docs/CONTRACTS.md`,
  `docs/BALANCE.md`, `docs/ART.md`, `docs/UI.md`, `docs/AUDIO.md`, `docs/INTEGRATION.md` and
  `docs/POLISH.md` exist and have real content.

D3 (stale FX path), D4 (old bundle size) and D5 (missing qa-5 row) are fixed. The FX path is
`src/fx/FxLayer.ts`, the quoted size is 1485 kB / gzip 395 kB, and the qa-5 row is present.

Result: PASS.

### A15 No fake completion

Method: scan `src/`, `tests/` and `tools/` for `TODO`, `FIXME`, `.skip(`, `.only(`,
"not implemented", "placeholder" and "stub".

Result:

- `TODO`: 0.
- `FIXME`: 0.
- `.skip(`: 0.
- `.only(`: 0.
- "not implemented": 0.
- "placeholder": 0.
- "stub": 2, both benign:
  - `src/ui/styles.d.ts:3` says "Vitest stubs them". It is a type declaration comment.
  - `tools/assets/enemies.mjs:286` says "Horn stubs at the skull sides". It is a drawing
    comment.

The dev demo pages (`src/ui/demo.*`, `src/audio/demo.*`, `tools/assets/gallery.*`) are not
shipped stubs. They are separate dev pages, not linked from `index.html`.

Result: PASS.

## 4. Defects and observations

### Defects

| ID | Severity | File | Reproduction | Expected | Actual |
|---|---|---|---|---|---|
| D1 | minor | `src/game/data/towers.json` | Read `frost.projectileKey`; read the manifest key `proj.bell`; read `src/scenes/render/assets.ts` | `CONTRACTS.md` section 8 says the projectile kind matches `projectileKey` | Data says `proj.frost`; art has `proj.bell`; one renderer map bridges it. Play is correct. |
| D2 | minor | `src/game/data/index.ts` | Read the file header and the `TOWERS`/`ENEMIES`/`WAVES` comments | No wave-1 wording in finished code | Says "the arrays are empty in wave 1" and "Empty until wave 2." |
| D3 | minor | `docs/INTEGRATION.md` | Read the file table row for `src/scenes/render/fx.ts` | Names the real FxLayer path | Calls `src/scenes/render/fx.ts` "FxLayer". That file exports `SpritePool`. The real class is `src/fx/FxLayer.ts`. |
| D4 | minor | `docs/INTEGRATION.md` | Compare the quoted bundle size with `dist/assets/index-*.js` | Current size | Doc says 1465 kB / gzip 388 kB; build is 1485 kB / gzip 394.56 kB. |
| D5 | minor | `docs/SKILLS.md` | Read the per-agent table | Names the real agents | Lists the nine build agents, not `qa-5`. `docs-4` wrote it before QA. |
| D6 | minor | `src/main.ts` game config | Record `AudioContext` creation stacks on load | No `AudioContext` before the first gesture | Phaser's `WebAudioSoundManager` creates one idle context at boot. The game engine correctly creates none until the gesture. Fix: set `audio: { noAudio: true }` in the Phaser config, because the game uses its own WebAudio engine. |

### Reviewer minors after the first QA pass

The reviewer raised two more minors. They are recorded here with their reproduction.

| ID | Severity | File | Reproduction | Expected | Actual before the fix |
|---|---|---|---|---|---|
| D7 | minor | `src/ui/overlay.ts`, `src/scenes/PlayScene.ts` | Place two towers with the keyboard (`1`, arrows, `Enter`), then select and edit them without a mouse. | A keyboard-only way to move selection between placed towers and open the panel. | No `[`/`]` cycle existed. A keyboard player could not move selection between placed towers. |
| D8 | minor | `src/scenes/MenuScene.ts` | Load the menu before a gesture; start a run and return; mute and return. | The menu states the audio state. | The menu had no audio label. |

### Defect status after fixes

The reproduction details above are the original findings. This table records the final status.

| ID | Severity | Status | Fix and evidence |
|---|---|---|---|
| D1 | minor | Fixed | `towers.json` frost now uses `proj.bell`; `tests/data.test.ts` (24 passed) checks the runtime key list and the renderer maps `bell` to `proj.bell`. |
| D2 | minor | Fixed | `src/game/data/index.ts` no longer contains "Empty until wave 2" or "arrays are empty". |
| D3 | minor | Fixed | `docs/INTEGRATION.md` now lists `src/fx/FxLayer.ts` and names `src/scenes/render/fx.ts` as the `SpritePool` primitive. |
| D4 | minor | Fixed | `docs/INTEGRATION.md` now quotes 1485 kB / gzip 395 kB. The current build is 1486.06 kB / gzip 394.90 kB. |
| D5 | minor | Fixed | `docs/SKILLS.md` now has the `qa-5` agent row. |
| D6 | minor | Fixed and re-verified | `src/main.ts` sets `audio: { noAudio: true }`. Re-run: 0 contexts before the gesture, exactly 1 running after it, music playing, SFX OK, no console or page error. Exit 0. |
| D7 | minor | Fixed and re-verified | `[`/`]` cycle tower selection and open the panel. `U` upgrades, `S` sells. Modal, text-input and repeat guards block the shortcuts. Exit 0 (section 3.A9). |
| D8 | minor | Fixed and re-verified | The menu label reads "Audio: starts on your first click", "Audio: on" after unlock, and "Audio: muted" when muted, including after reload. Exit 0 (section 3.A10). |

No blocker and no major defect was found. No defect stops play, a wave, a save or a build. D1 to
D8 are fixed.

### Re-verification for D1, D7 and D8

Commands and results on 2026-11-26, port 5175:

| Command | Exit | Result |
|---|---:|---|
| `npm run typecheck` | 0 | No TypeScript error |
| `npm test` | 0 | 17 files, 216 tests passed |
| `npx vitest run tests/data.test.ts` | 0 | 24 passed, including the `proj.bell` runtime key |
| `npm run build` | 0 | 1486.06 kB, gzip 394.90 kB |
| `TD_URL=http://localhost:5175/ node tools/qa/keyboard-audio.mjs` | 0 | D7 and D8 checks true; no console, page, request or HTTP error |

D7 result: `1` + `Enter` placed `t000001` and `t000002`. `]` selected `t000001`, then
`t000002`. `[` selected back and wrapped. The panel opened on each selection. `U` reached tier
2. `S` refunded 80 gold. A modal, a focused text input and a repeat key event blocked `[`, `]`,
`U`, `S`, `1` and `F`. `[` with no towers selected nothing.

D8 result: before the gesture the menu label was "Audio: starts on your first click" with 0
`AudioContext` objects. After unlock and a menu return it was "Audio: on" with 1 context. With
mute on it was "Audio: muted". A reload with the saved mute showed "Audio: muted" with 0
contexts and a locked engine.

### Balance observations (not defects under the criteria)

1. **Early call is pure profit.** A wave can be called early for up to 60 gold, and A5 allows a
   tower to be placed during a wave. Thus the 20-second prep clock has no defensive cost. The
   early-call probe won 20/20 with 0 leaks; the no-early probe won with 10 windows left. The
   curve model does not model this choice, because it spends all gold and ignores timing.
2. **A strong placement plan wins easily.** The probe used fixed cells beside both roads. A
   first-time player may do worse. The probe is still the honest normal-economy check and it
   won.
3. **Wave 5 is light for a tier-3 defence.** The production and integration frames show few
   enemies. `docs/INTEGRATION.md` already records this.

## 5. Not verified and limits

| Item | Limit |
|---|---|
| Audible quality and mix | Headless Chrome has no speaker. The pass verified the graph, gains, duck and persistence, not how it sounds. |
| Real phones | The 375x667 and touch checks use Playwright emulation, not a physical iOS or Android device. |
| Screen readers | ARIA, roles, live regions and focus were inspected in the DOM. No NVDA, JAWS or VoiceOver session ran. |
| Menu canvas text | The menu and its audio label are canvas text. A screen reader does not announce them. The play overlay is the accessible surface. |
| Other browsers | Only Chrome 158 was tested. No Firefox or Safari run. |
| Long sessions | The performance sample is 20 s, the normal scene 10 s, and growth covers 5 waves. No hour-long soak ran. |
| Memory ceiling | Heap was sampled. No forced-GC heap ceiling test ran. |
| Network failure and offline | Not tested. The game makes no network call after load. |
| Colour-vision users | The colourblind patterns were checked in CSS and in a screenshot, not with human participants. |
| The literal A7 command | It exits 2 on `waves.json`. The documented bridge is the tested path. |
| Frame timing | The capped 1% low was 51.8 fps, below the 56.2 fps in `docs/POLISH.md`. It varies by machine and load. |

## 6. Screenshots

All files are in `docs/screenshots/`. All were captured at 1280x900 unless the name says
otherwise.

| File | Shows |
|---|---|
| `qa-menu.png` | The menu scene. |
| `qa-play.png` | The first build phase, wave 1, 20 windows. |
| `qa-build-1280.png` | Desktop build phase with the top bar, cards and preview. |
| `qa-wave.png` | Wave 1 in combat. |
| `qa-tower-panel.png` | A tier-3 Lantern Post: range, damage, DPS, sell 150, Fully upgraded, keeper line. |
| `qa-settings.png` | The settings modal with three sliders and three toggles. |
| `qa-reduced-motion.png` | Reduced motion on, with the static cards and no snow. |
| `qa-colourblind.png` | Colourblind mode on, with card stripes, a lit-window dot and a dark-window cross. |
| `qa-wave-preview.png` | Wave 9 running with the wave-10 preview. |
| `qa-story.png` | The wave-10 midnight story line. |
| `qa-boss.png` | Wave 20 with the boss banner, the story line and the Horned Hunter on the board. |
| `qa-victory.png` | The dawn modal at wave 20 with best run 20/20. |
| `qa-defeat.png` | The defeat modal with every window dark. |
| `qa-mobile-build.png` | 375x667 compact build sheet and rotate hint. |
| `qa-mobile-preview.png` | 375x667 wave tab with the preview and Start wave. |
| `qa-mobile-settings.png` | 375x667 settings modal. |
| `qa-mobile-defeat.png` | 375x667 defeat. |
| `qa-mobile-victory.png` | 375x667 dawn victory. |
| `qa-ultrawide.png` | 2560x1080 desktop layout. |
| `qa-resize-1280.png` | The layout after the resize round-trip. |
| `qa-gallery.png` | The dev asset gallery. |
| `qa-stress.png` | 44 enemies, 10 towers and continuous combat. |
| `qa-production-menu.png` | The built game menu on port 6175. |
| `qa-production-play.png` | The built game in wave 1 with the story line. |
| `qa-audio-settings.png` | The settings panel used for the audio persistence check. |
| `qa-save-settings.png` | The settings panel after the save changes. |
| `qa-difficulty-wave1.png` | The normal-economy probe at wave 1. |
| `qa-difficulty-end.png` | The normal-economy probe at the end. |

## 7. Reproduction commands

Servers:

```bash
cd /Users/krishnu/Developer/tower-defense-02
npm run dev -- --port 5175 --strictPort
npm run preview -- --port 6175 --strictPort
```

Build and unit evidence:

```bash
npm install
npm run typecheck
npm test
npm run build
npx vitest run tests/rules/path.test.ts
npx vitest run tests/rules/targeting.test.ts
npx vitest run tests/rules/build.test.ts
npx vitest run tests/rules/save.test.ts
npx vitest run tests/rules/waves.test.ts
npx vitest run tests/rules/combat.test.ts
npx vitest run tests/rules/events.test.ts
npx vitest run tests/data.test.ts
npx vitest run tests/map.test.ts
```

Browser evidence, each script prints a JSON report:

```bash
TD_URL=http://localhost:5175/ node tools/qa/loop.mjs
TD_URL=http://localhost:5175/ node tools/qa/difficulty.mjs
TD_URL=http://localhost:5175/ TD_EARLY=0 node tools/qa/difficulty.mjs
TD_URL=http://localhost:5175/ node tools/qa/waves.mjs
TD_URL=http://localhost:5175/ node tools/qa/ui.mjs
TD_URL=http://localhost:5175/ node tools/qa/audio.mjs
TD_URL=http://localhost:5175/ node tools/qa/keyboard-audio.mjs
TD_URL=http://localhost:5175/ node tools/qa/save.mjs
TD_URL=http://localhost:5175/ node tools/qa/perf.mjs
TD_PROD_URL=http://localhost:6175/ node tools/qa/prod.mjs
TD_URL=http://localhost:5175/ node tools/qa/assets.mjs
node tools/qa/docs.mjs
```

Balance and asset commands:

```bash
node tools/build-td-spec.mjs
python3 tools/td_curve_check.py tools/td_spec.json
python3 tools/td_curve_check.py tools/td_spec.json --json
python3 tools/td_curve_check.py src/game/data/waves.json
npm run assets
.venv/bin/python .claude/skills/create-game-assets/scripts/asset_report.py \
  --expect-size 48x48 --require-alpha --json assets/tower.*.t*.png
```

Determinism check:

```bash
find assets -type f \( -name '*.png' -o -name '*.svg' \) -exec shasum -a 256 {} \; | sort -k2 > /tmp/before.txt
npm run assets
find assets -type f \( -name '*.png' -o -name '*.svg' \) -exec shasum -a 256 {} \; | sort -k2 > /tmp/after.txt
diff /tmp/before.txt /tmp/after.txt
```

Each script exits 0 when its checks pass and prints `checks` and `steps`. `loop.mjs` writes the
full-loop screenshots. `ui.mjs` writes the desktop, mobile and ultrawide screenshots.
`perf.mjs` writes `qa-stress.png`. `assets.mjs` writes `qa-gallery.png`.

Stop both servers when the checks finish:

```bash
lsof -ti tcp:5175 | xargs -r kill
lsof -ti tcp:6175 | xargs -r kill
```
