class_name CombatRules
extends RefCounted

## Pure damage, targeting eligibility, slow, chain and splash rules.


static func apply_damage(damage: float, armor: float, armor_pierce: bool) -> float:
	if armor_pierce:
		return damage
	return damage * (1.0 - clampf(armor, 0.0, 1.0))


static func can_target(tower_targets_air: bool, enemy_flying: bool) -> bool:
	return tower_targets_air or not enemy_flying


static func slow_apply(current_factor: float, new_factor: float) -> bool:
	return new_factor < current_factor


static func chain_hits(
	primary: Dictionary,
	enemies: Array,
	jumps: int,
	falloff: float
) -> Array:
	var hits: Array = []
	if primary.is_empty():
		return hits

	var primary_id := int(primary.get("id", 0))
	var damage := float(primary.get("damage", 0.0))
	var current_position: Vector2 = primary.get("position", Vector2.ZERO)
	hits.append({"id": primary_id, "damage": damage})

	var hit_ids: Dictionary = {primary_id: true}
	for _jump in range(maxi(jumps, 0)):
		var nearest: Dictionary = {}
		var nearest_distance := INF
		for enemy in enemies:
			if not (enemy is Dictionary):
				continue
			var candidate: Dictionary = enemy
			var candidate_id := int(candidate.get("id", 0))
			if hit_ids.has(candidate_id):
				continue
			var candidate_position: Vector2 = candidate.get("position", Vector2.ZERO)
			var distance := current_position.distance_squared_to(candidate_position)
			if distance < nearest_distance:
				nearest_distance = distance
				nearest = candidate

		if nearest.is_empty():
			break
		damage *= falloff
		var nearest_id := int(nearest.get("id", 0))
		hits.append({"id": nearest_id, "damage": damage})
		hit_ids[nearest_id] = true
		current_position = nearest.get("position", Vector2.ZERO)

	return hits


static func splash_targets(
	impact: Vector2,
	enemies: Array,
	radius: float,
	targets_air: bool
) -> Array:
	var result: Array = []
	if radius < 0.0:
		return result

	var radius_squared := radius * radius
	for enemy in enemies:
		if not (enemy is Dictionary):
			continue
		var candidate: Dictionary = enemy
		if bool(candidate.get("flying", false)) and not targets_air:
			continue
		var position: Vector2 = candidate.get("position", Vector2.ZERO)
		if impact.distance_squared_to(position) <= radius_squared:
			result.append(candidate)
	return result
