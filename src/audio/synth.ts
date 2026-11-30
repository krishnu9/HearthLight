/**
 * Procedural synthesis. Every sound is built from oscillators, one shared noise
 * buffer, biquad filters and gain envelopes. No audio files and no network.
 *
 * Every voice starts at zero gain, ramps up, and ramps back to zero before its source
 * stops. That rule is what keeps the mix free of clicks.
 */

import type { SoundId } from './contract';
import { SOUND_DESIGN } from './sounds';
import type {
  AudioBufferLike,
  AudioCtx,
  AudioNodeLike,
  BiquadFilterLike,
  GainLike,
} from './webaudio';

/** A voice that can be stopped early. Used by the music transport. */
export interface Voice {
  stop(when?: number): void;
}

const noiseBuffers = new WeakMap<AudioCtx, AudioBufferLike>();

/**
 * One second of white noise per context, cached and reused.
 *
 * The buffer is intentionally short: buffer sources loop it, and filters shape it.
 * Synthesis is the only place `Math.random` runs in the audio layer.
 */
export function noiseBufferFor(ctx: AudioCtx): AudioBufferLike {
  const cached = noiseBuffers.get(ctx);
  if (cached) return cached;
  const length = Math.max(1, Math.floor(ctx.sampleRate));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

/** Filter shape shared by tones and noise. */
export interface FilterOptions {
  type: BiquadFilterType;
  frequency: number;
  toFrequency?: number;
  q?: number;
  gainDb?: number;
}

/** A single oscillator voice. */
export interface ToneOptions {
  /** Context time to start, seconds. */
  when: number;
  /** Envelope length, seconds. */
  duration: number;
  /** Peak linear gain. */
  peak: number;
  /** Start frequency in Hz. */
  from: number;
  /** Optional end frequency for a glide. */
  to?: number;
  type?: OscillatorType;
  /** Attack time, seconds. Defaults to 5 ms. */
  attack?: number;
  detune?: number;
  filter?: FilterOptions;
  /** Called when the source ends and its nodes are disconnected. */
  onEnded?: () => void;
}

/** A filtered noise burst. */
export interface NoiseOptions {
  when: number;
  duration: number;
  peak: number;
  attack?: number;
  filter?: FilterOptions;
  /** Called when the source ends and its nodes are disconnected. */
  onEnded?: () => void;
}

function applyFilter(
  ctx: AudioCtx,
  source: AudioNodeLike,
  options: FilterOptions,
  when: number,
  end: number,
): BiquadFilterLike {
  const filter = ctx.createBiquadFilter();
  filter.type = options.type;
  filter.frequency.setValueAtTime(Math.max(20, options.frequency), when);
  if (options.toFrequency !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.toFrequency),
      end,
    );
  }
  filter.Q.setValueAtTime(options.q ?? 0.8, when);
  if (options.gainDb !== undefined) {
    filter.gain.setValueAtTime(options.gainDb, when);
  }
  source.connect(filter);
  return filter;
}

/**
 * Write a click-free envelope on `param`.
 *
 * The value starts at a tiny positive number (exponential ramps cannot reach zero),
 * rises to the peak, falls exponentially, then lands on exact zero.
 */
function writeEnvelope(
  param: GainLike['gain'],
  when: number,
  peak: number,
  attack: number,
  end: number,
): void {
  const start = Math.max(0.0001, peak);
  param.setValueAtTime(0.0001, when);
  param.linearRampToValueAtTime(start, when + attack);
  param.exponentialRampToValueAtTime(0.0001, end);
  param.linearRampToValueAtTime(0, end + 0.01);
}

/** Start one oscillator voice routed through an optional filter and envelope. */
export function startTone(
  ctx: AudioCtx,
  destination: AudioNodeLike,
  options: ToneOptions,
): Voice {
  const duration = Math.max(0.02, options.duration);
  const attack = Math.min(options.attack ?? 0.005, duration * 0.5);
  const when = options.when;
  const end = when + duration;

  const oscillator = ctx.createOscillator();
  oscillator.type = options.type ?? 'sine';
  oscillator.frequency.setValueAtTime(Math.max(20, options.from), when);
  if (options.to !== undefined) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.to),
      end,
    );
  }
  if (options.detune !== undefined) {
    oscillator.detune.setValueAtTime(options.detune, when);
  }

  const gain = ctx.createGain();
  writeEnvelope(gain.gain, when, options.peak, attack, end);

  const filter = options.filter
    ? applyFilter(ctx, oscillator, options.filter, when, end)
    : null;
  if (filter) filter.connect(gain);
  else oscillator.connect(gain);
  gain.connect(destination);

  let stopped = false;
  oscillator.onended = () => {
    oscillator.disconnect();
    filter?.disconnect();
    gain.disconnect();
    options.onEnded?.();
  };
  oscillator.start(when);
  oscillator.stop(end + 0.02);

  return {
    stop(stopWhen = ctx.currentTime) {
      if (stopped) return;
      stopped = true;
      oscillator.stop(Math.max(stopWhen, when));
    },
  };
}

/** Start one looped, filtered noise burst. */
export function startNoise(
  ctx: AudioCtx,
  destination: AudioNodeLike,
  options: NoiseOptions,
): Voice {
  const duration = Math.max(0.02, options.duration);
  const attack = Math.min(options.attack ?? 0.004, duration * 0.5);
  const when = options.when;
  const end = when + duration;

  const source = ctx.createBufferSource();
  source.buffer = noiseBufferFor(ctx);
  source.loop = true;

  const gain = ctx.createGain();
  writeEnvelope(gain.gain, when, options.peak, attack, end);

  const filter = options.filter
    ? applyFilter(ctx, source, options.filter, when, end)
    : null;
  if (filter) filter.connect(gain);
  else source.connect(gain);
  gain.connect(destination);

  let stopped = false;
  source.onended = () => {
    source.disconnect();
    filter?.disconnect();
    gain.disconnect();
    options.onEnded?.();
  };
  source.start(when);
  source.stop(end + 0.02);

  return {
    stop(stopWhen = ctx.currentTime) {
      if (stopped) return;
      stopped = true;
      source.stop(Math.max(stopWhen, when));
    },
  };
}

interface BellOptions {
  when: number;
  base: number;
  duration: number;
  peak: number;
  /** Frequency ratios. Defaults to a small inharmonic set. */
  ratios?: readonly number[];
  /** Per-partial gain multiplier. */
  levels?: readonly number[];
}

/** Inharmonic partial stack used for bells, chimes and metallic rings. */
function bell(
  ctx: AudioCtx,
  destination: AudioNodeLike,
  options: BellOptions,
): void {
  const ratios = options.ratios ?? [1, 2.01, 2.99];
  const levels = options.levels ?? [1, 0.45, 0.22];
  for (let i = 0; i < ratios.length; i += 1) {
    const ratio = ratios[i] ?? 1;
    const level = levels[i] ?? 0.2;
    startTone(ctx, destination, {
      when: options.when,
      duration: options.duration * (1 - i * 0.16),
      peak: options.peak * level,
      from: options.base * ratio,
      type: 'sine',
      attack: 0.004,
    });
  }
}

/**
 * Play one sound effect at `when`.
 *
 * `rng` returns 0..1 and supplies a small pitch and decay offset per play. The
 * offsets are per-event, so repeated shots do not phase into a drone.
 */
export function playSound(
  ctx: AudioCtx,
  destination: AudioNodeLike,
  id: SoundId,
  when: number,
  rng: () => number,
): void {
  const design = SOUND_DESIGN[id];
  if (!design) return;

  const pitch = 2 ** (((rng() * 2 - 1) * design.variationSemitones) / 12);
  const decay = 0.94 + rng() * 0.12;
  const holdLong = id === 'victory' || id === 'defeat';
  const scale = (value: number): number => value * (holdLong ? 1 : decay);
  const low = (freq: number): number => Math.max(20, freq * pitch);

  switch (id) {
    case 'uiClick': {
      startNoise(ctx, destination, {
        when,
        duration: scale(0.035),
        peak: 0.2,
        attack: 0.001,
        filter: { type: 'highpass', frequency: 1400, q: 0.7 },
      });
      startTone(ctx, destination, {
        when,
        duration: scale(0.03),
        peak: 0.07,
        from: low(1800),
        to: low(1500),
        type: 'sine',
        attack: 0.001,
      });
      break;
    }
    case 'build': {
      startTone(ctx, destination, {
        when,
        duration: scale(0.18),
        peak: 0.3,
        from: low(150),
        to: low(70),
        type: 'sine',
        attack: 0.003,
      });
      startNoise(ctx, destination, {
        when,
        duration: scale(0.08),
        peak: 0.12,
        filter: { type: 'lowpass', frequency: 700, q: 0.7 },
      });
      startTone(ctx, destination, {
        when: when + 0.02,
        duration: scale(0.35),
        peak: 0.06,
        from: low(660),
        type: 'sine',
        attack: 0.012,
      });
      startTone(ctx, destination, {
        when: when + 0.04,
        duration: scale(0.3),
        peak: 0.035,
        from: low(990),
        type: 'sine',
        attack: 0.012,
      });
      break;
    }
    case 'upgrade': {
      bell(ctx, destination, {
        when,
        base: low(660),
        duration: scale(0.4),
        peak: 0.11,
        ratios: [1, 2.01, 3.01],
        levels: [1, 0.4, 0.16],
      });
      bell(ctx, destination, {
        when: when + 0.12,
        base: low(990),
        duration: scale(0.5),
        peak: 0.09,
        ratios: [1, 2.01, 3.01],
        levels: [1, 0.4, 0.16],
      });
      break;
    }
    case 'sell': {
      for (const offset of [0, 0.08]) {
        startNoise(ctx, destination, {
          when: when + offset,
          duration: scale(0.05),
          peak: 0.11,
          attack: 0.001,
          filter: { type: 'bandpass', frequency: 1400, q: 1.6 },
        });
        startTone(ctx, destination, {
          when: when + offset,
          duration: scale(0.06),
          peak: 0.08,
          from: low(offset === 0 ? 520 : 700),
          type: 'triangle',
          attack: 0.002,
        });
      }
      break;
    }
    case 'shotLantern': {
      startTone(ctx, destination, {
        when,
        duration: scale(0.12),
        peak: 0.12,
        from: low(900),
        to: low(620),
        type: 'sine',
        attack: 0.002,
      });
      startTone(ctx, destination, {
        when,
        duration: scale(0.06),
        peak: 0.035,
        from: low(1800),
        type: 'triangle',
        attack: 0.002,
      });
      break;
    }
    case 'shotCider': {
      startTone(ctx, destination, {
        when,
        duration: scale(0.16),
        peak: 0.2,
        from: low(190),
        to: low(70),
        type: 'sine',
        attack: 0.003,
      });
      startNoise(ctx, destination, {
        when,
        duration: scale(0.12),
        peak: 0.12,
        filter: { type: 'lowpass', frequency: 900, toFrequency: 350, q: 0.9 },
      });
      break;
    }
    case 'shotBell': {
      bell(ctx, destination, {
        when,
        base: low(520),
        duration: scale(0.45),
        peak: 0.08,
        ratios: [1, 2.76, 5.4],
        levels: [1, 0.45, 0.18],
      });
      break;
    }
    case 'shotSpear': {
      startNoise(ctx, destination, {
        when,
        duration: scale(0.2),
        peak: 0.09,
        attack: 0.006,
        filter: {
          type: 'bandpass',
          frequency: 2400,
          toFrequency: 900,
          q: 1.2,
        },
      });
      startTone(ctx, destination, {
        when,
        duration: scale(0.08),
        peak: 0.02,
        from: low(1500),
        to: low(800),
        type: 'sine',
        attack: 0.003,
      });
      break;
    }
    case 'impact': {
      startNoise(ctx, destination, {
        when,
        duration: scale(0.07),
        peak: 0.14,
        attack: 0.001,
        filter: { type: 'lowpass', frequency: 1800, q: 0.7 },
      });
      startTone(ctx, destination, {
        when,
        duration: scale(0.05),
        peak: 0.05,
        from: low(220),
        to: low(110),
        type: 'sine',
        attack: 0.001,
      });
      break;
    }
    case 'explosion': {
      startTone(ctx, destination, {
        when,
        duration: scale(0.55),
        peak: 0.3,
        from: low(90),
        to: low(38),
        type: 'sine',
        attack: 0.004,
      });
      startNoise(ctx, destination, {
        when,
        duration: scale(0.6),
        peak: 0.2,
        filter: {
          type: 'lowpass',
          frequency: 700,
          toFrequency: 180,
          q: 0.8,
        },
      });
      startTone(ctx, destination, {
        when,
        duration: scale(0.7),
        peak: 0.08,
        from: low(60),
        to: low(30),
        type: 'triangle',
        attack: 0.01,
      });
      break;
    }
    case 'enemyDeath': {
      startTone(ctx, destination, {
        when,
        duration: scale(0.32),
        peak: 0.07,
        from: low(260),
        to: low(120),
        type: 'sawtooth',
        attack: 0.006,
        filter: {
          type: 'lowpass',
          frequency: 900,
          toFrequency: 400,
          q: 0.8,
        },
      });
      startNoise(ctx, destination, {
        when,
        duration: scale(0.16),
        peak: 0.04,
        filter: { type: 'lowpass', frequency: 500, q: 0.7 },
      });
      break;
    }
    case 'leak': {
      startNoise(ctx, destination, {
        when,
        duration: scale(0.12),
        peak: 0.18,
        attack: 0.002,
        filter: { type: 'lowpass', frequency: 420, q: 0.8 },
      });
      startTone(ctx, destination, {
        when,
        duration: scale(0.1),
        peak: 0.1,
        from: low(150),
        to: low(100),
        type: 'sine',
        attack: 0.002,
      });
      bell(ctx, destination, {
        when: when + 0.06,
        base: low(110),
        duration: scale(0.85),
        peak: 0.07,
        ratios: [1, 2],
        levels: [1, 0.3],
      });
      break;
    }
    case 'waveStart': {
      bell(ctx, destination, {
        when,
        base: low(196),
        duration: 1.15,
        peak: 0.14,
        ratios: [1, 2.01, 2.99],
        levels: [1, 0.4, 0.2],
      });
      startTone(ctx, destination, {
        when,
        duration: 1.15,
        peak: 0.06,
        from: low(98),
        type: 'sine',
        attack: 0.02,
      });
      break;
    }
    case 'waveClear': {
      const notes = [392, 493.88, 587.33];
      for (let i = 0; i < notes.length; i += 1) {
        bell(ctx, destination, {
          when: when + i * 0.16,
          base: low(notes[i] ?? 392),
          duration: 0.45 + (notes.length - i) * 0.05,
          peak: 0.09,
          ratios: [1, 2.01],
          levels: [1, 0.35],
        });
      }
      break;
    }
    case 'victory': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i += 1) {
        bell(ctx, destination, {
          when: when + i * 0.28,
          base: low(notes[i] ?? 523.25),
          duration: i === notes.length - 1 ? 1.4 : 1.15,
          peak: i === notes.length - 1 ? 0.1 : 0.09,
          ratios: [1, 2.01, 2.99],
          levels: [1, 0.4, 0.18],
        });
      }
      for (const freq of [261.63, 329.63, 392]) {
        startTone(ctx, destination, {
          when,
          duration: 2.3,
          peak: 0.035,
          from: low(freq),
          type: 'triangle',
          attack: 0.35,
        });
      }
      break;
    }
    case 'defeat': {
      const notes = [220, 174.61, 146.83];
      const starts = [0, 0.45, 1];
      for (let i = 0; i < notes.length; i += 1) {
        startTone(ctx, destination, {
          when: when + (starts[i] ?? i * 0.4),
          duration: i === 2 ? 0.95 : 0.8,
          peak: 0.09,
          from: low(notes[i] ?? 220),
          type: 'sawtooth',
          attack: 0.02,
          filter: {
            type: 'lowpass',
            frequency: 600,
            toFrequency: 300,
            q: 0.7,
          },
        });
      }
      startTone(ctx, destination, {
        when,
        duration: 1.9,
        peak: 0.05,
        from: low(110),
        type: 'sine',
        attack: 0.04,
      });
      break;
    }
    default: {
      // Every SoundId is handled above; exhaustive check keeps the union honest.
      const _never: never = id;
      void _never;
    }
  }
}
