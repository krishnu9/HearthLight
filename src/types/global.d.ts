import type Phaser from 'phaser';
import type {
  Cell,
  GameSnapshot,
  Result,
  RunState,
  Speed,
  UIState,
} from '../game/types';
import type { UIActions } from '../ui';

/**
 * The debug handle used by the QA agent. Wave 3 (`integration-3`) attaches it to
 * `window.__td`; the declaration exists now so wave-2 code can compile against it.
 */
export interface DebugApi {
  game: Phaser.Game;
  run: RunState;
  snapshot(): GameSnapshot;
  uiState(): UIState;
  actions: UIActions;
  startWave(): Result;
  callWaveEarly(): Result;
  setSpeed(speed: Speed): void;
  giveGold(amount: number): void;
  placeTower(typeId: string, cell: Cell): Result;
  upgrade(towerId: string): Result;
  sell(towerId: string): Result;
  selectType(typeId: string | null): void;
  spawn(enemyId: string, lane?: string): void;
  killAll(): void;
  leakAll(): void;
  winWave(): void;
  skipToWave(waveIndex: number): void;
  fastForward(seconds: number): void;
  reset(): void;
}

declare global {
  interface Window {
    /** The single Phaser game instance. Assigned in `src/main.ts`. */
    game: Phaser.Game;
    /** QA/debug handle, attached by wave 3. */
    __td?: DebugApi;
  }
}
