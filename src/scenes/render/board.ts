/**
 * The static Emberwick board: backdrop, stamped terrain, the village sprite and the
 * placement hover.
 *
 * Terrain is stamped once into a single `RenderTexture` at create time. The 600 cells are
 * never rebuilt per frame. The village sprite and its windows are separate layers so the
 * windows module can darken single panes without touching the sprite.
 */

import Phaser from 'phaser';
import {
  BOARD_ORIGIN,
  COLS,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
  ROWS,
  TILE,
  cellToWorld,
} from '../../game/config';
import { MAP } from '../../game/data';
import { cellKey, pathCells } from '../../game/map';
import type { Cell, TowerDef } from '../../game/types';
import { hexToInt, towerTexture } from './assets';

/** Depth for the village sprite. Window covers sit one layer above. */
const DEPTH_VILLAGE = 2;
/** Depth for the placement hover highlight, above units so it always reads. */
const DEPTH_HOVER = 950;
/** Depth for the placement ghost. */
const DEPTH_GHOST = 951;

/** Top-left of the village block, per `docs/CONTRACTS.md` section 8. */
const VILLAGE_TOP_LEFT = (() => {
  const centre = cellToWorld({ c: 26, r: 9 });
  return { x: centre.x - 16, y: centre.y - 16 };
})();

const HOVER_VALID = hexToInt(PALETTE.lanternGold);
const HOVER_INVALID = hexToInt(PALETTE.bloodEmber);
const GHOST_INVALID_TINT = 0xff6b6b;
const PATH_SHADOW = hexToInt(PALETTE.ink);

/** One edge line of the path. */
interface Edge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export class BoardRenderer {
  private readonly scene: Phaser.Scene;
  private readonly hover: Phaser.GameObjects.Graphics;
  private readonly ghost: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // Overscan by 8 px on each side so camera shake never reveals an empty edge.
    scene.add
      .image(-8, -8, 'backdrop.snow')
      .setOrigin(0, 0)
      .setDisplaySize(GAME_WIDTH + 16, GAME_HEIGHT + 16)
      .setDepth(-20);

    const width = COLS * TILE;
    const height = ROWS * TILE;
    const terrain = scene.add
      .renderTexture(BOARD_ORIGIN.x, BOARD_ORIGIN.y, width, height)
      .setOrigin(0, 0)
      .setDepth(0);

    const lanes = pathCells(MAP);
    const village = new Set(MAP.village.cells.map(cellKey));
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const key = cellKey({ c, r });
        const texture = lanes.has(key)
          ? 'terrain.path'
          : village.has(key)
            ? 'terrain.village'
            : 'terrain.snow';
        // A stamped texture is centred on the given point, so a cell centre is exact.
        terrain.draw(texture, (c + 0.5) * TILE, (r + 0.5) * TILE);
      }
    }
    terrain.render();

    this.drawPathEdges(scene, lanes, village);

    const frame = scene.add.graphics().setDepth(1);
    frame
      .lineStyle(2, hexToInt(PALETTE.ironGrey), 0.5)
      .strokeRect(BOARD_ORIGIN.x + 1, BOARD_ORIGIN.y + 1, width - 2, height - 2);

    scene.add
      .image(VILLAGE_TOP_LEFT.x, VILLAGE_TOP_LEFT.y, 'village.square')
      .setOrigin(0, 0)
      .setDepth(DEPTH_VILLAGE);

    this.hover = scene.add.graphics().setDepth(DEPTH_HOVER);
    this.ghost = scene.add
      .image(0, 0, 'tower.lantern.t1')
      .setOrigin(0.5, 1)
      .setAlpha(0.6)
      .setDepth(DEPTH_GHOST)
      .setVisible(false);
  }

  /**
   * A shadow line inside the road and a snow lip on the outside, so the road reads as
   * recessed. Drawn once into one graphics object; the tiles stay seamless.
   */
  private drawPathEdges(
    scene: Phaser.Scene,
    lanes: ReadonlySet<string>,
    village: ReadonlySet<string>,
  ): void {
    const shadows: Edge[] = [];
    const lips: Edge[] = [];

    const isSnow = (c: number, r: number): boolean => {
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) {
        return false;
      }
      const key = cellKey({ c, r });
      return !lanes.has(key) && !village.has(key);
    };

    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (!lanes.has(cellKey({ c, r }))) {
          continue;
        }
        const x = BOARD_ORIGIN.x + c * TILE;
        const y = BOARD_ORIGIN.y + r * TILE;

        if (isSnow(c, r - 1)) {
          lips.push({ x1: x, y1: y - 0.5, x2: x + TILE, y2: y - 0.5 });
          shadows.push({ x1: x, y1: y + 2, x2: x + TILE, y2: y + 2 });
        }
        if (isSnow(c, r + 1)) {
          lips.push({ x1: x, y1: y + TILE + 0.5, x2: x + TILE, y2: y + TILE + 0.5 });
          shadows.push({ x1: x, y1: y + TILE - 2, x2: x + TILE, y2: y + TILE - 2 });
        }
        if (isSnow(c - 1, r)) {
          lips.push({ x1: x - 0.5, y1: y, x2: x - 0.5, y2: y + TILE });
          shadows.push({ x1: x + 2, y1: y, x2: x + 2, y2: y + TILE });
        }
        if (isSnow(c + 1, r)) {
          lips.push({ x1: x + TILE + 0.5, y1: y, x2: x + TILE + 0.5, y2: y + TILE });
          shadows.push({ x1: x + TILE - 2, y1: y, x2: x + TILE - 2, y2: y + TILE });
        }
      }
    }

    const graphics = scene.add.graphics().setDepth(1);
    graphics.lineStyle(1, 0xffffff, 0.55);
    for (const edge of lips) {
      graphics.lineBetween(edge.x1, edge.y1, edge.x2, edge.y2);
    }
    graphics.lineStyle(2, PATH_SHADOW, 0.18);
    for (const edge of shadows) {
      graphics.lineBetween(edge.x1, edge.y1, edge.x2, edge.y2);
    }
  }

  /** Top-left world point of the village sprite. */
  get villageTopLeft(): { x: number; y: number } {
    return { ...VILLAGE_TOP_LEFT };
  }

  /**
   * Draw the placement hover on one cell. `def` is the armed tower, or null to clear.
   * `valid` mirrors the rules refusal test so a player sees a red cell before clicking.
   */
  setHover(cell: Cell | null, def: TowerDef | null, valid: boolean): void {
    this.hover.clear();
    if (!cell || !def) {
      this.hover.setVisible(false);
      this.ghost.setVisible(false);
      return;
    }

    const colour = valid ? HOVER_VALID : HOVER_INVALID;
    const x = BOARD_ORIGIN.x + cell.c * TILE;
    const y = BOARD_ORIGIN.y + cell.r * TILE;
    this.hover.setVisible(true);
    this.hover.fillStyle(colour, 0.13);
    this.hover.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    this.hover.lineStyle(1.5, colour, 0.85);
    this.hover.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);

    const texture = towerTexture(def.id, 1);
    if (!this.scene.textures.exists(texture)) {
      this.ghost.setVisible(false);
      return;
    }
    const centre = cellToWorld(cell);
    this.ghost
      .setTexture(texture)
      .setPosition(centre.x, centre.y + TILE / 2)
      .setVisible(true);
    if (valid) {
      this.ghost.clearTint();
    } else {
      this.ghost.setTint(GHOST_INVALID_TINT);
    }
  }

  /** Hide the hover highlight and ghost. */
  clearHover(): void {
    this.hover.clear();
    this.hover.setVisible(false);
    this.ghost.setVisible(false);
  }
}
