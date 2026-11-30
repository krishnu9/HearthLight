/**
 * Expanding rings for splash, frost and upgrade pulses.
 *
 * Eight ring records are redrawn by one graphics object each frame. A ring grows on an
 * ease-out curve and fades. Nothing is allocated per frame.
 */

import Phaser from 'phaser';

const MAX = 8;

interface Ring {
  active: boolean;
  x: number;
  y: number;
  from: number;
  to: number;
  age: number;
  life: number;
  colour: number;
  width: number;
  alpha: number;
}

export class RingFx {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly rings: Ring[] = [];
  private cursor = 0;
  private active = 0;
  private dirty = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.graphics = scene.add.graphics().setDepth(depth);
    for (let index = 0; index < MAX; index += 1) {
      this.rings.push({
        active: false,
        x: 0,
        y: 0,
        from: 0,
        to: 0,
        age: 0,
        life: 0,
        colour: 0xffffff,
        width: 2,
        alpha: 0.8,
      });
    }
  }

  /** Start a ring at a world point. */
  spawn(
    x: number,
    y: number,
    from: number,
    to: number,
    colour: number,
    life: number,
    width = 2.5,
    alpha = 0.8,
  ): void {
    const ring = this.rings[this.cursor % MAX];
    this.cursor += 1;
    if (!ring) {
      return;
    }
    ring.active = true;
    ring.x = x;
    ring.y = y;
    ring.from = from;
    ring.to = to;
    ring.age = 0;
    ring.life = Math.max(0.05, life);
    ring.colour = colour;
    ring.width = width;
    ring.alpha = alpha;
    this.active += 1;
    this.dirty = true;
  }

  /** Grow and fade every active ring. */
  update(dt: number): void {
    if (this.active <= 0) {
      if (this.dirty) {
        this.graphics.clear();
        this.dirty = false;
      }
      return;
    }

    this.graphics.clear();
    this.active = 0;
    for (const ring of this.rings) {
      if (!ring.active) {
        continue;
      }
      ring.age += dt;
      if (ring.age >= ring.life) {
        ring.active = false;
        continue;
      }
      const t = Math.min(1, ring.age / ring.life);
      const eased = 1 - (1 - t) * (1 - t);
      const radius = ring.from + (ring.to - ring.from) * eased;
      const alpha = ring.alpha * (1 - t);
      const width = Math.max(0.75, ring.width * (1 - t * 0.6));
      if (alpha > 0.01) {
        this.graphics.lineStyle(width, ring.colour, alpha);
        this.graphics.strokeCircle(ring.x, ring.y, Math.max(1, radius));
      }
      this.active += 1;
    }
    this.dirty = true;
  }

  /** Hide every ring. Used by a restart. */
  clear(): void {
    for (const ring of this.rings) {
      ring.active = false;
    }
    this.active = 0;
    this.graphics.clear();
    this.dirty = false;
  }
}
