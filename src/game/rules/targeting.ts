/**
 * Tower target selection.
 *
 * Pure helpers so the five modes and the documented tie-break are testable without a run.
 * The engine filters enemies by range and by air before it calls `pickTarget`.
 */

import type { TargetingMode, Vec2 } from '../types';

/** The slice of an enemy targeting needs. */
export interface TargetCandidate {
  id: string;
  /** Distance walked along the lane in world pixels. */
  progress: number;
  /** Current hit points. */
  hp: number;
  x: number;
  y: number;
}

/**
 * Compare two candidates for one mode. The result is negative when `a` wins.
 *
 * Tie-break, in order: larger progress, then smaller entity id string. `first` and `last`
 * already use progress as their primary key, so the progress tie-break only matters for the
 * other three modes.
 */
export function compareCandidates(
  a: TargetCandidate,
  b: TargetCandidate,
  mode: TargetingMode,
  tower: Vec2,
): number {
  let primary = 0;
  switch (mode) {
    case 'first':
      primary = b.progress - a.progress;
      break;
    case 'last':
      primary = a.progress - b.progress;
      break;
    case 'closest': {
      const da = Math.hypot(a.x - tower.x, a.y - tower.y);
      const db = Math.hypot(b.x - tower.x, b.y - tower.y);
      primary = da - db;
      break;
    }
    case 'strongest':
      primary = b.hp - a.hp;
      break;
    case 'weakest':
      primary = a.hp - b.hp;
      break;
  }
  if (Math.abs(primary) > 1e-9) {
    return primary;
  }
  if (Math.abs(a.progress - b.progress) > 1e-9) {
    return b.progress - a.progress;
  }
  if (a.id < b.id) {
    return -1;
  }
  if (a.id > b.id) {
    return 1;
  }
  return 0;
}

/** Pick the winning candidate, or null for an empty list. */
export function pickTarget(
  candidates: readonly TargetCandidate[],
  mode: TargetingMode,
  tower: Vec2,
): TargetCandidate | null {
  let best: TargetCandidate | null = null;
  for (const candidate of candidates) {
    if (!best || compareCandidates(candidate, best, mode, tower) < 0) {
      best = candidate;
    }
  }
  return best;
}

/** True when `mode` is one of the five supported priorities. */
export function isTargetingMode(value: unknown): value is TargetingMode {
  return (
    value === 'first' ||
    value === 'last' ||
    value === 'closest' ||
    value === 'strongest' ||
    value === 'weakest'
  );
}
