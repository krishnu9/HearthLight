import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudio } from '../../src/audio/engine';
import type { AudioSettings, SoundId } from '../../src/audio/contract';
import { FakeAudioContext } from './fake-context';

const OPEN: AudioSettings = {
  masterVolume: 1,
  sfxVolume: 1,
  musicVolume: 0.7,
  muted: false,
};

async function flush(): Promise<void> {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
}

afterEach(() => {
  vi.useRealTimers();
});

describe('unlock gate', () => {
  it('does not create a context or a voice before the first gesture', () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });
    audio.stopMusic();

    audio.play('build');
    audio.startMusic();

    expect(ctx.voiceCount()).toBe(0);
    expect(audio.isUnlocked()).toBe(false);
    expect(audio.contextState()).toBe('uninitialized');
    expect(audio.isMusicPlaying()).toBe(false);
    audio.dispose();
  });

  it('creates and resumes the context on unlock, then plays sounds', async () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });
    audio.stopMusic();

    audio.unlock();
    await flush();

    expect(ctx.resumeCalls).toBe(1);
    expect(audio.contextState()).toBe('running');
    expect(audio.isUnlocked()).toBe(true);

    audio.play('build');
    expect(ctx.voiceCount()).toBeGreaterThan(0);
    audio.dispose();
  });

  it('creates only one context across repeated unlocks', async () => {
    const ctx = new FakeAudioContext();
    let created = 0;
    const audio = createAudio({
      createContext: () => {
        created += 1;
        return ctx;
      },
      loadInitialSettings: () => OPEN,
    });
    audio.stopMusic();

    audio.unlock();
    await flush();
    audio.unlock();
    await flush();

    expect(created).toBe(1);
    expect(ctx.resumeCalls).toBe(1);
    audio.dispose();
  });

  it('stays silent and safe when the host has no usable context', async () => {
    const audio = createAudio({
      createContext: () => null,
      loadInitialSettings: () => OPEN,
    });
    expect(() => audio.unlock()).not.toThrow();
    expect(() => audio.play('build')).not.toThrow();
    await flush();
    expect(audio.contextState()).toBe('uninitialized');
    audio.dispose();
  });

  it('stays silent and safe when context creation throws', async () => {
    const audio = createAudio({
      createContext: () => {
        throw new Error('no web audio');
      },
      loadInitialSettings: () => OPEN,
    });
    expect(() => audio.unlock()).not.toThrow();
    await flush();
    expect(audio.contextState()).toBe('uninitialized');
    audio.dispose();
  });
});

describe('mixer settings', () => {
  it('reads volumes and mute from the save at creation', () => {
    const audio = createAudio({
      createContext: () => new FakeAudioContext(),
      loadInitialSettings: () => ({
        masterVolume: 0.5,
        sfxVolume: 0.5,
        musicVolume: 0.5,
        muted: true,
      }),
    });
    expect(audio.isMuted()).toBe(true);
    const gains = audio.getMixGains();
    expect(gains.master).toBe(0);
    expect(gains.sfx).toBeCloseTo(0.25, 12);
    expect(gains.music).toBeCloseTo(0.25, 12);
    audio.dispose();
  });

  it('mutes and unmutes without changing the bus gains', () => {
    const audio = createAudio({
      createContext: () => new FakeAudioContext(),
      loadInitialSettings: () => OPEN,
    });
    const open = audio.getMixGains();

    audio.setMuted(true);
    const muted = audio.getMixGains();
    expect(audio.isMuted()).toBe(true);
    expect(muted.master).toBe(0);
    expect(muted.sfx).toBe(open.sfx);
    expect(muted.music).toBe(open.music);

    audio.setMuted(false);
    expect(audio.getMixGains()).toEqual(open);
    audio.dispose();
  });

  it('clamps bus volumes set through the API', () => {
    const audio = createAudio({
      createContext: () => new FakeAudioContext(),
      loadInitialSettings: () => OPEN,
    });
    audio.setBusVolume('sfx', 0.5);
    expect(audio.getMixGains().sfx).toBeCloseTo(0.25, 12);
    audio.setBusVolume('sfx', 4);
    expect(audio.getMixGains().sfx).toBe(1);
    audio.setBusVolume('music', -2);
    expect(audio.getMixGains().music).toBe(0);
    audio.dispose();
  });

  it('merges and clamps a settings update', () => {
    const audio = createAudio({
      createContext: () => new FakeAudioContext(),
      loadInitialSettings: () => OPEN,
    });
    audio.update({
      masterVolume: 0.5,
      sfxVolume: 0,
      musicVolume: 1,
      muted: true,
    });
    const gains = audio.getMixGains();
    expect(gains.master).toBe(0);
    expect(gains.sfx).toBe(0);
    expect(gains.music).toBe(1);
    expect(gains.muted).toBe(true);
    audio.dispose();
  });

  it('applies the saved volume to the live graph after unlock', async () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => ({ ...OPEN, masterVolume: 0.5, muted: true }),
    });
    audio.stopMusic();
    audio.unlock();
    await flush();
    // master, sfx and music gains plus the limiter are created.
    expect(ctx.compressors).toHaveLength(1);
    expect(ctx.gains.length).toBeGreaterThanOrEqual(3);
    expect(ctx.gains[0]?.gain.value).toBe(0);
    audio.dispose();
  });
});

describe('play behaviour', () => {
  it('ignores an unknown id without creating nodes', async () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });
    audio.stopMusic();
    audio.unlock();
    await flush();
    const before = ctx.voiceCount();
    expect(() => audio.play('not-a-sound' as SoundId)).not.toThrow();
    expect(ctx.voiceCount()).toBe(before);
    audio.dispose();
  });

  it('creates no voices while muted', async () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });
    audio.stopMusic();
    audio.unlock();
    await flush();

    audio.setMuted(true);
    const before = ctx.voiceCount();
    audio.play('explosion');
    expect(ctx.voiceCount()).toBe(before);

    audio.setMuted(false);
    audio.play('explosion');
    expect(ctx.voiceCount()).toBeGreaterThan(before);
    audio.dispose();
  });

  it('accepts the wave events that drive the music duck', async () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });
    audio.unlock();
    await flush();

    expect(() => {
      audio.play('waveStart');
      audio.play('waveClear');
      audio.play('victory');
      audio.play('defeat');
    }).not.toThrow();
    audio.dispose();
  });
});

describe('music transport', () => {
  it('starts on unlock and schedules bars on the context clock', async () => {
    vi.useFakeTimers();
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });

    audio.unlock();
    await flush();
    expect(audio.isMusicPlaying()).toBe(true);

    // Move the audio clock, then let the 25 ms scheduler timer fire once.
    ctx.currentTime = 0.5;
    const before = ctx.voiceCount();
    vi.advanceTimersByTime(30);
    expect(ctx.voiceCount()).toBeGreaterThan(before);

    audio.stopMusic();
    expect(audio.isMusicPlaying()).toBe(false);
    vi.advanceTimersByTime(300);
    audio.dispose();
  });

  it('does not start music before unlock', () => {
    const ctx = new FakeAudioContext();
    const audio = createAudio({
      createContext: () => ctx,
      loadInitialSettings: () => OPEN,
    });
    audio.startMusic();
    expect(audio.isMusicPlaying()).toBe(false);
    expect(ctx.voiceCount()).toBe(0);
    audio.dispose();
  });
});
