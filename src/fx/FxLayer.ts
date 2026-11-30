/**
 * Hearthlight's game-feel layer.
 *
 * One object owns every piece of juice: trauma shake, hit-stop, pooled flashes, sparks,
 * rings, floating labels, projectile trails, building dust, the wave banner, the ending
 * wash and the mobile hint. Scenes only call the recipes and never touch a pool.
 *
 * The simulation is untouched. Shake moves the camera, hit-stop skips `stepRun` for a short
 * real-time window, and every particle is pooled. Reduced motion keeps static flashes and
 * labels, and removes shake, hit-stop, trails, squash and the banner slide.
 */

import Phaser from 'phaser';
import { PALETTE } from '../game/config';
import type { ProjectileSnapshot } from '../game/types';
import { hexToInt } from '../scenes/render/assets';
import { SpritePool } from '../scenes/render/fx';
import { CollapseFx } from './collapse';
import { EndingWash, MobileHint, WaveBanner } from './overlays';
import { RingFx } from './rings';
import { SparkFx } from './sparks';
import { FloatingTextPool, type FloatTone } from './text';
import { TrailFx } from './trails';

const AMBER = hexToInt(PALETTE.hearthAmber);
const GOLD = hexToInt(PALETTE.lanternGold);
const FROST = hexToInt(PALETTE.frostCyan);
const SNOW = hexToInt(PALETTE.snow);
const IRON = hexToInt(PALETTE.ironGrey);
const EMBER = hexToInt(PALETTE.bloodEmber);

/** Trauma lost per real second. */
const TRAUMA_DECAY = 1.8;
/** Peak horizontal and vertical shake in pixels at trauma 1. */
const SHAKE_X = 9;
const SHAKE_Y = 6;

export interface FxLayerOptions {
  /** True when motion should be reduced. Read on every effect. */
  reduced?: () => boolean;
}

export class FxLayer {
  private readonly reduced: () => boolean;
  private readonly flash: SpritePool;
  private readonly texts: FloatingTextPool;
  private readonly sparks: SparkFx;
  private readonly rings: RingFx;
  private readonly trails: TrailFx;
  private readonly collapse: CollapseFx;
  private readonly banner: WaveBanner;
  private readonly ending: EndingWash;
  private readonly hint: MobileHint;

  private trauma = 0;
  private hitStopUntil = 0;
  private shakeX = 0;
  private shakeY = 0;

  constructor(scene: Phaser.Scene, options: FxLayerOptions = {}) {
    this.reduced = options.reduced ?? (() => false);
    this.flash = new SpritePool(scene, { perKey: 12, reduced: this.reduced, depth: 3000 });
    this.flash.prewarm(['fx.hit', 'fx.explosion', 'fx.slow', 'fx.leak']);
    this.texts = new FloatingTextPool(scene, this.reduced);
    this.sparks = new SparkFx(scene, 3002);
    this.rings = new RingFx(scene, 2999);
    this.trails = new TrailFx(scene, this.reduced);
    this.collapse = new CollapseFx(scene);
    this.banner = new WaveBanner(scene);
    this.ending = new EndingWash(scene);
    this.hint = new MobileHint(scene);
  }

  // -----------------------------------------------------------------------------------------
  // Camera shake and hit-stop
  // -----------------------------------------------------------------------------------------

  /** Add trauma, clamped to 1. Shake is `trauma^2`. */
  addTrauma(amount: number): void {
    if (this.reduced()) {
      return;
    }
    this.trauma = Math.min(1, this.trauma + amount);
  }

  /**
   * Freeze the rules step for a short real-time window. Overlapping calls keep the later
   * deadline. No-op under reduced motion.
   */
  hitStop(milliseconds: number): void {
    if (this.reduced()) {
      return;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    this.hitStopUntil = Math.max(this.hitStopUntil, now + milliseconds);
  }

  /** True while the rules step must be skipped. */
  isFrozen(now: number): boolean {
    return now < this.hitStopUntil;
  }

  /**
   * Apply the shake to the camera. Decays with real time. `suppress` is used while the
   * player places a tower, so a click never lands on a shifted board.
   */
  applyShake(
    camera: Phaser.Cameras.Scene2D.Camera,
    dt: number,
    now: number,
    suppress: boolean,
  ): void {
    this.trauma = Math.max(0, this.trauma - TRAUMA_DECAY * dt);
    if (this.reduced() || suppress || this.trauma <= 0.001) {
      if (this.shakeX !== 0 || this.shakeY !== 0) {
        this.shakeX = 0;
        this.shakeY = 0;
        camera.setScroll(0, 0);
      }
      return;
    }
    const shake = this.trauma * this.trauma;
    const seconds = now / 1000;
    const x =
      (Math.sin(seconds * 17.1) * 0.72 + Math.sin(seconds * 29.7 + 1.3) * 0.28) *
      SHAKE_X *
      shake;
    const y =
      (Math.sin(seconds * 21.3 + 0.7) * 0.75 + Math.sin(seconds * 33.1 + 2.1) * 0.25) *
      SHAKE_Y *
      shake;
    this.shakeX = x;
    this.shakeY = y;
    camera.setScroll(x, y);
  }

  /** Drop all motion at once, for example when the player turns reduced motion on. */
  resetMotion(camera: Phaser.Cameras.Scene2D.Camera): void {
    this.trauma = 0;
    this.hitStopUntil = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    camera.setScroll(0, 0);
  }

  // -----------------------------------------------------------------------------------------
  // Effect recipes
  // -----------------------------------------------------------------------------------------

  /** A muzzle flash and a little grit in the shot direction. */
  shot(x: number, y: number, angle: number): void {
    const muzzleX = x + Math.cos(angle) * 9;
    const muzzleY = y - 13 + Math.sin(angle) * 9;
    this.flash.spawn('fx.hit', muzzleX, muzzleY, { scale: 0.3, life: 0.1 });
    this.sparks.burst(muzzleX, muzzleY, {
      count: this.reduced() ? 0 : 3,
      colour: GOLD,
      speed: 90,
      life: 0.16,
      angle,
      spread: 0.9,
      size: 1.4,
    });
  }

  /** An impact. `kind` is the rules projectile kind. */
  impact(x: number, y: number, kind: string): void {
    if (kind === 'cider') {
      this.flash.spawn('fx.explosion', x, y, { scale: 1.1, life: 0.34 });
      if (!this.reduced()) {
        this.rings.spawn(x, y, 6, 46, AMBER, 0.38, 3, 0.75);
      }
      this.sparks.burst(x, y, {
        count: this.reduced() ? 0 : 10,
        colour: AMBER,
        speed: 130,
        life: 0.42,
        gravity: 90,
        size: 2,
      });
      this.addTrauma(0.12);
      return;
    }

    const cold = kind === 'frost' || kind === 'bell';
    this.flash.spawn('fx.hit', x, y, { scale: 0.6, life: 0.24 });
    this.sparks.burst(x, y, {
      count: this.reduced() ? 0 : 4,
      colour: cold ? FROST : GOLD,
      speed: cold ? 80 : 100,
      life: 0.28,
      gravity: 50,
      size: 1.5,
    });
  }

  /** A frost ring on the ground. */
  slow(x: number, y: number): void {
    this.flash.spawn('fx.slow', x, y, { scale: 0.85, life: 0.45 });
    if (!this.reduced()) {
      this.rings.spawn(x, y, 4, 26, FROST, 0.5, 2, 0.7);
    }
  }

  /** A kill: a spark burst, a short flash and the bounty label. */
  kill(x: number, y: number, typeId: string, bounty: number): void {
    const boss = typeId === 'horned-hunter';
    this.flash.spawn('fx.hit', x, y, { scale: boss ? 0.85 : 0.4, life: boss ? 0.4 : 0.22 });
    this.sparks.burst(x, y, {
      count: this.reduced() ? 0 : boss ? 20 : 8,
      colour: boss ? GOLD : AMBER,
      speed: boss ? 170 : 115,
      life: boss ? 0.6 : 0.44,
      gravity: 120,
      size: boss ? 2.6 : 1.8,
      lift: 30,
    });
    if (boss) {
      if (!this.reduced()) {
        this.rings.spawn(x, y, 10, 74, GOLD, 0.6, 3.5, 0.85);
      }
      this.addTrauma(0.6);
    } else if (bounty >= 10) {
      this.addTrauma(0.05);
    }
    if (bounty > 0) {
      this.float(`+${bounty}`, x, y - 18, 'gold');
    }
  }

  /** A leak at the gate: smoke, a loss label and a heavy thump of trauma. */
  leak(x: number, y: number, windowsCost: number): void {
    this.flash.spawn('fx.leak', x, y, {
      scale: 1,
      life: 0.9,
      rise: this.reduced() ? 0 : 22,
    });
    this.sparks.burst(x, y, {
      count: this.reduced() ? 0 : 5,
      colour: EMBER,
      speed: 60,
      life: 0.5,
      gravity: -20,
      lift: 24,
      size: 1.6,
    });
    this.float(`-${windowsCost}`, x, y - 14, 'loss');
    this.addTrauma(0.35);
  }

  /** A window pane going dark: only the small smoke wisp. */
  windowLost(x: number, y: number): void {
    this.flash.spawn('fx.leak', x, y, {
      scale: 0.5,
      life: this.reduced() ? 0.14 : 1.1,
      rise: this.reduced() ? 0 : 16,
    });
  }

  /** A build: dust and a short gold ring. */
  build(x: number, y: number): void {
    this.sparks.burst(x, y, {
      count: this.reduced() ? 0 : 6,
      colour: SNOW,
      speed: 55,
      life: 0.5,
      gravity: 55,
      size: 1.8,
    });
    this.sparks.burst(x, y, {
      count: this.reduced() ? 0 : 4,
      colour: IRON,
      speed: 35,
      life: 0.6,
      gravity: 30,
      size: 1.4,
    });
    if (!this.reduced()) {
      this.rings.spawn(x, y, 4, 24, GOLD, 0.42, 2.4, 0.55);
    }
  }

  /** An upgrade: a bright gold ring and a flash. */
  upgrade(x: number, y: number): void {
    this.flash.spawn('fx.hit', x, y - 12, { scale: 0.7, life: 0.3 });
    if (!this.reduced()) {
      this.rings.spawn(x, y - 8, 6, 38, GOLD, 0.55, 3, 0.8);
    }
    this.sparks.burst(x, y - 8, {
      count: this.reduced() ? 0 : 10,
      colour: GOLD,
      speed: 120,
      life: 0.5,
      gravity: 60,
      size: 1.8,
      lift: 30,
    });
  }

  /** A sale: the tower sinks and a few coins rise. */
  sell(x: number, y: number, texture: string): void {
    if (!this.reduced()) {
      this.collapse.spawn(x, y, texture);
    }
    this.sparks.burst(x, y - 10, {
      count: this.reduced() ? 0 : 6,
      colour: GOLD,
      speed: 80,
      life: 0.55,
      gravity: 70,
      size: 1.8,
      lift: 45,
    });
    this.sparks.burst(x, y, {
      count: this.reduced() ? 0 : 4,
      colour: SNOW,
      speed: 40,
      life: 0.45,
      gravity: 40,
      size: 1.5,
    });
  }

  /** A floating label at a world point. */
  float(label: string, x: number, y: number, tone: FloatTone = 'gold'): void {
    this.texts.spawn(label, x, y, tone);
  }

  /** The wave banner. A story-beat wave skips the ordinary banner. */
  waveBanner(waveIndex: number, tag: string | undefined, boss: boolean, storyBeat: boolean): void {
    if (storyBeat && !boss) {
      return;
    }
    const title = tag ? `Wave ${waveIndex} — ${tag}` : `Wave ${waveIndex}`;
    this.banner.show(title, boss, this.reduced());
  }

  /** Warm dawn from the left. Call once on victory. */
  dawn(): void {
    this.ending.dawn();
  }

  /** Cold dusk. Call once on defeat. */
  dusk(): void {
    this.ending.dusk();
  }

  // -----------------------------------------------------------------------------------------
  // Frame and lifecycle
  // -----------------------------------------------------------------------------------------

  /** Advance every pooled system. */
  update(dt: number, projectiles: readonly ProjectileSnapshot[]): void {
    this.flash.update(dt);
    this.texts.update(dt);
    this.sparks.update(dt);
    this.rings.update(dt);
    this.trails.update(dt, projectiles);
    this.collapse.update(dt);
    this.banner.update(dt);
    this.ending.update(dt);
    this.hint.update(dt);
  }

  /** Clear every effect. Used by a restart. */
  clear(): void {
    this.flash.clear();
    this.texts.clear();
    this.sparks.clear();
    this.rings.clear();
    this.trails.clear();
    this.collapse.clear();
    this.banner.clear();
    this.ending.clear();
    this.trauma = 0;
    this.hitStopUntil = 0;
  }

  /** Remove the DOM listener and clear the layer. Used by a scene shutdown. */
  destroy(): void {
    this.clear();
    this.hint.destroy();
  }
}
