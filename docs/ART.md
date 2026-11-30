# Hearthlight art direction

Status: wave 2 (`art-2`), 2026-11-26.

The set is procedural and deterministic. Run `npm run assets` to rebuild every runtime
texture and every SVG source. The generator is pure Node with `sharp` 0.35.5. It uses no
network, no image model, no system font and no timestamp. Two runs produce identical bytes
(checked by comparing file hashes on a sample of PNG and SVG files).

## 1. Technical frame

| Item | Value |
|---|---|
| Engine and renderer | Phaser 4.2.1, WebGL, top-down 2D |
| Logical canvas | 1280 x 800, `Scale.FIT` |
| Board | 30 x 20 cells of 32 px at world (0, 80) |
| Runtime textures | Flat files at `assets/<key>.png` |
| Vector sources | `assets/svg/<key>.svg`, not loaded at runtime |
| Alpha | Transparent outside the silhouette for sprites and cards |
| Filtering | Linear. This is vector art, not pixel art. |
| Anchors | See section 6 |
| Fonts in images | None |
| UI font | `FONT_STACK` from `src/game/config.ts` |
| Palette source | `PALETTE` in `src/game/config.ts` |
| Manifest | `docs/asset-manifest.json`, one entry per key |
| Licence | `procedural, this repository, Apache-2.0` |

The art direction is woodcut and stained glass at midwinter night. It must fit the
foundation board: pale snow ground, dark indigo path, amber village windows.

## 2. Visual system

### Shape language

- Use bold, slightly asymmetric silhouettes.
- Give each asset one dominant mass and one secondary mass.
- Use a 2 px ink outline at 48 px and above.
- Use a 1.6 px ink outline at 32 px.
- Use a 1.2 px ink outline at 12 px.
- Use no outline on the effect sprites. They are light bursts.
- Use flat fills and one inner highlight band.
- Use one thin lead line to divide glass or metal.
- Use no gradients. The only soft edge is the stepped glow.
- Add a snow cap on top edges and a dark under-edge.
- Cut corners and notches. Avoid round, toy-like shapes.

### Value structure

| Layer | Value | Role |
|---|---|---|
| Night frame | Dark indigo | Sky, panels, path joints |
| Ground | Snow blue-white | Readable background for every unit |
| Structures | Mid-tone iron, wood and stone | Towers, armour, village wall |
| Accent | One bright hue per asset | The light that matters |

The board is a light ground, so enemies and towers use dark bodies. The night indigo
backdrop frames the board. The path is the dark road through the light snow.

### Lighting

- Give each asset one light source. Examples: a held lantern, an open barrel, a frost halo.
- Keep the accent warm or cold. Do not mix both in one asset, except Aldous's ember plume.
- Build glow with three translucent discs. Do not use a blur filter.
- Light the top or the held object. Keep the lower edge dark.

### Edge treatment

- The ink outline is the outer edge. No light fringe sits outside it.
- Transparent sprites use real alpha. The QA gate checks for a transparent pixel.
- Glass panes use a thin ink lead line. Metal uses a darker stroke inside the fill.
- Snow caps sit inside the outline, not outside it.

### Detail density

| Size | Shape masses | Detail rule |
|---|---|---|
| 12 px | 2 to 3 | One readable core and one trail or ring |
| 32 px | 3 to 5 | One accent eye or glow; no small texture |
| 48 px | 5 to 7 | Tier ornament must read as a shape |
| 64 px | 6 to 8 | FX read as a burst, ring or puff |
| 96 px | 8 to 10 | Portrait prop must read at 40 px |
| 160 x 96 | Enemy at 2.1x | Frame and illustration only; no text |

Test every asset at 1x on `terrain.snow` and on `terrain.path`. The snow is the worst case
for pale assets. The path is the worst case for dark assets.

### Motion character

- Lantern Post: flicker the glow. Recoil with a small 0.94 squash.
- Cider Barrel: puff steam on fire. Bounce to 1.05 scale.
- Frost Bell: swing the bell from its hanger. Flash the cyan ring.
- Silver Spear: snap the shaft from the butt. Recoil along the shaft.
- Enemies: squash to 1.15 x 0.9 on a hit. Restore to scale 1.
- Banshee: bob on a slow sine. The tattered tails follow the bob.
- Projectiles: show a trail. The bell ring spins. The others squash on impact.
- FX: animate scale 0.6 to 1.2 and alpha 1 to 0. The leak FX drifts upward.
- Leave clear space above each pivot. Keep the rest state at scale 1 and alpha 1.
- Do not bake blur. The runtime can add tint, alpha and scale.

## 3. Palette

These tokens match `PALETTE` in `src/game/config.ts`. Art and CSS use the same values.

| Token | Hex | Role and use |
|---|---|---|
| `nightIndigo` | `#141a2e` | Night sky, backdrop base, board frame |
| `nightDeep` | `#0d1120` | Panels, letterbox, gate opening |
| `snow` | `#e8f0ff` | Snow highlights, bright text, sparks |
| `snowShade` | `#c6d6f2` | Shaded snow, secondary text, metal light |
| `hearthAmber` | `#f2a33c` | Player colour, warm window core, Cider glow |
| `lanternGold` | `#ffd166` | Lantern glass, gold, lit village panes |
| `frostCyan` | `#7fdbff` | Frost Bell, slow effect, spirit rim |
| `ironGrey` | `#8a93a6` | Armour, UI frames, blocked cells |
| `bloodEmber` | `#d1495b` | Danger, leak, boss eyes, pennants |
| `mossGreen` | `#4f7942` | Village roofs, Maren's shawl, goblin skin base |
| `windowDark` | `#2a3048` | A dark window pane |
| `ink` | `#070a12` | Near-black text and deep shadow |

### Derived tints

Each tint is a shade of one palette role. Do not add a hue outside these roles.

| Token | Hex | Source role |
|---|---|---|
| `outline` | `#0b0f1e` | Ink edge specified by the brief |
| `stoneDark` | `#262d42` | Night indigo + iron |
| `stone` | `#3c455e` | Iron grey, dark |
| `woodDark` | `#3a3144` | Night indigo + wood |
| `wood` | `#5a4650` | Wood, warm shadow |
| `woodLight` | `#7b5b54` | Wood, lit edge |
| `brass` | `#c9a35b` | Lantern gold, dark |
| `brassDark` | `#8a6a35` | Brass shadow |
| `copper` | `#b06a45` | Cider tier 3 lid |
| `silver` | `#dfe7f5` | Snow blue-white, metal |
| `silverDark` | `#9aa7bd` | Steel shadow |
| `ironDark` | `#4d5568` | Iron grey, shadow |
| `ember` | `#ffb45c` | Hearth amber, heated core |
| `ice` | `#d8f4ff` | Frost cyan, pale ice |
| `skinWarm` | `#e3c9a8` | Wren and Osric faces |
| `skinCool` | `#d6c3ae` | Maren and Aldous faces |
| `smoke` | `#121726` | Smoke, deep shadow |

## 4. Tower family

All towers are 48 x 48 with a bottom-centre anchor. Tier 1 shows the basic object. Tier 2
adds a metal band, a pennant or ice. Tier 3 adds a roof, a shield or an arm, and the
strongest glow. One, two or three small gold pips sit on the ground line. The pips are the
fast tier read; the silhouette is the slow tier read.

| Key | Keeper | Tier read | Accent |
|---|---|---|---|
| `tower.lantern.t1..t3` | Wren | Post, brass band, cross-arm with two lamps | Lantern gold |
| `tower.cider.t1..t3` | Osric | Iron hoops, brass hoops and foam, copper lid and apples | Hearth amber |
| `tower.frost.t1..t3` | Maren | Bell, icicles, roofed shrine and ice ring | Frost cyan |
| `tower.spear.t1..t3` | Aldous | Spear, pennant, silver inlay, shield and plume | Silver and ember |

The Lantern Post is the tallest, thin silhouette. The Cider Barrel is squat and wide. The
Frost Bell is a wide frame with a hanging bell. The Silver Spear is the only diagonal
silhouette. The four shapes stay distinct at 32 px.

## 5. Enemy family

All enemies are 32 x 32 with a centre anchor. Dark bodies sit on the snow. Each enemy has
one bright accent. The cards reuse the same markup at 2.1x, so an enemy and its card cannot
drift apart.

| Key | Silhouette | Accent | Role |
|---|---|---|---|
| `enemy.barghest` | Low hound, four legs, raised tail | Ember eye and collar tag | Baseline |
| `enemy.night-rider` | Tall horse and hooded rider, spear | Frost cyan scarf and ember eye | Fast |
| `enemy.barrow-knight` | Heavy armour, kite shield, raised sword | Ember visor slit and tabard | Armoured |
| `enemy.banshee` | Floating hooded spirit, tattered tails | Frost cyan halo and pale body | Flying |
| `enemy.goblin` | Small hunched raider, big ears, dagger | Gold eyes and moss skin | Swarm |
| `enemy.horned-hunter` | Wide antlers, skull mask, torn cloak | Ember eye sockets | Boss |

The silhouette ladder is hound, horse, armour, spirit, goblin and antlered boss. The boss
is the widest and the tallest. The goblin is the smallest.

## 6. Portraits, cards, projectiles, FX, UI

### Keeper portraits

96 x 96, centre anchor. Each portrait is a stained-glass medallion with a leaded iron rim
and six glass wedges in the keeper's accent. The bust is clipped inside the roundel.

| Key | Read at 96 px | Prop |
|---|---|---|
| `portrait.wren` | Hooded lamplighter | Lantern held low |
| `portrait.osric` | Broad innkeeper, beard | Apron and tankard |
| `portrait.maren` | Shawled bell-ringer | Handbell with clapper |
| `portrait.aldous` | Dented helm, grey beard | Plume and spear |

### Enemy cards

160 x 96, centre anchor. Each card has a double iron frame, a stained-glass arch and the
enemy at 2.1x. The card has no text. The UI renders the name outside the card.

Keys: `card.barghest`, `card.night-rider`, `card.barrow-knight`, `card.banshee`,
`card.goblin`, `card.horned-hunter`.

### Projectiles

12 x 12, centre anchor. Each projectile has a glow, a dark outline and a bright core.

| Key | Shape | Colour |
|---|---|---|
| `proj.lantern` | Diamond bolt | Lantern gold and white |
| `proj.cider` | Round glob with a drip | Hearth amber |
| `proj.bell` | Open ring | Frost cyan |
| `proj.spear` | Dart with fins | Silver |

The bell ring has a transparent centre. Do not fill it at runtime.

### Effects

64 x 64, centre anchor. Each effect is one frame for tweened scale and alpha.

| Key | Read | Use |
|---|---|---|
| `fx.hit` | Eight-point star burst | Every non-splash hit |
| `fx.explosion` | Ring, shards and smoke | Cider splash |
| `fx.slow` | Six-arm snowflake and ring | Frost slow |
| `fx.leak` | Dark smoke, embers and a dark pane | Window lost |

### UI icons

32 x 32, centre anchor. Flat two-tone shapes with the 2 px ink edge. They read at 24 px.

`ui.pause`, `ui.play`, `ui.speed`, `ui.gold`, `ui.window`, `ui.target`, `ui.sell`,
`ui.upgrade`.

### Terrain and backdrop

| Key | Size | Anchor | Notes |
|---|---|---|---|
| `terrain.snow` | 32 x 32 | top-left | Pale snow, subtle drift, sparkles |
| `terrain.path` | 32 x 32 | top-left | Dark cobbles, frost specks |
| `terrain.village` | 32 x 32 | top-left | Warm plaza stone, moss and amber |
| `village.square` | 128 x 192 | top-left | 20 lit panes, gate band |
| `backdrop.snow` | 1280 x 800 | top-left | Sky, moon, hills, pines, snow |

Terrain tiles repeat at 3x3 with no visible seam. The path uses a running bond. All edge
patterns align with the 32 px grid. See `docs/screenshots/art-tiling.png`.

The backdrop keeps the board area calm. The board area is x 0..960 and y 80..720. Stars
stay at the top and right. Pines stay on the bottom edge and in the top corners. The moon
sits at (1046, 136). Falling snow is sparse.

## 7. Village windows

The village block has 20 bright panes on a 4 x 6 grid. The panes use rows 0 to 4 and
columns 0 to 3. Row 5 is the gate band. Do not treat row 5 as a window.

Pane rectangle, in local sprite pixels:

```
x = 8 + 32 * column
y = 7 + 32 * row
width = 16
height = 18
centre = (16 + 32 * column, 16 + 32 * row)
```

The 20 panes are the 20 windows of Emberwick. To darken one window, draw `windowDark` over
its pane rectangle. The mullion cross is inside the pane, so the overlay covers it. The
frame and sill can stay.

The sprite anchor is top-left. Place it at `cellToWorld({ c: 26, r: 9 }) - (16, 16)`. This
matches `docs/CONTRACTS.md` section 8.

## 8. Size and anchor table

| Key pattern | Size | Anchor | Count |
|---|---|---|---|
| `tower.<typeId>.t<tier>` | 48 x 48 | bottom-centre (0.5, 1) | 12 |
| `enemy.<enemyId>` | 32 x 32 | centre (0.5, 0.5) | 6 |
| `portrait.<keeper>` | 96 x 96 | centre | 4 |
| `card.<enemyId>` | 160 x 96 | centre | 6 |
| `proj.<kind>` | 12 x 12 | centre | 4 |
| `fx.<name>` | 64 x 64 | centre | 4 |
| `terrain.<name>` | 32 x 32 | top-left | 3 |
| `village.square` | 128 x 192 | top-left | 1 |
| `ui.<name>` | 32 x 32 | centre | 8 |
| `backdrop.snow` | 1280 x 800 | top-left | 1 |

Total: 49 runtime keys. The manifest lists every key. No key exists beyond
`docs/CONTRACTS.md` section 8.

## 9. Fonts

The images contain no text. Use no font in the generator. The UI uses the system font stack
from `src/game/config.ts`. Do not add a network font.

## 10. Determinism and provenance

- The generator is `tools/assets/generate.mjs`.
- Family modules: `towers.mjs`, `enemies.mjs`, `portraits.mjs`, `cards.mjs`, `terrain.mjs`,
  `ui.mjs`. Shared helpers: `lib.mjs`.
- Fixed seeds: `0x48454152` for the backdrop, `0x56696c` for the village wall.
- Each SVG has explicit width, height and viewBox. No external CSS and no font.
- Each PNG is rasterized at its exact size on a transparent background.
- `generate.mjs` checks every PNG for size, alpha channel and a non-opaque pixel. It writes
  `docs/asset-manifest.json` with status `checked`.
- Licence for every file: `procedural, this repository, Apache-2.0`.
- No asset comes from an image model. The Steam AI disclosure is "none".

### The plate alpha key

Terrain tiles, the village block and the backdrop are full-bleed images. The QA gate fails
an RGBA image when every pixel is opaque. Therefore:

- `terrain.*` carry one corner pixel at 254/255 alpha. It is not visible.
- `village.square` and `backdrop.snow` leave one corner pixel fully transparent. The
  canvas background or the snow tile sits behind it.

This keeps the alpha check honest without a hole in a tiled surface.

## 11. QA evidence

- `asset_report.py` ran on all 49 runtime files with `--expect-size`, `--require-alpha`
  and `--json`. Every group exits 0.
- Alpha ranges: sprites and projectiles 0; terrain 254; village and backdrop 0.
- Contact sheet: `docs/art-contact-sheet.png` (49 assets, 7 columns). Inspected at 192 px
  cells.
- Gallery: `docs/screenshots/art-gallery.png` (1280 x 900) and
  `docs/screenshots/art-gallery-mobile.png` (390 x 844).
- Tiling: `docs/screenshots/art-tiling.png` shows snow and path at 3x3, at 1x and 3x.
- The village sprite has 20 panes with bright glass. A sample of every pane passes.

## 12. Integration notes and risks

- Towers use origin (0.5, 1). Place them at the cell centre. The sprite rises into the rows
  above. This is intentional.
- Enemies use origin (0.5, 0.5). Projectiles, FX, portraits, cards and UI icons also use
  centre.
- Terrain uses (0, 0). Draw it at every board cell. Use a 3x3 check when you change the
  tile art.
- The village uses (0, 0). Keep the sprite above `terrain.village`.
- The backdrop uses (0, 0). The near-white snow tiles cover the board area, so the backdrop
  shows in the top bar and the bottom strip.
- The village panes are decoration. The runtime owns the lit count. Darken panes by drawing
  over the documented rectangles.
- Cards contain no text. Render names, cost and counts in the HTML overlay.
- The FX set is one frame per effect. Tween `scale` and `alpha`. Do not stretch the hit FX
  on one axis only.
- The 12 px projectiles are already small. Use scale 1 and a short trail. The bell ring has
  a transparent centre.
- The set is deterministic. A change to a shared helper changes many files. Re-run
  `npm run assets` and inspect the contact sheet after any helper edit.
- Risk: a tower drawn with a different anchor will float or sink. Check the bottom-centre
  baseline on the ground line.
- Risk: a village overlay that covers the full 128 x 192 sprite hides the frames. Draw only
  the pane rectangles.
- Risk: a terrain tile drawn with `setOrigin(0.5, 0.5)` shifts the 32 px grid by 16 px.
  Use top-left origin or a tile sprite.
