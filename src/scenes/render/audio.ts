/**
 * One audio engine per `Phaser.Game`.
 *
 * The engine is created once (in `src/main.ts`) and stored on the game registry. Each scene
 * reads the same instance so music never restarts and the mixer never doubles.
 */

import type Phaser from 'phaser';
import { createAudio } from '../../audio';
import type { AudioControls } from '../../audio';

/** Registry key for the shared audio engine. */
export const AUDIO_REGISTRY_KEY = 'hearthlight.audio';

/**
 * Return the shared audio engine. The first caller creates it; later callers reuse it.
 * Kept as a guard for tests or a host that forgot to seed the registry.
 */
export function getAudio(game: Phaser.Game): AudioControls {
  const existing = game.registry.get(AUDIO_REGISTRY_KEY) as AudioControls | undefined;
  if (existing) {
    return existing;
  }
  const audio = createAudio();
  game.registry.set(AUDIO_REGISTRY_KEY, audio);
  return audio;
}
