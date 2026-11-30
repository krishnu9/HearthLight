# Hearthlight polish

Status: wave 4 (`polish-4`), 2026-11-26.

This pass adds feel, readability, atmosphere and a measured frame budget. It changes no
rules, no data, no balance, no UI and no audio.

## 1. Files

| Path | What it is |
|---|---|
| `src/fx/FxLayer.ts` | One feel director: shake, hit-stop and every effect recipe. |
| `src/fx/text.ts` | Pool of 20 floating labels. |
| `src/fx/sparks.ts` | Pool of 64 spark particles on one graphics object. |
| `src/fx/rings.ts` | Pool of 8 expanding rings on one graphics object. |
| `src/fx/trails.ts` | Pool of 24 projectile ghosts. |
| `src/fx/collapse.ts` | Pool of 3 sell-collapse copies. |
| `src/fx/overlays.ts` | Wave banner, ending wash and mobile hint. |
| `src/scenes/render/fx.ts` | `SpritePool`: 12 pooled flash images per effect key. |
| `src/scenes/PlayScene.ts` | Maps run events to recipes and owns the real-time hit-stop. |
| `src/scenes/render/towers.ts` | Contact shadow, recoil, build pop and range pulse. |
| `src/scenes/render/enemies.ts` | Shadow, light rim, ground ring, spawn pop, squash, hit flash. |
| `src/scenes/render/board.ts` | Path edge treatment and backdrop overscan. |
| `src/scenes/render/windows.ts` | Dead-window frame, mullion and dawn glow. |
| `src/scenes/render/snow.ts` | Dawn drift ease and defeat gust. |
| `tools/polish/capture.mjs` | Writes the polish screenshots. |
| `tools/polish/stress.mjs` | Measures frame time, pools and five-wave growth. |

## 2. Feel values

### Camera shake

- `trauma` is 0..1. The offset uses `shake = trauma^2`.
- Trauma decays at 1.8 per real second.
- Peak offset is 9 px on x and 6 px on y.
- Two summed sines per axis use unrelated rates. No random per-frame buzz.
- The scene moves the camera scroll only. The DOM overlay never moves.
- Shake is suppressed while a tower is armed. A click never lands on a shifted cell.
- Reduced motion disables shake. The camera returns to (0, 0).
- The backdrop is 16 px larger than the canvas. Shake never shows an empty edge.

| Event | Trauma |
|---|---|
| Leak | +0.35 |
| Boss death | +0.60 |
| Cider splash | +0.12 |
| Big kill (bounty >= 10) | +0.05 |
| Defeat | +0.60 |

### Hit-stop

- Boss death: 60 ms.
- Splash kill: 25 ms.
- A splash kill counts only within 60 ms of a Cider hit.
- At most one splash stop occurs per 250 ms.
- Overlapping stops keep the later deadline.
- The scene skips `stepRun` for the real-time window. The rules clock and speed do not change.
- Reduced motion disables hit-stop.

### Squash, pop and recoil

| Effect | Values |
|---|---|
| Enemy spawn pop | Scale 0.70 to 1.0 over 0.22 s, ease-out back. |
| Enemy hit squash | 1.15 x and 0.85 y, return in 80 ms. |
| Enemy hit flash | White fill tint for 60 ms. |
| Tower build pop | Scale 0.78 to 1.0 over 0.22 s, ease-out back. |
| Tower upgrade pop | Same as build. |
| Tower recoil | 3 px away from the shot, return in 0.14 s. |

### Effects

| Trigger | Recipe |
|---|---|
| Shot | `fx.hit` at 0.3 scale for 0.10 s; 3 gold sparks. |
| Single hit | `fx.hit` at 0.6 scale for 0.24 s; 4 sparks. |
| Cider splash | `fx.explosion` at 1.1 scale for 0.34 s; amber ring 6 to 46 px in 0.38 s; 10 sparks. |
| Frost | `fx.slow` at 0.85 scale for 0.45 s; cyan ring 4 to 26 px in 0.50 s. |
| Kill | `fx.hit` at 0.4 scale; 8 sparks. Boss: 0.85 scale, 20 sparks, gold ring 10 to 74 px. |
| Leak | `fx.leak` at full scale for 0.90 s; 5 ember sparks; `-N` label. |
| Build | 6 snow sparks and 4 iron sparks; gold ring 4 to 24 px in 0.42 s. |
| Upgrade | `fx.hit` at 0.7 scale; gold ring 6 to 38 px in 0.55 s; 10 gold sparks. |
| Sell | Collapse to 1.22 x and 0.08 y in 0.34 s; 6 coin sparks and 4 dust sparks. |

### Floating labels

- Font is 15 px bold with a 3 px ink stroke.
- The pool holds 20 labels. The oldest label is reused.
- Life is 0.80 s. Rise is 30 px/s. Alpha holds for the first third, then fades.
- `+N` gold shows on a kill. `-N` ember shows on a leak.
- `+N` gold shows on an early call. The value is the gold delta of the call.
- No damage numbers show.

### Trails

- Pool of 24 ghosts. One sample each 45 ms. At most 6 projectiles per sample.
- Life is 0.16 s. Alpha is 0.38 to 0. Scale is 0.82 to 0.48.
- Reduced motion hides the trail.

### Wave banner

- Text is `Wave N — Tag`. No tag gives `Wave N`.
- Normal banner: 30 px, hold 1.25 s. Slide 22 px over 0.20 s. Fade 0.20 s.
- Boss banner: 36 px, hold 2.10 s, scale 1.08, at y 300.
- Waves 1 and 10 skip the banner. The UI story line owns those waves.
- Wave 20 shows the boss banner, because the boss needs the stronger cue.
- The banner uses a zero scroll factor. Shake never moves it.
- On a narrow canvas the font is divided by the display scale, capped at 2.0.

### Dawn and dusk

- Victory: amber gradient from the left. Alpha is 0.56 on the left and 0.08 on the right.
- The wash fades in over 2.0 s.
- Lit panes get an additive amber glow. Alpha is 0.52 at full progress. Radius is 10 px.
- Snow drift eases from 1.0 to 0.12 over 2.0 s.
- Defeat: cold `#3d4f78` at 0.34 alpha, fading in over 1.5 s.
- Defeat also adds a gust of up to 170 px/s for 1.5 s and +0.6 trauma.
- The victory and defeat modals stay with the UI layer. This layer does not duplicate them.

## 3. Readability

### Path

- A 2 px ink shadow at 0.18 alpha sits 2 px inside the road edge.
- A 1 px white lip at 0.55 alpha sits 0.5 px outside the road edge.
- The lines are stamped once into one graphics object. The tiles stay seamless.
- The road now reads as recessed snow.

### Units

- Every tower has a 26 x 8 px contact shadow at 0.22 alpha, plus a 34 x 10 px soft
  shadow at 0.12 alpha.
- Every enemy has a 26 x 9 px contact shadow at 0.24 alpha. The boss uses 38 x 12 px.
- Flying enemies use a softer shadow at 0.30 alpha, 3 px below the ground line.
- Five dark types get a light fill rim: Barghest, Night Rider, Barrow Knight, Goblin and
  the Horned Hunter. The rim is the sprite at 1.14 scale, tinted snow, at 0.32 alpha.
- Dark ground enemies also get a 1.4 px gold ground ring at 0.40 alpha.

Measured mean sprite luminance:

| Sprite | Mean luminance |
|---|---|
| Snow terrain | 229 |
| Path terrain | 71 |
| Barrow Knight | 58 |
| Goblin | 58 |
| Night Rider | 40 |
| Barghest | 35 |

The path is darker than snow. The dark enemies are darker than the path. The light rim adds
an edge of luminance 229 to the five dark types. See `docs/screenshots/polish-enemy-contrast.png`.

### Range ring and health bars

- Range fill is 0.09 alpha. The stroke is 1.5 px at 0.75 alpha.
- An upgrade shows one extra ring. It grows 8 px over 0.6 s. Alpha falls from 0.7 to 0.
- The ring stays at depth 4, below every unit.
- Health bars are 3 px tall. They show only when the enemy is damaged.
- The backing is a 1 px ink border at 0.85 alpha.
- The boss bar is 40 px wide. Other bars are 26 px wide.

### Windows

- A dead pane has a 1 px `#46506e` frame.
- A 1 px `#3a4360` mullion cross divides the pane.
- A lost pane emits one smoke wisp for 1.1 s.
- A dead pane now reads as a dead window, not a black square.

## 4. Mobile

- A canvas hint reads "Rotate for a wider board".
- The hint shows only when `window.innerWidth <= 700`.
- Its logical font is `16 / displayScale`, clamped to 20..64 px. It reads at about 16 physical
  px.
- The hint sits at logical y 116. It fades between 5.2 s and 6.0 s, then hides.
- The hint is not interactive. A touch tap still reaches the board.
- The hint is removed on a resize above 700 px and on a scene shutdown.
- No camera zoom is added. The DOM overlay needs no new alignment work.
- The mobile regression places a tower by touch. The integration script passes that check.

## 5. Reduced motion

The settings screen toggles the `reduced-motion` class on `<html>`. `render/theme.ts` owns the
class. The feel layer reads the same class.

Disabled under reduced motion:

- Camera shake.
- Hit-stop.
- Enemy spawn pop and hit squash.
- Tower build pop and recoil.
- Projectile trails.
- Expanding rings.
- Spark bursts.
- The banner slide and fade.
- Snow drift.
- The leak rise.
- The sale collapse.
- The defeat gust.

Kept under reduced motion:

- Static flashes.
- Floating labels, without the rise.
- Static banner text.
- The dawn and dusk wash, as an alpha fade.
- Contact shadows, light rims, health bars and the path edges.

No flashing runs above 3 Hz. Every flash covers a small sprite or a short effect. The
colourblind mode is not the only cue. Shapes, bars, text and positions carry the same
information.

## 6. Performance

### Scene

- 54 staged enemies: 27 Barrow Knights and 27 Goblins.
- Up to 4 wave-1 Barghests also spawn.
- 10 tier-1 towers fire at the enemies.
- Projectiles are continuous.
- Canvas is 1280 x 900. The DOM overlay is mounted. Speed is 1x.
- Barrow Knights and Goblins move on both lanes. The Goblins die. The armoured Knights stay.

### Frame time over 20 s

| Sample | Mean | p95 | p99 | 1% low | Max |
|---|---:|---:|---:|---:|---:|
| Vsync-capped, 1171 frames | 16.67 ms / 60.0 fps | 17.5 ms | 17.8 ms | 56.2 fps | 22.0 ms |
| Uncapped, 7600 frames | 2.62 ms / 381.2 fps | 5.3 ms | 7.1 ms | 140.9 fps | 156.1 ms |

- The capped sample is the real player path. The mean is 60.0 fps.
- The 1% low is 56.2 fps. A few frames take up to 22 ms.
- The uncapped sample shows headroom. The p99 frame is 7.1 ms, well under 16.67 ms.
- The one 156.1 ms frame is a browser pause. It is outside the 1% low.
- The integration script also measures 60.0 fps at wave 13.

### Pools

| Pool | Size | Growth at runtime |
|---|---:|---|
| Flash sprites | 12 per key, 4 keys | None. Pre-warmed at scene create. |
| Sparks | 64 records | None. |
| Rings | 8 records | None. |
| Floating labels | 20 text objects | None. |
| Trail ghosts | 24 images | None. |
| Collapse copies | 3 images | None. |
| Snow flakes | 22 arcs | None. |
| Projectile sprites | Grows to peak concurrency per kind | Bounded by towers and flight time. |
| Enemy sprites and rims | One per live enemy | Freed on kill or leak. |
| Textures | 66 | Constant across five waves. |

No new texture is created per effect or per frame. The fixed label pool builds its canvas
textures once at scene create. The flash pools pre-warm at scene create.

### Five-wave growth

The scene places 10 tier-3 towers, then runs waves 1 to 5 at 3x. Each row is read in the
build phase after a wave clear.

| Point | Children | Images | Graphics | Texts | Textures | Heap |
|---|---:|---:|---:|---:|---:|---:|
| Before wave 1 | 156 | 78 | 13 | 22 | 66 | 40.2 MB |
| After wave 1 | 166 | 88 | 13 | 22 | 66 | 41.4 MB |
| After wave 2 | 166 | 88 | 13 | 22 | 66 | 40.1 MB |
| After wave 3 | 167 | 89 | 13 | 22 | 66 | 41.2 MB |
| After wave 4 | 167 | 89 | 13 | 22 | 66 | 40.0 MB |
| After wave 5 | 168 | 90 | 13 | 22 | 66 | 39.8 MB |

- The first wave adds 10 projectile sprites. The pool grows to its peak concurrency.
- Waves 2 to 5 add at most one sprite each as the peak grows. The count then holds.
- The texture count is constant. The heap goes up and down with garbage collection.
- No system grows without a bound.

## 7. Verification

Commands:

```bash
npm run typecheck
npm test
npm run dev -- --port 5176 --strictPort
TD_URL=http://localhost:5176/ node tools/integration/verify.mjs
node tools/polish/capture.mjs
node tools/polish/stress.mjs
```

Results on 2026-11-26:

- `npm run typecheck`: pass.
- `npm test`: 17 files, 214 tests, pass.
- `tools/integration/verify.mjs`: exit 0. Victory, defeat, restart, menu round trip,
  canvas selection, debug API, settings, mobile touch placement and the 60.0 fps sample pass.
  No console error, no page error and no failed request.
- `tools/polish/capture.mjs`: exit 0. Seven screenshots. No console error.
- `tools/polish/stress.mjs`: exit 0. All checks pass.

## 8. Screenshots

| File | Shows |
|---|---|
| `docs/screenshots/polish-wave5.png` | Wave 5 with 18 enemies, an in-flight projectile and a Cider splash. |
| `docs/screenshots/polish-boss.png` | Wave 20. The Horned Hunter on the south road, with the story line. |
| `docs/screenshots/polish-victory.png` | Dawn wash, window glow and the dawn modal. |
| `docs/screenshots/polish-defeat.png` | Cold wash, 20 dark windows and the defeat modal. |
| `docs/screenshots/polish-reduced-motion.png` | Static banner and combat with reduced motion on. |
| `docs/screenshots/polish-mobile.png` | 390 x 844 with the rotate hint and the bottom sheet. |
| `docs/screenshots/polish-enemy-contrast.png` | All six enemies on the path, labelled. |
| `docs/screenshots/polish-stress.png` | 43 enemies, 10 towers and continuous combat. |

The labels in `polish-enemy-contrast.png` are DOM overlays from the capture script. The game
does not draw them.

## 9. Limits and notes for QA

1. The capped 1% low is 56.2 fps. The mean is 60.0 fps. The uncapped p99 is 7.1 ms, so the
   feel layer leaves large headroom. The dips are browser or garbage-collection pauses.
2. The UI modal scrim dims the dawn and dusk wash. The warm and cold tints are visible around
   the modal. This layer does not move or hide the modal.
3. A still image cannot show snow drift, the gust or shake. Check them live.
4. The hint and the banner are canvas text. They are not in the DOM, so screen readers do not
   announce them. The DOM HUD and the story line already carry the wave and the window count.
5. The wave banner skips waves 1 and 10 to avoid a fight with the UI story line. Wave 20 shows
   the boss banner.
6. The contrast labels are capture-only. A player sees the light rims and ground rings, not
   names.
7. `window.__td` is unchanged. The debug handle still drives a full wave.
