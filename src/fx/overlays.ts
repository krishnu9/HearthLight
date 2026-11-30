/**
 * Screen-space overlays: the wave banner, the ending wash and the mobile hint.
 *
 * All three are plain Phaser objects. None is interactive, so no overlay can swallow a tap
 * or a click. The banner and the hint use a zero scroll factor, so camera shake never moves
 * them. The ending wash is a single graphics fill with no animation beyond its alpha.
 */

import Phaser from 'phaser';
import { FONT_STACK, GAME_HEIGHT, GAME_WIDTH, PALETTE } from '../game/config';

const DEPTH_BANNER = 4000;
const DEPTH_ENDING = 2400;
const DEPTH_HINT = 5000;

const AMBER = Phaser.Display.Color.HexStringToColor(PALETTE.hearthAmber).color;
const COLD = Phaser.Display.Color.HexStringToColor('#3d4f78').color;

/** Banner position in camera space. Below the DOM story line, above the board centre. */
const BANNER_Y = 236;
const BOSS_BANNER_Y = 300;

/**
 * The wave banner. It slides in, holds, and fades. A story-beat wave skips the ordinary
 * banner; the boss banner always shows and is larger.
 */
export class WaveBanner {
  private readonly scene: Phaser.Scene;
  private readonly text: Phaser.GameObjects.Text;
  private active = false;
  private age = 0;
  private life = 0;
  private baseY = BANNER_Y;
  private reduced = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.text = scene.add
      .text(GAME_WIDTH / 2, BANNER_Y, '', {
        fontFamily: FONT_STACK,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffd166',
        backgroundColor: 'rgba(9, 13, 26, 0.9)',
        padding: { x: 22, y: 10 },
        stroke: '#0a0e1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH_BANNER)
      .setVisible(false);
  }

  /** Show `Wave N — Tag`. `boss` makes it larger and longer. */
  show(title: string, boss: boolean, reduced: boolean): void {
    this.reduced = reduced;
    this.active = true;
    this.age = 0;
    this.life = boss ? 2.1 : 1.25;
    this.baseY = boss ? BOSS_BANNER_Y : BANNER_Y;
    // On a phone the canvas is scaled down hard, so the logical font size is raised until
    // the banner reads at about the same physical size as on the desktop.
    const factor = this.canvasFactor();
    this.text
      .setText(title)
      .setFontSize((boss ? 36 : 30) * factor)
      .setColor(boss ? '#ffe6a3' : '#ffd166')
      .setPosition(GAME_WIDTH / 2, reduced ? this.baseY : this.baseY - 22)
      .setAlpha(reduced ? 1 : 0)
      .setScale(boss ? 1.08 : 1)
      .setVisible(true);
  }

  /** Advance the slide, hold and fade. */
  update(dt: number): void {
    if (!this.active) {
      return;
    }
    this.age += dt;
    if (this.age >= this.life) {
      this.active = false;
      this.text.setVisible(false);
      return;
    }
    if (this.reduced) {
      this.text.setAlpha(1);
      return;
    }
    const inTime = 0.2;
    const outTime = 0.2;
    if (this.age < inTime) {
      const t = this.age / inTime;
      const eased = 1 - (1 - t) * (1 - t);
      this.text.setAlpha(eased);
      this.text.y = this.baseY - 22 + 22 * eased;
      return;
    }
    this.text.setAlpha(1);
    this.text.y = this.baseY;
    if (this.age > this.life - outTime) {
      this.text.setAlpha(Math.max(0, (this.life - this.age) / outTime));
    }
  }

  /** Hide the banner. Used by a restart and by a scene shutdown. */
  clear(): void {
    this.active = false;
    this.age = 0;
    this.text.setVisible(false);
  }

  /** Logical-to-physical correction for the canvas scale, capped so the plate fits. */
  private canvasFactor(): number {
    if (typeof window === 'undefined') {
      return 1;
    }
    const display = this.scene.scale.displaySize.width;
    const logical = Math.max(1, this.scene.scale.width);
    if (display <= 0) {
      return 1;
    }
    return Math.min(2, Math.max(1, 1 / (display / logical)));
  }
}

/**
 * The ending wash: a warm dawn from the left, or a cold dusk.
 * The alpha moves to the target over the requested real seconds.
 */
export class EndingWash {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private target = 0;
  private rate = 0;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add
      .graphics()
      .setDepth(DEPTH_ENDING)
      .setVisible(false)
      .setAlpha(0);
  }

  /** Warm amber light from the left edge, fading in over two seconds. */
  dawn(): void {
    this.graphics.clear();
    this.graphics.fillGradientStyle(AMBER, AMBER, AMBER, AMBER, 0.56, 0.08, 0.56, 0.08);
    this.graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.target = 1;
    this.rate = 1 / 2;
    this.graphics.setVisible(true);
  }

  /** Cold, desaturated light, fading in over 1.5 seconds. */
  dusk(): void {
    this.graphics.clear();
    this.graphics.fillStyle(COLD, 0.34);
    this.graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.target = 1;
    this.rate = 1 / 1.5;
    this.graphics.setVisible(true);
  }

  /** Move the wash alpha toward its target. */
  update(dt: number): void {
    if (!this.graphics.visible) {
      return;
    }
    const current = this.graphics.alpha;
    if (current >= this.target) {
      return;
    }
    this.graphics.setAlpha(Math.min(this.target, current + this.rate * dt));
  }

  /** Hide the wash. Used by a restart. */
  clear(): void {
    this.target = 0;
    this.rate = 0;
    this.graphics.setVisible(false);
    this.graphics.setAlpha(0);
    this.graphics.clear();
  }
}

/**
 * A small canvas hint for narrow viewports. The font is sized against the canvas display
 * scale so it reads at the same physical size on a phone. It fades after six seconds and is
 * never interactive.
 */
export class MobileHint {
  private readonly text: Phaser.GameObjects.Text;
  private age = 0;
  private shown = false;
  private readonly onResize: () => void;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.text = scene.add
      .text(GAME_WIDTH / 2, 116, 'Rotate for a wider board', {
        fontFamily: FONT_STACK,
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#e8f0ff',
        backgroundColor: 'rgba(9, 13, 26, 0.78)',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH_HINT)
      .setVisible(false);

    this.onResize = () => this.apply();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onResize);
      if (window.innerWidth <= 700) {
        this.shown = true;
        this.apply();
      }
    }
  }

  /** Fade the hint out after six seconds. */
  update(dt: number): void {
    if (!this.shown) {
      return;
    }
    this.age += dt;
    if (this.age > 6) {
      this.shown = false;
      this.text.setVisible(false);
      return;
    }
    this.text.setAlpha(this.age > 5.2 ? Math.max(0, 1 - (this.age - 5.2) / 0.8) : 1);
  }

  /** Remove the resize listener and hide the hint. */
  destroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
    }
    this.text.setVisible(false);
  }

  private apply(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (window.innerWidth > 700) {
      this.shown = false;
      this.text.setVisible(false);
      return;
    }
    const display = this.scene.scale.displaySize.width;
    const logical = Math.max(1, this.scene.scale.width);
    const scale = display > 0 ? display / logical : 1;
    const fontSize = Math.min(64, Math.max(20, Math.round(16 / Math.max(0.1, scale))));
    this.text.setFontSize(fontSize).setPosition(GAME_WIDTH / 2, 116);
    if (this.age < 6) {
      this.shown = true;
      this.text.setVisible(true).setAlpha(1);
    }
  }
}
