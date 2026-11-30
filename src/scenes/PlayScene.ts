/**
 * The playable night.
 *
 * The scene owns no rules. It calls the rules API, reads `snapshot(run)`, and renders that
 * snapshot through the small modules in `render/`. Player input is canvas-only: the HTML
 * overlay owns the keyboard and the HUD/menus. Events from `stepRun` drive audio, the one
 * `FxLayer` (shake, hit-stop, particles, labels, banner, ending wash), window darkening and
 * the snow.
 *
 * Hit-stop is a real-time pause on `stepRun` only. It never changes the rules clock or the
 * speed setting, and reduced motion disables it together with shake.
 */

import Phaser from 'phaser';
import type { AudioControls, SoundId } from '../audio';
import { COLS, ROWS, TILE, cellToWorld, worldToCell } from '../game/config';
import { MAP, TOWERS, WAVES } from '../game/data';
import { BOSS_ENEMY_ID, storyBeatForWave } from '../game/fiction';
import { buildableAt } from '../game/map';
import {
  callWaveEarly,
  createRun,
  loadSave,
  placeTower,
  saveSettings,
  sellTower,
  setPaused,
  setSpeed,
  setTargeting,
  snapshot,
  startWave,
  stepRun,
  upgradeTower,
} from '../game/rules';
import {
  fastForwardRun,
  giveGold,
  killAllEnemies,
  leakAllEnemies,
  skipToWave,
  spawnEnemy,
  winWave,
} from '../game/rules/debug';
import type {
  Cell,
  GameSnapshot,
  ProjectileSnapshot,
  Result,
  RunEvent,
  RunState,
  SettingKey,
  SettingValue,
  Settings,
  Speed,
  TowerDef,
  UIState,
} from '../game/types';
import type { DebugApi } from '../types/global';
import { mountUI } from '../ui';
import type { UIActions, UIServices } from '../ui';
import { FxLayer } from '../fx';
import { BoardRenderer } from './render/board';
import { EnemyRenderer } from './render/enemies';
import { ProjectileRenderer } from './render/projectiles';
import { getAudio } from './render/audio';
import { SnowLayer } from './render/snow';
import { applyDocumentSettings, readReducedMotion } from './render/theme';
import { TowerRenderer } from './render/towers';
import { VillageWindows } from './render/windows';
import { sameCell, towerTexture } from './render/assets';

/** Tower definitions keyed by id, built once. */
const TOWER_BY_ID = new Map<string, TowerDef>(TOWERS.map((def) => [def.id, def]));

/** Tower type id to the shot sound. */
const SHOT_BY_TYPE: Readonly<Record<string, SoundId>> = {
  lantern: 'shotLantern',
  cider: 'shotCider',
  frost: 'shotBell',
  spear: 'shotSpear',
};

/** Largest frame step the scene simulates in one update, in real seconds. */
const MAX_FRAME_STEP = 0.1;

/** Shared empty projectile list, so a frame without a snapshot allocates nothing. */
const NO_PROJECTILES: readonly ProjectileSnapshot[] = [];

/** A kill within this window of a splash hit counts as a splash kill for hit-stop. */
const SPLASH_KILL_WINDOW_MS = 60;
/** At most one splash hit-stop per this window, so a swarm cannot chain-freeze. */
const SPLASH_STOP_GAP_MS = 250;

function emptyUiState(): UIState {
  return { selectedTowerId: null, placingType: null, hoverCell: null, tooltip: null };
}

function isEnded(phase: GameSnapshot['phase']): phase is 'victory' | 'defeat' {
  return phase === 'victory' || phase === 'defeat';
}

export default class PlayScene extends Phaser.Scene {
  private run!: RunState;
  private uiState: UIState = emptyUiState();
  private audio!: AudioControls;
  private actions!: UIActions;

  private board!: BoardRenderer;
  private windows!: VillageWindows;
  private towers!: TowerRenderer;
  private enemies!: EnemyRenderer;
  private projectiles!: ProjectileRenderer;
  private fx!: FxLayer;
  private snow!: SnowLayer;

  private cleanupUI: (() => void) | null = null;
  private uiRoot: HTMLElement | null = null;
  private debugApi: DebugApi | null = null;
  private lastSnapshot: GameSnapshot | null = null;

  private finished = false;
  private reducedMotion = false;
  private toastTimer = 0;
  private lastSplashAt = Number.NEGATIVE_INFINITY;
  private lastSplashStopAt = Number.NEGATIVE_INFINITY;
  private readonly lastSoundAt = new Map<SoundId, number>();

  constructor() {
    super('play');
  }

  create(): void {
    this.run = createRun({});
    this.uiState = emptyUiState();
    this.lastSnapshot = null;
    this.finished = false;
    this.lastSplashAt = Number.NEGATIVE_INFINITY;
    this.lastSplashStopAt = Number.NEGATIVE_INFINITY;

    this.audio = getAudio(this.game);
    this.reducedMotion = readReducedMotion();

    this.buildWorld();
    this.actions = this.createActions();
    this.mountOverlay();
    this.bindPointer();
    this.attachDebug();

    this.events.once('shutdown', this.handleShutdown, this);

    const snap = snapshot(this.run);
    this.lastSnapshot = snap;
    this.syncViews(snap);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, MAX_FRAME_STEP);
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const frozen = this.fx.isFrozen(now);

    if (!this.finished && !frozen) {
      const events = stepRun(this.run, dt);
      if (events.length > 0) {
        this.handleEvents(events);
      }
      const snap = snapshot(this.run);
      if (!this.finished && isEnded(snap.phase)) {
        this.finish(snap.phase);
      }
      this.lastSnapshot = snap;
      this.syncViews(snap);
      this.updateHoverDisplay();
    }

    this.towers.update(dt);
    this.enemies.update(dt, now);
    this.windows.update(dt);
    this.fx.update(dt, this.lastSnapshot?.projectiles ?? NO_PROJECTILES);
    this.snow.update(dt);
    // Placement is the one time a shifted board would move a click target, so shake is
    // suppressed while a tower is armed. Trauma still decays.
    this.fx.applyShake(this.cameras.main, dt, now, Boolean(this.uiState.placingType));
  }

  // -----------------------------------------------------------------------------------------
  // Construction
  // -----------------------------------------------------------------------------------------

  private buildWorld(): void {
    this.board = new BoardRenderer(this);
    this.fx = new FxLayer(this, { reduced: () => this.reducedMotion });
    this.windows = new VillageWindows(this, (x, y) => this.fx.windowLost(x, y));
    this.towers = new TowerRenderer(this, { reduced: () => this.reducedMotion });
    this.enemies = new EnemyRenderer(this, { reduced: () => this.reducedMotion });
    this.projectiles = new ProjectileRenderer(this);
    this.snow = new SnowLayer(this);
    this.snow.setEnabled(!this.reducedMotion);
  }

  private mountOverlay(): void {
    const root = document.getElementById('ui');
    if (!root) {
      return;
    }
    // A second mount would double every listener. Clean up a stale one first.
    if (this.cleanupUI) {
      this.cleanupUI();
      this.cleanupUI = null;
    }
    const services: UIServices = {
      snapshot: () => snapshot(this.run),
      ui: () => this.uiState,
      actions: this.actions,
    };
    this.cleanupUI = mountUI(root, services);
    // `ui-2` dispatches this on [ and ]. Cycle in stable id order, starting from the current
    // selection. Remove the old listener first so a re-mount can never double-fire.
    root.removeEventListener('hearthlight:cycle-tower', this.handleCycleTower);
    root.addEventListener('hearthlight:cycle-tower', this.handleCycleTower);
    this.uiRoot = root;
  }

  private bindPointer(): void {
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('gameout', this.onPointerOut, this);
  }

  private createActions(): UIActions {
    return {
      selectTowerType: (typeId) => {
        this.uiState.placingType = typeId;
        if (typeId === null) {
          this.board.clearHover();
        }
      },
      placeAtCell: (cell) => {
        const typeId = this.uiState.placingType;
        if (!typeId) {
          return { ok: false, reason: 'Choose a tower first.' };
        }
        return placeTower(this.run, typeId, cell);
      },
      upgrade: (towerId) => upgradeTower(this.run, towerId),
      sell: (towerId) => {
        const result = sellTower(this.run, towerId);
        if (result.ok && this.uiState.selectedTowerId === towerId) {
          this.uiState.selectedTowerId = null;
        }
        return result;
      },
      setTargeting: (towerId, mode) => setTargeting(this.run, towerId, mode),
      startWave: () => startWave(this.run),
      callWaveEarly: () => {
        // The bonus is not in the snapshot as a field. The gold delta right after the call
        // is exactly the early-call award, so the label can show the real number.
        const before = snapshot(this.run).gold;
        const result = callWaveEarly(this.run);
        if (result.ok) {
          const bonus = snapshot(this.run).gold - before;
          if (bonus > 0) {
            this.fx.float(`+${bonus}`, 892, 128, 'gold');
          }
        }
        return result;
      },
      setSpeed: (speed) => setSpeed(this.run, speed),
      togglePause: () => setPaused(this.run, !snapshot(this.run).paused),
      restart: () => this.resetRun(),
      setSetting: (key, value) => this.applySetting(key, value),
      toMenu: () => this.toMenu(),
    };
  }

  private applySetting(key: SettingKey, value: SettingValue): void {
    const current = loadSave().settings;
    const next = { ...current, [key]: value } as Settings;
    saveSettings(next);
    this.audio.update(next);
    applyDocumentSettings(next);
    this.reducedMotion = next.reducedMotion;
    this.snow.setEnabled(!this.reducedMotion);
    if (this.reducedMotion) {
      this.fx.resetMotion(this.cameras.main);
    }
  }

  // -----------------------------------------------------------------------------------------
  // Per-frame sync
  // -----------------------------------------------------------------------------------------

  private syncViews(snap: GameSnapshot): void {
    if (
      this.uiState.selectedTowerId &&
      !snap.towers.some((tower) => tower.id === this.uiState.selectedTowerId)
    ) {
      this.uiState.selectedTowerId = null;
    }
    this.windows.setCount(snap.windows);
    this.towers.setSelected(this.uiState.selectedTowerId);
    this.towers.sync(snap.towers);
    this.enemies.sync(snap.enemies);
    this.projectiles.sync(snap.projectiles);
  }

  private updateHoverDisplay(): void {
    const snap = this.lastSnapshot;
    if (!snap) {
      return;
    }

    const placing = this.uiState.placingType;
    if (placing) {
      const def = TOWER_BY_ID.get(placing);
      const cell = this.uiState.hoverCell;
      const valid = cell && def ? this.canPlace(snap, cell, def) : false;
      this.board.setHover(cell, def ?? null, Boolean(valid));
      this.towers.showRange(null);
      return;
    }

    this.board.setHover(null, null, false);
    const hovered = this.uiState.hoverCell
      ? snap.towers.find((tower) => sameCell(tower.cell, this.uiState.hoverCell as Cell))
      : undefined;
    const selected = this.uiState.selectedTowerId
      ? snap.towers.find((tower) => tower.id === this.uiState.selectedTowerId)
      : undefined;
    this.towers.showRange(hovered ?? selected ?? null);
  }

  private canPlace(snap: GameSnapshot, cell: Cell, def: TowerDef): boolean {
    const occupied = snap.towers.some((tower) => sameCell(tower.cell, cell));
    return buildableAt(MAP, cell) && !occupied && snap.gold >= def.cost;
  }

  // -----------------------------------------------------------------------------------------
  // Input
  // -----------------------------------------------------------------------------------------

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.button !== 0 && !pointer.wasTouch) {
      return;
    }
    const cell = worldToCell({ x: pointer.worldX, y: pointer.worldY });
    if (!this.onBoard(cell)) {
      return;
    }

    if (this.uiState.placingType) {
      const result = this.actions.placeAtCell(cell);
      if (!result.ok) {
        this.showToast(result.reason, 'warn');
      }
      return;
    }

    const snap = this.lastSnapshot;
    const tower =
      snap?.towers.find((entry) => sameCell(entry.cell, cell)) ?? null;
    this.selectTower(tower ? tower.id : null);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    const cell = worldToCell({ x: pointer.worldX, y: pointer.worldY });
    this.uiState.hoverCell = this.onBoard(cell) ? cell : null;
  }

  private onPointerOut(): void {
    this.uiState.hoverCell = null;
    this.board.clearHover();
    this.towers.showRange(null);
  }

  private onBoard(cell: Cell): boolean {
    return cell.c >= 0 && cell.c < COLS && cell.r >= 0 && cell.r < ROWS;
  }

  private selectTower(towerId: string | null): void {
    this.uiState.selectedTowerId = towerId;
    this.towers.setSelected(towerId);
    this.audio.play('uiClick');
    const root = this.uiRoot ?? document.getElementById('ui');
    root?.dispatchEvent(
      new CustomEvent('hearthlight:select-tower', { detail: { towerId } }),
    );
  }

  /** The overlay's `[` / `]` shortcut. Cycle in stable id order and wrap. */
  private readonly handleCycleTower = (event: Event): void => {
    const detail = (event as CustomEvent<{ direction?: number }>).detail;
    this.cycleTower(detail?.direction === -1 ? -1 : 1);
  };

  private cycleTower(direction: 1 | -1): void {
    const snap = this.lastSnapshot ?? snapshot(this.run);
    const towers = [...snap.towers].sort((a, b) => a.id.localeCompare(b.id));
    this.uiState.placingType = null;
    this.board.clearHover();

    if (towers.length === 0) {
      this.selectTower(null);
      this.updateHoverDisplay();
      return;
    }

    const current = this.uiState.selectedTowerId;
    let index = direction === 1 ? 0 : towers.length - 1;
    if (current) {
      const found = towers.findIndex((tower) => tower.id === current);
      if (found >= 0) {
        index = (found + direction + towers.length) % towers.length;
      }
    }
    this.selectTower(towers[index]?.id ?? null);
    this.updateHoverDisplay();
  }

  // -----------------------------------------------------------------------------------------
  // Events, audio and effects
  // -----------------------------------------------------------------------------------------

  private handleEvents(events: readonly RunEvent[]): void {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    for (const event of events) {
      switch (event.type) {
        case 'towerFired':
          this.playSound(SHOT_BY_TYPE[event.typeId] ?? 'shotLantern', 45, now);
          this.towers.recoil(event.towerId, event.angle);
          this.fx.shot(event.x, event.y, event.angle);
          break;
        case 'hit': {
          const splash = event.projectileKind === 'cider';
          this.enemies.flash(event.enemyId);
          this.enemies.squash(event.enemyId);
          this.fx.impact(event.x, event.y, event.projectileKind);
          if (splash) {
            this.lastSplashAt = now;
            this.playSound('explosion', 60, now);
          } else {
            this.playSound('impact', 40, now);
          }
          break;
        }
        case 'slow':
          this.fx.slow(event.x, event.y);
          break;
        case 'kill':
          this.playSound('enemyDeath', 50, now);
          this.fx.kill(event.x, event.y, event.typeId, event.bounty);
          this.applyKillStop(event.typeId, now);
          break;
        case 'leak':
          this.fx.leak(event.x, event.y, event.windowsCost);
          this.playSound('leak', 120, now);
          break;
        case 'waveStart':
          this.playSound('waveStart', 0, now);
          this.showWaveBanner(event.waveIndex);
          break;
        case 'waveClear':
          this.playSound('waveClear', 0, now);
          break;
        case 'build': {
          this.playSound('build', 0, now);
          const point = cellToWorld(event.cell);
          this.fx.build(point.x, point.y + TILE / 2 - 6);
          this.towers.pop(event.towerId);
          break;
        }
        case 'upgrade': {
          this.playSound('upgrade', 0, now);
          const tower = this.lastSnapshot?.towers.find((entry) => entry.id === event.towerId);
          if (tower) {
            const point = cellToWorld(tower.cell);
            this.fx.upgrade(point.x, point.y + TILE / 2 - 8);
            this.towers.pop(event.towerId);
            this.towers.pulseRange(event.towerId);
          }
          break;
        }
        case 'sell': {
          this.playSound('sell', 0, now);
          const point = cellToWorld(event.cell);
          const tower = this.lastSnapshot?.towers.find((entry) => entry.id === event.towerId);
          this.fx.sell(
            point.x,
            point.y + TILE / 2,
            towerTexture(event.typeId, tower?.tier ?? 1),
          );
          break;
        }
        case 'victory':
          this.finish('victory');
          break;
        case 'defeat':
          this.finish('defeat');
          break;
        case 'storyBeat':
        case 'spawn':
          break;
      }
    }
  }

  /**
   * Boss deaths freeze for 60 ms. A kill right after a Cider splash freezes for 25 ms, at
   * most once per 250 ms so a goblin swarm cannot chain-freeze the night.
   */
  private applyKillStop(typeId: string, now: number): void {
    if (this.reducedMotion) {
      return;
    }
    if (typeId === 'horned-hunter') {
      this.fx.hitStop(60);
      return;
    }
    if (now - this.lastSplashAt < SPLASH_KILL_WINDOW_MS && now - this.lastSplashStopAt > SPLASH_STOP_GAP_MS) {
      this.lastSplashStopAt = now;
      this.fx.hitStop(25);
    }
  }

  /** Show the canvas banner. A story-beat wave keeps the UI story line; the boss still shows. */
  private showWaveBanner(waveIndex: number): void {
    const def = WAVES.find((entry) => entry.index === waveIndex);
    const boss = Boolean(def?.groups.some((group) => group.enemy === BOSS_ENEMY_ID));
    this.fx.waveBanner(
      waveIndex,
      def?.previewTag,
      boss,
      Boolean(storyBeatForWave(waveIndex)),
    );
  }

  /**
   * Play a sound, rate-limited per id. A fast-forward returns many events at one real
   * instant, so a per-id gap keeps the mixer to the audio design's "few sounds per window".
   */
  private playSound(id: SoundId, gapMs: number, now: number): boolean {
    const last = this.lastSoundAt.get(id) ?? Number.NEGATIVE_INFINITY;
    if (now - last < gapMs) {
      return false;
    }
    this.lastSoundAt.set(id, now);
    this.audio.play(id);
    return true;
  }

  private finish(phase: 'victory' | 'defeat'): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    this.audio.play(phase === 'victory' ? 'victory' : 'defeat');
    if (phase === 'victory') {
      this.fx.dawn();
      this.windows.dawn();
      this.snow.easeDrift(0.12, 2);
    } else {
      this.fx.dusk();
      this.fx.addTrauma(0.6);
      if (!this.reducedMotion) {
        this.snow.gust(1.5);
      }
    }
  }

  // -----------------------------------------------------------------------------------------
  // Restart, menu and lifecycle
  // -----------------------------------------------------------------------------------------

  private resetRun(): void {
    this.run = createRun({});
    this.finished = false;
    this.lastSplashAt = Number.NEGATIVE_INFINITY;
    this.lastSplashStopAt = Number.NEGATIVE_INFINITY;
    this.uiState.selectedTowerId = null;
    this.uiState.placingType = null;
    this.uiState.hoverCell = null;
    this.fx.clear();
    this.fx.resetMotion(this.cameras.main);
    this.board.clearHover();
    this.windows.reset();
    this.towers.clear();
    this.enemies.clear();
    this.projectiles.clear();
    this.snow.reset();
    this.snow.setEnabled(!this.reducedMotion);
    if (this.debugApi) {
      this.debugApi.run = this.run;
    }
    const snap = snapshot(this.run);
    this.lastSnapshot = snap;
    this.syncViews(snap);
  }

  private toMenu(): void {
    this.scene.start('menu');
  }

  private handleShutdown(): void {
    if (this.toastTimer) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = 0;
    }
    if (this.uiRoot) {
      this.uiRoot.removeEventListener('hearthlight:cycle-tower', this.handleCycleTower);
      this.uiRoot = null;
    }
    if (this.cleanupUI) {
      this.cleanupUI();
      this.cleanupUI = null;
    }
    this.fx.destroy();
    this.debugApi = null;
    if (typeof window !== 'undefined' && window.__td) {
      delete window.__td;
    }
  }

  private showToast(text: string, tone: 'info' | 'warn' | 'good'): void {
    const node = document.getElementById('toast');
    if (!node) {
      return;
    }
    node.textContent = text;
    node.dataset.tone = tone;
    node.dataset.visible = 'true';
    if (this.toastTimer) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      node.dataset.visible = 'false';
      this.toastTimer = 0;
    }, 2500);
  }

  // -----------------------------------------------------------------------------------------
  // Debug API
  // -----------------------------------------------------------------------------------------

  private attachDebug(): void {
    const api: DebugApi = {
      game: this.game,
      run: this.run,
      snapshot: () => snapshot(this.run),
      uiState: () => this.uiState,
      actions: this.actions,
      startWave: (): Result => this.actions.startWave(),
      callWaveEarly: (): Result => this.actions.callWaveEarly(),
      setSpeed: (speed: Speed): void => this.actions.setSpeed(speed),
      giveGold: (amount: number): void => giveGold(this.run, amount),
      placeTower: (typeId: string, cell: Cell): Result => placeTower(this.run, typeId, cell),
      upgrade: (towerId: string): Result => this.actions.upgrade(towerId),
      sell: (towerId: string): Result => this.actions.sell(towerId),
      selectType: (typeId: string | null): void => this.actions.selectTowerType(typeId),
      spawn: (enemyId: string, lane?: string): void => {
        this.handleEvents(spawnEnemy(this.run, enemyId, lane));
        this.refreshAfterExternalChange();
      },
      killAll: (): void => {
        this.handleEvents(killAllEnemies(this.run));
        this.refreshAfterExternalChange();
      },
      leakAll: (): void => {
        this.handleEvents(leakAllEnemies(this.run));
        this.refreshAfterExternalChange();
      },
      winWave: (): void => {
        this.handleEvents(winWave(this.run));
        this.refreshAfterExternalChange();
      },
      skipToWave: (waveIndex: number): void => {
        skipToWave(this.run, waveIndex);
        this.refreshAfterExternalChange();
      },
      fastForward: (seconds: number): void => {
        this.handleEvents(fastForwardRun(this.run, seconds));
        this.refreshAfterExternalChange();
      },
      reset: (): void => this.resetRun(),
    };
    window.__td = api;
    this.debugApi = api;
  }

  private refreshAfterExternalChange(): void {
    const snap = snapshot(this.run);
    if (!this.finished && isEnded(snap.phase)) {
      this.finish(snap.phase);
    }
    if (!isEnded(snap.phase)) {
      this.finished = false;
    }
    this.lastSnapshot = snap;
    this.syncViews(snap);
    this.updateHoverDisplay();
  }
}
