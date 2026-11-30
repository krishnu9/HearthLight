/**
 * Audio module entry point.
 *
 * The contract types and `createAudio` keep the names frozen in `docs/CONTRACTS.md`
 * section 7. The extra exports are pure helpers used by tests and the demo page.
 */

export type {
  AudioAPI,
  AudioBus,
  AudioSettings,
  SoundId,
} from './contract';
export { createAudio } from './engine';
export type { AudioControls, CreateAudioOptions } from './engine';
export { SOUND_DESIGN, SOUND_IDS } from './sounds';
export type { SoundDesign } from './sounds';
export {
  AUDIO_DEFAULTS,
  LIMITER,
  MASTER_HEADROOM,
  clamp01,
  dbToGain,
  formatDb,
  gainToDb,
  mixGains,
  normalizeAudioSettings,
  valueToGain,
} from './mix';
export type { MixGains } from './mix';
export {
  MUSIC_BARS,
  MUSIC_BPM,
  MUSIC_DUCK_DB,
  MUSIC_LOOP_SECONDS,
} from './music';
