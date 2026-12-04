extends Node2D

signal target_mode_changed(tower: Node)

var tower_id := ""
var tier_index := 0
var cell := Vector2i.ZERO
var targeting_mode := 0
var kills := 0
var total_spent := 0
var selected := false
var cooldown := 0.0


func configure(id: String, grid_cell: Vector2i) -> void:
	tower_id = id
	cell = grid_cell
	tier_index = 0
	targeting_mode = 0
	kills = 0
	var data := TowerData.get_by_id(id)
	total_spent = int(data.get("cost", 0))
	position = HLRules.cell_to_world(cell.x, cell.y)
	queue_redraw()


func data() -> Dictionary:
	return TowerData.get_by_id(tower_id)


func tier_data() -> Dictionary:
	return TowerData.get_tier(tower_id, tier_index)


func current_damage() -> float:
	return float(tier_data().get("damage", data().get("damage", 0.0)))


func current_range() -> float:
	return float(tier_data().get("range", data().get("range", 0.0)))


func current_fire_rate() -> float:
	return float(tier_data().get("fire_rate", data().get("fire_rate", 1.0)))


func display_name() -> String:
	return String(tier_data().get("label", data().get("name", tower_id)))


func special_text() -> String:
	if float(data().get("splash_radius", 0.0)) > 0.0:
		return "Ground-only 48 px splash"
	if float(data().get("slow_factor", 1.0)) < 1.0:
		return "Slow ×0.55 for 2.2 s; stronger slow wins"
	if int(data().get("chain_jumps", 0)) > 0:
		return "Armour pierce; chains twice at ×0.7"
	return "Single target light bolt"


func next_upgrade_cost() -> int:
	if tier_index >= 2:
		return 0
	return HLRules.upgrade_cost(tower_id, tier_index + 1)


func upgrade() -> bool:
	if tier_index >= 2:
		return false
	var cost := next_upgrade_cost()
	if not HLApp.can_afford(cost):
		return false
	HLApp.spend(cost)
	total_spent += cost
	tier_index += 1
	queue_redraw()
	return true


func refund_value() -> int:
	return HLRules.sell_value(total_spent)


func cycle_targeting() -> void:
	targeting_mode = (targeting_mode + 1) % 5
	target_mode_changed.emit(self)


func set_selected(value: bool) -> void:
	selected = value
	queue_redraw()


func tick(dt: float, candidates: Array) -> Dictionary:
	cooldown = maxf(cooldown - dt, 0.0)
	if cooldown > 0.0:
		return {}
	var data_now := data()
	var in_range: Array = []
	var radius := current_range()
	for candidate in candidates:
		if not candidate is Dictionary:
			continue
		if not HLRules.can_target(bool(data_now.get("targets_air", false)), bool(candidate.get("flying", false))):
			continue
		if position.distance_to(candidate.get("position", Vector2.ZERO)) <= radius:
			in_range.append(candidate)
	if in_range.is_empty():
		return {}
	var target := HLRules.pick_target(in_range, targeting_mode,
		position, bool(data_now.get("targets_air", false)))
	if target.is_empty():
		return {}
	cooldown = 1.0 / maxf(current_fire_rate(), 0.01)
	return target


func _draw() -> void:
	if selected:
		var radius := current_range()
		draw_circle(Vector2.ZERO, radius, Color(HLUITheme.GOLD, 0.055))
		draw_arc(Vector2.ZERO, radius, 0, TAU, 72, Color(HLUITheme.GOLD, 0.72), 1.5, true)
		draw_arc(Vector2.ZERO, 20, 0, TAU, 32, HLUITheme.GOLD, 2.0, true)
	var color := _tower_color()
	match tower_id:
		"lantern":
			draw_rect(Rect2(Vector2(-3, -3), Vector2(6, 22)), HLUITheme.INK, true)
			draw_rect(Rect2(Vector2(-2, -3), Vector2(4, 20)), color, true)
			var diamond := PackedVector2Array([Vector2(0, -23), Vector2(11, -10),
				Vector2(0, -1), Vector2(-11, -10)])
			draw_colored_polygon(diamond, HLUITheme.GOLD)
			draw_circle(Vector2(0, -10), 3.0, HLUITheme.INK)
		"cider":
			draw_rect(Rect2(Vector2(-12, -8), Vector2(24, 25)), HLUITheme.INK, true)
			draw_rect(Rect2(Vector2(-10, -7), Vector2(20, 22)), color, true)
			draw_line(Vector2(-11, -3), Vector2(11, -3), HLUITheme.INK, 3.0)
			draw_line(Vector2(-11, 7), Vector2(11, 7), HLUITheme.INK, 3.0)
			draw_arc(Vector2(0, -8), 13, PI, TAU, 16, HLUITheme.AMBER, 3.0, true)
		"frost":
			var bell := PackedVector2Array([Vector2(-15, 13), Vector2(-9, -13),
				Vector2(9, -13), Vector2(15, 13)])
			draw_colored_polygon(bell, HLUITheme.INK)
			var inner := PackedVector2Array([Vector2(-12, 11), Vector2(-7, -10),
				Vector2(7, -10), Vector2(12, 11)])
			draw_colored_polygon(inner, color)
			draw_circle(Vector2(0, 17), 4.0, HLUITheme.SNOW)
			draw_arc(Vector2.ZERO, 21, 0.1, TAU - 0.1, 32, Color(color, 0.8), 1.5, true)
		"spear":
			draw_line(Vector2(-15, 17), Vector2(14, -17), HLUITheme.INK, 7.0)
			draw_line(Vector2(-13, 15), Vector2(12, -15), color, 3.0)
			var tip := PackedVector2Array([Vector2(12, -15), Vector2(3, -18), Vector2(10, -7)])
			draw_colored_polygon(tip, HLUITheme.SNOW)
			draw_colored_polygon(PackedVector2Array([Vector2(-3, 0), Vector2(7, -4), Vector2(-2, 8)]),
				HLUITheme.BLOOD)
	for i in tier_index + 1:
		draw_circle(Vector2(-9 + i * 9, 19), 2.2, HLUITheme.GOLD)


func _tower_color() -> Color:
	match tower_id:
		"cider":
			return HLUITheme.AMBER
		"frost":
			return HLUITheme.CYAN
		"spear":
			return Color("#dfe7f5")
		_:
			return HLUITheme.GOLD
