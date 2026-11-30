/**
 * Placed towers.
 *
 * Towers draw at the bottom centre of their cell with origin `(0.5, 1)` so the sprite rises
 * into the rows above. Depth follows the ground line for a natural overlap with enemies. The
 * range ring and the selected ring are shared graphics objects, redrawn only when the
 * selection or hover changes.
 *
 * Feel: a soft contact shadow grounds every tower, a shot kicks the sprite two to three
 * pixels away from the shot, a build or upgrade pops the scale with a back ease, and an
 * upgrade sends one soft pulse out along the range ring.
 */

import Phaser from 'phaser';
import { PALETTE, TILE, cellToWorld } from '../../game/config';
import type { TowerSnapshot } from '../../game/types';
import { hexToInt, towerTexture } from './assets';

const DEPTH_RANGE = 4;
/** Above units, so the selected cell reads even when a tall tower covers it. */
const DEPTH_SELECTION = 900;
/** Just above terrain, below every unit. */
const DEPTH_SHADOW = 8;

const RANGE_FILL = hexToInt(PALETTE.lanternGold);
const RANGE_STROKE = hexToInt(PALETTE.lanternGold);
const SELECTION = hexToInt(PALETTE.hearthAmber);
const SHADOW = hexToInt(PALETTE.ink);

/** Recoil distance in pixels and return time in seconds. */
const RECOIL_PX = 3;
const RECOIL_TIME = 0.14;
/** Build pop time in seconds. */
const POP_TIME = 0.22;
/** Soft range pulse after an upgrade. */
const PULSE_TIME = 0.6;

interface TowerView {
  image: Phaser.GameObjects.Image;
  typeId: string;
  tier: number;
  baseX: number;
  baseY: number;
  recoilX: number;
  recoilY: number;
  recoilAge: number;
  popAge: number;
}

export interface TowerRendererOptions {
  /** True when motion should be reduced. */
  reduced?: () => boolean;
}

/** Ease-out back: overshoots past 1, then settles. */
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class TowerRenderer {
  private readonly scene: Phaser.Scene;
  private readonly reduced: () => boolean;
  private readonly views = new Map<string, TowerView>();
  private readonly seen = new Set<string>();
  private readonly pendingPops = new Set<string>();
  private readonly range: Phaser.GameObjects.Graphics;
  private readonly selection: Phaser.GameObjects.Graphics;
  private readonly shadows: Phaser.GameObjects.Graphics;
  private selectedId: string | null = null;
  private rangeTowerId: string | null = null;
  private rangePulseAt = Number.NEGATIVE_INFINITY;

  constructor(scene: Phaser.Scene, options: TowerRendererOptions = {}) {
    this.scene = scene;
    this.reduced = options.reduced ?? (() => false);
    this.shadows = scene.add.graphics().setDepth(DEPTH_SHADOW);
    this.range = scene.add.graphics().setDepth(DEPTH_RANGE);
    this.selection = scene.add.graphics().setDepth(DEPTH_SELECTION);
  }

  /** Add, update and remove tower sprites to match the snapshot. */
  sync(towers: readonly TowerSnapshot[]): void {
    const seen = this.seen;
    seen.clear();
    this.shadows.clear();
    for (const tower of towers) {
      seen.add(tower.id);
      const bottom = cellToWorld(tower.cell);
      const x = bottom.x;
      const y = bottom.y + TILE / 2;
      const depth = Math.round(y);
      let view = this.views.get(tower.id);
      if (!view) {
        const image = this.scene.add
          .image(x, y, towerTexture(tower.typeId, tower.tier))
          .setOrigin(0.5, 1)
          .setDepth(depth);
        const pop = this.pendingPops.delete(tower.id) ? 0 : POP_TIME;
        view = {
          image,
          typeId: tower.typeId,
          tier: tower.tier,
          baseX: x,
          baseY: y,
          recoilX: 0,
          recoilY: 0,
          recoilAge: RECOIL_TIME,
          popAge: pop,
        };
        this.views.set(tower.id, view);
      } else {
        view.baseX = x;
        view.baseY = y;
        view.image.setPosition(x + view.recoilX, y + view.recoilY).setDepth(depth);
        if (view.tier !== tower.tier || view.typeId !== tower.typeId) {
          view.image.setTexture(towerTexture(tower.typeId, tower.tier));
          view.tier = tower.tier;
          view.typeId = tower.typeId;
        }
      }

      // A soft contact shadow at the tower base.
      this.shadows.fillStyle(SHADOW, 0.22);
      this.shadows.fillEllipse(x, y - 4, 26, 8);
      this.shadows.fillStyle(SHADOW, 0.12);
      this.shadows.fillEllipse(x, y - 6, 34, 10);
    }

    for (const [id, view] of this.views) {
      if (seen.has(id)) {
        continue;
      }
      view.image.destroy();
      this.views.delete(id);
      if (this.selectedId === id) {
        this.selectedId = null;
      }
      if (this.rangeTowerId === id) {
        this.rangeTowerId = null;
      }
    }

    this.drawSelection(towers);
  }

  /**
   * Advance the recoil, build pop and range pulse. Positions are applied here so the
   * per-frame `sync` never fights the offsets.
   */
  update(dt: number): void {
    const motion = !this.reduced();
    for (const view of this.views.values()) {
      let x = view.baseX;
      let y = view.baseY;
      let scale = 1;

      if (view.recoilAge < RECOIL_TIME) {
        view.recoilAge = Math.min(RECOIL_TIME, view.recoilAge + dt);
        const hold = 1 - view.recoilAge / RECOIL_TIME;
        x += view.recoilX * hold;
        y += view.recoilY * hold;
      }

      if (view.popAge < POP_TIME) {
        view.popAge = Math.min(POP_TIME, view.popAge + dt);
        if (motion) {
          const t = view.popAge / POP_TIME;
          scale = 0.78 + 0.22 * easeOutBack(t);
        }
      }

      view.image.setPosition(x, y).setScale(scale);
    }
  }

  /** Remember the selected tower. The ring is drawn on the next sync. */
  setSelected(id: string | null): void {
    this.selectedId = id;
  }

  /** Kick a tower away from the shot direction. */
  recoil(towerId: string, angle: number): void {
    const view = this.views.get(towerId);
    if (!view || this.reduced()) {
      return;
    }
    view.recoilX = -Math.cos(angle) * RECOIL_PX;
    view.recoilY = -Math.sin(angle) * RECOIL_PX;
    view.recoilAge = 0;
  }

  /** Pop a tower on build or upgrade. Works before the view exists. */
  pop(towerId: string): void {
    if (this.reduced()) {
      return;
    }
    const view = this.views.get(towerId);
    if (view) {
      view.popAge = 0;
      return;
    }
    this.pendingPops.add(towerId);
  }

  /** Send one soft pulse out along the shown range ring when this tower was upgraded. */
  pulseRange(towerId: string): void {
    if (this.rangeTowerId === towerId) {
      this.rangePulseAt = performance.now();
    }
  }

  /** Draw the range ring for one tower, or clear it when `tower` is null. */
  showRange(tower: TowerSnapshot | null): void {
    this.range.clear();
    if (!tower) {
      this.rangeTowerId = null;
      return;
    }
    this.rangeTowerId = tower.id;
    const centre = cellToWorld(tower.cell);
    this.range.fillStyle(RANGE_FILL, 0.09);
    this.range.fillCircle(centre.x, centre.y, tower.range);
    this.range.lineStyle(1.5, RANGE_STROKE, 0.75);
    this.range.strokeCircle(centre.x, centre.y, tower.range);

    if (this.reduced()) {
      return;
    }
    const elapsed = (performance.now() - this.rangePulseAt) / 1000;
    if (Number.isFinite(elapsed) && elapsed < PULSE_TIME) {
      const t = Math.max(0, elapsed) / PULSE_TIME;
      this.range.lineStyle(2.5, RANGE_STROKE, 0.7 * (1 - t));
      this.range.strokeCircle(centre.x, centre.y, tower.range + 8 * t);
    }
  }

  /** Remove every tower sprite. Used by a restart. */
  clear(): void {
    for (const view of this.views.values()) {
      view.image.destroy();
    }
    this.views.clear();
    this.pendingPops.clear();
    this.selectedId = null;
    this.rangeTowerId = null;
    this.rangePulseAt = Number.NEGATIVE_INFINITY;
    this.range.clear();
    this.selection.clear();
    this.shadows.clear();
  }

  private drawSelection(towers: readonly TowerSnapshot[]): void {
    this.selection.clear();
    if (!this.selectedId) {
      return;
    }
    const tower = towers.find((entry) => entry.id === this.selectedId);
    if (!tower) {
      return;
    }
    const centre = cellToWorld(tower.cell);
    const left = centre.x - TILE / 2 - 2;
    const top = centre.y - TILE / 2 - 2;
    this.selection.fillStyle(SELECTION, 0.1);
    this.selection.fillRect(left, top, TILE + 4, TILE + 4);
    this.selection.lineStyle(2.5, SELECTION, 1);
    this.selection.strokeRect(left, top, TILE + 4, TILE + 4);
  }
}
