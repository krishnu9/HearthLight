# Hearthlight review

Status: wave 6 (`reviewer-6`), 2026-11-26. This page is the independent verdict for the
Hearthlight tower defense. I re-ran every check. I did not trust the QA report. I did not edit
code, data, tests, assets or other docs. This page is the only file I wrote.

Re-checked 2026-11-26 after the D1, D7 and D8 fixes. I re-ran the build chain, the keyboard
script, the audio gate, the full loop and the frame sample.

Verdict rule: a check that did not run is "not run". A check that passed is "pass". Effort and
documentation count for nothing. The artifact is the subject.

## 1. Verdict summary

| ID | Verdict | Evidence | One-line reason |
|---|---|---|---|
| A1 Build and run | PASS | `typecheck` exit 0; `test` 17 files / 216 tests; `build` exit 0; dev 5174 HTTP 200; preview 6174 HTTP 200 | The full command chain passes. |
| A2 Full loop | PASS | `tools/integration/verify.mjs`: victory true, defeat true, restart clean, menu round-trip clean, 0 console errors, 60 fps | The night runs from menu to dawn and to defeat. |
| A3 Path | PASS | `tests/rules/path.test.ts` 4 tests pass, including leftover carry and arrival within one tick | The leftover-carry walk is tested. |
| A4 Targeting | PASS | `tests/rules/targeting.test.ts` 6 tests pass; browser `T` cycled `first` to `last` | All five modes work and switch. |
| A5 Build and edit | PASS | Tests pass; browser: gold 220 to 160 on build, tier 1 to 2 on upgrade, sell works, road refused with a warn toast | Placement, upgrade, sell and refusal hold. |
| A6 Waves | PASS | 20 waves; preview wave 6 during wave 5 and wave 10 during wave 9; `F` cycles 1, 2, 3; boss `windowsCost` 5 | Data-driven waves, preview, clock and bonuses hold. |
| A7 Balance | PASS | `build-td-spec.mjs` then curve check: 0 errors, 0 warnings, early 0.7134, late 0.7283, breathers 11, 15, 19 | The documented bridge meets the band. |
| A8 Art | PASS | 49 manifest entries, all `checked`, one licence; 98 asset files hash-identical after `npm run assets`; 6 size groups pass with alpha | The art is complete and deterministic. |
| A9 UI and accessibility | PASS | Keyboard place, `[`/`]` tower cycle, upgrade, targeting, sell and speed work with no mouse; road toast is warn; 20 window marks; reduced motion and colourblind classes apply; 375x667 has no overflow; touch places a tower | The overlay is correct, and D7 is fixed. |
| A10 Audio | PASS | `audio-context.mjs`: 0 contexts before the gesture, 1 running after; SFX, music, duck, mute and persistence pass | The audio graph and gate are correct. |
| A11 Save | PASS | Corrupt JSON reloads to defaults and leaves the bad string; 17 save tests pass | Versioning, migration and fallback hold. |
| A12 Performance | PASS | My capped sample: wave 5 60.0 fps, 1% low 59.5; 65-enemy stress 60.0 fps, 1% low 59.5; pools present | The frame budget holds in the reference scene. |
| A13 Browser proof | PASS | Loop and production runs: 0 console errors, 0 page errors, 0 failed requests; 43 PNGs return 200 in production | The browser evidence is real. |
| A14 Docs | PASS | I ran every README command; 49 keys match; README and ARCHITECTURE now quote 216 tests, which matches the suite; GDD, ARCHITECTURE and SKILLS exist | The docs match the code. |
| A15 No fake completion | PASS | Scan finds 0 TODO, FIXME, `.skip`, `.only`, "not implemented"; 2 benign "stub" comments | No placeholder ships. |

Totals: 15 PASS, 0 PARTIAL, 0 FAIL. No blocker. No major. D1, D7 and D8 were minor and are now
fixed. README and ARCHITECTURE now quote 216 tests, which matches the suite. No residual defect
remains.

## 2. Goal fit

The artifact is a complete tower defense. It has one map, two lanes, one merge, 20 waves, four
towers with three tiers, six enemy types and one boss. It has five targeting modes, a gold
economy, a versioned save, procedural art and audio, and an HTML overlay. The loop is complete:
menu, build, wave, dawn or defeat, restart.

The fiction is coherent. Emberwick holds the gate against the Wild Hunt. The 20 waves are one
night. The 20 windows are the life total. The four towers are village trades with four keepers.
The three story beats land at waves 1, 10 and 20. The enemy names fit the setting. I saw the
lines and the beat text in the running game.

The project uses the skills as the method, not as decoration:

- The `router` chose Phaser for a browser target, and the project records the reason.
- `phaser-core` fixed the rules/scene split. The rules hold no Phaser import. I checked.
- `tower-defense` drove lanes, data waves, preview, targeting, economy, the leftover-carry walk
  and the curve checker.
- `create-game-assets` drove the deterministic pipeline, the 49-key manifest and the QA scripts.
- `audio-design` drove three buses, decibel volume, ducking and the unlock-on-gesture rule.
- `performance-optimization` drove the stamped board, the pools and the 10 Hz overlay poll.
- `save-systems` drove the version 1 record, migration and corrupt fallback.
- `game-docs` drove the document set.

One skill is copied and unused: `phaser-arcade-physics`. The project states the reason. Fixed
lanes need no physics body. This is a decision, not a gap. `game-ai` informs only the targeting
tie-break. `input-systems` informs the hotkey map and the auto-repeat guard. Both are partial
uses and both are honest.

## 3. Evidence I reproduced

Environment: Node v26.13.0, npm 11.20.0, macOS Darwin 27.2.0, Chrome 158 through Playwright
1.65.1, headless.

### Build chain

| Command | Exit | Result |
|---|---:|---|
| `npm run typecheck` | 0 | No TypeScript error. |
| `npm test` | 0 | 17 test files, 216 tests pass in 1.95 s. |
| `npm run build` | 0 | 54 modules; `index-BwDy195I.js` 1,486.06 kB, gzip 394.90 kB; CSS 17.67 kB. |
| `npm run dev -- --port 5174 --strictPort` | running | HTTP 200. |
| `npm run preview -- --port 6174 --strictPort` | running | HTTP 200. |

### Browser loop

`TD_URL=http://localhost:5174/ node tools/integration/verify.mjs` exits 0. The report shows
`victory: true`, `defeat: true`, `restartClean: true`, `menuRoundTrip: true`, selection cleared,
`fps: 60`, `mobileTouch: true`, and empty `consoleErrors`, `pageErrors` and `failedRequests`.

`node tools/integration/audio-context.mjs` exits 0 with `verdict: "pass"`. Before the gesture:
0 contexts, engine `uninitialized`, music off. After one gesture: 1 context, state `running`,
music playing.

`TD_URL=http://localhost:5174/ node tools/integration/keyboard.mjs` exits 0 with
`verdict: "pass"`. With no mouse: place, `]` selects the tower, `U` upgrades to tier 2 (gold
160 to 105), `S` sells (gold 185, towers 0). The same run records the menu audio label as
"Audio: starts on your first click" before the gesture, "Audio: on" after unlock, and "Audio:
muted" when muted.

The production build on 6174 loads the menu, starts a run at build wave 1 (gold 220, windows
20), makes 43 PNG requests and every one returns 200. No 4xx, no console error, no page error.

### Balance

`node tools/build-td-spec.mjs` writes a reference tower of 76.25 gold and 19.2 DPS, a 14-tile
kill zone, 220 start gold and 20 waves. `python3 tools/td_curve_check.py tools/td_spec.json
--json` gives `error_count 0`, `warning_count 0`, early mean 0.7134, late mean 0.7283, max
0.9097, and trivial waves 11, 15, 19. This matches `docs/QA.md`.

### Assets

`docs/asset-manifest.json` has 49 entries, 49 unique keys, every `status: "checked"`, one
licence string and one generator. `npm run assets` regenerates 98 files (49 PNG, 49 SVG) with
identical SHA-256 hashes. Six size groups pass `--expect-size` with `--require-alpha`:
48x48, 32x32, 96x96, 160x96, 12x12 and 64x64.

### Performance

I took my own 10-second `requestAnimationFrame` sample in the normal wave-5 scene and in a
65-enemy stress scene.

| Scene | Mean | p95 | 1% low | Max |
|---|---:|---:|---:|---:|
| Wave 5, 10 towers | 60.0 fps (16.66 ms) | 16.8 ms | 59.5 fps | 16.8 ms |
| 65 enemies | 60.0 fps (16.66 ms) | 16.8 ms | 59.5 fps | 16.8 ms |

### Adversarial UX

I drove the real game through Playwright:

- Keyboard placement with `1`, arrows and `Enter` places a tower.
- `U` raises tier 1 to 2. `T` cycles `first` to `last`. `F` cycles speed 1, 2, 3, 1. `S` sells.
- A road click refuses with the toast "You cannot build on the road." and tone `warn`. A
  buildable click spends 60 gold (220 to 160) and shows the keeper line.
- A leak takes windows 20 to 19. The HUD has 20 marks: 1 dark, 19 lit.
- Reduced motion adds the `reduced-motion` class and sets card transition to `0s`. Colourblind
  adds the `colourblind` class.
- A corrupt `hearthlight.save` reloads to defaults, draws the canvas, and leaves the bad string
  in storage.
- At 375x667 the page has no horizontal overflow (scroll width 375, client width 375). All 20
  window marks sit inside the viewport (right edge 365). A tap places a tower (0 to 1).

### Numbers that differ from `docs/QA.md`

- The capped 1% low is 59.5 fps here. QA reports 51.8 fps. Mine is higher. Frame timing varies
  with the machine and the load. Neither figure is wrong.
- The gzip bundle is 394.90 kB after the fix. QA reports 394.56 kB from the pre-fix build. The
  code changed, so the small difference is expected.
- The suite has 216 tests. QA recorded 214 before the last two tests were added. README and
  `docs/ARCHITECTURE.md` now quote 216.

## 4. Defects

| ID | Severity | Status | File or screen | Reproduction | Expected | Actual |
|---|---|---|---|---|---|---|
| D1 | minor | Fixed | `src/game/data/towers.json`, `src/scenes/render/assets.ts` | Read `frost.projectileKey`; read the manifest key `proj.bell`; fire a Frost Bell | `docs/CONTRACTS.md` section 8 says the kind matches `projectileKey` | Data now says `proj.bell`. The renderer alias is gone. Rules emit `bell`, and the texture resolves to `proj.bell` directly. |
| D7 | minor | Fixed | `src/ui/overlay.ts`, `src/scenes/PlayScene.ts` | Place two towers by keyboard. Press `]` or `[` to cycle the selected tower. | A keyboard-only user selects any placed tower for upgrade or sell | `[` and `]` dispatch `hearthlight:cycle-tower`. `cycleTower` selects the next tower by id and wraps. `keyboard.mjs` passes with no mouse. |
| D8 | minor | Fixed | `src/scenes/MenuScene.ts` | Load the menu before any gesture | The label states the real audio state | The label now reads "Audio: starts on your first click", then "Audio: on" after unlock and "Audio: muted" when muted. `keyboard.mjs` records all three. |

### Post-fix evidence

I re-checked each fix on the current build. Typecheck exits 0, the suite has 216 tests and all
pass, and the build passes.

- **D1.** `frost.projectileKey` is now `proj.bell`. `projectileTexture` maps only the four real
  kinds (`lantern`, `cider`, `bell`, `spear`), and the old `frost` alias is gone. The rules
  derive the kind from `projectileKey`, so a Frost Bell emits `bell` and resolves to
  `proj.bell`. `tests/data.test.ts` asserts that every tower `projectileKey` is one of the four
  runtime art keys.
- **D7.** `[` and `]` dispatch `hearthlight:cycle-tower`. `PlayScene.cycleTower` selects the
  next or previous tower by id, clears placement and wraps at the ends. The overlay adopts the
  selection through `hearthlight:select-tower`. `tools/integration/keyboard.mjs` exits 0 with
  `verdict: "pass"`. With no mouse it places a tower, presses `]` to select it, `U` to upgrade
  to tier 2 (gold 160 to 105) and `S` to sell (gold 185, towers 0).
- **D8.** The menu label reads "Audio: starts on your first click" before the gesture, "Audio:
  on" after unlock, and "Audio: muted" when muted. `keyboard.mjs` records all three states.

No open defect remains.

## 5. Design and quality notes

### Balance

The curve is within the band: mean 0.71 early, 0.73 late, max 0.91 at wave 20, and three
breathers. The difficulty probe in QA shows a sensible build wins. The early-call path is
easier than the no-early path. Early call pays up to 60 gold and costs nothing, because a
player can place a tower during a wave. This is a design choice, not a defect. A future pass
could add a small cost to early call or block placement during a wave.

The curve checker is a DPS model. It does not model splash, slow, chain, armour pierce,
upgrades or placement. `docs/BALANCE.md` states these limits. Read the numbers as a shape, not
as a simulation.

### Readability

The board reads well. Roads, snow, blocked cells, towers, enemies and the village separate by
colour and shape. The 20 windows read as a life total. The six enemies are distinct, including
at 32x32. The enemy-contrast screenshot shows every type with a label. The tier gold pips show
tower tier.

The build screen has a small problem. The board is a serpentine of wide roads. It reads as a
maze, but it is a fixed two-lane layout. A first-time player may not see the two spawn points
and the merge. A short spawn arrow or lane label would help. This is a polish idea, not a
defect.

### Mobile

The overlay reflows to a top bar and a bottom sheet. It has no overflow at 375x667 and no
clipped control. Touch places a tower. The board stays small (about 375x234 canvas) because of
`Scale.FIT`. The docs state this limit. The "Rotate for a wider board" hint is honest.

### Accessibility

The overlay has labels, roles, a focus trap, live toasts, reduced motion and colourblind
patterns. Contrast is QA-measured with a lowest pair of 6.85:1. I did not recompute every pair.
The automated contrast test passes in the suite.

A keyboard user can build, then select any placed tower with `[` or `]`, and upgrade,
retarget or sell it. The settings, modals and hotkeys all work by keyboard. I verified this
path with `keyboard.mjs` and with no mouse.

### Performance

The board is one stamped `RenderTexture`. Projectiles, effects, labels and trails use fixed
pools. The overlay polls at 10 Hz. The sample holds 60 fps with 65 enemies. The QA five-wave
growth check shows 12 new children, inside the bound.

### Audio

The engine creates one context, only on a gesture. Three buses run in decibels with a limiter.
Music ducks about 5 dB under a wave. The save keeps volume and mute. I did not hear the mix.
Headless Chrome has no speaker.

### Docs honesty

The docs are direct about limits. They record the curve bridge, the missing prep clock, the
small mobile board and the headless audio limit. They do not call a non-run check a pass. The
frost key gap is now fixed and the docs drop that note. README and `docs/ARCHITECTURE.md` now
quote 216 tests, which matches the suite. The one forward reference was `docs/REVIEW.md`,
which is this page.

## 6. Remaining risks and unverified areas

| Area | Status |
|---|---|
| Real phones | Not verified. The 375x667 and touch checks use Playwright emulation. |
| Screen readers | Not verified. ARIA and focus were inspected in the DOM. No NVDA, JAWS or VoiceOver run. |
| Firefox and Safari | Not verified. Only Chrome 158 ran. |
| Audible quality and mix | Not verified. Headless Chrome has no speaker. |
| Long sessions | Not verified. The sample is 10 s. No hour-long soak ran. |
| 1% low variance | The low depends on the machine. My 59.5 fps and the QA 51.8 fps differ. |
| `phaser-arcade-physics` | Copied and unused. The docs state the reason. |
| Unmodified skills | 14 folders, `LICENSE` and `NOTICE` are present. The upstream commit `c6ca6c41…` is recorded. I did not compare bytes to the upstream clone. |

## 7. Final recommendation

**SHIP.**

The artifact is a complete, playable, data-driven tower defense with a coherent fiction and a
real skill method. The build, the tests, the loop, the audio gate, the balance band, the asset
pipeline, the save fallback and the frame budget all pass on my own run. The three minors I
raised are fixed and re-verified: the frost projectile key matches the art, the keyboard path
reaches every placed tower, and the menu states the real audio state. No blocker, no major and
no open product defect remains. The documentation test count now matches the suite. The
residual risks below sit outside this environment, not in the product.

Optional polish (not required for ship):

- Add a spawn arrow or lane label on the board.
- Add a visible prep-clock hint. The snapshot has no field for it, so this needs a data change.
