/**
 * Audio contract types.
 *
 * These are the frozen names from `docs/CONTRACTS.md` section 7. `src/audio/index.ts`
 * re-exports them, so call sites import from `src/audio` and never from this file.
 */

import type { Settings } from '../game/types';

/** Every sound the game can request. */
export type SoundId =
  | 'uiClick'
  | 'build'
  | 'upgrade'
  | 'sell'
  | 'shotLantern'
  | 'shotCider'
  | 'shotBell'
  | 'shotSpear'
  | 'impact'
  | 'explosion'
  | 'enemyDeath'
  | 'leak'
  | 'waveStart'
  | 'waveClear'
  | 'victory'
  | 'defeat';

/** Mixer bus names. */
export type AudioBus = 'master' | 'sfx' | 'music';

/** The settings subset the audio layer reads. */
export type AudioSettings = Pick<
  Settings,
  'masterVolume' | 'sfxVolume' | 'musicVolume' | 'muted'
>;

/** The public audio API. */
export interface AudioAPI {
  /** Resume or create the audio context after the first user gesture. */
  unlock(): void;
  /** Play one sound effect. Unknown ids are ignored. */
  play(id: SoundId): void;
  /** Set one bus volume, 0..1. */
  setBusVolume(bus: AudioBus, value01: number): void;
  /** Mute or unmute every bus. */
  setMuted(muted: boolean): void;
  /** True when all audio is muted. */
  isMuted(): boolean;
  /** Apply a settings snapshot. */
  update(settings: AudioSettings): void;
}
