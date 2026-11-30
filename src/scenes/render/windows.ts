/**
 * The 20 lit windows of Emberwick.
 *
 * The village sprite ships with every pane bright. The runtime owns the lit count, so a lost
 * window is covered with a dark pane rectangle and a small smoke puff at the same pane. The
 * pane grid follows `docs/ART.md` section 7: rows 0..4, columns 0..3, 16 x 18 panes.
 *
 * A dead pane is framed and mullioned so it reads as a dark window, not a black square. On
 * victory every lit pane gains a warm glow for two seconds.
 */

import Phaser from 'phaser';
import { PALETTE, cellToWorld } from '../../game/config';
import { hexToInt } from './assets';

/** The 4 x 5 window panes; row 5 is the gate band and is not a window. */
const WELLS = 20;
const PANE_COLUMNS = 4;
const PANE_WIDTH = 16;
const PANE_HEIGHT = 18;
const PANE_X = 8;
const PANE_Y = 7;
const PANE_PITCH = 32;

/** Depth above the village sprite, below units. */
const DEPTH_COVER = 3;

const WINDOW_DARK = hexToInt(PALETTE.windowDark);
const WINDOW_EDGE = 0x46506e;
const MULLION = 0x3a4360;
const DAWN_GLOW = hexToInt(PALETTE.hearthAmber);

type LostHandler = (x: number, y: number) => void;

interface PaneRect {
  x: number;
  y: number;
}

export class VillageWindows {
  private readonly covers: Phaser.GameObjects.Rectangle[] = [];
  private readonly rects: PaneRect[] = [];
  private readonly dark: boolean[] = [];
  private readonly mullions: Phaser.GameObjects.Graphics;
  private readonly glow: Phaser.GameObjects.Graphics;
  private readonly onLost: LostHandler;
  private lit = WELLS;
  private dawning = false;
  private dawnAge = 0;

  constructor(scene: Phaser.Scene, onLost: LostHandler) {
    this.onLost = onLost;
    const centre = cellToWorld({ c: 26, r: 9 });
    const originX = centre.x - 16;
    const originY = centre.y - 16;

    for (let index = 0; index < WELLS; index += 1) {
      const row = Math.floor(index / PANE_COLUMNS);
      const column = index % PANE_COLUMNS;
      const x = originX + PANE_X + PANE_PITCH * column;
      const y = originY + PANE_Y + PANE_PITCH * row;
      const cover = scene.add
        .rectangle(x, y, PANE_WIDTH, PANE_HEIGHT, WINDOW_DARK, 1)
        .setOrigin(0, 0)
        .setDepth(DEPTH_COVER)
        .setStrokeStyle(1, WINDOW_EDGE, 0.9)
        .setVisible(false);
      this.covers.push(cover);
      this.rects.push({ x, y });
      this.dark.push(false);
    }

    this.mullions = scene.add.graphics().setDepth(DEPTH_COVER);
    this.glow = scene.add
      .graphics()
      .setDepth(DEPTH_COVER)
      .setBlendMode(Phaser.BlendModes.ADD);
  }

  /**
   * Set the lit count. A pane goes dark only when its own state changes, so a smoke puff
   * fires once per lost window and never on a rebuild.
   */
  setCount(count: number): void {
    const lit = Math.max(0, Math.min(WELLS, Math.round(count)));
    this.lit = lit;
    let changed = false;
    for (let index = 0; index < WELLS; index += 1) {
      const cover = this.covers[index];
      if (!cover) {
        continue;
      }
      const shouldBeDark = index >= lit;
      if (shouldBeDark === this.dark[index]) {
        continue;
      }
      this.dark[index] = shouldBeDark;
      cover.setVisible(shouldBeDark);
      changed = true;
      if (shouldBeDark) {
        this.onLost(cover.x + PANE_WIDTH / 2, cover.y + PANE_HEIGHT / 2);
      }
    }
    if (changed) {
      this.drawMullions();
    }
    if (this.dawning) {
      this.drawGlow(1);
    }
  }

  /** Start the warm dawn glow. Ramps in over two seconds. */
  dawn(): void {
    this.dawning = true;
    this.dawnAge = 0;
    this.drawGlow(0);
  }

  /** Advance the dawn glow. */
  update(dt: number): void {
    if (!this.dawning) {
      return;
    }
    this.dawnAge = Math.min(2, this.dawnAge + dt);
    this.drawGlow(this.dawnAge / 2);
  }

  /** Restore every pane to lit without a puff, and clear the dawn glow. */
  reset(): void {
    for (let index = 0; index < WELLS; index += 1) {
      this.dark[index] = false;
      this.covers[index]?.setVisible(false);
    }
    this.lit = WELLS;
    this.dawning = false;
    this.dawnAge = 0;
    this.mullions.clear();
    this.glow.clear();
  }

  private drawMullions(): void {
    this.mullions.clear();
    this.mullions.lineStyle(1, MULLION, 0.95);
    for (let index = 0; index < WELLS; index += 1) {
      const rect = this.rects[index];
      if (!this.dark[index] || !rect) {
        continue;
      }
      const midX = rect.x + PANE_WIDTH / 2;
      const midY = rect.y + PANE_HEIGHT / 2;
      this.mullions.lineBetween(midX, rect.y + 3, midX, rect.y + PANE_HEIGHT - 3);
      this.mullions.lineBetween(rect.x + 3, midY, rect.x + PANE_WIDTH - 3, midY);
    }
  }

  private drawGlow(progress: number): void {
    this.glow.clear();
    const alpha = 0.52 * Math.max(0, Math.min(1, progress));
    if (alpha <= 0.01) {
      return;
    }
    this.glow.fillStyle(DAWN_GLOW, alpha);
    for (let index = 0; index < this.lit; index += 1) {
      const rect = this.rects[index];
      if (!rect) {
        continue;
      }
      this.glow.fillCircle(rect.x + PANE_WIDTH / 2, rect.y + PANE_HEIGHT / 2, 10);
    }
  }
}
