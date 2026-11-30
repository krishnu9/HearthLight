/**
 * Shared types for Hearthlight.
 *
 * Three layers use these types:
 *  - data files (`src/game/data/*.json`) and their loaders;
 *  - the pure rules module (`src/game/rules/**`), which owns all mutation;
 *  - the Phaser scenes and the HTML UI, which may only read a `GameSnapshot`.
 *
 * The rules layer is plain TypeScript. No file in `src/game/rules/` may import Phaser.
 */

/** A cell on the map grid. `c` is the column, `r` is the row. */
export interface Cell {
  c: number;
  r: number;
}

/** A point in world pixels. World origin is the top-left of the game canvas. */
export interface Vec2 {
  x: number;
  y: number;
}

/** Which road a lane represents. Lanes spawn off-board at c = -1 or r = -1. */
export type SpawnSide = 'north' | 'south' | 'west' | 'east';

/** One fixed-waypoint lane. Cells are waypoints; enemies walk straight between them. */
export interface LaneDef {
  /** Stable id, for example `north`. */
  id: string;
  /** Display name, for example `North Road`. */
  name: string;
  /** Road identity, not a compass edge. Both Emberwick roads spawn from the west edge. */
  spawnSide: SpawnSide;
  /** Waypoints in travel order. The first cell is off-board (c = -1 or r = -1). */
  cells: Cell[];
}

/** The static map definition loaded from `map.json`. */
export interface MapDef {
  /** Schema version of the map file. */
  version: number;
  grid: {
    /** Number of columns on the board. */
    cols: number;
    /** Number of rows on the board. */
    rows: number;
    /** Edge length of one cell in world pixels. */
    tile: number;
  };
  /** World position of cell (0, 0)'s top-left corner. */
  origin: Vec2;
  lanes: LaneDef[];
  village: {
    /** Every cell occupied by the village square. Not buildable. */
    cells: Cell[];
    /** Starting number of lit windows; also the starting life total. */
    windows: number;
    /** The cell an enemy reaches when it leaks. */
    exit: Cell;
  };
  /** Decorative cells. Never buildable and never part of a lane. */
  blocked: Cell[];
}

/** A per-tier stat line. Tier 1 is the build tier `tiers[0]`. */
export interface TowerTier {
  /** Gold spent to reach this tier from the previous one. Tier 1 uses 0 for this field. */
  upgradeCost: number;
  damage: number;
  range: number;
  /** Shots per second. */
  fireRate: number;
  /** Short label shown in the tower panel, for example `Lantern Post II`. */
  label: string;
}

/** A slow effect applied on hit. `factor` is a speed multiplier (0.5 = half speed). */
export interface SlowEffect {
  factor: number;
  duration: number;
}

/** A chain effect for the Silver Spear. `falloff` multiplies damage per jump. */
export interface ChainEffect {
  jumps: number;
  falloff: number;
}

/** Static tower data from `towers.json`. */
export interface TowerDef {
  /** Stable id, for example `lantern`. Used in asset keys and snapshots. */
  id: string;
  /** Display name, for example `Lantern Post`. */
  name: string;
  /** Keeper id from `fiction.ts`, for example `wren`. */
  keeper: string;
  /** One voice line shown when this tower is placed. */
  keeperLine: string;
  /** Short role sentence shown in the build panel. */
  role: string;
  /** Build cost in gold. */
  cost: number;
  /** Tier-1 range in world pixels. */
  range: number;
  /** Tier-1 damage per shot. */
  damage: number;
  /** Tier-1 shots per second. */
  fireRate: number;
  /** Projectile travel speed in world pixels per second. */
  projectileSpeed: number;
  /** True when this tower can target flying enemies. */
  targetsAir: boolean;
  /** True when this tower ignores enemy armour. */
  armorPierce: boolean;
  /** Splash radius in world pixels. Omit for single-target towers. */
  splashRadius?: number;
  /** Slow applied on hit. Omit when the tower does not slow. */
  slow?: SlowEffect;
  /** Chain behaviour. Omit when the tower does not chain. */
  chain?: ChainEffect;
  /** Asset key for the projectile, for example `proj.lantern`. */
  projectileKey: string;
  /** Three short tier labels, one per tier. */
  tier: string[];
  /** Exactly three tier stat lines, from tier 1 to tier 3. */
  tiers: TowerTier[];
}

/** Static enemy data from `enemies.json`. */
export interface EnemyDef {
  /** Stable id, for example `barghest`. Used in asset keys and snapshots. */
  id: string;
  /** Display name, for example `Barghest`. */
  name: string;
  /** Base hit points. The rules use this value on every wave; composition sets difficulty. */
  hp: number;
  /** Movement speed in world pixels per second before slows. */
  speed: number;
  /** Damage-reduction fraction in the range 0..1. Effective damage is damage * (1 - armor). */
  armor: number;
  /** Gold awarded on kill. */
  bounty: number;
  /** True when the enemy ignores ground-only towers. */
  flying: boolean;
  /** Lit windows lost when this enemy leaks. */
  windowsCost: number;
  /** Collision/selection radius in world pixels. */
  radius: number;
  /** Asset key, for example `enemy.barghest`. */
  spriteKey: string;
  /** Card asset key, for example `card.barghest`. */
  cardKey: string;
}

/** One group of enemies inside a wave. Groups spawn in array order. */
export interface WaveGroup {
  /** Enemy type id from `enemies.json`. */
  enemy: string;
  /** Number of enemies in this group. */
  count: number;
  /** Seconds between spawns inside the group. */
  spacing: number;
  /** Seconds to wait before this group starts, after the previous group ends. */
  delay?: number;
}

/** Static wave data from `waves.json`. */
export interface WaveDef {
  /** 1-based wave number. */
  index: number;
  groups: WaveGroup[];
  /** Gold awarded when every enemy in the wave is dead or has leaked. */
  clearBonus: number;
  /** Short tag for the preview, for example `Flying`. */
  previewTag?: string;
  /** The story beat shown when this wave starts. Only waves 1, 10 and 20 use it. */
  storyBeat?: string;
}

/** One enemy line in a wave preview. */
export interface WavePreviewGroup {
  /** Enemy type id. */
  enemy: string;
  /** Display name resolved from `enemies.json`. */
  name: string;
  /** Number of enemies in this group. */
  count: number;
  flying: boolean;
}

/** The next-wave preview shown during the build phase. */
export interface WavePreview {
  /** 1-based wave number being previewed. */
  index: number;
  groups: WavePreviewGroup[];
  /** Short tag from the wave data, for example `Flying` or `Boss`. */
  tag?: string;
  /** True when the previewed wave contains a boss. */
  boss: boolean;
}

/** Player-tunable settings persisted in the save file. */
export interface Settings {
  /** Master volume, 0..1. */
  masterVolume: number;
  /** Sound-effect bus volume, 0..1. */
  sfxVolume: number;
  /** Music bus volume, 0..1. */
  musicVolume: number;
  /** True when all audio is muted. */
  muted: boolean;
  /** True when the UI and effects reduce motion. */
  reducedMotion: boolean;
  /** True when colourblind-safe tokens are active. */
  colourblind: boolean;
}

/** A key of `Settings`. */
export type SettingKey = keyof Settings;

/** A value accepted by `Settings[SettingKey]`. */
export type SettingValue = Settings[SettingKey];

/** Best run recorded in the save file. `wave` 0 means no run yet. */
export interface BestRecord {
  wave: number;
  windows: number;
}

/** The complete persisted save file. See `docs/CONTRACTS.md` section 9. */
export interface SaveData {
  /** Schema version. Bumped only for a breaking change. */
  version: number;
  best: BestRecord;
  settings: Settings;
}

/**
 * A live run.
 *
 * The type is deliberately opaque: the only supported read path is `snapshot(run)`.
 * Scenes and UI must never read fields from a `RunState`. The rules module owns the
 * internal representation and casts its own object to this type.
 */
declare const RUN_STATE_BRAND: unique symbol;

export interface RunState {
  readonly [RUN_STATE_BRAND]: true;
}

/** Options for `createRun`. Every field has a default supplied by the rules module. */
export interface RunOptions {
  /** Seed for the deterministic RNG. Defaults to 1. */
  seed?: number;
  /** Map override, mainly for tests. Defaults to the parsed `map.json`. */
  map?: MapDef;
  /** Tower data override, mainly for tests. Defaults to `towers.json`. */
  towers?: TowerDef[];
  /** Enemy data override, mainly for tests. Defaults to `enemies.json`. */
  enemies?: EnemyDef[];
  /** Wave data override, mainly for tests. Defaults to `waves.json`. */
  waves?: WaveDef[];
}

/** A tower inside the rules module. Not part of the scene contract. */
export interface TowerState {
  id: string;
  typeId: string;
  cell: Cell;
  /** 1-based tier, in the range 1..3. */
  tier: number;
  targeting: TargetingMode;
  /** Seconds until the next shot. */
  cooldown: number;
  kills: number;
  /** Total gold spent on build plus upgrades. Used for the sell refund. */
  totalSpent: number;
}

/** An enemy inside the rules module. Not part of the scene contract. */
export interface EnemyState {
  id: string;
  typeId: string;
  laneId: string;
  hp: number;
  maxHp: number;
  /** Index of the next waypoint to walk toward. */
  pathIndex: number;
  /** Current world position in pixels. */
  pos: Vec2;
  /** Distance travelled along the lane in world pixels. */
  progress: number;
  /** Base speed in world pixels per second. */
  speed: number;
  /** Current slow multiplier, 1 when not slowed. */
  slowFactor: number;
  /** Slow time remaining in seconds. */
  slowRemaining: number;
  flying: boolean;
}

/** A projectile inside the rules module. Not part of the scene contract. */
export interface ProjectileState {
  id: string;
  /** Projectile kind, for example `lantern`. */
  kind: string;
  /** Tower that fired it. */
  towerId: string;
  /** Current target, or null when the projectile is already committed to a point. */
  targetId: string | null;
  pos: Vec2;
  /** Heading in radians, for the snapshot. */
  angle: number;
  /** Travel speed in world pixels per second. */
  speed: number;
  damage: number;
  splashRadius: number;
  armorPierce: boolean;
  chainJumps: number;
  chainFalloff: number;
  slow: SlowEffect | null;
}

/** The five targeting priorities. */
export type TargetingMode = 'first' | 'last' | 'closest' | 'strongest' | 'weakest';

/** A game-clock multiplier. */
export type Speed = 1 | 2 | 3;

/** A run phase. */
export type GamePhase = 'menu' | 'build' | 'wave' | 'victory' | 'defeat';

/** Tone of a short status message. */
export type MessageTone = 'info' | 'warn' | 'good';

/** A short status message for the toast area. */
export interface SnapshotMessage {
  text: string;
  tone: MessageTone;
}

/** Counters for the run. */
export interface RunStats {
  /** Enemies killed in this run. */
  kills: number;
  /** Total enemies leaked in this run. */
  leaks: number;
  /** Enemies leaked in the current or most recent wave. */
  leakedThisWave: number;
}

/** A read-only tower view. */
export interface TowerSnapshot {
  id: string;
  typeId: string;
  name: string;
  /** 1-based tier, in the range 1..3. */
  tier: number;
  cell: Cell;
  /** Current range in world pixels. */
  range: number;
  targeting: TargetingMode;
  damage: number;
  fireRate: number;
  /** Gold returned if the tower is sold now, rounded down. */
  sellValue: number;
  /** Gold needed for the next tier, or null at tier 3. */
  upgradeCost: number | null;
  canUpgrade: boolean;
  kills: number;
}

/** A read-only enemy view. */
export interface EnemySnapshot {
  id: string;
  typeId: string;
  name: string;
  hp: number;
  maxHp: number;
  /** World x in pixels. */
  x: number;
  /** World y in pixels. */
  y: number;
  /** Distance travelled along the lane in world pixels. */
  progress: number;
  flying: boolean;
  slowed: boolean;
}

/** A read-only projectile view. */
export interface ProjectileSnapshot {
  id: string;
  kind: string;
  x: number;
  y: number;
  /** Heading in radians. */
  angle: number;
}

/**
 * The only state a scene or the UI may read.
 * Every field is plain JSON-serialisable data.
 */
export interface GameSnapshot {
  phase: GamePhase;
  paused: boolean;
  gold: number;
  windows: number;
  maxWindows: number;
  /** 1-based index of the current or next wave. */
  waveIndex: number;
  totalWaves: number;
  speed: Speed;
  towers: TowerSnapshot[];
  enemies: EnemySnapshot[];
  projectiles: ProjectileSnapshot[];
  preview: WavePreview | null;
  storyBeat: string | null;
  message: SnapshotMessage | null;
  stats: RunStats;
  best: BestRecord;
}

/** Transient UI selection state. Owned by the UI layer, not by the rules module. */
export interface UIState {
  /** Tower selected in the tower panel, or null. */
  selectedTowerId: string | null;
  /** Tower type armed for placement, or null. */
  placingType: string | null;
  /** Cell under the pointer, or null. */
  hoverCell: Cell | null;
  /** Tooltip text, or null. */
  tooltip: string | null;
}

/**
 * Events emitted by `stepRun` and by the action functions. Scenes and audio consume them.
 * Every position is in world pixels. Angles are in radians.
 */
export type RunEvent =
  | { type: 'waveStart'; waveIndex: number; totalWaves: number }
  | { type: 'waveClear'; waveIndex: number; bonus: number }
  | {
      type: 'spawn';
      enemyId: string;
      typeId: string;
      laneId: string;
      x: number;
      y: number;
    }
  | {
      type: 'towerFired';
      towerId: string;
      typeId: string;
      projectileKind: string;
      x: number;
      y: number;
      angle: number;
      targetId: string | null;
    }
  | {
      type: 'hit';
      projectileKind: string;
      enemyId: string;
      x: number;
      y: number;
      damage: number;
    }
  | {
      type: 'kill';
      enemyId: string;
      typeId: string;
      x: number;
      y: number;
      bounty: number;
    }
  | {
      type: 'leak';
      enemyId: string;
      typeId: string;
      x: number;
      y: number;
      windowsCost: number;
      windowsLeft: number;
    }
  | {
      type: 'slow';
      enemyId: string;
      x: number;
      y: number;
      factor: number;
      duration: number;
    }
  | { type: 'build'; towerId: string; typeId: string; cell: Cell; cost: number }
  | {
      type: 'upgrade';
      towerId: string;
      typeId: string;
      tier: number;
      cost: number;
    }
  | { type: 'sell'; towerId: string; typeId: string; cell: Cell; refund: number }
  | { type: 'storyBeat'; waveIndex: number; text: string }
  | { type: 'victory'; waveIndex: number }
  | { type: 'defeat'; waveIndex: number };

/** A result returned by a player action. `reason` is player-facing text. */
export type Result = { ok: true } | { ok: false; reason: string };
