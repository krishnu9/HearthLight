class_name TargetingRules
extends RefCounted

## Pure target selection over the shared enemy-candidate shape.

enum Mode {FIRST, LAST, CLOSEST, STRONGEST, WEAKEST}


static func pick_target(
	candidates: Array,
	mode: int,
	tower_pos: Vector2,
	targets_air: bool
) -> Dictionary:
	if mode < Mode.FIRST or mode > Mode.WEAKEST:
		return {}

	var best: Dictionary = {}
	var best_primary := 0.0
	for candidate in candidates:
		if not (candidate is Dictionary):
			continue
		var entry: Dictionary = candidate
		if bool(entry.get("flying", false)) and not targets_air:
			continue

		var primary := 0.0
		match mode:
			Mode.FIRST, Mode.LAST:
				primary = float(entry.get("progress", 0.0))
			Mode.CLOSEST:
				var position: Vector2 = entry.get("position", Vector2.ZERO)
				primary = tower_pos.distance_to(position)
			Mode.STRONGEST, Mode.WEAKEST:
				primary = float(entry.get("hp", 0.0))

		if best.is_empty():
			best = entry
			best_primary = primary
		elif _is_better(primary, entry, best_primary, best, mode):
			best = entry
			best_primary = primary
	return best


static func _is_better(
	primary: float,
	candidate: Dictionary,
	best_primary: float,
	best: Dictionary,
	mode: int
) -> bool:
	if mode == Mode.LAST or mode == Mode.WEAKEST or mode == Mode.CLOSEST:
		if primary < best_primary:
			return true
		if primary > best_primary:
			return false
	else:
		if primary > best_primary:
			return true
		if primary < best_primary:
			return false

	var candidate_progress := float(candidate.get("progress", 0.0))
	var best_progress := float(best.get("progress", 0.0))
	if candidate_progress > best_progress:
		return true
	if candidate_progress < best_progress:
		return false
	return int(candidate.get("id", 0)) < int(best.get("id", 0))
