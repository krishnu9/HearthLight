/**
 * Spark and dust particles drawn by one shared graphics object.
 *
 * A fixed array of sixty-four particle records is reused forever. Nothing is allocated per
 * frame and no texture is created. One graphics object redraws the active particles, so the
 * whole layer costs at most one geometry batch.
 */

import Phaser from 'phaser';

const MAX = 64;
const GOLDEN = 2.399963229728653;

interface Spark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
  size: number;
  colour: number;
}

export interface BurstOptions {
  /** Particle count, clamped to the pool. */
  count: number;
  /** Particle colour as a `0xrrggbb` integer. */
  colour: number;
  /** Initial speed in pixels per second. */
  speed: number;
  /** Lifetime in seconds. */
  life: number;
  /** Downward acceleration in pixels per second squared. */
  gravity?: number;
  /** Base direction in radians. */
  angle?: number;
  /** Half-width of the cone in radians. Defaults to a full circle. */
  spread?: number;
  /** Particle radius in pixels. */
  size?: number;
  /** Upward launch bias in pixels per second. */
  lift?: number;
}

export class SparkFx {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly sparks: Spark[] = [];
  private cursor = 0;
  private active = 0;
  private dirty = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.graphics = scene.add.graphics().setDepth(depth);
    for (let index = 0; index < MAX; index += 1) {
      this.sparks.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        age: 0,
        life: 0,
        size: 1.6,
        colour: 0xffffff,
      });
    }
  }

  /** Fire a burst of particles from one point. */
  burst(x: number, y: number, options: BurstOptions): void {
    const count = Math.max(0, Math.min(MAX, Math.round(options.count)));
    const spread = options.spread ?? Math.PI * 2;
    const base = options.angle ?? 0;
    const gravity = options.gravity ?? 0;
    const life = options.life;
    const size = options.size ?? 1.8;
    const lift = options.lift ?? 0;
    for (let index = 0; index < count; index += 1) {
      const spark = this.sparks[this.cursor % MAX];
      this.cursor += 1;
      if (!spark) {
        continue;
      }
      const step = spread >= Math.PI * 1.9 ? GOLDEN * index : 0;
      const offset = spread >= Math.PI * 1.9 ? 0 : ((index / Math.max(1, count)) - 0.5) * spread;
      const angle = base + step + offset;
      const speed = options.speed * (0.55 + ((index * 7) % 9) / 12);
      spark.active = true;
      spark.x = x;
      spark.y = y;
      spark.vx = Math.cos(angle) * speed;
      spark.vy = Math.sin(angle) * speed - lift;
      spark.gravity = gravity;
      spark.age = 0;
      spark.life = life * (0.7 + ((index * 5) % 7) / 10);
      spark.size = size * (0.7 + ((index * 3) % 5) / 8);
      spark.colour = options.colour;
      this.active += 1;
    }
    this.dirty = true;
  }

  /** Move and fade every active spark. */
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
    for (const spark of this.sparks) {
      if (!spark.active) {
        continue;
      }
      spark.age += dt;
      if (spark.age >= spark.life) {
        spark.active = false;
        continue;
      }
      spark.vy += spark.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      const t = Math.min(1, spark.age / spark.life);
      const alpha = Math.max(0, 1 - t * t);
      const radius = Math.max(0.5, spark.size * (1 - t * 0.7));
      this.graphics.fillStyle(spark.colour, alpha);
      this.graphics.fillCircle(spark.x, spark.y, radius);
      this.active += 1;
    }
    this.dirty = true;
  }

  /** Hide every spark. Used by a restart. */
  clear(): void {
    for (const spark of this.sparks) {
      spark.active = false;
    }
    this.active = 0;
    this.graphics.clear();
    this.dirty = false;
  }
}
