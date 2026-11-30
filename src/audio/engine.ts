/**
 * The procedural WebAudio engine.
 *
 * Graph: `sfx` and `music` -> `master` -> limiter -> destination. The AudioContext is
 * created only on `unlock()`, which the game calls from the first pointer or key
 * gesture, so page load never trips the autoplay policy.
 */

import { loadSave } from '../game/rules/save';
import type {
  AudioAPI,
  AudioBus,
  AudioSettings,
  SoundId,
} from './contract';
import {
  AUDIO_DEFAULTS,
  LIMITER,
  clamp01,
  mixGains,
  normalizeAudioSettings,
  type MixGains,
} from './mix';
import { createMusic, type MusicEngine } from './music';
import { createRng } from './rng';
import { SOUND_DESIGN } from './sounds';
import { playSound } from './synth';
import type {
  AudioCtx,
  AudioParamLike,
  CompressorLike,
  GainLike,
} from './webaudio';

/**
 * Extra controls for the demo and for integration.
 *
 * `AudioAPI` is unchanged and frozen. This interface only widens the return type of
 * `createAudio`, so a scene annotated with `AudioAPI` still compiles.
 */
export interface AudioControls extends AudioAPI {
  /** Start the music loop, if the context is unlocked. */
  startMusic(): void;
  /** Stop the music loop. */
  stopMusic(): void;
  /** True while the scheduler is running. */
  isMusicPlaying(): boolean;
  /** Duck or unduck the music, for use while a wave is active. */
  duckMusic(active: boolean): void;
  /** True after the first successful `unlock()`. */
  isUnlocked(): boolean;
  /** The AudioContext state, or `uninitialized` before unlock. */
  contextState(): string;
  /** Current effective gain of every bus. */
  getMixGains(): MixGains;
  /** Stop music and close the context. Mainly for tests and page teardown. */
  dispose(): void;
}

/** Injection points for tests. Production calls `createAudio()` with no argument. */
export interface CreateAudioOptions {
  /** Return a context, or null when the host has no WebAudio. */
  createContext?: () => AudioCtx | null;
  /** Override the settings source. Defaults to `loadSave().settings`. */
  loadInitialSettings?: () => AudioSettings;
  /** Override the variation RNG. */
  rng?: () => number;
}

interface Graph {
  master: GainLike;
  sfx: GainLike;
  music: GainLike;
  limiter: CompressorLike;
}

type ContextConstructor = new () => AudioCtx;

function defaultContextFactory(): AudioCtx | null {
  const scope = globalThis as {
    AudioContext?: unknown;
    webkitAudioContext?: unknown;
  };
  const Constructor = (scope.AudioContext ?? scope.webkitAudioContext) as
    | ContextConstructor
    | undefined;
  if (!Constructor) return null;
  return new Constructor();
}

function buildGraph(ctx: AudioCtx): Graph {
  const master = ctx.createGain();
  const sfx = ctx.createGain();
  const music = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();

  limiter.threshold.value = LIMITER.thresholdDb;
  limiter.knee.value = LIMITER.kneeDb;
  limiter.ratio.value = LIMITER.ratio;
  limiter.attack.value = LIMITER.attack;
  limiter.release.value = LIMITER.release;

  sfx.connect(master);
  music.connect(master);
  master.connect(limiter);
  limiter.connect(ctx.destination);

  return { master, sfx, music, limiter };
}

function rampTo(
  param: AudioParamLike,
  target: number,
  now: number,
  seconds: number,
): void {
  const from = Number.isFinite(param.value) ? param.value : target;
  param.cancelScheduledValues(now);
  param.setValueAtTime(from, now);
  param.linearRampToValueAtTime(target, now + Math.max(0.005, seconds));
}

/**
 * Create the audio system.
 *
 * Settings are read once from the save at creation. After that the engine owns a
 * copy, so later save writes never reach into a live node graph.
 */
export function createAudio(options: CreateAudioOptions = {}): AudioControls {
  const initial = normalizeAudioSettings(readInitialSettings(options));
  const rng =
    options.rng ??
    createRng((Date.now() ^ 0x9e37_79b9) >>> 0);

  const volumes = {
    master: initial.masterVolume,
    sfx: initial.sfxVolume,
    music: initial.musicVolume,
  };
  let muted = initial.muted;
  let musicEnabled = true;

  let ctx: AudioCtx | null = null;
  let graph: Graph | null = null;
  let music: MusicEngine | null = null;

  function currentSettings(): AudioSettings {
    return {
      masterVolume: volumes.master,
      sfxVolume: volumes.sfx,
      musicVolume: volumes.music,
      muted,
    };
  }

  function applyGains(seconds: number): void {
    if (!ctx || !graph) return;
    const now = ctx.currentTime;
    const gains = mixGains(currentSettings());
    rampTo(graph.master.gain, gains.master, now, seconds);
    rampTo(graph.sfx.gain, gains.sfx, now, seconds);
    rampTo(graph.music.gain, gains.music, now, seconds);
  }

  function ensureContext(): AudioCtx | null {
    if (ctx) return ctx;
    let created: AudioCtx | null = null;
    try {
      created = (options.createContext ?? defaultContextFactory)();
    } catch {
      created = null;
    }
    if (!created) return null;
    try {
      const built = buildGraph(created);
      graph = built;
      music = createMusic(created, built.music);
      ctx = created;
      applyGains(0.02);
    } catch {
      // A host that cannot build the graph gets silence, never a crashed game.
      try {
        created.close?.();
      } catch {
        // Closing an already-broken context is not actionable.
      }
      ctx = null;
      graph = null;
      music = null;
      return null;
    }
    return ctx;
  }

  function unlock(): void {
    const context = ensureContext();
    if (!context) return;
    const resumed =
      context.state === 'suspended'
        ? resumeSafely(context)
        : Promise.resolve();
    void resumed.then(() => {
      if (ctx !== context) return;
      applyGains(0.02);
      if (musicEnabled && music && !music.isPlaying()) music.start();
    });
  }

  function play(id: SoundId): void {
    const context = ctx;
    if (!context || !graph) return;
    if (context.state !== 'running') return;
    if (muted) return;
    if (!SOUND_DESIGN[id]) return;

    playSound(context, graph.sfx, id, context.currentTime + 0.005, rng);

    // The contract has no wave-phase signal, so the music ducks on the wave events.
    if (id === 'waveStart') music?.duck(true);
    else if (id === 'waveClear' || id === 'victory' || id === 'defeat') {
      music?.duck(false);
    }
  }

  function setBusVolume(bus: AudioBus, value01: number): void {
    const value = clamp01(value01);
    if (bus === 'master') volumes.master = value;
    else if (bus === 'sfx') volumes.sfx = value;
    else volumes.music = value;
    applyGains(0.03);
  }

  function setMuted(next: boolean): void {
    muted = next;
    applyGains(0.05);
  }

  function update(next: AudioSettings): void {
    const clean = normalizeAudioSettings(next);
    volumes.master = clean.masterVolume;
    volumes.sfx = clean.sfxVolume;
    volumes.music = clean.musicVolume;
    muted = clean.muted;
    applyGains(0.05);
  }

  function startMusic(): void {
    musicEnabled = true;
    if (ctx && music) music.start();
  }

  function stopMusic(): void {
    musicEnabled = false;
    music?.stop();
  }

  function dispose(): void {
    musicEnabled = false;
    music?.dispose();
    music = null;
    graph = null;
    const context = ctx;
    ctx = null;
    if (context?.close) {
      void Promise.resolve(context.close()).catch(() => undefined);
    }
  }

  return {
    unlock,
    play,
    setBusVolume,
    setMuted,
    isMuted: () => muted,
    update,
    startMusic,
    stopMusic,
    isMusicPlaying: () => music?.isPlaying() ?? false,
    duckMusic: (active: boolean) => music?.duck(active),
    isUnlocked: () => ctx !== null,
    contextState: () => ctx?.state ?? 'uninitialized',
    getMixGains: () => mixGains(currentSettings()),
    dispose,
  };
}

function readInitialSettings(options: CreateAudioOptions): AudioSettings {
  if (options.loadInitialSettings) return options.loadInitialSettings();
  try {
    return loadSave().settings;
  } catch {
    // A blocked storage backend must not stop the game from starting.
    return AUDIO_DEFAULTS;
  }
}

function resumeSafely(ctx: AudioCtx): Promise<void> {
  try {
    return Promise.resolve(ctx.resume()).then(
      () => undefined,
      () => undefined,
    );
  } catch {
    return Promise.resolve();
  }
}
