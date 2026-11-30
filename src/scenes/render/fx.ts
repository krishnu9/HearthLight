/**
 * Fixed pools of short-lived effect sprites.
 *
 * A small fixed pool per texture key: a flash may be reused before its life ends, so a busy
 * wave can never grow the sprite count without bound. Effects fade and scale over a short
 * life and never allocate a tween. Reduced motion keeps the flash but drops the scale sweep.
 *
 * The public game-feel layer in `src/fx/` owns the recipes. This module is its cheapest
 * primitive: one pooled image per effect key, no per-frame allocation.
 */

import Phaser from 'phaser';

const DEPTH_FX = 3000;
const DEFAULT_LIFE = 0.32;
const DEFAULT_POOL = 12;

/** Tuning for one effect spawn. */
export interface SpriteFxOptions {
  /** Peak scale. Default 1. */
  scale?: number;
  /** Life in seconds. Default 0.32. */
  life?: number;
  /** Upward drift in pixels per second. Default 0. */
  rise?: number;
}

interface SpriteFxInstance {
  image: Phaser.GameObjects.Image;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  velocityX: number;
  velocityY: number;
}

export interface SpritePoolOptions {
  /** Pool size per effect key. */
  perKey?: number;
  /** True when motion should be reduced. */
  reduced?: () => boolean;
  /** Draw depth. Effects default to 3000. */
  depth?: number;
}

export class SpritePool {
  private readonly scene: Phaser.Scene;
  private readonly perKey: number;
  private readonly reduced: () => boolean;
  private readonly depth: number;
  private readonly instances: SpriteFxInstance[] = [];
  private readonly pools = new Map<string, SpriteFxInstance[]>();

  constructor(scene: Phaser.Scene, options: SpritePoolOptions = {}) {
    this.scene = scene;
    this.perKey = Math.max(1, options.perKey ?? DEFAULT_POOL);
    this.reduced = options.reduced ?? (() => false);
    this.depth = options.depth ?? DEPTH_FX;
  }

  /** Show one effect at a world point, reusing a finished sprite when possible. */
  spawn(key: string, x: number, y: number, options: SpriteFxOptions = {}): void {
    const pool = this.poolFor(key);
    let target = pool.find((instance) => instance.age >= instance.life);
    if (!target) {
      let oldest = pool[0];
      if (!oldest) {
        return;
      }
      for (const instance of pool) {
        if (instance.age > oldest.age) {
          oldest = instance;
        }
      }
      target = oldest;
    }

    const reduced = this.reduced();
    const scale = options.scale ?? 1;
    target.age = 0;
    target.life = reduced
      ? Math.min(options.life ?? DEFAULT_LIFE, 0.14)
      : (options.life ?? DEFAULT_LIFE);
    target.startScale = reduced ? scale : scale * 0.6;
    target.endScale = reduced ? scale : scale * 1.2;
    target.velocityX = 0;
    target.velocityY = options.rise ?? 0;
    target.image
      .setPosition(x, y)
      .setScale(target.startScale)
      .setAlpha(reduced ? 0.9 : 1)
      .setVisible(true);
  }

  /** Advance every active effect. */
  update(dt: number): void {
    for (const instance of this.instances) {
      if (instance.age >= instance.life) {
        continue;
      }
      instance.age += dt;
      const t = Math.min(1, instance.life > 0 ? instance.age / instance.life : 1);
      instance.image.setAlpha(Math.max(0, 1 - t));
      instance.image.setScale(
        instance.startScale + (instance.endScale - instance.startScale) * t,
      );
      if (instance.velocityX !== 0 || instance.velocityY !== 0) {
        instance.image.setPosition(
          instance.image.x + instance.velocityX * dt,
          instance.image.y + instance.velocityY * dt,
        );
      }
      if (t >= 1) {
        instance.image.setVisible(false);
      }
    }
  }

  /** Create the pools for these keys now, so the first effect of a wave never hitches. */
  prewarm(keys: readonly string[]): void {
    for (const key of keys) {
      this.poolFor(key);
    }
  }

  /** Hide every effect. Used by a restart. */
  clear(): void {
    for (const instance of this.instances) {
      instance.age = instance.life;
      instance.image.setVisible(false);
    }
  }

  private poolFor(key: string): SpriteFxInstance[] {
    let pool = this.pools.get(key);
    if (!pool) {
      pool = [];
      this.pools.set(key, pool);
    }
    while (pool.length < this.perKey) {
      const image = this.scene.add
        .image(0, 0, key)
        .setOrigin(0.5, 0.5)
        .setDepth(this.depth)
        .setVisible(false);
      const instance: SpriteFxInstance = {
        image,
        age: 1,
        life: 0,
        startScale: 1,
        endScale: 1,
        velocityX: 0,
        velocityY: 0,
      };
      pool.push(instance);
      this.instances.push(instance);
    }
    return pool;
  }
}
