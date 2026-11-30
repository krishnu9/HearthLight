import { describe, expect, it } from 'vitest';
import { SOUND_DESIGN, SOUND_IDS } from '../../src/audio/sounds';
import type { SoundId } from '../../src/audio/contract';

const EXPECTED: readonly SoundId[] = [
  'uiClick',
  'build',
  'upgrade',
  'sell',
  'shotLantern',
  'shotCider',
  'shotBell',
  'shotSpear',
  'impact',
  'explosion',
  'enemyDeath',
  'leak',
  'waveStart',
  'waveClear',
  'victory',
  'defeat',
];

describe('sound ids', () => {
  it('lists exactly the sixteen contract ids', () => {
    expect(SOUND_IDS).toHaveLength(16);
    expect([...SOUND_IDS].sort()).toEqual([...EXPECTED].sort());
  });

  it('has no duplicate id', () => {
    expect(new Set(SOUND_IDS).size).toBe(SOUND_IDS.length);
  });

  it('has a design entry for every id and no extra entry', () => {
    expect(Object.keys(SOUND_DESIGN).sort()).toEqual([...EXPECTED].sort());
    for (const id of SOUND_IDS) {
      const design = SOUND_DESIGN[id];
      expect(design).toBeDefined();
      expect(design.label.length).toBeGreaterThan(0);
      expect(design.description.length).toBeGreaterThan(0);
      expect(design.duration).toBeGreaterThan(0);
      expect(design.variationSemitones).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps every SFX under two seconds', () => {
    for (const id of SOUND_IDS) {
      const design = SOUND_DESIGN[id];
      if (id === 'victory' || id === 'defeat') continue;
      expect(design.duration).toBeLessThanOrEqual(2);
    }
  });

  it('allows the two long end-of-run cues at their stated lengths', () => {
    expect(SOUND_DESIGN.victory.duration).toBeLessThanOrEqual(2.5);
    expect(SOUND_DESIGN.defeat.duration).toBeLessThanOrEqual(2);
  });

  it('gives every shot sound nonzero pitch variation for repeat variety', () => {
    for (const id of ['shotLantern', 'shotCider', 'shotBell', 'shotSpear'] as const) {
      expect(SOUND_DESIGN[id].variationSemitones).toBeGreaterThan(0);
    }
  });
});
