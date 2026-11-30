/**
 * Light snow over the board.
 *
 * A fixed set of drifting flakes, never more than the cap. Reduced motion hides them. They
 * sit above units but below projectiles and effects so combat stays readable.
 *
 * The drift can ease to a slower rate for the dawn settle, and a timed gust pushes the
 * flakes sideways on defeat. Both move only the flakes; the rules clock is untouched.
 */

import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE } from '../../game/config';
import { hexToInt } from './assets';

const DEPTH_SNOW = 1800;
const DEFAULT_COUNT = 22;
const SNOW_COLOUR = hexToInt(PALETTE.snow);
/** Peak extra horizontal wind during a gust, in pixels per second. */
const GUST_PEAK = 170;

interface Flake {
  arc: Phaser.GameObjects.Arc;
  velocityX: number;
  velocityY: number;
}

export class SnowLayer {
  private readonly flakes: Flake[] = [];
  private enabled = true;
  private driftScale = 1;
  private driftTarget = 1;
  private driftRate = 0;
  private gustAge = 0;
  private gustLife = 0;

  constructor(scene: Phaser.Scene, count = DEFAULT_COUNT) {
    for (let index = 0; index < count; index += 1) {
      const x = Math.random() * GAME_WIDTH;
      const y = Math.random() * GAME_HEIGHT;
      const radius = Math.random() < 0.3 ? 1.6 : 1;
      const alpha = 0.5 + Math.random() * 0.3;
      const arc = scene.add
        .circle(x, y, radius, SNOW_COLOUR, alpha)
        .setDepth(DEPTH_SNOW);
      this.flakes.push({
        arc,
        velocityX: (Math.random() - 0.5) * 10,
        velocityY: 14 + Math.random() * 18,
      });
    }
  }

  /** Show or hide the snow, for example under reduced motion. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    for (const flake of this.flakes) {
      flake.arc.setVisible(enabled);
    }
  }

  /** Ease the drift rate to a new multiplier. Used by the dawn settle. */
  easeDrift(target: number, seconds: number): void {
    this.driftTarget = Math.max(0, Math.min(1, target));
    const distance = Math.abs(this.driftTarget - this.driftScale);
    this.driftRate = distance / Math.max(0.01, seconds);
  }

  /** Push the snow sideways for a short real-time gust. */
  gust(seconds: number): void {
    this.gustLife = Math.max(0, seconds);
    this.gustAge = 0;
  }

  /** Drift every flake and wrap it back to the top. */
  update(dt: number): void {
    if (!this.enabled) {
      return;
    }

    if (this.driftScale !== this.driftTarget) {
      const step = this.driftRate * dt;
      if (Math.abs(this.driftTarget - this.driftScale) <= step) {
        this.driftScale = this.driftTarget;
      } else {
        this.driftScale += Math.sign(this.driftTarget - this.driftScale) * step;
      }
    }

    let wind = 0;
    if (this.gustAge < this.gustLife) {
      this.gustAge += dt;
      const progress = Math.min(1, this.gustAge / this.gustLife);
      wind = Math.sin(Math.PI * progress) * GUST_PEAK;
    }

    for (const flake of this.flakes) {
      let x = flake.arc.x + (flake.velocityX + wind) * dt;
      let y = flake.arc.y + flake.velocityY * this.driftScale * dt;
      if (y > GAME_HEIGHT + 4) {
        y = -4;
        x = Math.random() * GAME_WIDTH;
      }
      if (x < -4) {
        x = GAME_WIDTH + 4;
      } else if (x > GAME_WIDTH + 4) {
        x = -4;
      }
      flake.arc.setPosition(x, y);
    }
  }

  /** Restore the normal drift and return every flake to the sky. Used by a restart. */
  reset(): void {
    this.driftScale = 1;
    this.driftTarget = 1;
    this.driftRate = 0;
    this.gustAge = 0;
    this.gustLife = 0;
    for (const flake of this.flakes) {
      flake.arc.setPosition(Math.random() * GAME_WIDTH, Math.random() * GAME_HEIGHT);
    }
  }
}
