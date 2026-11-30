/**
 * The sixteen sound ids and their design entries.
 *
 * The table is data: the unit test checks that every id has one entry, that ids are
 * unique, and that every SFX stays under two seconds. The synthesis lives in `synth.ts`.
 */

import type { SoundId } from './contract';

/** The ids in the order the demo shows them. */
export const SOUND_IDS = [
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
] as const satisfies readonly SoundId[];

/** One design entry per sound. */
export interface SoundDesign {
  /** Human label for the demo and docs. */
  label: string;
  /** One-line synthesis sketch. */
  description: string;
  /** Maximum length in seconds at unity variation. */
  duration: number;
  /** Random pitch variation per play, in semitones either side of the base. */
  variationSemitones: number;
}

/** Design entry for every `SoundId`. */
export const SOUND_DESIGN: Record<SoundId, SoundDesign> = {
  uiClick: {
    label: 'UI click',
    description: 'Tiny high-passed noise tick plus a 1.8 kHz blip, 40 ms.',
    duration: 0.04,
    variationSemitones: 0.6,
  },
  build: {
    label: 'Build',
    description: 'Wooden thunk: 150 Hz sine dropping to 70 Hz, noise knock, soft chime.',
    duration: 0.5,
    variationSemitones: 0.5,
  },
  upgrade: {
    label: 'Upgrade',
    description: 'Rising two-note bell, 660 Hz then 990 Hz.',
    duration: 0.75,
    variationSemitones: 0.4,
  },
  sell: {
    label: 'Sell',
    description: 'Two low coin ticks through a band-pass, 80 ms apart.',
    duration: 0.25,
    variationSemitones: 0.8,
  },
  shotLantern: {
    label: 'Lantern shot',
    description: 'Short bright pluck: 900 Hz sine falling to 620 Hz.',
    duration: 0.14,
    variationSemitones: 1.2,
  },
  shotCider: {
    label: 'Cider shot',
    description: 'Low pop: 190 Hz falling to 70 Hz with a short noise tail.',
    duration: 0.2,
    variationSemitones: 1,
  },
  shotBell: {
    label: 'Bell shot',
    description: 'Metallic ring from three inharmonic partials with a long decay.',
    duration: 0.5,
    variationSemitones: 0.8,
  },
  shotSpear: {
    label: 'Spear shot',
    description: 'Sharp airy whoosh: band-passed noise sweeping 2.4 kHz to 900 Hz.',
    duration: 0.22,
    variationSemitones: 1.4,
  },
  impact: {
    label: 'Impact',
    description: 'Short low-passed noise burst with a 220 Hz body tick.',
    duration: 0.09,
    variationSemitones: 1.5,
  },
  explosion: {
    label: 'Explosion',
    description: 'Low 90 Hz boom, noise tail and a rumble layer, Cider splash.',
    duration: 0.75,
    variationSemitones: 0.7,
  },
  enemyDeath: {
    label: 'Enemy death',
    description: 'Soft descending growl: low-passed saw from 260 Hz to 120 Hz.',
    duration: 0.4,
    variationSemitones: 1.1,
  },
  leak: {
    label: 'Leak',
    description: 'Window shutter thud plus a 110 Hz low bell. Ominous.',
    duration: 1,
    variationSemitones: 0.3,
  },
  waveStart: {
    label: 'Wave start',
    description: 'Bell toll on 196 Hz with a sub-octave, 1.2 s.',
    duration: 1.2,
    variationSemitones: 0,
  },
  waveClear: {
    label: 'Wave clear',
    description: 'Warm three-note rise: G4, B4, D5.',
    duration: 0.9,
    variationSemitones: 0,
  },
  victory: {
    label: 'Victory',
    description: 'Bright dawn motif, C5-E5-G5-C6 over a warm pad, 2.5 s.',
    duration: 2.5,
    variationSemitones: 0,
  },
  defeat: {
    label: 'Defeat',
    description: 'Low minor fall, A3-F3-D3, 2 s.',
    duration: 2,
    variationSemitones: 0,
  },
};
