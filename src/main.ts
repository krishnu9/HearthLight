import Phaser from 'phaser';
import { createAudio } from './audio';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE } from './game/config';
import { loadSave } from './game/rules/save';
import BootScene from './scenes/BootScene';
import MenuScene from './scenes/MenuScene';
import PlayScene from './scenes/PlayScene';
import { AUDIO_REGISTRY_KEY } from './scenes/render/audio';
import { applyDocumentSettings } from './scenes/render/theme';

// Boot-time preferences: the canvas reads these root classes, the overlay mirrors them.
const save = loadSave();
applyDocumentSettings(save.settings);

// One audio engine for the whole game. It builds no AudioContext until the first gesture.
const audio = createAudio();
audio.update(save.settings);

/**
 * One Phaser game owns the renderer, the loop, the cache and the scene manager.
 * No physics is configured: the rules module moves enemies along fixed lanes.
 */
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: PALETTE.nightIndigo,
  // Phaser must not create its own AudioContext at boot. The game owns exactly one context,
  // and it is created only after the first pointer or key gesture (see `createAudio`).
  audio: { noAudio: true },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, PlayScene],
});

game.registry.set(AUDIO_REGISTRY_KEY, audio);

// Unlock audio once, at the document level, on the first pointer or key gesture.
let unlocked = false;
const unlock = (): void => {
  if (unlocked) {
    return;
  }
  unlocked = true;
  audio.unlock();
};
window.addEventListener('pointerdown', unlock, { once: true });
window.addEventListener('keydown', unlock, { once: true });

window.game = game;

// The canvas is created by Phaser, so the label is attached here rather than in index.html.
// The overlay owns the accessible controls; the canvas itself is the game surface.
game.canvas.setAttribute('role', 'img');
game.canvas.setAttribute(
  'aria-label',
  'Hearthlight game board. Build towers with the panel or keys 1 to 4, then start the wave.',
);

export default game;
