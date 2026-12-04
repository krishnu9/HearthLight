extends RefCounted
class_name HLRules

## Presentation-facing adapter over the frozen rules API. This is a thin,
## direct-delegation wrapper: every method maps to the owning rule class and
## supplies no fallback implementation of its own.


enum Mode { FIRST, LAST, CLOSEST, STRONGEST, WEAKEST }


# ---------------------------------------------------------------- path rules

static func cell_to_world(c: int, r: int) -> Vector2:
	return PathRules.cell_to_world(c, r)


static func lane_waypoints(lane_id: String) -> Array[Vector2]:
	return PathRules.lane_waypoints(lane_id)


static func lane_length(lane_id: String) -> float:
	return PathRules.lane_length(lane_id)


static func progress_at(lane_id: String, pos: Vector2) -> float:
	return PathRules.progress_at(lane_id, pos)


# ----------------------------------------------------------- targeting rules

static func pick_target(candidates: Array, mode: int, tower_pos: Vector2, targets_air: bool) -> Dictionary:
	return TargetingRules.pick_target(candidates, mode, tower_pos, targets_air)


# ------------------------------------------------------------- economy rules

static func sell_value(total_spent: int) -> int:
	return EconomyRules.sell_value(total_spent)


static func early_call_bonus(seconds_skipped: float) -> int:
	return EconomyRules.early_call_bonus(seconds_skipped)


static func wave_clear_bonus(wave: int) -> int:
	return EconomyRules.wave_clear_bonus(wave)


static func upgrade_cost(tower_id: String, to_tier: int) -> int:
	return EconomyRules.upgrade_cost(tower_id, to_tier)


# -------------------------------------------------------------- combat rules

static func apply_damage(damage: float, armor: float, armor_pierce: bool) -> float:
	return CombatRules.apply_damage(damage, armor, armor_pierce)


static func can_target(tower_targets_air: bool, enemy_flying: bool) -> bool:
	return CombatRules.can_target(tower_targets_air, enemy_flying)


static func slow_apply(current_factor: float, new_factor: float) -> bool:
	return CombatRules.slow_apply(current_factor, new_factor)


static func chain_hits(primary: Dictionary, enemies: Array, jumps: int, falloff: float) -> Array:
	return CombatRules.chain_hits(primary, enemies, jumps, falloff)


static func splash_targets(impact: Vector2, enemies: Array, radius: float, targets_air: bool) -> Array:
	return CombatRules.splash_targets(impact, enemies, radius, targets_air)


# ---------------------------------------------------------------- wave rules

static func wave_total() -> int:
	return WaveRules.total()


static func story_beat(wave: int) -> String:
	return WaveRules.story_beat(wave)


static func is_breather(wave: int) -> bool:
	return WaveRules.is_breather(wave)


static func is_boss_wave(wave: int) -> bool:
	return WaveRules.is_boss_wave(wave)


# ---------------------------------------------------------------- save rules

static func new_save_record() -> Dictionary:
	return SaveRules.new_record()


static func save_serialize(record: Dictionary) -> String:
	return SaveRules.serialize(record)


static func save_deserialize(text: String) -> Dictionary:
	# SaveRules.deserialize does not reject versions, so the facade keeps the
	# version-1 guard that ADR-0005 requires on the presentation path.
	var parsed: Variant = JSON.parse_string(text)
	if not (parsed is Dictionary):
		return SaveRules.new_record()
	var record: Dictionary = parsed
	if int(record.get("version", -1)) != 1:
		return SaveRules.new_record()
	return SaveRules.deserialize(text)


static func sanitize_save(record: Dictionary) -> Dictionary:
	return SaveRules.sanitize(record)
