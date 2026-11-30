/**
 * A sell collapse: a fading copy of the tower that sinks into the snow.
 *
 * Three reusable images cover every sale in a frame. The copy shrinks on the vertical axis
 * and fades in 340 ms, then hides. Reduced motion skips this module entirely; the caller
 * uses a static flash and a coin puff instead.
 */

import Phaser from 'phaser';

const CAP = 3;
const DEPTH_COLLAPSE = 2950;
const LIFE = 0.34;

interface Collapse {
  image: Phaser.GameObjects.Image;
  age: number;
  active: boolean;
}

export class CollapseFx {
  private readonly items: Collapse[] = [];
  private cursor = 0;

  constructor(scene: Phaser.Scene) {
    for (let index = 0; index < CAP; index += 1) {
      const image = scene.add
        .image(0, 0, 'tower.lantern.t1')
        .setOrigin(0.5, 1)
        .setDepth(DEPTH_COLLAPSE)
        .setVisible(false);
      this.items.push({ image, age: 0, active: false });
    }
  }

  /** Collapse the given texture at a world point. */
  spawn(x: number, y: number, texture: string): void {
    const item = this.items[this.cursor % CAP];
    this.cursor += 1;
    if (!item) {
      return;
    }
    item.image
      .setTexture(texture)
      .setPosition(x, y)
      .setScale(1, 1)
      .setAlpha(0.85)
      .setVisible(true);
    item.age = 0;
    item.active = true;
  }

  /** Shrink and fade every active copy. */
  update(dt: number): void {
    for (const item of this.items) {
      if (!item.active) {
        continue;
      }
      item.age += dt;
      const t = Math.min(1, item.age / LIFE);
      item.image.setScale(1 + 0.22 * t, Math.max(0.05, 1 - 0.92 * t));
      item.image.setAlpha(0.85 * (1 - t));
      if (t >= 1) {
        item.active = false;
        item.image.setVisible(false);
      }
    }
  }

  /** Hide every copy. Used by a restart. */
  clear(): void {
    for (const item of this.items) {
      item.active = false;
      item.image.setVisible(false);
    }
  }
}
