/**
 * Projectiles.
 *
 * Sprites are pooled per texture key. Every frame the snapshot's projectiles are grouped by
 * kind into reusable arrays, the pool is grown only when needed, and unused sprites are
 * hidden. No projectile allocates a new image after the first few shots, and the group
 * arrays are reused across frames. Frost uses the `proj.bell` art key.
 */

import Phaser from 'phaser';
import type { ProjectileSnapshot } from '../../game/types';
import { projectileTexture } from './assets';

const DEPTH_PROJECTILE = 2000;

export class ProjectileRenderer {
  private readonly scene: Phaser.Scene;
  private readonly pools = new Map<string, Phaser.GameObjects.Image[]>();
  private readonly groups = new Map<string, ProjectileSnapshot[]>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Position one pooled sprite per projectile and hide the remainder. */
  sync(projectiles: readonly ProjectileSnapshot[]): void {
    for (const group of this.groups.values()) {
      group.length = 0;
    }
    for (const projectile of projectiles) {
      const key = projectileTexture(projectile.kind);
      let group = this.groups.get(key);
      if (!group) {
        group = [];
        this.groups.set(key, group);
      }
      group.push(projectile);
    }

    for (const [key, group] of this.groups) {
      const pool = this.poolFor(key);
      for (let index = 0; index < group.length; index += 1) {
        const projectile = group[index];
        if (!projectile) {
          continue;
        }
        this.ensureSprite(key, index)
          .setVisible(true)
          .setPosition(projectile.x, projectile.y)
          .setRotation(projectile.angle);
      }
      for (let index = group.length; index < pool.length; index += 1) {
        pool[index]?.setVisible(false);
      }
    }
  }

  /** Destroy every pooled projectile sprite. Used by a restart. */
  clear(): void {
    for (const pool of this.pools.values()) {
      for (const image of pool) {
        image.destroy();
      }
    }
    this.pools.clear();
    for (const group of this.groups.values()) {
      group.length = 0;
    }
    this.groups.clear();
  }

  private poolFor(key: string): Phaser.GameObjects.Image[] {
    let pool = this.pools.get(key);
    if (!pool) {
      pool = [];
      this.pools.set(key, pool);
    }
    return pool;
  }

  private ensureSprite(key: string, index: number): Phaser.GameObjects.Image {
    const pool = this.poolFor(key);
    const existing = pool[index];
    if (existing) {
      return existing;
    }
    const image = this.scene.add
      .image(0, 0, key)
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH_PROJECTILE)
      .setVisible(false);
    pool[index] = image;
    return image;
  }
}
