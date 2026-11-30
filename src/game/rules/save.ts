/**
 * Save-file API: versioned reads, migration, merge writes and a corrupt-data fallback.
 *
 * The shape and the migration rule are in `docs/CONTRACTS.md` section 9. Nothing in this
 * module throws: private mode, a quota error, blocked storage or corrupt JSON all fall back
 * to defaults and the game keeps working. A corrupt save is only overwritten by the next
 * successful save.
 */

import { SAVE_VERSION, STORAGE_KEY } from '../config';
import type { BestRecord, SaveData, Settings } from '../types';

/** The small part of the Web Storage API this module needs. Useful in tests. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Default settings for a first run. */
export const DEFAULT_SETTINGS: Settings = {
  masterVolume: 1,
  sfxVolume: 1,
  musicVolume: 0.7,
  muted: false,
  reducedMotion: false,
  colourblind: false,
};

/** The save returned when nothing is stored or the stored data is unusable. */
export const DEFAULT_SAVE: SaveData = {
  version: SAVE_VERSION,
  best: { wave: 0, windows: 0 },
  settings: { ...DEFAULT_SETTINGS },
};

function cloneSettings(settings: Settings): Settings {
  return {
    masterVolume: settings.masterVolume,
    sfxVolume: settings.sfxVolume,
    musicVolume: settings.musicVolume,
    muted: settings.muted,
    reducedMotion: settings.reducedMotion,
    colourblind: settings.colourblind,
  };
}

function cloneSave(save: SaveData): SaveData {
  return {
    version: save.version,
    best: { ...save.best },
    settings: cloneSettings(save.settings),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A volume in `[0, 1]`; anything else falls back to the default. */
function readVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, value));
}

/** Coerce booleans: a boolean passes through, a number is zero/non-zero, else fallback. */
function readBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value !== 0;
  }
  return fallback;
}

/** A non-negative whole number; anything else falls back. */
function readCount(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.floor(value));
}

/** Merge a possibly partial settings object over the defaults. */
function sanitiseSettings(raw: unknown, base: Settings): Settings {
  if (!isRecord(raw)) {
    return cloneSettings(base);
  }
  return {
    masterVolume: readVolume(raw.masterVolume, base.masterVolume),
    sfxVolume: readVolume(raw.sfxVolume, base.sfxVolume),
    musicVolume: readVolume(raw.musicVolume, base.musicVolume),
    muted: readBool(raw.muted, base.muted),
    reducedMotion: readBool(raw.reducedMotion, base.reducedMotion),
    colourblind: readBool(raw.colourblind, base.colourblind),
  };
}

function sanitiseBest(raw: unknown): BestRecord {
  if (!isRecord(raw)) {
    return { wave: 0, windows: 0 };
  }
  return {
    wave: readCount(raw.wave, 0),
    windows: readCount(raw.windows, 0),
  };
}

/** True when a value carries any recognisable settings field. */
function hasSettingsField(raw: Record<string, unknown>): boolean {
  const keys = [
    'masterVolume',
    'sfxVolume',
    'musicVolume',
    'muted',
    'reducedMotion',
    'colourblind',
  ];
  return keys.some((key) => key in raw);
}

function parseStoredValue(raw: unknown): unknown {
  if (typeof raw !== 'string') {
    return raw;
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function readVersion(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.floor(value);
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return Math.floor(parsed);
    }
  }
  return 0;
}

/**
 * Migrate any stored value to the current schema. Never throws.
 *
 * - A JSON string is parsed first; a parse error returns defaults.
 * - A non-object, a version newer than `SAVE_VERSION`, or an unrecognisable object returns
 *   a fresh copy of `DEFAULT_SAVE`.
 * - An unversioned save (version 0 or missing) is accepted only when it carries a
 *   settings-like object. Every missing field is filled from the defaults, volumes are
 *   clamped to `[0, 1]`, booleans are coerced and the result is stamped with version 1.
 */
export function migrateSave(raw: unknown): SaveData {
  try {
    const parsed = parseStoredValue(raw);
    if (!isRecord(parsed)) {
      return cloneSave(DEFAULT_SAVE);
    }
    const version = readVersion(parsed.version);
    if (version > SAVE_VERSION || version < 0) {
      return cloneSave(DEFAULT_SAVE);
    }
    const nestedSettings = isRecord(parsed.settings) ? parsed.settings : null;
    const settingsSource =
      nestedSettings ??
      (version === 0 && hasSettingsField(parsed) ? parsed : null);
    if (version === 0 && settingsSource === null) {
      return cloneSave(DEFAULT_SAVE);
    }
    const settings = sanitiseSettings(settingsSource, DEFAULT_SETTINGS);
    const best = sanitiseBest(parsed.best);
    return { version: SAVE_VERSION, best, settings };
  } catch {
    return cloneSave(DEFAULT_SAVE);
  }
}

/** Resolve an explicit storage object, or the global one when the caller omits it. */
function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) {
    return storage;
  }
  try {
    const candidate = (globalThis as { localStorage?: StorageLike }).localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

/** Read, parse and migrate the save. Storage errors and corrupt JSON fall back to defaults. */
export function loadSave(storage?: StorageLike): SaveData {
  const store = resolveStorage(storage);
  if (!store) {
    return cloneSave(DEFAULT_SAVE);
  }
  let text: string | null = null;
  try {
    text = store.getItem(STORAGE_KEY);
  } catch {
    return cloneSave(DEFAULT_SAVE);
  }
  if (typeof text !== 'string' || text.trim() === '') {
    return cloneSave(DEFAULT_SAVE);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    return cloneSave(DEFAULT_SAVE);
  }
  return migrateSave(parsed);
}

/** Write a whole save, swallowing storage exceptions. */
function writeSave(save: SaveData, store: StorageLike): void {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Private mode, quota or blocked storage: the game keeps working.
  }
}

/** Persist settings, merged with the best record and settings already stored. */
export function saveSettings(settings: Settings, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) {
    return;
  }
  const current = loadSave(store);
  writeSave(
    {
      version: SAVE_VERSION,
      best: { ...current.best },
      settings: sanitiseSettings(settings, current.settings),
    },
    store,
  );
}

/** Persist the best run, merged with the settings already stored. */
export function saveBest(best: BestRecord, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) {
    return;
  }
  const current = loadSave(store);
  writeSave(
    {
      version: SAVE_VERSION,
      best: sanitiseBest(best),
      settings: cloneSettings(current.settings),
    },
    store,
  );
}
