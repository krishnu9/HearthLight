/**
 * Towers firing, projectiles, damage, armour, splash, chain jumps and slow effects.
 *
 * Damage stays a float internally. Events and snapshots expose that float; the UI may round
 * it for display. Armour is `damage * (1 - armor)`, clamped at zero, and `armorPierce`
 * skips it. A ground-only tower never damages a flying enemy, splash included.
 */

import { cellToWorld } from '../config';
import type { SlowEffect, TowerDef, TowerTier, Vec2 } from '../types';
import {
  clamp,
  distance,
  moveToward,
  nextProjectileId,
  type EnemyInternal,
  type ProjectileInternal,
  type RunInternal,
  type TickEvents,
} from './internal';
import { pickTarget, type TargetCandidate } from './targeting';

/** A live slow state on one enemy. */
export interface SlowState {
  factor: number;
  remaining: number;
}

/**
 * Merge an incoming slow into the current state.
 *
 * The strongest factor wins and the longest remaining time wins. `emit` is true when the
 * effect is applied for the first time or when it improves the current state.
 */
export function combineSlow(
  current: SlowState,
  effect: SlowEffect,
): { next: SlowState; emit: boolean } {
  const factor = clamp(effect.factor, 0.01, 1);
  const duration = Math.max(0, effect.duration);
  if (duration <= 0) {
    return { next: { ...current }, emit: false };
  }
  if (current.remaining <= 0) {
    return { next: { factor, remaining: duration }, emit: true };
  }
  const nextFactor = Math.min(current.factor, factor);
  const nextRemaining = Math.max(current.remaining, duration);
  const improved =
    nextFactor < current.factor - 1e-9 ||
    nextRemaining > current.remaining + 1e-9;
  return {
    next: { factor: nextFactor, remaining: nextRemaining },
    emit: improved,
  };
}

/** Apply a slow and emit `slow` when it is applied or refreshed. */
export function applySlowEffect(
  enemy: EnemyInternal,
  effect: SlowEffect,
  out: TickEvents,
): void {
  const merged = combineSlow(
    { factor: enemy.slowFactor, remaining: enemy.slowRemaining },
    effect,
  );
  enemy.slowFactor = merged.next.factor;
  enemy.slowRemaining = merged.next.remaining;
  if (merged.emit) {
    out.slow.push({
      type: 'slow',
      enemyId: enemy.id,
      x: enemy.pos.x,
      y: enemy.pos.y,
      factor: enemy.slowFactor,
      duration: enemy.slowRemaining,
    });
  }
}

/** The current tier line for a tower, or null when the data is incomplete. */
export function towerTier(def: TowerDef, tier: number): TowerTier | null {
  const line = def.tiers[tier - 1];
  return line ?? null;
}

/** Pick a target for one tower using its mode. Filtering happens here. */
export function selectTarget(
  run: RunInternal,
  tower: { cell: { c: number; r: number }; targeting: 'first' | 'last' | 'closest' | 'strongest' | 'weakest' },
  range: number,
  def: TowerDef,
): EnemyInternal | null {
  const centre = cellToWorld(tower.cell);
  const candidates: TargetCandidate[] = [];
  for (const enemy of run.enemies) {
    if (!def.targetsAir && enemy.flying) {
      continue;
    }
    if (distance(centre, enemy.pos) > range) {
      continue;
    }
    candidates.push({
      id: enemy.id,
      progress: enemy.progress,
      hp: enemy.hp,
      x: enemy.pos.x,
      y: enemy.pos.y,
    });
  }
  const best = pickTarget(candidates, tower.targeting, centre);
  if (!best) {
    return null;
  }
  return run.enemies.find((enemy) => enemy.id === best.id) ?? null;
}

/** The projectile kind used by events and snapshots: `TowerDef.projectileKey` minus `proj.`. */
export function projectileKind(projectileKey: string): string {
  return projectileKey.startsWith('proj.')
    ? projectileKey.slice(5)
    : projectileKey;
}

/** Fire one shot at `target` and record it. */
function fire(
  run: RunInternal,
  towerId: string,
  typeId: string,
  def: TowerDef,
  tier: TowerTier,
  cell: { c: number; r: number },
  target: EnemyInternal,
  out: TickEvents,
): void {
  const centre = cellToWorld(cell);
  const kind = projectileKind(def.projectileKey);
  const angle = Math.atan2(
    target.pos.y - centre.y,
    target.pos.x - centre.x,
  );
  const slow = def.slow
    ? { factor: def.slow.factor, duration: def.slow.duration }
    : null;
  const projectile: ProjectileInternal = {
    id: nextProjectileId(run),
    kind,
    towerId,
    typeId,
    targetId: target.id,
    pos: { x: centre.x, y: centre.y },
    angle,
    speed: Math.max(1, def.projectileSpeed),
    damage: tier.damage,
    splashRadius: Math.max(0, def.splashRadius ?? 0),
    armorPierce: Boolean(def.armorPierce),
    chainJumps: Math.max(0, Math.floor(def.chain?.jumps ?? 0)),
    chainFalloff: clamp(def.chain?.falloff ?? 1, 0, 1),
    chainRange: tier.range,
    targetsAir: Boolean(def.targetsAir),
    slow,
    lastKnown: { x: target.pos.x, y: target.pos.y },
  };
  run.projectiles.push(projectile);
  out.fired.push({
    type: 'towerFired',
    towerId,
    typeId,
    projectileKind: kind,
    x: centre.x,
    y: centre.y,
    angle,
    targetId: target.id,
  });
}

/** Tick cooldowns and fire every tower that is ready and has a target. */
export function updateTowers(
  run: RunInternal,
  dt: number,
  out: TickEvents,
): void {
  for (const tower of run.towers) {
    tower.cooldown = Math.max(0, tower.cooldown - dt);
    if (run.phase !== 'wave' || tower.cooldown > 0) {
      continue;
    }
    const def = run.towerDefs.get(tower.typeId);
    if (!def) {
      continue;
    }
    const tier = towerTier(def, tower.tier);
    if (!tier) {
      continue;
    }
    const target = selectTarget(run, tower, tier.range, def);
    if (!target) {
      continue;
    }
    fire(
      run,
      tower.id,
      tower.typeId,
      def,
      tier,
      tower.cell,
      target,
      out,
    );
    tower.cooldown = 1 / Math.max(tier.fireRate, 1e-6);
  }
}

/** Remove a dead enemy, pay its bounty and credit the firing tower. */
function killEnemy(
  run: RunInternal,
  victim: EnemyInternal,
  out: TickEvents,
  towerId: string,
  byId: Map<string, EnemyInternal>,
): void {
  const def = run.enemyDefs.get(victim.typeId);
  const bounty = Math.max(0, def?.bounty ?? 0);
  run.gold += bounty;
  run.stats.kills += 1;
  const tower = run.towers.find((entry) => entry.id === towerId);
  if (tower) {
    tower.kills += 1;
  }
  byId.delete(victim.id);
  run.enemies = run.enemies.filter((enemy) => enemy.id !== victim.id);
  out.kill.push({
    type: 'kill',
    enemyId: victim.id,
    typeId: victim.typeId,
    x: victim.pos.x,
    y: victim.pos.y,
    bounty,
  });
  for (const projectile of run.projectiles) {
    if (projectile.targetId === victim.id) {
      projectile.targetId = null;
    }
  }
}

/** Apply one damage instance to one enemy. Returns true when the enemy died. */
function applyHit(
  run: RunInternal,
  projectile: ProjectileInternal,
  victim: EnemyInternal,
  rawDamage: number,
  out: TickEvents,
  byId: Map<string, EnemyInternal>,
): boolean {
  const def = run.enemyDefs.get(victim.typeId);
  const armor = projectile.armorPierce
    ? 0
    : clamp(def?.armor ?? 0, 0, 1);
  const damage = Math.max(0, rawDamage * (1 - armor));
  victim.hp -= damage;
  out.hit.push({
    type: 'hit',
    projectileKind: projectile.kind,
    enemyId: victim.id,
    x: victim.pos.x,
    y: victim.pos.y,
    damage,
  });
  if (projectile.slow && victim.hp > 0) {
    applySlowEffect(victim, projectile.slow, out);
  }
  if (victim.hp <= 0) {
    killEnemy(run, victim, out, projectile.towerId, byId);
    return true;
  }
  return false;
}

/** Nearest valid enemy for a chain jump, with the documented tie-break. */
function nearestChainTarget(
  byId: Map<string, EnemyInternal>,
  alreadyHit: ReadonlySet<string>,
  from: Vec2,
  range: number,
  targetsAir: boolean,
): EnemyInternal | null {
  let best: EnemyInternal | null = null;
  let bestDistance = Infinity;
  for (const enemy of byId.values()) {
    if (enemy.hp <= 0 || alreadyHit.has(enemy.id)) {
      continue;
    }
    if (!targetsAir && enemy.flying) {
      continue;
    }
    const span = distance(from, enemy.pos);
    if (span > range) {
      continue;
    }
    if (!best) {
      best = enemy;
      bestDistance = span;
      continue;
    }
    if (span < bestDistance - 1e-9) {
      best = enemy;
      bestDistance = span;
      continue;
    }
    if (Math.abs(span - bestDistance) <= 1e-9) {
      if (enemy.progress > best.progress + 1e-9) {
        best = enemy;
      } else if (
        Math.abs(enemy.progress - best.progress) <= 1e-9 &&
        enemy.id < best.id
      ) {
        best = enemy;
      }
    }
  }
  return best;
}

/**
 * Resolve a projectile at its impact point.
 *
 * Splash damages every targetable enemy within `splashRadius`. Chain then jumps to the
 * nearest not-yet-hit enemy within the tower's range of the last hit, up to `jumps` extra
 * targets, with damage multiplied by `falloff` per jump.
 */
function impactProjectile(
  run: RunInternal,
  projectile: ProjectileInternal,
  target: EnemyInternal | null,
  out: TickEvents,
  byId: Map<string, EnemyInternal>,
): void {
  const point: Vec2 = target
    ? { x: target.pos.x, y: target.pos.y }
    : { x: projectile.lastKnown.x, y: projectile.lastKnown.y };
  const hit = new Set<string>();
  if (projectile.splashRadius > 0) {
    const victims = run.enemies
      .filter(
        (enemy) =>
          enemy.hp > 0 &&
          distance(enemy.pos, point) <= projectile.splashRadius &&
          (projectile.targetsAir || !enemy.flying),
      )
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const victim of victims) {
      if (victim.hp <= 0) {
        continue;
      }
      applyHit(run, projectile, victim, projectile.damage, out, byId);
      hit.add(victim.id);
    }
  } else if (target && target.hp > 0) {
    applyHit(run, projectile, target, projectile.damage, out, byId);
    hit.add(target.id);
  }
  if (projectile.chainJumps <= 0 || hit.size === 0) {
    return;
  }
  let lastPoint: Vec2 = point;
  let damage = projectile.damage;
  for (let jump = 0; jump < projectile.chainJumps; jump += 1) {
    const next = nearestChainTarget(
      byId,
      hit,
      lastPoint,
      projectile.chainRange,
      projectile.targetsAir,
    );
    if (!next) {
      break;
    }
    damage *= projectile.chainFalloff;
    applyHit(run, projectile, next, damage, out, byId);
    hit.add(next.id);
    lastPoint = { x: next.pos.x, y: next.pos.y };
  }
}

/** Move every projectile, then resolve impacts. */
export function updateProjectiles(
  run: RunInternal,
  dt: number,
  out: TickEvents,
): void {
  if (run.projectiles.length === 0) {
    return;
  }
  const byId = new Map<string, EnemyInternal>();
  for (const enemy of run.enemies) {
    byId.set(enemy.id, enemy);
  }
  const survivors: ProjectileInternal[] = [];
  for (const projectile of run.projectiles) {
    const target = projectile.targetId
      ? byId.get(projectile.targetId) ?? null
      : null;
    if (target) {
      projectile.lastKnown = { x: target.pos.x, y: target.pos.y };
    } else {
      projectile.targetId = null;
    }
    const goal: Vec2 = target ? target.pos : projectile.lastKnown;
    const targetDef = target ? run.enemyDefs.get(target.typeId) : undefined;
    const hitRadius = target
      ? Math.max(0, targetDef?.radius ?? 10) + 2
      : 2;
    const toGo = distance(projectile.pos, goal);
    if (toGo <= hitRadius) {
      projectile.pos = { x: goal.x, y: goal.y };
      impactProjectile(run, projectile, target, out, byId);
      continue;
    }
    const step = Math.max(0, projectile.speed * dt);
    if (step >= toGo) {
      projectile.pos = { x: goal.x, y: goal.y };
      impactProjectile(run, projectile, target, out, byId);
      continue;
    }
    projectile.angle = Math.atan2(goal.y - projectile.pos.y, goal.x - projectile.pos.x);
    projectile.pos = moveToward(projectile.pos, goal, step);
    if (distance(projectile.pos, goal) <= hitRadius) {
      impactProjectile(run, projectile, target, out, byId);
      continue;
    }
    survivors.push(projectile);
  }
  run.projectiles = survivors;
}
