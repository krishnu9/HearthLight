/**
 * The generated midwinter music loop.
 *
 * Eight bars at 72 BPM in D natural minor: a low pad, sparse bell plucks and a soft
 * frame drum. The scheduler runs on the AudioContext clock with a 25 ms timer and a
 * 100 ms lookahead, so note timing does not follow frame rate or `setInterval` jitter.
 */

import { dbToGain } from './mix';
import { startNoise, startTone, type Voice } from './synth';
import type { AudioCtx, AudioNodeLike } from './webaudio';

export const MUSIC_BPM = 72;
export const MUSIC_BEATS_PER_BAR = 4;
export const MUSIC_BARS = 8;
export const MUSIC_LOOP_SECONDS =
  MUSIC_BARS * MUSIC_BEATS_PER_BAR * (60 / MUSIC_BPM);

/** Music dips this far while a wave runs. */
export const MUSIC_DUCK_DB = -5;

const SECONDS_PER_BEAT = 60 / MUSIC_BPM;
const SECONDS_PER_BAR = SECONDS_PER_BEAT * MUSIC_BEATS_PER_BAR;
const LOOKAHEAD_SECONDS = 0.1;
const TIMER_MS = 25;

type Chord = readonly number[];

/** One chord per bar: Dm, Bb, F, C, Dm, Gm, Bb, Am. */
const CHORDS: readonly Chord[] = [
  [146.83, 174.61, 220.0],
  [116.54, 146.83, 174.61],
  [174.61, 220.0, 261.63],
  [130.81, 164.81, 196.0],
  [146.83, 174.61, 220.0],
  [196.0, 233.08, 293.66],
  [116.54, 146.83, 174.61],
  [110.0, 130.81, 164.81],
];

interface MelodyNote {
  beat: number;
  freq: number;
}

/** Sparse D-minor bell line. Two to four notes per bar. */
const MELODY: readonly (readonly MelodyNote[])[] = [
  [
    { beat: 0, freq: 293.66 },
    { beat: 1.5, freq: 349.23 },
    { beat: 2.5, freq: 440.0 },
  ],
  [
    { beat: 0, freq: 349.23 },
    { beat: 2, freq: 293.66 },
    { beat: 3, freq: 233.08 },
  ],
  [
    { beat: 0.5, freq: 440.0 },
    { beat: 2, freq: 349.23 },
    { beat: 3, freq: 392.0 },
  ],
  [
    { beat: 0, freq: 392.0 },
    { beat: 1.5, freq: 329.63 },
    { beat: 3, freq: 293.66 },
  ],
  [
    { beat: 0, freq: 293.66 },
    { beat: 2, freq: 440.0 },
    { beat: 3, freq: 466.16 },
  ],
  [
    { beat: 0.5, freq: 466.16 },
    { beat: 2, freq: 392.0 },
    { beat: 3, freq: 349.23 },
  ],
  [
    { beat: 0, freq: 349.23 },
    { beat: 1.5, freq: 466.16 },
    { beat: 2.5, freq: 440.0 },
  ],
  [
    { beat: 0, freq: 440.0 },
    { beat: 1.5, freq: 392.0 },
    { beat: 2.5, freq: 329.63 },
    { beat: 3.5, freq: 293.66 },
  ],
];

/** The music transport the engine owns. */
export interface MusicEngine {
  start(): void;
  stop(): void;
  isPlaying(): boolean;
  duck(active: boolean): void;
  dispose(): void;
}

interface TrackedVoice extends Voice {
  done: boolean;
}

/**
 * Build the music graph.
 *
 * `destination` is the music bus gain node, so the player's music slider is applied
 * upstream of this graph. The internal duck gain is separate from that slider, so
 * ducking never overwrites the saved volume.
 */
export function createMusic(
  ctx: AudioCtx,
  destination: AudioNodeLike,
): MusicEngine {
  const duckGain = ctx.createGain();
  duckGain.gain.setValueAtTime(1, ctx.currentTime);
  duckGain.connect(destination);

  const active = new Set<TrackedVoice>();
  let timer: ReturnType<typeof setInterval> | null = null;
  let playing = false;
  let ducked = false;
  let barIndex = 0;
  let nextBarTime = 0;
  let stopTimer: ReturnType<typeof setTimeout> | null = null;

  function duckTarget(): number {
    return ducked ? dbToGain(MUSIC_DUCK_DB) : 1;
  }

  function rampDuck(target: number, seconds: number): void {
    const now = ctx.currentTime;
    duckGain.gain.cancelScheduledValues(now);
    duckGain.gain.setValueAtTime(duckGain.gain.value, now);
    duckGain.gain.linearRampToValueAtTime(target, now + seconds);
  }

  function track(voice: TrackedVoice): void {
    active.add(voice);
  }

  function tone(
    when: number,
    from: number,
    duration: number,
    peak: number,
    type: OscillatorType = 'sine',
    attack = 0.005,
  ): void {
    const tracked: TrackedVoice = {
      done: false,
      stop(stopWhen?: number) {
        tracked.done = true;
        voice.stop(stopWhen);
      },
    };
    const voice = startTone(ctx, duckGain, {
      when,
      duration,
      peak,
      from,
      type,
      attack,
      onEnded: () => {
        tracked.done = true;
        active.delete(tracked);
      },
    });
    track(tracked);
  }

  function noise(
    when: number,
    duration: number,
    peak: number,
    frequency: number,
  ): void {
    const tracked: TrackedVoice = {
      done: false,
      stop(stopWhen?: number) {
        tracked.done = true;
        voice.stop(stopWhen);
      },
    };
    const voice = startNoise(ctx, duckGain, {
      when,
      duration,
      peak,
      attack: 0.002,
      filter: { type: 'lowpass', frequency, q: 0.7 },
      onEnded: () => {
        tracked.done = true;
        active.delete(tracked);
      },
    });
    track(tracked);
  }

  function scheduleBar(bar: number, at: number): void {
    const chord = CHORDS[bar % CHORDS.length] ?? CHORDS[0] ?? [];
    for (let i = 0; i < chord.length; i += 1) {
      const freq = chord[i] ?? 220;
      tone(at, freq, SECONDS_PER_BAR * 1.02, 0.028, 'sine', 0.35);
      tone(at, freq * 1.003, SECONDS_PER_BAR, 0.012, 'triangle', 0.4);
    }

    const melody = MELODY[bar % MELODY.length] ?? [];
    for (const note of melody) {
      const start = at + note.beat * SECONDS_PER_BEAT;
      tone(start, note.freq, 1.15, 0.05, 'sine', 0.006);
      tone(start, note.freq * 2.01, 0.8, 0.018, 'sine', 0.006);
    }

    for (const beat of [0, 2]) {
      const start = at + beat * SECONDS_PER_BEAT;
      tone(start, 85, 0.22, 0.09, 'sine', 0.004);
      noise(start, 0.07, 0.035, 300);
    }
    for (const beat of [1, 3]) {
      noise(at + beat * SECONDS_PER_BEAT, 0.04, 0.012, 1800);
    }
  }

  function tick(): void {
    if (!playing) return;
    const now = ctx.currentTime;
    if (nextBarTime < now - 0.5) {
      // The tab was throttled. Resume near now instead of firing a burst of bars.
      nextBarTime = now + 0.02;
    }
    const horizon = now + LOOKAHEAD_SECONDS;
    let guard = 0;
    while (nextBarTime < horizon && guard < 8) {
      scheduleBar(barIndex % MUSIC_BARS, nextBarTime);
      barIndex += 1;
      nextBarTime += SECONDS_PER_BAR;
      guard += 1;
    }
  }

  function start(): void {
    if (playing) return;
    playing = true;
    barIndex = 0;
    nextBarTime = ctx.currentTime + 0.12;
    rampDuck(duckTarget(), 0.08);
    if (timer !== null) clearInterval(timer);
    timer = setInterval(tick, TIMER_MS);
    tick();
  }

  function stop(): void {
    if (!playing) return;
    playing = false;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    // Fade the duck stage first, then stop sources once their output is silent.
    rampDuck(0, 0.18);
    const voices = [...active];
    if (stopTimer !== null) clearTimeout(stopTimer);
    stopTimer = setTimeout(() => {
      stopTimer = null;
      for (const voice of voices) {
        voice.stop(ctx.currentTime);
        active.delete(voice);
      }
      if (!playing) rampDuck(duckTarget(), 0.05);
    }, 200);
  }

  function duck(next: boolean): void {
    if (ducked === next) return;
    ducked = next;
    if (playing) rampDuck(duckTarget(), 0.25);
  }

  function dispose(): void {
    stop();
    if (stopTimer !== null) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }
    for (const voice of active) voice.stop(ctx.currentTime);
    active.clear();
    duckGain.disconnect();
  }

  return {
    start,
    stop,
    isPlaying: () => playing,
    duck,
    dispose,
  };
}
