/**
 * Floating reward and loss labels.
 *
 * A fixed pool of twenty text objects. Every spawn rewrites one pooled label, so the object
 * count never grows. Labels rise a short distance and fade in 800 ms. Reduced motion keeps
 * the label but removes the rise. Positions jitter on a fixed pattern so a burst of kills
 * does not stack every number on one point.
 */

import Phaser from 'phaser';
import { FONT_STACK } from '../game/config';

/** Label mood: warm gold for gain, ember for loss, snow for neutral. */
export type FloatTone = 'gold' | 'loss' | 'plain';

const CAP = 20;
const LIFE = 0.8;
const RISE = 30;

const COLOURS: Readonly<Record<FloatTone, string>> = {
  gold: '#ffd166',
  loss: '#ff9aa4',
  plain: '#e8f0ff',
};

/** Horizontal jitter cycle in pixels. */
const JITTER = [0, -7, 6, -3, 9, 3, -9, 7];

interface Label {
  text: Phaser.GameObjects.Text;
  age: number;
  life: number;
  rise: number;
}

export class FloatingTextPool {
  private readonly labels: Label[] = [];
  private readonly reduced: () => boolean;
  private cursor = 0;

  constructor(scene: Phaser.Scene, reduced: () => boolean) {
    this.reduced = reduced;
    for (let index = 0; index < CAP; index += 1) {
      const text = scene.add
        .text(0, 0, '', {
          fontFamily: FONT_STACK,
          fontSize: '15px',
          fontStyle: 'bold',
          color: COLOURS.gold,
          stroke: '#070a12',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(3001)
        .setVisible(false);
      this.labels.push({ text, age: 1, life: 0, rise: 0 });
    }
  }

  /** Rewrite one pooled label at a world point. The oldest label is reused when full. */
  spawn(label: string, x: number, y: number, tone: FloatTone = 'gold'): void {
    const slot = this.cursor % CAP;
    this.cursor += 1;
    const entry = this.labels[slot];
    if (!entry) {
      return;
    }
    const jitter = JITTER[this.cursor % JITTER.length] ?? 0;
    entry.text
      .setText(label)
      .setColor(COLOURS[tone])
      .setPosition(x + jitter, y)
      .setScale(0.9)
      .setAlpha(1)
      .setVisible(true);
    entry.age = 0;
    entry.life = LIFE;
    entry.rise = this.reduced() ? 0 : RISE;
  }

  /** Advance every label. */
  update(dt: number): void {
    for (const entry of this.labels) {
      if (entry.age >= entry.life) {
        continue;
      }
      entry.age += dt;
      const t = Math.min(1, entry.age / entry.life);
      if (entry.rise > 0) {
        entry.text.y -= entry.rise * dt;
      }
      // Hold full opacity for the first third, then fade.
      entry.text.setAlpha(t < 0.33 ? 1 : Math.max(0, 1 - (t - 0.33) / 0.67));
      entry.text.setScale(0.9 + 0.1 * Math.min(1, t * 5));
      if (t >= 1) {
        entry.text.setVisible(false);
      }
    }
  }

  /** Hide every label. Used by a restart. */
  clear(): void {
    for (const entry of this.labels) {
      entry.age = entry.life;
      entry.text.setVisible(false);
    }
  }
}
