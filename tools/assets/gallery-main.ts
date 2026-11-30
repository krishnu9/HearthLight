/**
 * Dev-only gallery boot. Vite serves this page at `/tools/assets/gallery.html`.
 * It starts the inspection scene only; the game's scene list is untouched.
 */

import Phaser from 'phaser';
import GalleryScene from '../../src/scenes/GalleryScene';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE } from '../../src/game/config';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: PALETTE.nightIndigo,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [GalleryScene],
});

window.game = game;

export default game;
