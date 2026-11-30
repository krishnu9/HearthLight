/**
 * Short projectile trails.
 *
 * A pool of twenty-four ghost sprites samples live projectile positions on a fixed real-time
 * cadence. Each ghost fades in 160 ms. Nothing is allocated per frame, and reduced motion
 * turns the trail off.
 */

import Phaser from 'phaser';
import type { ProjectileSnapshot } from '../game/types';
import { projectileTexture } from '../scenes/render/assets';

const CAP = 24;
const DEPTH_TRAIL = 1999;
/** Seconds between trail samples. */
const STEP = 0.045;
/** Projectiles sampled per step, so a full lane cannot saturate the pool at once. */
const SAMPLE = 6;
const LIFE = 0.16;

interface Ghost {
  image: Phaser.GameObjects.Image;
  texture: string;
  age: number;
  life: number;
  active: boolean;
}

export class TrailFx {
  private readonly ghosts: Ghost[] = [];
  private readonly reduced: () => boolean;
  private cursor = 0;
  private timer = 0;

  constructor(scene: Phaser.Scene, reduced: () => boolean) {
    this.reduced = reduced;
    for (let index = 0; index < CAP; index += 1) {
      const image = scene.add
        .image(0, 0, 'proj.lantern')
        .setOrigin(0.5, 0.5)
        .setDepth(DEPTH_TRAIL)
        .setVisible(false);
      this.ghosts.push({ image, texture: 'proj.lantern', age: 1, life: 0, active: false });
    }
  }

  /** Sample the live projectiles and fade the existing ghosts. */
  update(dt: number, projectiles: readonly ProjectileSnapshot[]): void {
    if (this.reduced()) {
      for (const ghost of this.ghosts) {
        if (ghost.active) {
          ghost.active = false;
          ghost.image.setVisible(false);
        }
      }
      return;
    }

    this.timer += dt;
    let guard = 0;
    while (this.timer >= STEP && guard < 4) {
      this.timer -= STEP;
      guard += 1;
      const sample = Math.min(SAMPLE, projectiles.length);
      for (let index = 0; index < sample; index += 1) {
        const projectile = projectiles[index];
        if (!projectile) {
          continue;
        }
        this.emit(projectile);
      }
    }
    if (this.timer > STEP) {
      this.timer = 0;
    }

    for (const ghost of this.ghosts) {
      if (!ghost.active) {
        continue;
      }
      ghost.age += dt;
      const t = Math.min(1, ghost.age / ghost.life);
      if (t >= 1) {
        ghost.active = false;
        ghost.image.setVisible(false);
        continue;
      }
      ghost.image.setAlpha(0.38 * (1 - t));
      ghost.image.setScale(0.82 - 0.34 * t);
    }
  }

  /** Hide every ghost. Used by a restart. */
  clear(): void {
    for (const ghost of this.ghosts) {
      ghost.active = false;
      ghost.image.setVisible(false);
    }
    this.timer = 0;
  }

  private emit(projectile: ProjectileSnapshot): void {
    const ghost = this.ghosts[this.cursor % CAP];
    this.cursor += 1;
    if (!ghost) {
      return;
    }
    const key = projectileTexture(projectile.kind);
    if (ghost.texture !== key) {
      ghost.image.setTexture(key);
      ghost.texture = key;
    }
    ghost.image
      .setPosition(projectile.x, projectile.y)
      .setRotation(projectile.angle)
      .setScale(0.82)
      .setAlpha(0.38)
      .setVisible(true);
    ghost.age = 0;
    ghost.life = LIFE;
    ghost.active = true;
  }
}
