/**
 * HTML overlay contract.
 *
 * Public surface (frozen in wave 1):
 *  - `UIActions`     player actions; every refusable action returns a `Result`.
 *  - `UIServices`    the snapshot, the transient UI state and the actions.
 *  - `UIState`       selection, armed placement, hover and tooltip (re-exported type).
 *  - `mountUI`       mount the overlay into `#ui` and return a cleanup.
 *
 * Flow: a DOM control calls a `UIActions` method; the action changes the run through the
 * rules module; the scene merges `snapshot()` with `ui()`; the overlay re-renders. The UI
 * never mutates run state directly.
 *
 * The overlay accepts two optional additions on `services` and falls back safely when they
 * are absent: a `towers` catalog (the game uses `towers.json`) and a `settings()` reader
 * (the game uses the save module). See `docs/UI.md`.
 */

import '../styles/ui.css';
import type {
  Cell,
  GameSnapshot,
  Result,
  SettingKey,
  SettingValue,
  Speed,
  TargetingMode,
  UIState,
} from '../game/types';
import { createOverlay } from './overlay';

/**
 * Player-facing actions. Every method is safe to call while the game is paused.
 * Actions that can be refused return a `Result`; the UI shows `reason` in the toast.
 */
export interface UIActions {
  /** Arm a tower type for placement, or clear the armed type with null. */
  selectTowerType(typeId: string | null): void;
  /** Ask the rules module to place the armed type on a cell. */
  placeAtCell(cell: Cell): Result;
  /** Upgrade a placed tower by one tier. */
  upgrade(towerId: string): Result;
  /** Sell a placed tower. */
  sell(towerId: string): Result;
  /** Change a tower's targeting priority. */
  setTargeting(towerId: string, mode: TargetingMode): Result;
  /** Start the next wave. */
  startWave(): Result;
  /** Start the next wave now and claim the early-call bonus. */
  callWaveEarly(): Result;
  /** Set the game-clock multiplier. */
  setSpeed(speed: Speed): void;
  /** Pause or resume. */
  togglePause(): void;
  /** Start a fresh run on the same map. */
  restart(): void;
  /** Persist one settings value. */
  setSetting(key: SettingKey, value: SettingValue): void;
  /** Leave the run and return to the menu. */
  toMenu(): void;
}

/** Everything the overlay may read and call. */
export interface UIServices {
  /** The current public game state. */
  snapshot(): GameSnapshot;
  /** Transient selection and hover state owned by the UI. */
  ui(): UIState;
  actions: UIActions;
}

/**
 * Mount the HTML overlay inside `root`.
 * Returns a cleanup function that removes every node and listener the overlay added.
 */
export function mountUI(root: HTMLElement, services: UIServices): () => void {
  return createOverlay(root, services);
}

export type { UIState };
