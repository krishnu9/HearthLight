/**
 * Live enemies.
 *
 * One sprite per enemy id, reused across frames. Shadows, ground rings and health bars are
 * shared graphics objects, cleared and redrawn from the snapshot. Health bars only appear
 * when the enemy is damaged. Flying enemies lift off the ground line and keep a shadow below.
 * A slow tints the sprite frost cyan.
 *
 * Readability: every enemy gets a contact shadow. Dark sprites (Barghest, Night Rider,
 * Barrow Knight, Goblin, the Horned Hunter) also get a light fill rim and a faint gold ground
 * ring so they never merge into the dark road.
 *
 * Feel: a spawn pop with a back ease, an 80 ms squash on a hit, and a 60 ms white hit flash.
 */

import Phaser from 'phaser';
import { PALETTE } from '../../game/config';
import type { EnemySnapshot } from '../../game/types';
import { enemyTexture, hexToInt } from './assets';

const DEPTH_SHADOW = 9;
const DEPTH_BARS = 2100;

const BOSS_ID = 'horned-hunter';
const FLY_LIFT = 6;
const SLOW_TINT = 0x8fe9ff;

const BAR_BACKING = hexToInt(PALETTE.ink);
const BAR_HIGH = hexToInt(PALETTE.mossGreen);
const BAR_MID = hexToInt(PALETTE.hearthAmber);
const BAR_LOW = hexToInt(PALETTE.bloodEmber);
const SHADOW = hexToInt(PALETTE.ink);
const GROUND_RING = hexToInt(PALETTE.lanternGold);
const RIM_COLOUR = hexToInt(PALETTE.snow);

/** Enemy types dark enough to need a light rim and a ground ring on the road. */
const DARK_TYPES: ReadonlySet<string> = new Set([
  'barghest',
  'night-rider',
  'barrow-knight',
  'goblin',
  BOSS_ID,
]);

const POP_TIME = 0.22;
const SQUASH_TIME = 0.08;
const FLASH_MS = 60;

interface EnemyView {
  image: Phaser.GameObjects.Image;
  rim: Phaser.GameObjects.Image | null;
  baseScale: number;
  spawnAge: number;
  squashAge: number;
  flashUntil: number;
  slowed: boolean;
}

export interface EnemyRendererOptions {
  /** True when motion should be reduced. */
  reduced?: () => boolean;
}

/** Ease-out back: overshoots past 1, then settles. */
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class EnemyRenderer {
  private readonly scene: Phaser.Scene;
  private readonly reduced: () => boolean;
  private readonly views = new Map<string, EnemyView>();
  private readonly seen = new Set<string>();
  private readonly shadows: Phaser.GameObjects.Graphics;
  private readonly bars: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, options: EnemyRendererOptions = {}) {
    this.scene = scene;
    this.reduced = options.reduced ?? (() => false);
    this.shadows = scene.add.graphics().setDepth(DEPTH_SHADOW);
    this.bars = scene.add.graphics().setDepth(DEPTH_BARS);
  }

  /** Add, update and remove enemy sprites; redraw shadows and damaged health bars. */
  sync(enemies: readonly EnemySnapshot[]): void {
    const seen = this.seen;
    seen.clear();
    for (const enemy of enemies) {
      seen.add(enemy.id);
      const boss = enemy.typeId === BOSS_ID;
      const dark = DARK_TYPES.has(enemy.typeId);
      const displayY = enemy.y - (enemy.flying ? FLY_LIFT : 0);
      const texture = enemyTexture(enemy.typeId);
      const baseScale = boss ? 1.35 : 1;
      let view = this.views.get(enemy.id);
      if (!view) {
        const image = this.scene.add.image(enemy.x, displayY, texture).setOrigin(0.5, 0.5);
        let rim: Phaser.GameObjects.Image | null = null;
        if (dark) {
          rim = this.scene.add
            .image(enemy.x, displayY, texture)
            .setOrigin(0.5, 0.5)
            .setTint(RIM_COLOUR)
            .setTintMode(Phaser.TintModes.FILL)
            .setAlpha(0.32)
            .setScale(baseScale * 1.14);
        }
        view = {
          image,
          rim,
          baseScale,
          spawnAge: 0,
          squashAge: SQUASH_TIME,
          flashUntil: Number.NEGATIVE_INFINITY,
          slowed: enemy.slowed,
        };
        this.views.set(enemy.id, view);
      } else {
        view.slowed = enemy.slowed;
        view.image.setTexture(texture).setPosition(enemy.x, displayY);
        view.rim?.setTexture(texture).setPosition(enemy.x, displayY);
      }

      view.baseScale = baseScale;
      const depth = Math.round(enemy.y) + 1;
      view.image.setDepth(depth);
      view.rim?.setDepth(depth - 0.5);
      this.applyScale(view);
      this.applyTint(view);
    }

    for (const [id, view] of this.views) {
      if (seen.has(id)) {
        continue;
      }
      view.image.destroy();
      view.rim?.destroy();
      this.views.delete(id);
    }

    this.drawGround(enemies);
    this.drawBars(enemies);
  }

  /**
   * Advance the spawn pop, the hit squash and the flash timer, then reapply the sprite
   * transform and tint.
   */
  update(dt: number, nowMs: number): void {
    for (const view of this.views.values()) {
      if (view.spawnAge < POP_TIME) {
        view.spawnAge = Math.min(POP_TIME, view.spawnAge + dt);
      }
      view.squashAge = Math.min(SQUASH_TIME + 1, view.squashAge + dt);
      this.applyScale(view);
      this.applyTint(view, nowMs);
    }
  }

  /** White hit flash for 60 ms. */
  flash(enemyId: string): void {
    const view = this.views.get(enemyId);
    if (!view) {
      return;
    }
    view.flashUntil = performance.now() + FLASH_MS;
  }

  /** 80 ms squash on the hit axis. */
  squash(enemyId: string): void {
    if (this.reduced()) {
      return;
    }
    const view = this.views.get(enemyId);
    if (view) {
      view.squashAge = 0;
    }
  }

  /** Remove every enemy sprite. Used by a restart. */
  clear(): void {
    for (const view of this.views.values()) {
      view.image.destroy();
      view.rim?.destroy();
    }
    this.views.clear();
    this.shadows.clear();
    this.bars.clear();
  }

  private applyScale(view: EnemyView): void {
    let scaleX = view.baseScale;
    let scaleY = view.baseScale;
    const motion = !this.reduced();

    if (motion && view.spawnAge < POP_TIME) {
      const t = view.spawnAge / POP_TIME;
      const pop = 0.7 + 0.3 * easeOutBack(t);
      scaleX *= pop;
      scaleY *= pop;
    }
    if (motion && view.squashAge < SQUASH_TIME) {
      const k = 1 - view.squashAge / SQUASH_TIME;
      scaleX *= 1 + 0.15 * k;
      scaleY *= 1 - 0.15 * k;
    }

    view.image.setScale(scaleX, scaleY);
    if (view.rim) {
      view.rim.setScale(scaleX * 1.14, scaleY * 1.14);
    }
  }

  private applyTint(view: EnemyView, nowMs = performance.now()): void {
    if (nowMs < view.flashUntil) {
      view.image.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      return;
    }
    if (view.slowed) {
      view.image.setTint(SLOW_TINT).setTintMode(Phaser.TintModes.MULTIPLY);
      return;
    }
    view.image.clearTint();
    view.image.setTintMode(Phaser.TintModes.MULTIPLY);
  }

  private drawGround(enemies: readonly EnemySnapshot[]): void {
    this.shadows.clear();
    for (const enemy of enemies) {
      const boss = enemy.typeId === BOSS_ID;
      const dark = DARK_TYPES.has(enemy.typeId);
      const groundY = enemy.y + (enemy.flying ? 3 : 0);
      const rx = boss ? 19 : enemy.flying ? 12 : 13;
      const ry = boss ? 6 : 4.5;
      this.shadows.fillStyle(SHADOW, enemy.flying ? 0.3 : 0.24);
      this.shadows.fillEllipse(enemy.x, groundY, rx * 2, ry * 2);
      if (dark && !enemy.flying) {
        this.shadows.lineStyle(1.4, GROUND_RING, 0.4);
        this.shadows.strokeEllipse(enemy.x, groundY, (rx + 3) * 2, (ry + 2) * 2);
      }
    }
  }

  private drawBars(enemies: readonly EnemySnapshot[]): void {
    this.bars.clear();
    for (const enemy of enemies) {
      if (enemy.hp >= enemy.maxHp - 1e-6 || enemy.maxHp <= 0) {
        continue;
      }
      const boss = enemy.typeId === BOSS_ID;
      const width = boss ? 40 : 26;
      const height = 3;
      const top = enemy.y - (enemy.flying ? FLY_LIFT : 0) - (boss ? 32 : 22);
      const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
      const colour = ratio > 0.5 ? BAR_HIGH : ratio > 0.25 ? BAR_MID : BAR_LOW;
      const left = enemy.x - width / 2;
      this.bars.fillStyle(BAR_BACKING, 0.85);
      this.bars.fillRect(left - 1, top - 1, width + 2, height + 2);
      this.bars.fillStyle(colour, 1);
      this.bars.fillRect(left, top, width * ratio, height);
    }
  }
}
