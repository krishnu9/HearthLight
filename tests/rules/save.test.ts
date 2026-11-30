/**
 * A11: save schema, migration and corrupt fallback.
 *
 * Valid reads, unversioned migration, corrupt JSON, a newer version and a throwing storage
 * all resolve to a usable save and never throw. Writes merge with what is already stored.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../src/game/config';
import {
  DEFAULT_SAVE,
  DEFAULT_SETTINGS,
  loadSave,
  migrateSave,
  saveBest,
  saveSettings,
  type StorageLike,
} from '../../src/game/rules/save';
import type { Settings } from '../../src/game/types';

class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  peek(key: string): string | null {
    return this.data.get(key) ?? null;
  }
}

const throwingStorage: StorageLike = {
  getItem(): string | null {
    throw new Error('storage blocked');
  },
  setItem(): void {
    throw new Error('storage blocked');
  },
};

const validSave = {
  version: 1,
  best: { wave: 12, windows: 7 },
  settings: {
    masterVolume: 0.5,
    sfxVolume: 0.4,
    musicVolume: 0.3,
    muted: true,
    reducedMotion: true,
    colourblind: false,
  },
};

const fullSettings: Settings = {
  masterVolume: 0.2,
  sfxVolume: 0.8,
  musicVolume: 0.6,
  muted: false,
  reducedMotion: false,
  colourblind: true,
};

beforeEach(() => {
  localStorage.clear();
});

describe('A11 reads', () => {
  it('reads a valid version 1 save', () => {
    const store = new MemoryStorage();
    store.setItem(STORAGE_KEY, JSON.stringify(validSave));
    const loaded = loadSave(store);
    expect(loaded).toEqual(validSave);
  });

  it('migrates an unversioned save with a settings object', () => {
    const store = new MemoryStorage();
    store.setItem(
      STORAGE_KEY,
      JSON.stringify({
        best: { wave: 3, windows: 5 },
        settings: { masterVolume: 0.5 },
      }),
    );
    const loaded = loadSave(store);
    expect(loaded.version).toBe(1);
    expect(loaded.best).toEqual({ wave: 3, windows: 5 });
    expect(loaded.settings.masterVolume).toBe(0.5);
    expect(loaded.settings.sfxVolume).toBe(DEFAULT_SETTINGS.sfxVolume);
    expect(loaded.settings.musicVolume).toBe(DEFAULT_SETTINGS.musicVolume);
    expect(loaded.settings.muted).toBe(false);
  });

  it('migrates an unversioned save with top-level settings keys', () => {
    const loaded = migrateSave({
      best: { wave: 2, windows: 4 },
      masterVolume: 0.25,
      muted: 1,
    });
    expect(loaded.version).toBe(1);
    expect(loaded.best).toEqual({ wave: 2, windows: 4 });
    expect(loaded.settings.masterVolume).toBe(0.25);
    expect(loaded.settings.muted).toBe(true);
    expect(loaded.settings.sfxVolume).toBe(1);
  });

  it('clamps volumes and coerces booleans', () => {
    const loaded = migrateSave({
      version: 1,
      best: { wave: 1, windows: 2 },
      settings: {
        masterVolume: 5,
        sfxVolume: -2,
        musicVolume: 'loud',
        muted: 0,
        reducedMotion: 1,
        colourblind: 'yes',
      },
    });
    expect(loaded.settings.masterVolume).toBe(1);
    expect(loaded.settings.sfxVolume).toBe(0);
    expect(loaded.settings.musicVolume).toBe(DEFAULT_SETTINGS.musicVolume);
    expect(loaded.settings.muted).toBe(false);
    expect(loaded.settings.reducedMotion).toBe(true);
    expect(loaded.settings.colourblind).toBe(false);
  });

  it('accepts a JSON string passed straight to migrateSave', () => {
    expect(migrateSave(JSON.stringify(validSave))).toEqual(validSave);
  });

  it('falls back on corrupt JSON', () => {
    const store = new MemoryStorage();
    store.setItem(STORAGE_KEY, '{ this is not json');
    expect(loadSave(store)).toEqual(DEFAULT_SAVE);
  });

  it('falls back on a newer save version', () => {
    const store = new MemoryStorage();
    store.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 99, best: { wave: 9, windows: 1 } }),
    );
    expect(loadSave(store)).toEqual(DEFAULT_SAVE);
  });

  it('falls back when the version is missing and settings are absent', () => {
    expect(migrateSave({ best: { wave: 5, windows: 2 } })).toEqual(DEFAULT_SAVE);
  });

  it('falls back for non-object values', () => {
    expect(migrateSave(42)).toEqual(DEFAULT_SAVE);
    expect(migrateSave(null)).toEqual(DEFAULT_SAVE);
    expect(migrateSave([1, 2, 3])).toEqual(DEFAULT_SAVE);
  });

  it('falls back when storage throws on read', () => {
    expect(loadSave(throwingStorage)).toEqual(DEFAULT_SAVE);
  });

  it('returns fresh copies of the defaults', () => {
    const first = loadSave(new MemoryStorage());
    first.settings.masterVolume = 0;
    first.best.wave = 9;
    expect(DEFAULT_SETTINGS.masterVolume).toBe(1);
    expect(DEFAULT_SAVE.best.wave).toBe(0);
    const second = loadSave(new MemoryStorage());
    expect(second.settings.masterVolume).toBe(1);
    expect(second.best.wave).toBe(0);
  });
});

describe('A11 writes', () => {
  it('merges settings with the stored best record', () => {
    const store = new MemoryStorage();
    store.setItem(STORAGE_KEY, JSON.stringify(validSave));
    saveSettings(fullSettings, store);
    const loaded = loadSave(store);
    expect(loaded.best).toEqual({ wave: 12, windows: 7 });
    expect(loaded.settings).toEqual(fullSettings);
    expect(loaded.version).toBe(1);
    const raw = store.peek(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ version: 1 });
  });

  it('merges a best record with the stored settings', () => {
    const store = new MemoryStorage();
    store.setItem(STORAGE_KEY, JSON.stringify(validSave));
    saveBest({ wave: 15, windows: 3 }, store);
    const loaded = loadSave(store);
    expect(loaded.best).toEqual({ wave: 15, windows: 3 });
    expect(loaded.settings).toEqual(validSave.settings);
  });

  it('sanitises settings on write', () => {
    const store = new MemoryStorage();
    const wild = {
      ...fullSettings,
      masterVolume: 9,
      sfxVolume: -4,
    } as Settings;
    saveSettings(wild, store);
    const loaded = loadSave(store);
    expect(loaded.settings.masterVolume).toBe(1);
    expect(loaded.settings.sfxVolume).toBe(0);
  });

  it('swallows a storage exception on write', () => {
    expect(() => saveSettings(fullSettings, throwingStorage)).not.toThrow();
    expect(() => saveBest({ wave: 1, windows: 1 }, throwingStorage)).not.toThrow();
  });

  it('writes to the shared localStorage when no storage is passed', () => {
    saveSettings(fullSettings);
    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const loaded = loadSave();
    expect(loaded.settings.masterVolume).toBe(fullSettings.masterVolume);
    expect(loaded.settings.colourblind).toBe(true);
  });

  it('does not overwrite a corrupt save until a successful write', () => {
    const store = new MemoryStorage();
    store.setItem(STORAGE_KEY, 'not json');
    expect(loadSave(store)).toEqual(DEFAULT_SAVE);
    expect(store.peek(STORAGE_KEY)).toBe('not json');
    saveSettings(fullSettings, store);
    expect(loadSave(store).settings).toEqual(fullSettings);
  });
});
