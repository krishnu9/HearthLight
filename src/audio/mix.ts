/**
 * Pure mixer maths. No WebAudio and no DOM, so the unit tests can prove the curve,
 * the mute rule and the settings merge without a browser.
 */

import type { AudioSettings } from './contract';

/**
 * Headroom applied to the master bus before the limiter.
 *
 * `valueToGain(1)` is exactly 1 for the contract, but the master gain node runs at
 * `1 * MASTER_HEADROOM` so summed one-shots do not drive the compressor hard.
 * 0.8 is -1.94 dB.
 */
export const MASTER_HEADROOM = 0.8;

/** Limiter settings. The compressor is a safety net, not the mix. */
export const LIMITER = {
  /** dBFS. */
  thresholdDb: -6,
  /** dB. */
  kneeDb: 6,
  /** Compression ratio above the threshold. */
  ratio: 12,
  /** Seconds. */
  attack: 0.003,
  /** Seconds. */
  release: 0.25,
} as const;

/** Defaults for the four audio settings. */
export const AUDIO_DEFAULTS: AudioSettings = {
  masterVolume: 1,
  sfxVolume: 1,
  musicVolume: 0.7,
  muted: false,
};

/** Clamp a number to 0..1. NaN falls back to 0; infinities clamp to the ends. */
export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Map a 0..1 slider value to linear gain.
 *
 * The curve is perceptual squared: `value * value`. A slider at 0.5 gives -12 dB,
 * not -6 dB, so the whole travel sounds even. 0 is true silence and 1 is unity.
 */
export function valueToGain(value01: number): number {
  const value = clamp01(value01);
  return value * value;
}

/** Linear gain to decibels. Silence is `-Infinity`. */
export function gainToDb(gain: number): number {
  if (!Number.isFinite(gain) || gain <= 0) return Number.NEGATIVE_INFINITY;
  return 20 * Math.log10(gain);
}

/** Decibels to linear gain. Non-finite dB (including -Infinity) is silence. */
export function dbToGain(db: number): number {
  if (!Number.isFinite(db)) return 0;
  return 10 ** (db / 20);
}

/**
 * Merge an untrusted partial settings object with the defaults.
 *
 * Missing or invalid fields take the default. Volumes are clamped to 0..1 and
 * booleans are coerced. This is the one path the save file goes through.
 */
export function normalizeAudioSettings(
  input: Partial<AudioSettings> | null | undefined,
): AudioSettings {
  const source = input ?? {};
  return {
    masterVolume: normalizeVolume(source.masterVolume, AUDIO_DEFAULTS.masterVolume),
    sfxVolume: normalizeVolume(source.sfxVolume, AUDIO_DEFAULTS.sfxVolume),
    musicVolume: normalizeVolume(source.musicVolume, AUDIO_DEFAULTS.musicVolume),
    muted: typeof source.muted === 'boolean' ? source.muted : AUDIO_DEFAULTS.muted,
  };
}

function normalizeVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return clamp01(value);
}

/** Effective gain at each stage for a set of settings. */
export interface MixGains {
  /** Master gain node value: 0 while muted, otherwise volume squared times headroom. */
  master: number;
  /** SFX bus gain, unchanged by mute. */
  sfx: number;
  /** Music bus gain, unchanged by mute. */
  music: number;
  muted: boolean;
}

/**
 * Compute the gain of every node from settings.
 *
 * Mute lives only on the master gain. The SFX and music bus values keep the
 * player's slider positions, so unmuting restores the previous mix exactly.
 */
export function mixGains(settings: AudioSettings): MixGains {
  const clean = normalizeAudioSettings(settings);
  return {
    master: clean.muted ? 0 : valueToGain(clean.masterVolume) * MASTER_HEADROOM,
    sfx: valueToGain(clean.sfxVolume),
    music: valueToGain(clean.musicVolume),
    muted: clean.muted,
  };
}

/** Render a gain as a short dB label for the demo status line. */
export function formatDb(gain: number): string {
  const db = gainToDb(gain);
  if (!Number.isFinite(db)) return '-inf dB';
  return `${db.toFixed(1)} dB`;
}
