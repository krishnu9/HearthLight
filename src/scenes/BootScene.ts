/// <reference types="vite/client" />
import Phaser from 'phaser';
import { FONT_STACK, GAME_HEIGHT, GAME_WIDTH, PALETTE } from '../game/config';
import { RUNTIME_TEXTURES } from './render/assets';

/** Loading progress window, centred on the logical canvas. */
const BAR_WIDTH = 420;
const BAR_HEIGHT = 10;

/**
 * Boot loads every runtime texture the world draws, shows a small progress bar, then starts
 * the menu. A load failure shows a readable error screen instead of a black canvas.
 */
export default class BootScene extends Phaser.Scene {
  private readonly failed: string[] = [];
  private progressBar: Phaser.GameObjects.Rectangle | null = null;
  private progressTrack: Phaser.GameObjects.Rectangle | null = null;
  private progressText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('boot');
  }

  preload(): void {
    this.failed.length = 0;
    const base = import.meta.env.BASE_URL;
    for (const key of RUNTIME_TEXTURES) {
      this.load.image(key, `${base}${key}.png`);
    }

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.failed.push(file.key);
    });
    this.load.on('progress', (value: number) => {
      if (this.progressBar) {
        this.progressBar.setScale(Math.max(0.001, value), 1);
      }
      if (this.progressText) {
        this.progressText.setText(`Loading Emberwick… ${Math.round(value * 100)}%`);
      }
    });

    this.drawProgress();
  }

  create(): void {
    this.load.off('progress');
    this.load.off('loaderror');

    if (this.failed.length > 0) {
      this.showLoadError();
      return;
    }

    this.progressTrack?.setVisible(false);
    this.progressBar?.setVisible(false);
    this.progressText?.setVisible(false);
    this.scene.start('menu');
  }

  private drawProgress(): void {
    const centreX = GAME_WIDTH / 2;
    const centreY = GAME_HEIGHT / 2;

    this.add
      .text(centreX, centreY - 56, 'HEARTHLIGHT', {
        fontFamily: FONT_STACK,
        fontSize: '34px',
        fontStyle: 'bold',
        color: PALETTE.snow,
      })
      .setOrigin(0.5);

    this.progressText = this.add
      .text(centreX, centreY - 18, 'Loading Emberwick…', {
        fontFamily: FONT_STACK,
        fontSize: '16px',
        color: PALETTE.snowShade,
      })
      .setOrigin(0.5);

    this.progressTrack = this.add
      .rectangle(centreX - BAR_WIDTH / 2, centreY + 12, BAR_WIDTH, BAR_HEIGHT, 0x2a3048, 1)
      .setOrigin(0, 0.5);

    this.progressBar = this.add
      .rectangle(centreX - BAR_WIDTH / 2, centreY + 12, BAR_WIDTH, BAR_HEIGHT, 0xffd166, 1)
      .setOrigin(0, 0.5)
      .setScale(0.001, 1);
  }

  private showLoadError(): void {
    this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0d1120, 1)
      .setOrigin(0, 0)
      .setDepth(10);

    this.add
      .text(GAME_WIDTH / 2, 180, 'Hearthlight could not load', {
        fontFamily: FONT_STACK,
        fontSize: '42px',
        fontStyle: 'bold',
        color: PALETTE.snow,
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.add
      .text(
        GAME_WIDTH / 2,
        250,
        'One or more textures did not load. Check that the assets folder is served, then reload the page.',
        {
          fontFamily: FONT_STACK,
          fontSize: '18px',
          color: PALETTE.snowShade,
          align: 'center',
          wordWrap: { width: 720 },
        },
      )
      .setOrigin(0.5, 0)
      .setDepth(11);

    const list = this.failed.join(', ');
    this.add
      .text(GAME_WIDTH / 2, 360, `Missing: ${list}`, {
        fontFamily: FONT_STACK,
        fontSize: '15px',
        color: PALETTE.bloodEmber,
        align: 'center',
        wordWrap: { width: 900 },
      })
      .setOrigin(0.5, 0)
      .setDepth(11);

    this.progressTrack?.setVisible(false);
    this.progressBar?.setVisible(false);
    this.progressText?.setVisible(false);
  }
}
