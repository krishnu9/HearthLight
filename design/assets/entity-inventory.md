# HearthLight v0.1.0 Entity Inventory

Status: shipped-build inventory, 2026-12-05.

Build: Godot 4.7.2, `godot/` project. Scope: `production/godot-v0.1.0-scope.md`
(placeholder shapes and colours; no copied or generated art).

This document lists every gameplay entity the Godot build ships, the code symbol
that owns its data, and the visual it draws in v0.1.0. Visual counts are taken
from the draw code, not from the design intent.

## Counts

| Category | Shipped placeholder | Cut | Missing |
|---|---:|---:|---:|
| Tower tier entries (4 families x 3) | 12 | 0 | 0 |
| Enemies (5 ordinary + 1 boss) | 6 | 0 | 0 |
| Projectiles | 4 | 0 | 0 |
| Impact effect | 1 | 0 | 0 |
| Terrain, board and backdrop | 8 | 0 | 0 |
| Village and windows | 3 | 0 | 0 |
| HUD and UI elements (shipped) | 17 | 0 | 0 |
| **Shipped total** | **51** | **0** | **0** |
| Browser art keys (`docs/ART.md` section 8) | 0 | 49 | 0 |
| **All rows** | **51** | **49** | **0** |

Status vocabulary:

- **Shipped-placeholder**: drawn at runtime with Godot `_draw()` calls or built
  from `HLUITheme` constants. No image file is loaded.
- **Cut**: deliberately absent from v0.1.0, with a drawn substitute or a text
  substitute where one exists. Listed in "Not in v0.1.0".
- **Missing**: expected and absent with no substitute. Count is 0.

The enemy total is six: five ordinary types plus the Horned Hunter boss. This
matches `docs/GDD.md:206` ("Six enemy types, including one boss") and
`production/godot-v0.1.0-scope.md` section 5.2.

The `ui.icon-set` row in the HUD table is Cut. Its eight keys are counted once
in the 49 browser keys below, not as a 52nd shipped element.

## Towers

All tower data is `TowerData.all()` in `godot/src/data/towers.gd:9-108`. Cost
for tier I is the family `cost` field; tier II and III costs are
`tiers[n].upgrade_cost`, read by `EconomyRules.upgrade_cost()` in
`godot/src/rules/economy.gd:25-29`.

The four silhouettes are `tower.gd::_draw` (`godot/scenes/tower.gd:118-157`).
The silhouette does **not** change by tier; only the number of gold pips changes
(`tower.gd:155-156`). Art-bible tier ornament is Cut.

| ID | Family (code ID) | Tier | Role | Cost | Data source | Visual in v0.1.0 | Status |
|---|---|---|---:|---|---|---|---|
| `tower.lantern.t1` | Lantern Post (`lantern`) | I | Cheap single-target light bolts; hits air (`towers.gd:16`) | 60 build | `towers.gd:12-33`, `tiers[0]` (`:30`); build cost `:17` | Tall post with a gold diamond lamp; 1 gold pip | Shipped-placeholder |
| `tower.lantern.t2` | Lantern Post (`lantern`) | II | Same role; higher damage and range | 55 upgrade | `towers.gd:12-33`, `tiers[1]` (`:31`) | Same post and lamp; 2 gold pips | Shipped-placeholder |
| `tower.lantern.t3` | Lantern Post (`lantern`) | III | Same role; highest damage and range | 100 upgrade | `towers.gd:12-33`, `tiers[2]` (`:32`) | Same post and lamp; 3 gold pips | Shipped-placeholder |
| `tower.cider.t1` | Cider Barrel (`cider`) | I | Ground-only 48 px splash; anti-swarm (`towers.gd:40`) | 75 build | `towers.gd:36-57`, `tiers[0]` (`:54`); build cost `:41` | Squat barrel, ink hoops, amber top arc; 1 gold pip | Shipped-placeholder |
| `tower.cider.t2` | Cider Barrel (`cider`) | II | Same role; higher damage and range | 65 upgrade | `towers.gd:36-57`, `tiers[1]` (`:55`) | Same barrel; 2 gold pips | Shipped-placeholder |
| `tower.cider.t3` | Cider Barrel (`cider`) | III | Same role; highest damage and range | 110 upgrade | `towers.gd:36-57`, `tiers[2]` (`:56`) | Same barrel; 3 gold pips | Shipped-placeholder |
| `tower.frost.t1` | Frost Bell (`frost`) | I | Low damage; x0.55 slow for 2.2 s (`towers.gd:64`) | 70 build | `towers.gd:60-81`, `tiers[0]` (`:78`); build cost `:65` | Hanging bell, cyan fill, snow clapper, faint ring; 1 gold pip | Shipped-placeholder |
| `tower.frost.t2` | Frost Bell (`frost`) | II | Same role; higher damage and range | 60 upgrade | `towers.gd:60-81`, `tiers[1]` (`:79`) | Same bell; 2 gold pips | Shipped-placeholder |
| `tower.frost.t3` | Frost Bell (`frost`) | III | Same role; highest damage and range | 100 upgrade | `towers.gd:60-81`, `tiers[2]` (`:80`) | Same bell; 3 gold pips | Shipped-placeholder |
| `tower.spear.t1` | Silver Spear (`spear`) | I | Armour pierce; 2 chain jumps at x0.7 (`towers.gd:88`) | 100 build | `towers.gd:84-105`, `tiers[0]` (`:102`); build cost `:89` | Diagonal silver spear, white tip, small blood pennant; 1 gold pip | Shipped-placeholder |
| `tower.spear.t2` | Silver Spear (`spear`) | II | Same role; higher damage and range | 85 upgrade | `towers.gd:84-105`, `tiers[1]` (`:103`) | Same spear; 2 gold pips | Shipped-placeholder |
| `tower.spear.t3` | Silver Spear (`spear`) | III | Same role; highest damage and range | 140 upgrade | `towers.gd:84-105`, `tiers[2]` (`:104`) | Same spear; 3 gold pips | Shipped-placeholder |

Keeper names are data, not portraits: Wren, Osric, Maren and Sir Aldous
(`towers.gd:14,38,62,86`). The HUD renders `HLUITheme.keeper_title()`
(`godot/ui/ui_theme.gd:94-105`); no portrait asset exists.

## Enemies

All enemy data is `EnemyData.all()` in `godot/src/data/enemies.gd:8-77`.
`EnemyData.get_by_id()` (`:80-84`) is the lookup used by `enemy.gd:22`.

| ID | Name | Role and counter | HP / speed / armour / movement / windows | Data source | Visual in v0.1.0 | Status |
|---|---|---|---|---|---|---|
| `enemy.barghest` | Barghest | Baseline; any damage | 84 / 55 px/s / 0 / ground / 1 | `enemies.gd:10-20` (`EnemyData.all()[0]`) | Low hound polygon, ink tail, gold eye, health bar | Shipped-placeholder |
| `enemy.night-rider` | Night Rider | Fast; Frost Bell slow | 105 / 110 px/s / 0 / ground / 1 | `enemies.gd:21-31` (`EnemyData.all()[1]`) | Iron horse circle plus rider polygon, blood eye, health bar | Shipped-placeholder |
| `enemy.barrow-knight` | Barrow Knight | Armoured; Silver Spear | 700 / 40 px/s / 0.45 / ground / 1 | `enemies.gd:32-42` (`EnemyData.all()[2]`) | Ink armour rectangle, iron shell, blood shield, snow sword | Shipped-placeholder |
| `enemy.banshee` | Banshee | Flying; any air-capable tower | 220 / 70 px/s / 0 / flying / 1 | `enemies.gd:43-53` (`EnemyData.all()[3]`) | Cyan hooded body, two snow wing arcs, ink eyes, slow bob | Shipped-placeholder |
| `enemy.goblin` | Goblin | Swarm; Cider Barrel splash | 55 / 65 px/s / 0 / ground / 1 | `enemies.gd:54-64` (`EnemyData.all()[4]`) | Moss-green circle, dark ears, ink legs, health bar | Shipped-placeholder |
| `enemy.horned-hunter` | The Horned Hunter | Boss; Silver Spear | 2200 / 38 px/s / 0.25 / ground / 5 | `enemies.gd:65-75` (`EnemyData.all()[5]`) | Ink head disc, wide antler lines, blood eyes, blood diamond marker, 34 px health bar | Shipped-placeholder |

The enemy draw code is `enemy.gd::_draw` (`godot/scenes/enemy.gd:116-179`).
Health bars are `_draw_health` (`:182-189`); the slow ring is `:171-175`; the
boss marker is `:176-179`; per-type colours are `_enemy_color` (`:192-205`).

Code record order is Barghest, Night Rider, Barrow Knight, Banshee, Goblin,
Horned Hunter (`enemies.gd:10-75`). The scope document's section 5.2 lists the
intended initial order as Barghest, Night Rider, Goblin, Banshee, Barrow Knight,
Horned Hunter. Stats and IDs match; the order difference does not change play,
because deterministic tie-breaks use the runtime spawn ID (`enemy.gd:3`,
`targeting.gd:70`), not the data index. The code field is spelled `armor`.

## Projectiles and impact

`projectile.gd::setup()` maps the firing tower to a projectile kind and tint
(`godot/scenes/projectile.gd:26-38`); `_draw()` draws it (`:60-79`).

| ID | Kind | Fired by | Visual in v0.1.0 | Data source | Status |
|---|---|---|---|---|---|
| `projectile.bolt` | `bolt` | Lantern Post | Gold triangle with a short two-line trail | `projectile.gd:26-38,60-79` | Shipped-placeholder |
| `projectile.glob` | `glob` | Cider Barrel | Amber core, ink rim, amber arc, trail | `projectile.gd:26-38,60-79` | Shipped-placeholder |
| `projectile.ring` | `ring` | Frost Bell | Cyan open ring with a snow centre | `projectile.gd:26-38,60-79` | Shipped-placeholder |
| `projectile.spear` | `spear` | Silver Spear | Ink shaft, silver line, white tip | `projectile.gd:26-38,60-79` | Shipped-placeholder |
| `fx.impact` | impact ring | All hits, splash, chain, kills, leaks | Expanding tinted ring plus four ticks; radius and tint are parameters | `godot/scenes/impact_effect.gd:10-37`; callers `godot/scenes/play.gd:629,668,679,696,713,719-722` | Shipped-placeholder |

There is one generic impact effect. Normal hits use radius 9, chains 10-13,
cider splash 48, kills 11 (boss 22), and leaks 20 (`play.gd:629,668,679,696,713`).
Distinct `fx.hit`, `fx.explosion`, `fx.slow` and `fx.leak` keys are Cut.

## Terrain, board, village and backdrop

Board constants are `MapData.COLS`, `ROWS`, `TILE`, `ORIGIN`,
`VILLAGE_WINDOWS` and `EXIT` in `godot/src/data/map_data.gd:7-12`. The board and
village are drawn by `play.gd::_draw_board()` (`godot/scenes/play.gd:913-964`)
and `_draw_village()` (`:967-992`).

| ID | Category | Visual in v0.1.0 | Data source | Status |
|---|---|---|---|---|
| `board.ground` | Terrain | 30 x 20 snow grid; alternating `#e6eefb` / `#dbe7f7` cells, deterministic snow dots and white ticks, `#dfe8f8` bed | `play.gd:913-933`; `map_data.gd:7-10` | Shipped-placeholder |
| `board.road.north` | Terrain | 24 px `#141a2e` polyline, `#202944` centreline, snow specks | `play.gd:935-946`; `map_data.gd:15-27` | Shipped-placeholder |
| `board.road.south` | Terrain | Same road treatment on the south waypoints | `play.gd:935-946`; `map_data.gd:28-40` | Shipped-placeholder |
| `board.blocked` | Terrain | 10 rock polygons (`#59647b`), ink outline, snow cap | `play.gd:949-956`; `map_data.gd:70-81` | Shipped-placeholder |
| `board.spawn.north` | Terrain | Blood-red off-board arrow at cell (-1,3) | `play.gd:958-963` | Shipped-placeholder |
| `board.spawn.south` | Terrain | Blood-red off-board arrow at cell (-1,17) | `play.gd:958-963` | Shipped-placeholder |
| `board.frame` | Terrain | 2 px `#34415d` board border | `play.gd:964` | Shipped-placeholder |
| `village.block` | Village | 128 x 192 stone rectangle (`#3c455e`) at cell (26,9) | `play.gd:967-971`; `map_data.gd:43-68` | Shipped-placeholder |
| `village.window` | Village | 20 panes, 16 x 14 px; lit `#ffd166` with ink centre dot, lost `#2a3048` with `#c6d6f2` cross; rows 9,10,12,13,14, columns 26-29 | `play.gd:972-986`; `map_data.gd:11` | Shipped-placeholder |
| `village.gate` | Village | 70 x 22 `#1a2238` gate, gold border, gold arrow; row 11 | `play.gd:987-992`; `map_data.gd:12` | Shipped-placeholder |
| `menu.backdrop` | Environment | Night `#0d1120` field, eight indigo bands, 46 snow dots, `#242e48` gate polygon, five gold panes | `godot/scenes/menu.gd:132-151` | Shipped-placeholder |

The 20 drawn panes are the 20 windows of Emberwick. Row 11 is the gate and is
not a window. The same count is mirrored in the HUD window marks (next section).

## HUD and UI

The HUD is built by `hud.gd::_build_main()` (`godot/scenes/hud.gd:53-207`) and
`_build_overlays()` (`:258-295`). Theme constants and StyleBoxes are in
`godot/ui/ui_theme.gd:4-21` and `:38-69`.

| ID | Element | Visual in v0.1.0 | Data source | Status |
|---|---|---|---|---|
| `hud.topbar` | Top status bar | Panel with gold, window count, wave, prep clock/phase, 1×/2×/3× speed buttons and Pause/Resume | `hud.gd:60-110` | Shipped-placeholder |
| `hud.window-marks` | Window marks | 20 marks, 15 x 7 px in a 10 x 2 grid; lit gold with ink dot, lost dark with cross | `godot/ui/window_marks.gd:4-8,29-40`; `hud.gd:81-84` | Shipped-placeholder |
| `hud.build-cards` | Build cards | Four 270 x 54 buttons: accent bar, family silhouette, hotkey, cost, keeper title; unaffordable text; armed border; colourblind letter and hatch | `godot/ui/build_card.gd:14-28,48-70,97-116`; `hud.gd:137-145` | Shipped-placeholder |
| `hud.wave-controls` | Start / Call early | Two text buttons; Call early shows the live bonus | `hud.gd:147-162` | Shipped-placeholder |
| `hud.next-wave-preview` | Next-wave preview | Panel with tag, group counts, flying glyph, boss glyph and "New this wave" line | `hud.gd:164-171`; text builder `play.gd:815-838` | Shipped-placeholder |
| `hud.selected-tower-panel` | Selected tower panel | Text stats, Target/Upgrade/Sell buttons with costs | `hud.gd:173-205`; text builder `play.gd:478-511` | Shipped-placeholder |
| `hud.toast` | Toast | Bottom-left text panel, 2.8 s | `hud.gd:210-231` | Shipped-placeholder |
| `hud.story-banner` | Story banner | Centre-top text panel, 5 s, waves 1, 10 and 20 | `hud.gd:233-255`; text `godot/src/rules/waves.gd:6-10` | Shipped-placeholder |
| `hud.pause-overlay` | Pause overlay | Ink dim, Paused panel, Resume/Settings/Menu | `hud.gd:258-291` | Shipped-placeholder |
| `hud.settings-panel` | Settings | Volume slider, Mute, Reduced motion, Colourblind patterns, Back | `godot/ui/settings_panel.gd:45-83` | Shipped-placeholder |
| `ending.overlay` | Victory / Defeat | Ink dim, title, exact ending copy, result line, Restart/Menu | `godot/scenes/ending.gd:20-72` | Shipped-placeholder |
| `ui.range-ring` | Range indicator | Gold filled circle and 1.5 px arc for a selected tower; snow hover ring | `godot/scenes/tower.gd:118-123`; `play.gd:900-905` | Shipped-placeholder |
| `ui.placement-preview` | Placement preview | Gold range circle and valid corner ticks, or blood circle and cross, plus cell border | `play.gd:995-1011` | Shipped-placeholder |
| `ui.enemy-health` | Enemy health bar | 26 x 4 bar (boss 34 x 4) above the body; amber, blood below 35% | `godot/scenes/enemy.gd:182-189` | Shipped-placeholder |
| `ui.slow-ring` | Slow indicator | Six cyan ticks around a slowed enemy | `enemy.gd:171-175` | Shipped-placeholder |
| `ui.boss-marker` | Boss indicator | Blood diamond above the Horned Hunter | `enemy.gd:176-179` | Shipped-placeholder |
| `ui.panel-theme` | Theme | 18 colour constants and StyleBoxFlat variants for panels, cards, buttons, focus and slider | `ui_theme.gd:4-21,38-69` | Shipped-placeholder |
| `ui.icon-set` | UI icons | None. Text labels and buttons only (`Pause`, `1×`, `2×`, `3×`, `Gold`, `Windows lit`, `Target`, `Sell`, `Upgrade`) | `hud.gd:79-110,184-205` | Cut |

The `ui.icon-set` row is one of the 49 Cut browser keys; its eight icon files
are counted there, not as a separate cut group.

## Not in v0.1.0

`docs/ART.md` section 8 defines 49 browser runtime keys. None is imported into
the Godot build. Each group below is Cut; the substitute is the drawn or text
representation that ships instead.

| Cut group | Keys | Count | Substitute in v0.1.0 | Reason | Status |
|---|---|---:|---|---|---|
| Tower textures | `tower.lantern.t1..t3`, `tower.cider.t1..t3`, `tower.frost.t1..t3`, `tower.spear.t1..t3` | 12 | Four drawn silhouettes plus 1-3 gold pips | Placeholder policy; no per-tier texture or tier ornament | Cut |
| Enemy sprites | `enemy.barghest`, `enemy.night-rider`, `enemy.barrow-knight`, `enemy.banshee`, `enemy.goblin`, `enemy.horned-hunter` | 6 | Six drawn silhouettes at board scale | Placeholder policy; no 36 x 36 / 64 x 64 sprites | Cut |
| Keeper portraits | `portrait.wren`, `portrait.osric`, `portrait.maren`, `portrait.aldous` | 4 | Keeper name and voice line in card and selected-tower text | Deferred to production art | Cut |
| Enemy cards | `card.barghest`, `card.night-rider`, `card.barrow-knight`, `card.banshee`, `card.goblin`, `card.horned-hunter` | 6 | No enemy card; build cards show tower silhouettes | Deferred to production art | Cut |
| Projectile textures | `proj.lantern`, `proj.cider`, `proj.bell`, `proj.spear` | 4 | Four drawn projectile kinds | Placeholder policy | Cut |
| Distinct FX | `fx.hit`, `fx.explosion`, `fx.slow`, `fx.leak` | 4 | One generic `fx.impact`; slow ring on the enemy; red ring at the gate for a leak | Placeholder policy; one effect covers all hit states | Cut |
| Terrain tiles | `terrain.snow`, `terrain.path`, `terrain.village` | 3 | Drawn snow grid, road polylines and stone village block | Placeholder policy; no tileable textures | Cut |
| Village block sprite | `village.square` | 1 | `play.gd::_draw_village()` draws the 4 x 6 block and its 20 panes | Placeholder policy | Cut |
| UI icons | `ui.pause`, `ui.play`, `ui.speed`, `ui.gold`, `ui.window`, `ui.target`, `ui.sell`, `ui.upgrade` | 8 | Text labels and buttons | Placeholder policy | Cut |
| Backdrop | `backdrop.snow` | 1 | `menu.gd::_draw()` draws a night field; the play board fills the frame | Placeholder policy | Cut |
| **Total** | | **49** | | | **Cut** |

Also Cut, but not runtime keys: the browser `docs/asset-manifest.json`, contact
sheets and screenshots. They are reference artifacts and are not loaded by the
Godot build (`production/godot-v0.1.0-scope.md` section 4).

## Missing

None (0). Every entity the shipped code spawns or draws has a representation.

Two specification gaps are not entity gaps and are recorded in
`design/assets/asset-manifest.md` section 5: the leak smoke/ember puff named in
`docs/ART.md` section 6 (art-bible open item O4), and enemy facing rotation
(open item O5; `enemy.gd` tracks `facing` but `_draw()` does not rotate).
