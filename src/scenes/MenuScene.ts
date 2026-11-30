import Phaser from 'phaser';
import {
  FONT_STACK,
  GAME_HEIGHT,
  GAME_WIDTH,
  PALETTE,
} from '../game/config';
import { SUBTITLE, TITLE, VILLAGE } from '../game/fiction';
import { loadSave } from '../game/rules';
import { getAudio } from './render/audio';
import { hexToInt } from './render/assets';

/** Menu screen: backdrop, title, premise, Start, best run, controls and audio state. */
export default class MenuScene extends Phaser.Scene {
  private started = false;

  constructor() {
    super('menu');
  }

  create(): void {
    this.started = false;
    // A run that ended and returned here must not leave a stale debug handle.
    if (window.__td) {
      delete window.__td;
    }

    const centreX = GAME_WIDTH / 2;
    const save = loadSave();
    // The engine exists from `main.ts`; its context is created only on the first gesture.
    const audio = getAudio(this.game);
    const audioMuted = audio.isMuted();
    const audioUnlocked = audio.isUnlocked();
    const audioText = audioMuted
      ? 'Audio: muted'
      : audioUnlocked
        ? 'Audio: on'
        : 'Audio: starts on your first click';
    const audioColour = audioMuted
      ? PALETTE.ironGrey
      : audioUnlocked
        ? PALETTE.frostCyan
        : PALETTE.snowShade;

    this.add.image(0, 0, 'backdrop.snow').setOrigin(0, 0);
    this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, hexToInt(PALETTE.nightIndigo), 0.32)
      .setOrigin(0, 0);

    // A small hearth glow behind the title.
    this.add.circle(centreX, 196, 128, 0xf2a33c, 0.1);
    this.add.circle(centreX, 196, 74, 0xffd166, 0.18);
    this.add.circle(centreX, 196, 34, 0xffd166, 0.28);

    this.add
      .text(centreX, 184, TITLE.toUpperCase(), {
        fontFamily: FONT_STACK,
        fontSize: '78px',
        fontStyle: 'bold',
        color: PALETTE.snow,
      })
      .setOrigin(0.5);

    this.add
      .text(centreX, 266, SUBTITLE, {
        fontFamily: FONT_STACK,
        fontSize: '24px',
        color: PALETTE.hearthAmber,
      })
      .setOrigin(0.5);

    this.add
      .text(
        centreX,
        330,
        'Every midwinter night the Wild Hunt rides through Emberwick. ' +
          'Light the square, hold the gate, and keep every window burning until dawn.',
        {
          fontFamily: FONT_STACK,
          fontSize: '18px',
          color: PALETTE.snowShade,
          align: 'center',
          wordWrap: { width: 700 },
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5, 0);

    this.add
      .text(centreX, 424, this.bestLine(save.best.wave, save.best.windows), {
        fontFamily: FONT_STACK,
        fontSize: '16px',
        color: PALETTE.lanternGold,
      })
      .setOrigin(0.5);

    this.addStartButton(centreX);

    this.add
      .text(centreX, 596, '1–4 choose a tower · click a cell to build · Space starts the wave · F changes speed', {
        fontFamily: FONT_STACK,
        fontSize: '15px',
        color: PALETTE.snowShade,
      })
      .setOrigin(0.5);

    this.add
      .text(centreX, 632, 'The gate opens with the first wave. Twenty windows stand between the village and the dark.', {
        fontFamily: FONT_STACK,
        fontSize: '14px',
        color: PALETTE.ironGrey,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH - 28, GAME_HEIGHT - 34, audioText, {
        fontFamily: FONT_STACK,
        fontSize: '15px',
        color: audioColour,
      })
      .setOrigin(1, 0.5);

    this.add
      .text(28, GAME_HEIGHT - 34, `${VILLAGE} · twenty windows · one night`, {
        fontFamily: FONT_STACK,
        fontSize: '15px',
        color: PALETTE.ironGrey,
      })
      .setOrigin(0, 0.5);

    this.input.keyboard?.once('keydown-ENTER', () => this.begin());
    this.input.keyboard?.once('keydown-SPACE', () => this.begin());
  }

  private addStartButton(centreX: number): void {
    const button = this.add
      .rectangle(centreX, 500, 320, 68, 0xf2a33c, 0.16)
      .setStrokeStyle(2, 0xffd166, 0.9)
      .setInteractive({ useHandCursor: true });

    const label = this.add
      .text(centreX, 500, 'Start the night', {
        fontFamily: FONT_STACK,
        fontSize: '28px',
        fontStyle: 'bold',
        color: PALETTE.snow,
      })
      .setOrigin(0.5);

    button.on('pointerover', () => {
      button.setFillStyle(0xf2a33c, 0.32);
      label.setColor(PALETTE.lanternGold);
    });
    button.on('pointerout', () => {
      button.setFillStyle(0xf2a33c, 0.16);
      label.setColor(PALETTE.snow);
    });
    button.on('pointerup', () => this.begin());

    this.add
      .text(centreX, 552, 'or press Enter', {
        fontFamily: FONT_STACK,
        fontSize: '14px',
        color: PALETTE.ironGrey,
      })
      .setOrigin(0.5);
  }

  private bestLine(wave: number, windows: number): string {
    if (wave <= 0) {
      return 'No run recorded yet. Light the windows.';
    }
    return `Best run: wave ${wave}, ${windows} ${windows === 1 ? 'window' : 'windows'} still lit.`;
  }

  private begin(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    const audio = getAudio(this.game);
    audio.unlock();
    // The resume happens on the next microtask; a short delay gives the click a voice.
    window.setTimeout(() => audio.play('uiClick'), 60);
    this.scene.start('play');
  }
}
