/**
 * Hearthlight's fiction: names, voices and the three story beats.
 *
 * Keep every line to short plain sentences. No idioms, no cutscenes.
 */

/** Game title used in the menu and the document title. */
export const TITLE = 'Hearthlight';

/** Subtitle under the title. */
export const SUBTITLE = 'A midwinter tower defense';

/** The village the player defends. */
export const VILLAGE = 'Emberwick';

/** The player's title. */
export const PLAYER_TITLE = 'Keeper of the Hearth';

/** A keeper and the one line that keeper speaks in the game. */
export interface Keeper {
  id: string;
  name: string;
  role: string;
  line: string;
}

/** The four keepers. Canonical ids are `wren`, `osric`, `maren` and `aldous`. */
export const KEEPERS = [
  {
    id: 'wren',
    name: 'Wren',
    role: 'Lamplighter',
    line: 'I will set the lantern where the road turns.',
  },
  {
    id: 'osric',
    name: 'Osric',
    role: 'Innkeeper',
    line: 'The cider is hot. The barrel is ready.',
  },
  {
    id: 'maren',
    name: 'Maren',
    role: 'Bell-ringer',
    line: 'One bell for the frost. One bell for the gate.',
  },
  {
    id: 'aldous',
    name: 'Sir Aldous',
    role: 'Retired knight',
    line: 'Sharpen the silver. I will hold the line.',
  },
] as const satisfies readonly Keeper[];

/** Display names for the six enemy types. Keys are the canonical enemy ids. */
export const ENEMY_NAMES = {
  barghest: 'Barghest',
  'night-rider': 'Night Rider',
  'barrow-knight': 'Barrow Knight',
  banshee: 'Banshee',
  goblin: 'Goblin',
  'horned-hunter': 'The Horned Hunter',
} as const;

/** The boss id used by wave 20 and by the preview. */
export const BOSS_ENEMY_ID = 'horned-hunter';

/** Short story beats shown at the start of waves 1, 10 and 20. */
export const STORY_BEATS = {
  1: 'The square is lit. Emberwick holds the gate until dawn.',
  10: 'Midnight. The Wild Hunt circles the gate.',
  20: 'First light comes near. The Horned Hunter rides.',
} as const;

/** The text shown on the victory screen. */
export const VICTORY_LINE = 'Dawn breaks over Emberwick. Every window still burns.';

/** The text shown on the defeat screen. */
export const DEFEAT_LINE = 'The last window goes dark. The Wild Hunt takes the village.';

/** Return the story beat for a wave, or null when the wave has no beat. */
export function storyBeatForWave(waveIndex: number): string | null {
  switch (waveIndex) {
    case 1:
      return STORY_BEATS[1];
    case 10:
      return STORY_BEATS[10];
    case 20:
      return STORY_BEATS[20];
    default:
      return null;
  }
}
