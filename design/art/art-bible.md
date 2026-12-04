# Art Bible: HearthLight — Godot v0.1.0

> **Status**: Draft for v0.1.0
> **Owned By**: CCGS art-director role; authored in this worktree by the writer
> **Last Updated**: 2026-12-03
> **Engine / platform**: Godot 4.7.2, GDScript, 2D; macOS; keyboard primary
> **Art Director Sign-Off (AD-ART-BIBLE)**: CONCERNS (self-assessed) 2026-12-03 — see §12

## How to read this document

This is a constraint document. Every rule exists to rule visual options out, so a
contributor can make a decision without asking. It is normative for the Godot
build.

**Source order when documents disagree:**

1. The 12 palette tokens in `docs/GDD.md` section 9 are exact and immutable.
2. This art bible decides how those tokens and the visual style are applied.
3. `godot/**` code is the current implementation. Where code and this document
   disagree, the code is a compliance gap, not a new rule.

The visual target is the woodcut and stained-glass direction re-expressed for a
native Godot build in `godot/DESIGN-CONCEPT.md` section 13. The browser build,
its generated PNG/SVG set, and its asset tooling are reference-only. Nothing in
them ships.

---

## 1. Visual Identity Statement

**One-line rule:** Woodcut and stained glass at midwinter night: flat fills,
bold slightly asymmetrical silhouettes, one ink edge, one light source, no
gradients.

When a visual decision is ambiguous, choose the option that keeps the object
flat, dark-bodied on pale snow, and lit by exactly one accent.

### 1.1 Pillars

| ID | Pillar | What it demands visually |
|---|---|---|
| P1 | A village, not a war | Candlelit folk horror with a warm centre. Ordinary trades, not military hardware. Warmth stays local to windows, lanterns and hearths. |
| P2 | Every window is a person | The 20 windows are the life total. A lost window must be visible as a dark pane with a cross, never as a number alone. |
| P3 | Four trades hold the gate | Each keeper's trade has one unmistakable silhouette and one accent: Wren gold, Osric amber, Maren cyan, Aldous silver. |
| P4 | Readable at board scale | One glance, one silhouette, one accent. Detail that does not survive at 32 px is not part of the read. |

### 1.2 Supporting principles

| Principle | Design test | Serves |
|---|---|---|
| **Silhouette before detail** | If an asset needs interior detail to be identified, remove the detail and change the outline instead. | P4, P3 |
| **Dark body, light ground** | When contrast is ambiguous, darken the body and keep the ground pale. Never rely on hue alone. | P2, P4 |
| **One light per object; warmth is local** | When an asset feels flat, add one accent at the light source. When a scene feels cold, warm only a window, lantern or hearth, never the whole board. | P1, P3 |

### 1.3 What the statement rules out

- Gradients, blurs, soft airbrush shading, and photographic textures.
- Round, toy-like shapes and uniform symmetry. Cut corners, notches and one
  dominant mass are the norm.
- A second saturated hue used as decoration rather than meaning.
- Detail that only reads at portrait or card size.
- Text baked into art. All copy is native UI text.

---

## 2. Mood & Atmosphere

### 2.1 State targets

Each state must look different from every other state at a glance.

| State | Emotional target | Lighting character | Atmospheric descriptors | Energy | Visual carrier |
|---|---|---|---|---|---|
| **Menu** | Held breath before a long night | Deep indigo field, one warm gate, low peripheral contrast | Still, cold, expectant, small, sheltered | Contemplative | Banded night backdrop, gate silhouette, five gold gate panes, ember icon |
| **Preparation** | Planning under pressure | Cool board, warm village pools, medium contrast | Practical, tense, communal, provisional | Measured | 20 lit panes, build cards, range rings, next-wave preview |
| **Wave** | Alert tension | Cool key on the road, warm tower accents, high local contrast | Urgent, exposed, moving, loud, close | Frenetic | Road strip, health bars, projectiles, impact rings |
| **Midnight (wave 10)** | The night at its heaviest | Deepest indigo, amber windows fighting the dark, high contrast | Circled, heavy, surrounded, stubborn | Relentless | Four-type mix, midnight banner, dense lane traffic |
| **First light (wave 20)** | Dread with a thin edge of hope | Indigo sky with the first warm lift, blood-ember boss accent, highest contrast | Wide, antlered, final, cold, thin | Relentless | Horned Hunter antlers, boss diamond, first-light banner |
| **Victory** | Relief that costs something | Gold title over a dark field, warm accent, low motion | Dawn, quiet, earned, warm, spent | Calm | Gold `Victory` title, exact dawn copy, window result |
| **Defeat** | Absence, not spectacle | Cold dark field, danger-pink title, no warm accent | Silent, emptied, dark, still, final | Still | `Defeat` title, dark-window language, exact defeat copy |

### 2.2 Lighting doctrine

- Every object has **one** light source. Examples: a held lantern, an open
  barrel, a frost halo, a raised spear.
- Keep the accent warm or cold per asset. Do not mix warm and cold accents in
  one object. The Horned Hunter is the only exception: blood-ember eyes against
  snow-white antlers.
- Light the top or the held object. Keep the lower edge dark.
- Final-style glow is built from two or three stepped translucent discs. Never
  use a blur filter. v0.1.0 placeholders approximate this with one alpha disc or
  one arc.
- The board is a light ground. Towers and enemies are dark bodies. The night
  indigo frames the board; the road is the dark cut through the snow.

### 2.3 State separation test

Any two states must differ in at least two of these four:

1. Dominant temperature (cool / warm / mixed).
2. Contrast level (low / medium / high).
3. Dominant token (`nightIndigo`, `hearthAmber`, `bloodEmber`, `windowDark`).
4. Motion energy (still / measured / frenetic).

If a new state differs in only one, it is a variant, not a state.

---

## 3. Shape Language

### 3.1 Core geometry

- One dominant mass plus one secondary mass per asset.
- Bold, slightly asymmetrical silhouettes. Symmetry is allowed only for the
  gate and the window grid.
- Cut corners, notches and flat edges. Avoid round, toy-like bodies.
- Tower families are distinguished by **aspect ratio first**, then by a
  secondary mass, then by accent colour.
- Enemies are distinguished by **height and width first**, then by limb or wing
  shape, then by accent.

### 3.2 Tower family silhouettes

All towers sit at a cell centre. The drawn body stays inside a 48 × 48 cell
budget, with the base near the cell centre and the body rising above it.

| Family | Dominant mass | Aspect | Secondary mass | Accent | Tier read | 32 px test |
|---|---|---|---|---|---|---|
| **Lantern Post** (Wren) | Thin vertical post, 6 px wide, 22 px tall | Tallest and thinnest | Diamond head, 22 × 22 | `lanternGold` | 1–3 gold pips; final style adds cross-arm and two lamps | Reads as a vertical line with a diamond, distinct from every other family |
| **Cider Barrel** (Osric) | Squat barrel, 24 × 25 | Widest base, low | Two iron hoops and a top arc | `hearthAmber` | 1–3 pips; final style adds foam, copper lid, apples | Reads as a wide rounded block, never as a post |
| **Frost Bell** (Maren) | Wide bell trapezoid, 30 × 26 | Wide and hanging | Open cyan ring, radius 21, and snow clapper | `frostCyan` | 1–3 pips; final style adds icicles, roofed shrine, ice ring | Reads as a bell inside a ring, distinct at a glance |
| **Silver Spear** (Aldous) | Diagonal shaft, 30 × 34 | Only diagonal silhouette | Pennant near the midpoint, spear tip | `snow` and `ink`; ember pennant | 1–3 pips; final style adds silver inlay, shield, plume | Reads as a diagonal, never as a vertical or a block |

The four silhouettes must stay distinct with colour removed and with tier pips
removed. Pips identify tier; the body identifies family.

### 3.3 Enemy silhouettes

All enemies are drawn around a centre anchor with a nominal 32 × 32 footprint.
The boss needs 72 px of vertical clearance because of the antlers and the boss
marker.

| Enemy | Role | Silhouette | Accent | Identity tell | Avoid |
|---|---|---|---|---|---|
| **Barghest** | Baseline hound | Low, wide body with four legs and a raised tail | Ember/gold eye | The only low quadruped | Do not make it tall or hunched |
| **Night Rider** | Fast rider | Tall horse mass plus a hooded rider circle | `bloodEmber` eye; `ironGrey` mount | The only mounted silhouette | Do not give it a shield or a wide base |
| **Goblin** | Swarm raider | Smallest silhouette: hunched circle, big ears, short legs | `lanternGold` eyes, `mossGreen` skin | The only small, ear-driven shape | Do not make it armoured or tall |
| **Banshee** | Flying spirit | Floating tapered body with two wing arcs and a trailing tail | `frostCyan` body, `snow` wings | The only winged, floating shape | Do not give it legs or a grounded base |
| **Barrow Knight** | Armoured heavy | Heavy rectangular armour, kite shield left, sword diagonal right | `bloodEmber` visor slit and tabard | The only block-and-shield shape | Do not make it thin or fast-looking |
| **Horned Hunter** | Boss | Widest and tallest body, antlers to roughly ±24 px, boss diamond above | `bloodEmber` eyes, `snow` antlers, `ink` body | The only antlered shape and the only boss diamond | Do not reuse the Barrow Knight block or the Banshee float |

Silhouette ladder, smallest to largest: Goblin, Barghest, Night Rider, Banshee,
Barrow Knight, Horned Hunter. The boss must be the widest and tallest. The
Goblin must be the smallest.

### 3.4 Silhouette acceptance test

Run this on every tower and enemy before approval:

1. Crop to the asset's real footprint at 32 px board scale.
2. Fill the silhouette in `ink` with no interior detail.
3. Place it on `snow` ground and on the `nightIndigo` road.
4. Identify it in under three seconds from each background.
5. Remove the tier pips. The family must still be identifiable.
6. Add the pips back. The tier must be readable without reading colour.

An asset that fails step 4 needs a new outline, not more detail.

### 3.5 UI shape grammar

The UI deliberately diverges from the world:

| Surface | Geometry | Reason |
|---|---|---|
| World objects | Cut corners, notches, flat edges, asymmetric | Woodcut and stained-glass read |
| Panels and cards | Rounded rectangles, 6–8 px radius, 1–2 px border | Quiet chrome that recedes behind the board |
| Buttons | 6 px radius, 44 × 44 minimum, 2 px focus border | Predictable hit area and visible keyboard focus |
| Window marks | Small rectangles, 15 × 7, dot for lit, cross for dark | State reads by shape, not only colour |

The divergence is intentional: the world carries the style; the HUD must not
compete with combat information.

### 3.6 Hero and supporting shapes

Visual hierarchy, strongest to weakest:

1. Towers and enemies (hero shapes; full contrast and accent).
2. The 20 windows and the gate (the life total and destination).
3. The road (the threat path; dark but quiet).
4. The snow grid and blocked rocks (supporting; low contrast).
5. The menu backdrop (atmosphere only; never behind active combat).

Nothing in level 4 or 5 may use a saturated accent that competes with a tower
or enemy.

### 3.7 Edge treatment

The ink edge is the outer boundary of an object. It is not a decorative border
added after the fact.

| Rule | Standard |
|---|---|
| Outline widths | 2 px at 48 px and above; 1.6 px at 32 px; 1.2 px at 12 px. At placeholder scale, round to whole pixels: 2 px for board assets. |
| Outer edge | `ink` is the outermost edge. No light fringe, halo or outline glow sits outside it. |
| Transparency | Sprites and cut-outs use real alpha. Never paint a checkerboard or a flat backdrop to fake transparency. |
| Snow caps | Snow sits inside the ink outline, not outside it. The cap follows the top edge of the shape. |
| Glass and metal | Glass uses one thin ink lead line. Metal uses a darker stroke inside the fill, not a second outer outline. |
| Soft edges | The only soft edge is a stepped glow built from 2–3 translucent discs. No blur filter, no feather. |
| Effect sprites | Light bursts and impact rings carry no outer ink outline; they are light, not objects. |

The edge rule is what keeps flat fills reading as woodcut rather than as
unfinished vector shapes.

---

## 4. Color System

### 4.1 The 12 tokens

These are the exact tokens and hex values from `docs/GDD.md` section 9. No
thirteenth colour may carry meaning.

| Token | Hex | Role | Use | Never |
|---|---|---|---|---|
| `nightIndigo` | `#141a2e` | Night frame | Sky, board frame, road base, menu field | Not a body fill for enemies on the road |
| `nightDeep` | `#0d1120` | Deep night | Panels, letterbox, gate opening, menu bands | Not body text on dark panels |
| `snow` | `#e8f0ff` | Light | Snow highlights, body text, sparks, silver light | Not a large flat fill behind white UI text |
| `snowShade` | `#c6d6f2` | Shaded light | Shaded snow, secondary text, metal light, grid lines | Not the primary danger signal |
| `hearthAmber` | `#f2a33c` | Player warmth | Cider family, player-owned warmth, primary action, health fill above 35% | Not a general decorative wash |
| `lanternGold` | `#ffd166` | Lit light | Lantern glass, lit windows, focus, currency and tier pips | Not a substitute for `hearthAmber` on the Cider family |
| `frostCyan` | `#7fdbff` | Cold control | Frost Bell, slow effects, spirit rim, Banshee body | Not a generic "magic" accent on unrelated assets |
| `ironGrey` | `#8a93a6` | Structure | Armour, UI frames, blocked cells, mount bodies | Not body text on `snow` |
| `bloodEmber` | `#d1495b` | Loss and danger | Leaks, boss eyes, pennants, danger borders, spawn arrows | Never body text; it fails 4.5:1 on the panel |
| `mossGreen` | `#4f7942` | Organic life | Village roofs, Goblin skin, living growth | Not a "safe" signal; it is not a UI status colour |
| `windowDark` | `#2a3048` | Lost light | Dark panes, health-bar track, empty window marks | Not a background for body text |
| `ink` | `#070a12` | Boundary | Outlines, deep shadow, text on light surfaces, modal dim | Not a large background behind body text |

### 4.2 Semantic vocabulary

| Meaning | Token | Why this colour means it in Emberwick |
|---|---|---|
| Warmth, agency, home | `hearthAmber`, `lanternGold` | Fire is the village's only defence against the Hunt. Warm light is something a person made and maintains. |
| Cold control, the Hunt's air | `frostCyan` | Frost is the element that slows and exposes. It is beautiful but not friendly. |
| Structure, armour, the road's edge | `ironGrey`, `nightIndigo` | Iron and night are the frame the village lives inside. |
| Living, organic, stubborn growth | `mossGreen` | Moss and roofs survive the winter. It is life that is not light. |
| Loss, danger, the boss | `bloodEmber` | Blood is what a window costs. It is reserved for the moment something is taken. |
| Lost light | `windowDark` | An unlit pane is the smallest unit of defeat. |
| Boundary and shadow | `ink` | The woodcut keyline. It separates every mass from every other mass. |

### 4.3 Derived surfaces (not new roles)

The UI needs neutral surface values that do not exist as tokens. They are
permitted only as value variations of a listed role. They must never carry a
semantic signal on their own.

| Value | Derivation | Use | Rule |
|---|---|---|---|
| `#1a2238` | `nightIndigo` lifted | Panel fill | Chrome only; no status meaning |
| `#11182a` | `nightDeep` lifted | Deep panel, slider track | Chrome only |
| `#202a42` | `nightIndigo` + `ironGrey` | Card fill | Chrome only |
| `#38445f` | `nightIndigo` + `ironGrey` | Panel border | Chrome only |
| `#3c455e` | `nightIndigo` + `ironGrey` | Village stone | Structure only |
| `#dfe7f5` | `snow` cooled | Silver spear, metal highlight | Metal only |
| `#ffb3bd` | `bloodEmber` lightened | Danger text on dark panels | Text only; never a fill |

Any other hex value in the placeholder code is an **unregistered value** and a
palette-compliance defect. Section 8.7 lists the current audit result and the
required resolution.

### 4.4 Contrast pairs

These pairs are the documented UI targets from `godot/DESIGN-CONCEPT.md`
section 12.

| Foreground / background | Ratio | Use |
|---|---:|---|
| `snow` `#e8f0ff` on panel `#1a2238` | 13.79:1 | Body text |
| `snow` on card `#202a42` | 12.46:1 | Card text |
| `hearthAmber` `#f2a33c` on panel | 7.58:1 | Primary action and emphasis |
| `ink` `#070a12` on amber button | 9.50:1 | Button label |
| `lanternGold` `#ffd166` on panel | 10.95:1 | Focus, title, lit-count emphasis |
| Danger text `#ffb3bd` on panel | 9.35:1 | Error and defeat copy |
| `bloodEmber` `#d1495b` on panel | **Below 4.5:1** | Borders, icons, boss eyes only; never body text |

Rule: all ordinary text meets at least 4.5:1. Status is never conveyed by hue
alone.

### 4.5 Area temperature

| Area | Temperature | Dominant tokens | Rule |
|---|---|---|---|
| Board ground | Cool light | `snow`, `snowShade` | Stays pale so dark bodies read |
| Roads | Cool dark | `nightIndigo`, `ironGrey` | Never warm; the road belongs to the Hunt |
| Village | Warm | `lanternGold`, `hearthAmber`, `mossGreen`, `ironGrey` | The only large warm zone on the board |
| Menu | Cold with one warm gate | `nightIndigo`, `nightDeep`, `lanternGold` | One focal warmth, not a warm field |
| Victory | Warm lift | `lanternGold`, `hearthAmber`, `snow` | Warmth is earned; still no gradient |
| Defeat | Cold drain | `nightDeep`, `windowDark`, `snowShade` | Remove warm accents; do not add red spectacle |

### 4.6 Colourblind safety

| Semantic pair | Failure mode | Shape / pattern / text backup | Where it appears |
|---|---|---|---|
| `bloodEmber` vs `mossGreen` | Red-green confusion between danger and Goblin skin | Boss diamond and antlers; Goblin is the smallest silhouette with big ears; danger is a border, not a body | Boss, Goblin, danger borders |
| `hearthAmber` vs `lanternGold` | Two warm accents blur together | Cider is a squat barrel; Lantern is a tall post; labels name the family; pips mark tier | Cider, Lantern, build cards |
| `frostCyan` vs `snow` | Slow effect disappears into snow highlights | Six-arm snowflake ring around a slowed enemy; wing glyph for flying; motion stops under reduced motion | Frost Bell, Banshee, slow status |
| `windowDark` vs `nightIndigo` | A lost pane looks like frame, not loss | Lit panes have a centre dot; dark panes have a diagonal cross; HUD copy states "Windows lit N / 20" | Village panes, window marks |
| `ironGrey` vs `snowShade` | Armour and snow metal merge | Silhouette mass, health bar, and family label carry the read | Barrow Knight, Night Rider, UI frames |

Every semantic pair has a non-colour backup. A new pair without one is a
defect.

### 4.7 Alpha rules

- Range fill: `0.055` gold when a tower is selected; `0.035` snow on hover.
- Range stroke: `0.72` gold selected; `0.38` snow hover.
- Placement preview: `0.07` fill and `0.7` stroke, gold for valid, blood for
  invalid.
- Modal dim: `ink` at `0.86`.
- Do not use alpha to create a new hue. Alpha is for overlays, never for body
  fills.

---

## 5. Character Design Direction

### 5.1 Who the characters are

HearthLight has no player avatar. The player is the village's attention: the
cursor, the range ring, the gate. The cast is two groups:

- **Four keepers**, expressed through their tower silhouettes and voice lines.
  They are ordinary tradespeople, not a party.
- **Six enemies**, the Wild Hunt. They are a procession, not a faction with
  uniforms.

This means character design is tower design plus enemy design. Portraits and
cards are out of scope for v0.1.0.

### 5.2 Keeper identity through the tower

| Keeper | Trade | Silhouette personality | Accent | Read |
|---|---|---|---|---|
| Wren | Lamplighter | Tall, thin, exact; one diamond light held high | `lanternGold` | The first friendly light; precise and modest |
| Osric | Innkeeper | Squat, wide, generous; hoops and a round top | `hearthAmber` | Warmth used as a weapon; sturdy and open |
| Maren | Bell-ringer | Wide frame with a hanging bell and an open ring | `frostCyan` | Measured, cold, ceremonial; the ring is the slow |
| Sir Aldous | Retired knight | The only diagonal; spear, pennant, silver tip | `snow`, ember pennant | Martial but defensive; the line, not the charge |

The keeper's voice is carried by UI copy, not by a face. Do not draw a portrait
into a tower.

### 5.3 Enemy family identities

| Enemy | First wave | Counter promise | Visual promise | Do not |
|---|---:|---|---|---|
| Barghest | 1 | Any damage | Low hound, one ember eye, tail raised | Do not make it the fastest or the largest |
| Night Rider | 3 | Frost slow | Tall mounted shape, cold scarf or eye | Do not make it armoured |
| Goblin | 5 | Cider splash | Small hunched body, big ears, gold eyes | Do not make it tall or quiet |
| Banshee | 7 | Air coverage | Floating winged shape, cyan rim, no legs | Do not ground it with feet |
| Barrow Knight | 9 | Silver pierce and chain | Heavy block, kite shield, raised sword | Do not make it fast or thin |
| Horned Hunter | 20 | Silver Spear | Widest, tallest, antlers, diamond marker | Do not reuse another enemy's body |

An enemy's silhouette must telegraph its counter before the player reads its
name. The Banshee must look airborne. The Barrow Knight must look armoured. The
Goblin must look numerous.

### 5.4 Pose, orientation and expression

- Poses are upright and unrotated in v0.1.0. The simulation tracks a facing
  vector, but the placeholder drawing does not rotate the body. Design every
  silhouette to read from both travel directions.
- Asymmetric features (Barghest tail, Spear pennant, Knight sword) may support
  the read but must not be the only identifier.
- Expression is carried by eyes and posture, not faces. No mouths, no gore, no
  grimacing.
- A hit is expressed by a health-bar change, not by a new pose. A short squash
  is permitted in final style but is not required in v0.1.0.
- The boss is expressed by size, antlers and the overhead diamond, not by a
  different rendering style.

### 5.5 Detail at camera distance and LOD

- One detail tier only: the board scale, 32 px cell.
- No LOD system. The same draw code serves every distance.
- Enemy health bar: 26 px wide, 4 px tall, at 25 px above the body; boss bar
  34 px wide. The bar is part of the read and must not overlap the silhouette.
- Boss clearance: 72 px vertical, because the antlers and diamond extend above
  the body.
- Tower tier is carried by 1–3 gold pips on the ground line plus one silhouette
  ornament. Do not add small texture that vanishes at board scale.

---

## 6. Environment Design Language

### 6.1 Architecture and culture

Emberwick is a small frontier village of stone, timber and snow. It is not a
castle or a military fort. The village block is four cells wide and six cells
tall, with twenty lit windows and a gate on the middle row. The architecture
reads as practical shelter: thick stone base, timber upper, snow load on every
top edge.

The two roads enter from the west and merge at the gate. The board is the
village's front yard, not a battlefield.

### 6.2 Board construction

| Element | Treatment | Tokens | Rule |
|---|---|---|---|
| Ground | Pale 32 px checker with low-alpha grid and sparse snow marks | `snow`, `snowShade` | Stays light so dark bodies read; grid lines never exceed `snowShade` at low alpha |
| Road | 24 px dark polyline with a 2 px darker edge and snow specks | `nightIndigo`, `ironGrey`, `snowShade` | Orthogonal runs; no warm accent; both lanes merge at (24,11) |
| Blocked cells | Five-point rock with ink outline and a snow cap | `ironGrey`, `ink`, `snow` | Exactly ten blocked cells; never on a lane or in the village |
| Spawns | Small blood triangle off-board | `bloodEmber` | Off-board only; never a buildable cell |
| Village block | 128 × 192 stone rectangle, 2 px ink border, 20 panes | `ironGrey`/`#3c455e`, `ink`, `lanternGold`, `windowDark` | Panes are 16 × 14; row 11 is the gate, not a window row |
| Gate | 70 × 22 dark opening with gold border and arrow | `nightIndigo`/`#1a2238`, `lanternGold` | The arrow points to the exit; the gate is the visual destination |
| Menu backdrop | Banded indigo night with a gate silhouette and five gold panes on the gate | `nightIndigo`, `nightDeep`, `lanternGold` | Atmosphere only; no photoreal sky, no external image |

### 6.3 Texture philosophy

The target is flat vector woodcut, not painted or PBR:

- Flat fills, one ink keyline, one inner highlight band.
- One thin lead line divides glass or metal.
- No gradients, no noise maps, no photographic textures, no normal maps.
- Detail comes from shape divisions and 1 px lines, not from material texture.
- v0.1.0 placeholders are the logical extreme of this: flat polygons, rectangles,
  circles and lines with no texture at all.

### 6.4 Prop density

| Area | Density | Rule |
|---|---|---|
| Board | Sparse | Ten blocked rocks total; no decoration on lane cells or buildable cells |
| Road | Sparse | Snow specks only; no props that could read as obstacles |
| Village | Dense | Twenty panes, gate, stone mass; density is the point of safety |
| Menu | Sparse | One gate silhouette and one warm focal point |

### 6.5 Environmental storytelling

- The window count is the story. Lit panes have a dot; lost panes have a cross.
- The gate arrow and the merged road explain the destination without text.
- Snow caps on top edges and dark under-edges say "cold, heavy, settled".
- Road wear and snow specks say "traveled, exposed".
- No signage, no labels, no floating text in the world.

### 6.6 Tiling and anchors

- Terrain is a 32 px grid at world origin (0, 80).
- Terrain and board anchors are top-left; towers and enemies use the cell
  centre.
- Road points are cell centres connected by orthogonal runs. Never offset the
  grid by half a cell.
- If raster tiles are introduced later, test a 3 × 3 repeat at board scale and
  keep edge patterns aligned to the 32 px grid.

---

## 7. UI/HUD Visual Direction

### 7.1 Art view

The HUD is **screen-space native Godot UI**, not diegetic. The board is the
world; the HUD is a quiet instrument panel around it.

| Element | Treatment |
|---|---|
| Panel | `#1a2238` fill, `#38445f` 1 px border, 8 px radius |
| Card | `#202a42` fill, 1 px iron border, 6 px radius |
| Button | Card fill, 1 px border; hover gold 2 px; pressed amber fill with ink text; focus 2 px gold ring |
| Slider | `#11182a` track, 1 px iron border; amber grabber, gold highlight |
| Focus | 2 px `lanternGold` ring, visible at all times |
| Target size | 44 × 44 minimum for every pointer target |

**Typography direction.** Use Godot's default font, not a network font and not a
baked image font. The personality is plain, practical and legible. Hierarchy is
carried by size, colour and spacing, not by multiple weights.

| Role | Size | Colour |
|---|---:|---|
| Ending title | 44 | `lanternGold` for victory; `#ffb3bd` for defeat |
| Screen title | 32 | `lanternGold` |
| Body / ending copy | 22 | `snow` |
| Default UI | 16 | `snow` |
| Build card | 14 | `snow` |
| Family letter | 13 | Family accent |
| Shortfall | 12 | `#ffb3bd` |
| Status tag (e.g. ARMED) | 11 | `lanternGold` |

Minimum readable size is 12 px. Body text is 16 px or larger. No text is baked
into art.

**Animation feel.** UI state changes are immediate and quiet. Hover and focus
change colour and border; they do not bounce. No ornamental pulsing. Reduced
motion removes slides, shake and trails; essential state remains as static text
and shape.

### 7.2 UI icon treatment

Icons are flat two-tone geometric marks with a 1–2 px edge. They must read at
24 px and survive on both panel and card fills.

| Icon | Shape | Colours | Read size | Non-colour backup |
|---|---|---|---|---|
| App / hearth | Amber ember inside a gold disc on indigo | `nightIndigo`, `hearthAmber`, `lanternGold` | 128 px (app), 24 px (small) | Unique ember silhouette; no text |
| Gold | Coin disc with ink rim and one gold highlight | `lanternGold`, `ink` | 16–24 px | The word "Gold" always accompanies the number |
| Window | 15 × 7 rounded rect | Lit: `lanternGold` fill + `ink` dot. Lost: `windowDark` + `snowShade` cross | 15 × 7 in HUD | Dot vs cross; "Windows lit N / 20" copy |
| Pause / play / speed | Text-first control with a simple geometric glyph | `snow` on panel; gold focus | 44 px target | Labels `Pause`, `Resume`, `1×`, `2×`, `3×` |
| Target mode | Four ticks around a centre dot, or text only | `snow`/`ironGrey`; gold selected | 24 px | The mode is always written: First, Last, Closest, Strongest, Weakest |
| Upgrade / sell | Text button with a small up-arrow or coin-arrow glyph | `snow`; gold on focus | 44 px target | Button text states the action and the gold amount |
| Tower family mark | 20–22 px silhouette of the tower | Family accent on card fill | 20–22 px | Family letter L/C/F/S in colourblind mode; pattern ticks on the card edge |

Rules:

- No icon-only critical action. The label is part of the control.
- No icon carries meaning by colour alone.
- No baked numbers. Values are live text.
- No skeuomorphic frames, bevels or gloss.

### 7.3 UX view

This view checks the art direction against use, not taste.

| Check | Finding | Status |
|---|---|---|
| Interaction fit under combat pressure | The HUD is flat and text-first; build cards keep a stable 280 × 62 footprint; target modes are written words. The art direction does not add reading time. | Pass |
| Most important information is most prominent | Gold and window count sit in the top bar; the board stays the largest surface; the village panes and HUD marks share one grammar. | Pass with note: the 20-pane village is decorative; the HUD count is authoritative |
| Text readable at minimum size | Body 16 px, minimum 12 px, 4.5:1 pairs. `bloodEmber` is excluded from body text. | Pass |
| Nothing relies on colour alone | Window dot/cross, wing glyph, boss diamond, family letters, written target modes, labels on controls. | Pass |
| Keyboard-only path | 2 px gold focus ring on every control; 44 × 44 targets; dialogs trap focus and restore it. | Pass |
| Feedback | Build, upgrade, sell, invalid placement, leak and wave state all have text; selected, armed and speed states have outline plus text/pressed state. | Pass |
| Reduced motion | Non-essential bob, trails and slides are removed; state remains. | Pass |

### 7.4 Conflicts and decisions

| Art want | UX need | Decision | Why |
|---|---|---|---|
| Ornate stained-glass frames around every panel | Fast combat read; the board must stay dominant | The world carries the glass; UI chrome stays flat and quiet | Ornate chrome would slow scanning and shrink usable board area |
| `bloodEmber` as the danger text colour | 4.5:1 body-text contrast | Danger text uses `#ffb3bd`; `bloodEmber` is borders, icons and boss eyes | The token does not meet the contrast floor on the panel |
| Colour-coded tower families | Colourblind players must distinguish families | Silhouette + family letter + card pattern + written name; colour is the fourth cue | The design concept's colourblind mode already requires shape and pattern |
| A fully diegetic window count in the village | The player must read the life total at a glance | Keep both: village panes for atmosphere, HUD marks for the authoritative count | The village is decorative; the HUD must not require looking away from the lanes |
| Bouncy, juicy UI feedback | Reduced-motion support and calm tone | State changes are immediate; no bounce; essential feedback is static | Motion is optional decoration, not information |

---

## 8. Asset Standards

### 8.1 v0.1.0 asset model

v0.1.0 ships **procedural primitive placeholders**, not copied art:

- Every world and HUD asset is drawn at runtime with Godot `_draw()` calls:
  polygons, rectangles, circles, arcs, lines and alpha overlays.
- There are no runtime PNG, JPEG or WebP textures.
- The only vector file is `godot/icon.svg`, a 128 × 128 app icon.
- No file from `assets/`, no browser-build PNG/SVG, and no generated asset set
  is loaded or imported.

This keeps texture memory at zero and makes the placeholder readable at any
window scale, at the cost of detail and material richness.

### 8.2 Formats and naming

| Asset kind | Format | Naming |
|---|---|---|
| World / HUD placeholder | GDScript draw code | Logical ID `category.family.variant`, lowercase |
| App icon | SVG, 128 × 128, explicit width/height/viewBox | `icon.svg` |
| Future raster sprite (not v0.1.0) | PNG with real alpha; SVG source for geometric icons | `category_family_variant_size.png` |
| Future portrait / card (not v0.1.0) | PNG with real alpha | `portrait_keeper_96.png`, `card_enemy_160x96.png` |

Rules:

- IDs are stable. A production asset replaces the draw code behind the same ID;
  gameplay and UI layout do not change.
- Node names are PascalCase; asset IDs are lowercase dot-separated.
- No spaces, no version suffixes in runtime IDs, no timestamps.
- No JPG for anything with alpha.

### 8.3 Size and anchor table

| Asset group | Footprint | Anchor | Notes |
|---|---|---|---|
| Board cell | 32 × 32 | top-left | World origin (0, 80) |
| Tower | 48 × 48 cell budget; tallest body about 45 px | cell centre | Body rises above the base; base near the cell centre |
| Enemy | 32 × 32 nominal | centre | Boss needs 72 px vertical clearance |
| Enemy health bar | 26 × 4; boss 34 × 4 | 25 px above body | Part of the read |
| Village block | 128 × 192 | top-left | 4 × 6 cells |
| Village pane | 16 × 14 | inside village block | 20 panes; row 11 is the gate |
| Gate | 70 × 22 | village row 11 | Gold border and arrow |
| Projectile | 12 × 12 visual footprint | centre | Bolt, glob, ring, spear |
| Impact FX | radius 12 default | centre | One ring plus four ticks; colour parameter |
| Build card | 280 × 62 | top-left in HUD | 20–22 px silhouette, 8 px accent bar |
| Window mark | 15 × 7 | inside 112 × 44 HUD control | 10 per row, 2 rows |
| App icon | 128 × 128 | canvas | Ember mark |

### 8.4 Technical view: engine limits and budgets

| Constraint | Value | Source |
|---|---|---|
| Engine | Godot 4.7.2, GDScript, 2D | `project.yaml` |
| Platform | macOS | `project.yaml` |
| Primary input | Keyboard | `project.yaml` |
| Texture memory | 0 MB of gameplay textures: no raster art | Verified: only `godot/icon.svg` exists |
| LOD levels | None; one draw tier | Current implementation |
| Material slots | None; no materials or shaders | Current implementation |
| Poly / vertex budget | Not applicable to runtime primitives | Current implementation |
| Draw calls | Board is one CanvasItem; towers, enemies, projectiles and FX are nodes | Current implementation |
| Target framerate | **Not configured** | `project.yaml` has no `performance` block |
| Frame budget | **Not configured** | `project.yaml` has no `performance` block |
| Draw-call budget | **Not configured** | `project.yaml` has no `performance` block |

No performance budget is stated in the project configuration. Do not invent
one. Before raster production begins, set a target framerate, a draw-call
ceiling and a texture-memory ceiling in `project.yaml`.

### 8.5 Art versus technical trade-off

| Position | Standard | Trade-off |
|---|---|---|
| Ideal production art | Painted woodcut textures, 2K/4K source, portraits and cards at 96/160 px | Highest fidelity; needs a texture budget that does not exist yet |
| Constrained v0.1.0 | Flat procedural primitives, zero textures, one draw tier | Fully original, network-free and cheap; detail is intentionally deferred |
| **Chosen for v0.1.0** | Procedural primitives | Meets the release rule: readable placeholders, no copied art, no external assets |

Do not resolve a future art-versus-budget conflict by silently lowering
quality. Record the ideal, the constrained standard and the chosen trade-off,
then set the budget.

### 8.6 Asset manifest

This is the complete logical manifest for v0.1.0. It is a manifest of **draw
roles**, not files.

| ID | Category | Implementation | States / variants | QA gate |
|---|---|---|---|---|
| `board.ground` | Environment | `play.gd::_draw_board` | Static grid, snow marks | Palette, grid alignment |
| `board.road.north` | Environment | `play.gd::_draw_board` | Static polyline | Palette, lane geometry |
| `board.road.south` | Environment | `play.gd::_draw_board` | Static polyline | Palette, lane geometry |
| `board.blocked` | Environment | `play.gd::_draw_board` | 10 instances | Palette, placement exclusion |
| `board.spawn.north` | Environment | `play.gd::_draw_board` | Static | Off-board, no build cell |
| `board.spawn.south` | Environment | `play.gd::_draw_board` | Static | Off-board, no build cell |
| `village.block` | Environment | `play.gd::_draw_village` | Static | Size, anchor |
| `village.window` | Environment | `play.gd::_draw_village` | Lit / lost | Dot vs cross, palette |
| `village.gate` | Environment | `play.gd::_draw_village` | Static | Row 11, arrow direction |
| `tower.lantern` | Tower | `tower.gd::_draw` | Tier I–III via pips; selected range | Silhouette, anchor, tier read |
| `tower.cider` | Tower | `tower.gd::_draw` | Tier I–III via pips; selected range | Silhouette, anchor, tier read |
| `tower.frost` | Tower | `tower.gd::_draw` | Tier I–III via pips; selected range | Silhouette, anchor, tier read |
| `tower.spear` | Tower | `tower.gd::_draw` | Tier I–III via pips; selected range | Silhouette, anchor, tier read |
| `enemy.barghest` | Enemy | `enemy.gd::_draw` | Alive, hit, slow, dead | Silhouette, health bar |
| `enemy.night-rider` | Enemy | `enemy.gd::_draw` | Alive, hit, slow, dead | Silhouette, health bar |
| `enemy.goblin` | Enemy | `enemy.gd::_draw` | Alive, hit, slow, dead | Silhouette, health bar |
| `enemy.banshee` | Enemy | `enemy.gd::_draw` | Alive, hit, slow, dead, flying bob | Wing glyph, slow ring |
| `enemy.barrow-knight` | Enemy | `enemy.gd::_draw` | Alive, hit, slow, dead | Silhouette, health bar |
| `enemy.horned-hunter` | Enemy | `enemy.gd::_draw` | Alive, hit, slow, dead, boss marker | Boss clearance, diamond |
| `projectile.bolt` | Projectile | `projectile.gd::_draw` | Flight, impact | Trail, tint |
| `projectile.glob` | Projectile | `projectile.gd::_draw` | Flight, impact | Trail, tint |
| `projectile.ring` | Projectile | `projectile.gd::_draw` | Flight, impact | Open centre |
| `projectile.spear` | Projectile | `projectile.gd::_draw` | Flight, impact | Trail, tint |
| `fx.impact` | FX | `impact_effect.gd::_draw` | Normal / reduced motion | Ring and ticks |
| `ui.build-card` | UI | `build_card.gd::_draw` | Affordable, unaffordable, armed, colourblind | Silhouette, label, pattern |
| `ui.window-mark` | UI | `window_marks.gd::_draw` | Lit / lost | Dot vs cross |
| `ui.range-ring` | UI | `tower.gd::_draw` | Selected / hover | Alpha, radius |
| `ui.placement-preview` | UI | `play.gd::_draw_placement_preview` | Valid / invalid | Gold vs blood, reason |
| `ui.panel` | UI | `ui_theme.gd` | Panel, card, button, focus, slider | Contrast, radius, 44 px |
| `menu.backdrop` | Environment | `menu.gd::_draw` | Static | Palette, focal warmth |
| `icon.app` | Brand | `godot/icon.svg` | Static | 128 × 128, palette |
| `ending.dim` | UI | `ending.gd::_build` | Victory / defeat | Dim alpha, title colour |

Deferred IDs, reserved for production art and not shipped in v0.1.0:
`portrait.wren`, `portrait.osric`, `portrait.maren`, `portrait.aldous`,
`card.barghest`, `card.night-rider`, `card.goblin`, `card.banshee`,
`card.barrow-knight`, `card.horned-hunter`, `fx.slow`, `fx.leak`.

### 8.7 QA approach

Seven gates, run in this order. An asset does not ship until all seven pass.

| Gate | Check | Pass condition |
|---|---|---|
| 1. Palette | Every colour is one of the 12 tokens or a registered derived surface | No unregistered hex |
| 2. Silhouette | 32 px, 1-bit, on snow and road | Identify in under 3 seconds |
| 3. Contrast | Body text pairs | At least 4.5:1; `bloodEmber` never body text |
| 4. Non-colour cue | Every semantic colour pair has a shape, pattern, text or sound backup | No hue-only signal |
| 5. Anchor | Cell centre for towers and enemies; top-left for terrain and village | No drift or floating base |
| 6. Motion | Reduced motion removes non-essential motion | State still readable |
| 7. Provenance | Source, licence and AI status recorded | `ai_generated: false`; no copied asset |

**Verified command: smoke.**

```bash
godot --headless --path godot --quit
```

Verified 2026-12-03 with Godot 4.7.2: prints the engine banner and exits 0.

**Verified command: palette audit.**

```bash
rg -o 'Color\("#[0-9a-fA-F]{6}"\)' godot --glob '*.gd' \
  | sed 's/.*Color("#//; s/")//' | sort | uniq -c | sort -rn
```

Verified 2026-12-03. It lists all 12 tokens plus the unregistered values below.
The audit is a report, not a gate script; a future `tools/` check should fail on
any value outside the registered set.

Current unregistered values and required resolution:

| Value | Current use | Required resolution |
|---|---|---|
| `#e6eefb`, `#dbe7f7`, `#dfe8f8` | Board checker and base | Map to `snow` / `snowShade` alpha steps, or register as board surfaces |
| `#34415d` | Board border | Map to `ironGrey` darkened, or register |
| `#202944` | Road edge | Map to `nightIndigo` lifted, or register |
| `#d9e5f8` | Rock snow cap | Map to `snow` |
| `#59647b` | Blocked rock body | Map to `ironGrey` shadow, or register |
| `#242e48` | Menu gate silhouette | Map to `nightIndigo` lifted, or register |
| `#242c44` | Barghest body | Map to `nightIndigo` lifted, or register |
| `#36512f` | Goblin ear shadow | Map to `mossGreen` shadow, or register |
| `#ffffff` | Snow spark | Map to `snow` |
| `#283753` | Button hover fill | Map to a registered panel step |
| `#303a50` | Disabled border | Map to `ironGrey` at low alpha |
| `#172033` | Disabled fill | Map to `nightDeep` lifted |

**Unverified command: the configured test runner.**

```bash
godot --headless --path godot --script res://tests/test_runner.gd
```

This command is in `project.yaml` but currently fails:

```text
ERROR: Attempt to open script 'res://tests/test_runner.gd' resulted in error 'File not found'.
```

`godot/tests/` does not exist. The test command is an open item, not a QA pass.
Do not record a test gate as green until the runner exists.

---

## 9. Reference Direction

Five references, each additive. No two point in the same direction.

| Reference | Take | Avoid |
|---|---|---|
| **Medieval woodcut prints** | Bold black keyline, flat masses, hatching only as an accent, high contrast between paper and ink | Literal historical iconography, dense crosshatch, period text |
| **Stained-glass windows** | Leaded divisions, one saturated glass per pane, dark lead separating every colour, a round medallion for a portrait | Religious imagery, kaleidoscope density, glossy or photographic glass |
| **Midwinter night landscape painting** | Blue-snow value range, small warm window points, large quiet negative space | Photoreal rendering, soft gradients, atmospheric blur, lens effects |
| **Folk-horror poster composition** | One looming silhouette, restrained palette, negative space around the threat, the village as a small warm shape | Gore, film-specific creatures, jump-scare framing, licensed imagery |
| **Board-game icon systems** | Two-tone flat icons, 2 px edges, legible at 24 px, shape-first state cues | Skeuomorphic chrome, tiny detail, icon-only critical actions |

The combination should read as "a village woodcut lit from inside", not as a
copy of any one source.

---

## 10. v0.1.0 Placeholder Art Policy

### 10.1 Rule

v0.1.0 ships **original procedural primitive placeholders**. They preserve
silhouette, colour role and readability. They do not imitate the browser build's
generated PNG/SVG set, and they do not use AI-generated or copied art.

### 10.2 Fidelity ladder

Each placeholder is judged in this order. Stop at the highest rung that is
achieved; do not add polish below a failed rung.

1. **Silhouette**: the family is identifiable at 32 px on snow and road.
2. **Colour role**: the accent matches the family and the semantic vocabulary.
3. **State**: lit/lost, selected/armed, valid/invalid, tier and boss are readable.
4. **Tier ornament**: the family's second mass (cross-arm, hoops, ring, pennant)
   is present.
5. **Polish**: only after 1–4 pass.

v0.1.0 may ship at rung 3 or 4. Rung 5 is deferred.

### 10.3 Allowed and forbidden

| Allowed | Forbidden |
|---|---|
| `draw_polygon`, `draw_rect`, `draw_circle`, `draw_arc`, `draw_line`, `draw_polyline` | Imported PNG/JPEG/WebP textures |
| Flat fills, 1–2 px outlines, alpha overlays | Gradients, blurs, noise, normal maps |
| One accent per object | A second decorative hue |
| Simple procedural bob, squash, ring expansion | Copied animation curves or sprite frames |
| Native Godot text for all labels | Text baked into art or images |
| `godot/icon.svg` as the only vector file | Any file copied from `assets/` or the browser build |
| Original geometry derived from this bible | AI-generated images or traced reference art |

### 10.4 Replacement contract

When production art arrives:

- Replace the draw code behind the same manifest ID.
- Keep the footprint, anchor and state grammar.
- Keep the palette role and the non-colour backup cues.
- Do not change gameplay, HUD layout or input.
- Record the new provenance before the asset ships.

A replacement that changes the silhouette family or the anchor is a design
change, not an art upgrade, and must be reviewed as one.

---

## 11. Provenance

### 11.1 Rule

**No AI-generated assets. No copied assets.**

Every shipped visual must be one of:

- **Procedural original**: generated by this repository's own draw code from
  this bible.
- **Hand-authored original**: made for this project by a named contributor.
- **Licensed**: used under a recorded licence compatible with the project.

If provenance cannot be stated, the asset does not ship.

### 11.2 v0.1.0 declaration

| Question | Answer |
|---|---|
| Are any assets AI-generated? | No. |
| Are any assets copied from `assets/` or the browser build? | No. |
| Are any external images loaded? | No. Only `godot/icon.svg` exists. |
| Is any audio copied? | Not applicable to this art bible; audio is out of scope and may be silent. |
| What is the licence for the procedural placeholders? | Original to this repository. |

### 11.3 Manifest provenance schema

Every manifest entry carries these fields. This is a schema, not a runnable
example.

```text
id:            tower.lantern
source.kind:   procedural-original
source.file:   godot/scenes/tower.gd
author:        project
license:       original, this repository
ai_generated:  false
copied_from:   none
evidence:      silhouette QA + palette audit + native-scale inspection
status:        checked
```

Allowed `source.kind` values: `procedural-original`, `hand-authored-original`,
`licensed`. `ai_generated` must be `false` for every v0.1.0 entry.

### 11.4 Audit evidence

Verified 2026-12-03:

```bash
find godot -type f \( -iname '*.png' -o -iname '*.jpg' -o -iname '*.jpeg' \
  -o -iname '*.webp' -o -iname '*.svg' \) -print
```

Output:

```text
godot/icon.svg
```

The Godot project contains one vector file and no raster art. This supports the
"no copied assets" declaration for v0.1.0. It does not prove originality by
itself; the manifest and review record do that.

---

## 12. Gate Self-Check and Open Items

### 12.1 AD-ART-BIBLE self-check

**Verdict:** CONCERNS for production-art readiness. **APPROVE** for the v0.1.0
placeholder scope, with the open items below tracked.

| Gate question | Finding | Section |
|---|---|---|
| Does the colour system match the mood targets? | Yes. Warm/cold roles map to state transitions; `bloodEmber` is constrained to loss and danger. | 2, 4 |
| Does the shape language follow from the visual identity statement? | Yes. Flat, asymmetric, one dominant mass; tower families differ by aspect first. | 1, 3 |
| Are asset standards achievable within platform constraints? | Yes for v0.1.0: zero textures, one draw tier. No performance budget exists for future raster art. | 8 |
| Does character direction give artists enough without over-specifying? | Yes for towers and enemies. Portraits and cards are explicitly deferred. | 5 |
| Are there contradictions between sections? | One resolved tension: `bloodEmber` is a danger colour but fails body-text contrast, so danger text uses `#ffb3bd`. | 4, 7 |
| Could an outsourcing team produce v0.1.0 assets from this document? | Yes: the manifest, size table, silhouette tests and palette rules are sufficient for placeholders. | 3, 8, 10 |
| Could they produce final art without more briefing? | Not yet: no performance budget, no raster resolution tiers, no portrait/card specs. | 8, 12.2 |

### 12.2 Open items

| ID | Item | Evidence | Owner / next step |
|---|---|---|---|
| O1 | No `performance` block in `project.yaml` | File read; no framerate, draw-call or memory budget | Set budgets before raster production |
| O2 | Configured test command fails | `godot/tests/test_runner.gd` not found | Add the runner or correct `project.yaml`; do not claim a test pass |
| O3 | Unregistered hex values in placeholder code | Palette audit lists 12 tokens plus 14 unregistered values | Map each to a token/alpha or register it as a derived surface |
| O4 | Leak smoke puff specified but not implemented | `godot/DESIGN-CONCEPT.md` section 3; no leak FX in `godot/scenes` | Deferred; add with the lost-window state or drop from the spec |
| O5 | Enemy facing is tracked but not drawn | `enemy.gd` has `facing`, `_draw()` does not rotate | Accept for placeholders; silhouettes must read from both directions |
| O6 | Portraits and cards are not in v0.1.0 | Manifest reserves IDs; no scene draws them | Deferred to production art |
| O7 | No separate art-director sign-off | This is an autonomous authoring run | Run AD-ART-BIBLE with an art director before final-art production |

### 12.3 Stop condition

This bible is complete for its stated scope when:

1. Every tower and enemy family passes the 32 px silhouette test.
2. Every visible colour is a token or a registered derived surface.
3. Every semantic colour pair has a non-colour backup.
4. The manifest covers every shipped draw role, including deferred IDs.
5. The provenance declaration is true and evidenced.
6. The open items are either resolved or explicitly accepted for v0.1.0.
