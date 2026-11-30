import { describe, expect, it } from 'vitest';
import {
  AUDIO_DEFAULTS,
  MASTER_HEADROOM,
  clamp01,
  dbToGain,
  formatDb,
  gainToDb,
  mixGains,
  normalizeAudioSettings,
  valueToGain,
} from '../../src/audio/mix';

const FULL = {
  masterVolume: 1,
  sfxVolume: 1,
  musicVolume: 0.7,
  muted: false,
} as const;

describe('valueToGain', () => {
  it('maps the endpoints exactly', () => {
    expect(valueToGain(0)).toBe(0);
    expect(valueToGain(1)).toBe(1);
  });

  it('clamps out-of-range and non-finite values', () => {
    expect(valueToGain(-0.5)).toBe(0);
    expect(valueToGain(4)).toBe(1);
    expect(valueToGain(Number.NaN)).toBe(0);
    expect(valueToGain(Number.POSITIVE_INFINITY)).toBe(1);
  });

  it('is monotonic across the slider', () => {
    let previous = -1;
    for (let i = 0; i <= 100; i += 1) {
      const gain = valueToGain(i / 100);
      expect(gain).toBeGreaterThanOrEqual(previous);
      previous = gain;
    }
  });

  it('is the perceptual squared curve', () => {
    expect(valueToGain(0.5)).toBeCloseTo(0.25, 12);
    expect(valueToGain(0.25)).toBeCloseTo(0.0625, 12);
  });
});

describe('decibels', () => {
  it('round-trips gain through dB', () => {
    for (const gain of [1, 0.5, 0.25, 0.01, 0.0001]) {
      expect(dbToGain(gainToDb(gain))).toBeCloseTo(gain, 10);
    }
  });

  it('reports silence as -Infinity', () => {
    expect(gainToDb(0)).toBe(Number.NEGATIVE_INFINITY);
    expect(dbToGain(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(dbToGain(-60)).toBeCloseTo(0.001, 12);
  });

  it('formats a gain for the demo status line', () => {
    expect(formatDb(0)).toBe('-inf dB');
    expect(formatDb(1)).toBe('0.0 dB');
  });
});

describe('mixGains', () => {
  it('applies headroom on the master bus only', () => {
    const gains = mixGains(FULL);
    expect(gains.master).toBeCloseTo(MASTER_HEADROOM, 12);
    expect(gains.sfx).toBe(1);
    expect(gains.music).toBeCloseTo(0.49, 12);
    expect(gains.muted).toBe(false);
  });

  it('mutes on the master gain and leaves the bus gains unchanged', () => {
    const open = mixGains(FULL);
    const closed = mixGains({ ...FULL, muted: true });
    expect(closed.master).toBe(0);
    expect(closed.sfx).toBe(open.sfx);
    expect(closed.music).toBe(open.music);
  });

  it('restores the same mix on unmute', () => {
    const before = mixGains({ ...FULL, muted: false });
    const muted = mixGains({ ...FULL, muted: true });
    expect(muted.master).toBe(0);
    const after = mixGains({ ...FULL, muted: false });
    expect(after).toEqual(before);
  });

  it('treats a zero master slider as silence even when unmuted', () => {
    expect(mixGains({ ...FULL, masterVolume: 0 }).master).toBe(0);
  });
});

describe('normalizeAudioSettings', () => {
  it('returns the defaults for missing input', () => {
    expect(normalizeAudioSettings(undefined)).toEqual(AUDIO_DEFAULTS);
    expect(normalizeAudioSettings(null)).toEqual(AUDIO_DEFAULTS);
    expect(normalizeAudioSettings({})).toEqual(AUDIO_DEFAULTS);
  });

  it('merges partial input with defaults and clamps volumes', () => {
    const clean = normalizeAudioSettings({
      masterVolume: 2,
      sfxVolume: -3,
      muted: true,
    });
    expect(clean).toEqual({
      masterVolume: 1,
      sfxVolume: 0,
      musicVolume: AUDIO_DEFAULTS.musicVolume,
      muted: true,
    });
  });

  it('falls back for non-finite numbers and non-boolean mute', () => {
    const clean = normalizeAudioSettings({
      masterVolume: Number.NaN,
      musicVolume: Number.POSITIVE_INFINITY,
      muted: 'yes' as unknown as boolean,
    });
    expect(clean.masterVolume).toBe(AUDIO_DEFAULTS.masterVolume);
    expect(clean.musicVolume).toBe(AUDIO_DEFAULTS.musicVolume);
    expect(clean.muted).toBe(false);
  });
});

describe('clamp01', () => {
  it('clamps and rejects non-finite values', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(9)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);
  });
});
