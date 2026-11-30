/// <reference types="vite/client" />
import Phaser from 'phaser';
import { FONT_STACK, GAME_WIDTH, PALETTE } from '../game/config';

/**
 * Asset inspection scene. Boots only from `tools/assets/gallery.html`; it is not registered
 * in `src/main.ts`. Draws every generated texture at native scale, a 3x3 tile test, a 2x
 * zoom row and a mock board that proves tower and enemy anchors.
 */

const TOWER_TYPES = ['lantern', 'cider', 'frost', 'spear'] as const;
const ENEMY_IDS = [
  'barghest',
  'night-rider',
  'barrow-knight',
  'banshee',
  'goblin',
  'horned-hunter',
] as const;
const PORTRAIT_IDS = ['wren', 'osric', 'maren', 'aldous'] as const;
const PROJECTILE_IDS = ['lantern', 'cider', 'bell', 'spear'] as const;
const FX_IDS = ['hit', 'explosion', 'slow', 'leak'] as const;
const UI_IDS = ['pause', 'play', 'speed', 'gold', 'window', 'target', 'sell', 'upgrade'] as const;
const TERRAIN_KEYS = ['terrain.snow', 'terrain.path', 'terrain.village'] as const;
const VILLAGE_KEY = 'village.square';
const BACKDROP_KEY = 'backdrop.snow';

const TOWER_NAMES: Record<(typeof TOWER_TYPES)[number], string> = {
  lantern: 'Lantern Post',
  cider: 'Cider Barrel',
  frost: 'Frost Bell',
  spear: 'Silver Spear',
};

const TOWER_ROLES: Record<(typeof TOWER_TYPES)[number], string> = {
  lantern: 'single-target light · hits air',
  cider: 'hot splash · ground only',
  frost: 'slow ring · hits air',
  spear: 'chain pierce · ignores armour',
};

const TERRAIN_LABELS: Record<(typeof TERRAIN_KEYS)[number], string> = {
  'terrain.snow': 'terrain.snow',
  'terrain.path': 'terrain.path',
  'terrain.village': 'terrain.village',
};

/** Every runtime key, in manifest order. Kept in step with the generator. */
function assetKeys(): string[] {
  const keys: string[] = [];
  for (const type of TOWER_TYPES) {
    for (const tier of [1, 2, 3]) {
      keys.push(`tower.${type}.t${tier}`);
    }
  }
  for (const id of ENEMY_IDS) keys.push(`enemy.${id}`);
  for (const id of PORTRAIT_IDS) keys.push(`portrait.${id}`);
  for (const id of ENEMY_IDS) keys.push(`card.${id}`);
  for (const id of PROJECTILE_IDS) keys.push(`proj.${id}`);
  for (const id of FX_IDS) keys.push(`fx.${id}`);
  for (const key of TERRAIN_KEYS) keys.push(key);
  keys.push(VILLAGE_KEY, BACKDROP_KEY);
  for (const id of UI_IDS) keys.push(`ui.${id}`);
  return keys;
}

export default class GalleryScene extends Phaser.Scene {
  constructor() {
    super('gallery');
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    for (const key of assetKeys()) {
      this.load.image(key, `${base}${key}.png`);
    }
  }

  create(): void {
    this.add.image(0, 0, BACKDROP_KEY).setOrigin(0, 0);
    this.add.rectangle(0, 0, GAME_WIDTH, 52, 0x0d1120, 0.86).setOrigin(0, 0);
    this.add
      .text(20, 11, 'HEARTHLIGHT · ASSET GALLERY', {
        fontFamily: FONT_STACK,
        fontSize: '20px',
        fontStyle: 'bold',
        color: PALETTE.lanternGold,
      })
      .setOrigin(0, 0);
    this.add
      .text(20, 35, 'Procedural woodcut & stained glass · deterministic · 49 runtime keys', {
        fontFamily: FONT_STACK,
        fontSize: '10px',
        color: PALETTE.snowShade,
      })
      .setOrigin(0, 0);
    this.add
      .text(GAME_WIDTH - 20, 18, 'native 1× unless marked · midwinter night · transparent sprites', {
        fontFamily: FONT_STACK,
        fontSize: '10px',
        color: PALETTE.snowShade,
      })
      .setOrigin(1, 0);

    this.terrainPanel();
    this.towerPanel();
    this.enemyPanel();
    this.portraitPanel();
    this.cardPanel();
    this.effectPanel();
    this.bottomPanel();
  }

  private panel(x: number, y: number, w: number, h: number, title: string): void {
    this.add
      .rectangle(x, y, w, h, 0x0d1120, 0.88)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x8a93a6, 0.45);
    if (title.length > 0) {
      this.add
        .text(x + 12, y + 7, title, {
          fontFamily: FONT_STACK,
          fontSize: '9px',
          color: PALETTE.snowShade,
        })
        .setOrigin(0, 0);
    }
  }

  private label(
    x: number,
    y: number,
    text: string,
    size = 10,
    color: string = PALETTE.snowShade,
    originX = 0.5,
  ): void {
    this.add
      .text(x, y, text, { fontFamily: FONT_STACK, fontSize: `${size}px`, color })
      .setOrigin(originX, 0);
  }

  private tileBlock(key: string, x: number, y: number, cols: number, rows: number): void {
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        this.add.image(x + col * 32 + 16, y + row * 32 + 16, key);
      }
    }
  }

  private terrainPanel(): void {
    this.panel(16, 58, 648, 224, 'TERRAIN & VILLAGE · NATIVE SIZE · 3×3 REPEAT TEST');
    this.tileBlock('terrain.snow', 40, 88, 3, 3);
    this.tileBlock('terrain.path', 152, 88, 3, 3);
    this.tileBlock('terrain.village', 264, 88, 3, 3);
    this.label(88, 188, TERRAIN_LABELS['terrain.snow']);
    this.label(200, 188, TERRAIN_LABELS['terrain.path']);
    this.label(312, 188, TERRAIN_LABELS['terrain.village']);
    this.label(88, 202, 'seams: clean at 3×3', 9);
    this.label(200, 202, 'seams: clean at 3×3', 9);
    this.label(312, 202, 'warm plaza', 9);

    this.add.image(492, 62, VILLAGE_KEY).setOrigin(0, 0);
    this.label(556, 258, 'village.square · 128×192');
    this.label(556, 270, '20 panes on a 4×6 grid · pane 16×18', 9);
  }

  private towerPanel(): void {
    this.panel(16, 286, 648, 246, 'TOWERS · 48×48 · ANCHOR BOTTOM-CENTRE · 1×');
    const columns = [430, 490, 550];
    const tierNames = ['tier 1', 'tier 2', 'tier 3'];
    columns.forEach((x, index) => this.label(x, 310, tierNames[index] ?? '', 9));

    TOWER_TYPES.forEach((type, row) => {
      const bottom = 360 + row * 50;
      this.label(32, bottom - 24, TOWER_NAMES[type], 11, PALETTE.snow, 0);
      this.label(150, bottom - 22, TOWER_ROLES[type], 9, PALETTE.snowShade, 0);
      this.add.rectangle(405, bottom, 173, 1, 0x8a93a6, 0.32).setOrigin(0, 0);
      for (let tier = 1; tier <= 3; tier += 1) {
        this.add
          .image(columns[tier - 1] ?? 0, bottom, `tower.${type}.t${tier}`)
          .setOrigin(0.5, 1);
      }
    });
    this.label(32, 520, 'gold pips on the ground line mark tiers 1–3', 9, PALETTE.snowShade, 0);
  }

  private enemyPanel(): void {
    this.panel(16, 538, 648, 102, 'ENEMIES · 32×32 · ANCHOR CENTRE · 1×');
    ENEMY_IDS.forEach((id, index) => {
      const x = 70 + index * 96;
      this.add.image(x, 580, `enemy.${id}`);
      this.label(x, 600, id, 9);
    });
    this.label(
      28,
      620,
      'silhouette ladder: hound · horse · armour · spirit · goblin · antlered boss',
      9,
      PALETTE.snowShade,
      0,
    );
  }

  private portraitPanel(): void {
    this.panel(672, 58, 592, 140, 'KEEPER PORTRAITS · 96×96 · CENTRE');
    PORTRAIT_IDS.forEach((id, index) => {
      const x = 760 + index * 116;
      this.add.image(x, 126, `portrait.${id}`);
      this.label(x, 178, `portrait.${id}`);
    });
  }

  private cardPanel(): void {
    this.panel(672, 202, 592, 264, 'ENEMY CARDS · 160×96 · FRAME ONLY, NO TEXT');
    ENEMY_IDS.forEach((id, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const x = 704 + col * 176;
      const y = 232 + row * 114;
      this.add.image(x, y, `card.${id}`).setOrigin(0, 0);
      this.label(x + 80, y + 100, `card.${id}`);
    });
  }

  private effectPanel(): void {
    this.panel(672, 472, 592, 168, 'EFFECTS · 64×64 · CENTRE');
    this.add
      .text(1000, 480, 'UI ICONS · 32×32 · CENTRE', {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: PALETTE.snowShade,
      })
      .setOrigin(0, 0);

    FX_IDS.forEach((id, index) => {
      const x = 684 + index * 80;
      this.add.image(x, 500, `fx.${id}`).setOrigin(0, 0);
      this.label(x + 32, 568, `fx.${id}`, 9);
    });

    UI_IDS.forEach((id, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const x = 1016 + col * 68;
      const y = 518 + row * 56;
      this.add.image(x, y, `ui.${id}`);
      this.label(x, y + 20, `ui.${id}`, 9);
    });
  }

  private bottomPanel(): void {
    this.panel(16, 646, 1248, 146, 'NATIVE-SCALE MOCK BOARD');
    this.add
      .text(230, 654, 'PROJECTILES · 4×', {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: PALETTE.snowShade,
      })
      .setOrigin(0, 0);
    this.add
      .text(470, 652, 'ZOOM · 2× (PROJECTILE 4×)', {
        fontFamily: FONT_STACK,
        fontSize: '9px',
        color: PALETTE.snowShade,
      })
      .setOrigin(0, 0);

    this.mockBoard();

    PROJECTILE_IDS.forEach((id, index) => {
      const x = 254 + index * 58;
      this.add.image(x, 708, `proj.${id}`).setScale(4);
      this.label(x, 738, `proj.${id}`, 9);
    });

    const zoomLabelY = 766;
    const placeTower = (key: string, x: number, text: string): void => {
      this.add.image(x, 760, key).setScale(2).setOrigin(0.5, 1);
      this.label(x, zoomLabelY, text, 9);
    };
    const placeCentre = (key: string, x: number, scale: number, text: string): void => {
      this.add.image(x, 712, key).setScale(scale);
      this.label(x, zoomLabelY, text, 9);
    };

    placeTower('tower.lantern.t3', 510, 'lantern t3 · 2×');
    placeTower('tower.cider.t3', 610, 'cider t3 · 2×');
    placeCentre('enemy.barghest', 696, 2, 'barghest · 2×');
    placeCentre('enemy.horned-hunter', 764, 2, 'hunter · 2×');
    placeCentre('card.barghest', 880, 1, 'card.barghest · 1×');
    placeCentre('portrait.wren', 1010, 1, 'portrait.wren · 1×');
    placeCentre('ui.gold', 1100, 2, 'ui.gold · 2×');
    placeCentre('proj.lantern', 1180, 4, 'proj.lantern · 4×');
  }

  private mockBoard(): void {
    const left = 28;
    const top = 672;
    const pathCells = new Set(['0,1', '1,1', '2,1', '2,0']);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const x = left + col * 32 + 16;
        const y = top + row * 32 + 16;
        this.add.image(x, y, 'terrain.snow');
        if (pathCells.has(`${col},${row}`)) {
          this.add.image(x, y, 'terrain.path');
        }
      }
    }

    const cellCentre = (col: number, row: number): [number, number] => [
      left + col * 32 + 16,
      top + row * 32 + 16,
    ];

    const [towerX, towerY] = cellCentre(3, 1);
    this.add.image(towerX, towerY, 'tower.lantern.t2').setOrigin(0.5, 1);
    this.add.circle(towerX, towerY, 2, 0xffd166, 0.95);
    this.add.circle(towerX, towerY, 4, 0xffd166, 0.3);

    const [frostX, frostY] = cellCentre(0, 2);
    this.add.image(frostX, frostY, 'tower.frost.t3').setOrigin(0.5, 1);
    this.add.circle(frostX, frostY, 2, 0x7fdbff, 0.95);
    this.add.circle(frostX, frostY, 4, 0x7fdbff, 0.3);

    const [houndX, houndY] = cellCentre(1, 1);
    this.add.image(houndX, houndY, 'enemy.barghest');
    this.add.circle(houndX, houndY, 1.5, 0xffd166, 0.9);

    const [bossX, bossY] = cellCentre(2, 0);
    this.add.image(bossX, bossY, 'enemy.horned-hunter');
    this.add.circle(bossX, bossY, 1.5, 0xffd166, 0.9);

    this.label(108, 770, 'towers · bottom-centre (0.5, 1)', 9);
    this.label(108, 781, 'enemies · centre (0.5, 0.5)', 9);
  }
}
