extends Node2D

var enemy_id := 0
var type_id := ""
var lane_id := ""
var data: Dictionary = {}
var waypoints: Array[Vector2] = []
var distance := 0.0
var route_length := 1.0
var hp := 1.0
var max_hp := 1.0
var slow_factor := 1.0
var slow_time := 0.0
var facing := Vector2.RIGHT
var leaked := false


func setup(id: int, kind: String, lane: String, path: Array[Vector2], start_distance := 0.0) -> void:
	enemy_id = id
	type_id = kind
	lane_id = lane
	data = EnemyData.get_by_id(kind)
	waypoints = path.duplicate()
	max_hp = float(data.get("hp", 1.0))
	hp = max_hp
	route_length = maxf(_measure_path(), 1.0)
	distance = clampf(start_distance, 0.0, route_length)
	position = sample_position(distance)
	z_index = 6
	queue_redraw()


func speed() -> float:
	return float(data.get("speed", 50.0))


func armor() -> float:
	return float(data.get("armor", 0.0))


func flying() -> bool:
	return bool(data.get("flying", false))


func bounty() -> int:
	return int(data.get("bounty", 0))


func windows_cost() -> int:
	return int(data.get("windows_cost", 1))


func is_boss() -> bool:
	return type_id == "horned-hunter"


func progress() -> float:
	return HLRules.progress_at(lane_id, position)


func advance(dt: float) -> bool:
	if slow_time > 0.0:
		slow_time = maxf(slow_time - dt, 0.0)
		if slow_time <= 0.0:
			slow_factor = 1.0
	var old_pos := position
	distance += speed() * slow_factor * dt
	if distance >= route_length:
		position = sample_position(route_length)
		leaked = true
		return true
	position = sample_position(distance)
	if old_pos.distance_squared_to(position) > 0.0001:
		facing = (position - old_pos).normalized()
	queue_redraw()
	return false


func take_damage(raw_damage: float, pierce: bool) -> bool:
	var dealt := HLRules.apply_damage(raw_damage, armor(), pierce)
	hp = maxf(hp - dealt, 0.0)
	queue_redraw()
	return hp <= 0.0


func apply_slow(factor: float, duration: float) -> void:
	if HLRules.slow_apply(slow_factor, factor):
		slow_factor = factor
		slow_time = maxf(duration, 0.0)
		queue_redraw()


func sample_position(at_distance: float) -> Vector2:
	if waypoints.is_empty():
		return Vector2.ZERO
	if waypoints.size() == 1:
		return waypoints[0]
	var remaining := clampf(at_distance, 0.0, route_length)
	for i in range(1, waypoints.size()):
		var a := waypoints[i - 1]
		var b := waypoints[i]
		var seg := a.distance_to(b)
		if remaining <= seg:
			return a.lerp(b, remaining / maxf(seg, 0.001))
		remaining -= seg
	return waypoints[waypoints.size() - 1]


func _measure_path() -> float:
	var total := 0.0
	for i in range(1, waypoints.size()):
		total += waypoints[i - 1].distance_to(waypoints[i])
	return total


func _draw() -> void:
	var reduced := SaveService.reduced_motion()
	var bob := 0.0
	if flying() and not reduced:
		bob = sin(distance * 0.08 + float(enemy_id)) * 3.0
	var origin := Vector2(0, bob)
	var color := _enemy_color()
	match type_id:
		"barghest":
			draw_colored_polygon(PackedVector2Array([
				origin + Vector2(-15, 6), origin + Vector2(-8, -7), origin + Vector2(2, -10),
				origin + Vector2(12, 2), origin + Vector2(16, 8), origin + Vector2(3, 9),
				origin + Vector2(-9, 10)]), color)
			draw_line(origin + Vector2(-11, 6), origin + Vector2(-16, 13), HLUITheme.INK, 2.5)
			draw_circle(origin + Vector2(8, -4), 1.8, HLUITheme.GOLD)
		"night-rider":
			draw_circle(origin + Vector2(-3, 0), 7.0, HLUITheme.IRON)
			draw_colored_polygon(PackedVector2Array([
				origin + Vector2(-13, 8), origin + Vector2(4, -13), origin + Vector2(14, -3),
				origin + Vector2(7, 9)]), color)
			draw_line(origin + Vector2(-11, 10), origin + Vector2(13, 10), HLUITheme.INK, 3.0)
			draw_circle(origin + Vector2(6, -9), 2.0, HLUITheme.BLOOD)
		"goblin":
			draw_circle(origin + Vector2(0, 0), 7.0, color)
			draw_colored_polygon(PackedVector2Array([origin + Vector2(-7, 1), origin + Vector2(-14, -6),
				origin + Vector2(-6, -7)]), Color("#36512f"))
			draw_line(origin + Vector2(-3, 6), origin + Vector2(-5, 12), HLUITheme.INK, 2.5)
			draw_line(origin + Vector2(3, 6), origin + Vector2(5, 12), HLUITheme.INK, 2.5)
		"banshee":
			draw_arc(origin + Vector2(-10, -2), 9, -1.2, 1.8, 14, HLUITheme.SNOW, 2.0, true)
			draw_arc(origin + Vector2(10, -2), 9, 1.3, 4.3, 14, HLUITheme.SNOW, 2.0, true)
			draw_colored_polygon(PackedVector2Array([origin + Vector2(-7, -11),
				origin + Vector2(7, -11), origin + Vector2(10, 7), origin + Vector2(0, 16),
				origin + Vector2(-10, 7)]), color)
			draw_circle(origin + Vector2(-3, -3), 1.4, HLUITheme.INK)
			draw_circle(origin + Vector2(3, -3), 1.4, HLUITheme.INK)
		"barrow-knight":
			draw_rect(Rect2(origin + Vector2(-8, -11), Vector2(17, 23)), HLUITheme.INK, true)
			draw_rect(Rect2(origin + Vector2(-6, -9), Vector2(13, 19)), color, true)
			draw_colored_polygon(PackedVector2Array([origin + Vector2(-10, 2),
				origin + Vector2(-1, -1), origin + Vector2(-2, 12), origin + Vector2(-11, 12)]),
				HLUITheme.BLOOD)
			draw_line(origin + Vector2(10, 13), origin + Vector2(18, -12), HLUITheme.SNOW, 2.0)
		"horned-hunter":
			draw_circle(origin + Vector2(0, -2), 12.0, HLUITheme.INK)
			draw_colored_polygon(PackedVector2Array([origin + Vector2(-12, 6),
				origin + Vector2(0, -18), origin + Vector2(13, 7), origin + Vector2(5, 16),
				origin + Vector2(-7, 15)]), color)
			draw_line(origin + Vector2(-8, -10), origin + Vector2(-18, -24), HLUITheme.SNOW, 2.5)
			draw_line(origin + Vector2(-14, -20), origin + Vector2(-24, -17), HLUITheme.SNOW, 2.0)
			draw_line(origin + Vector2(8, -10), origin + Vector2(18, -24), HLUITheme.SNOW, 2.5)
			draw_line(origin + Vector2(14, -20), origin + Vector2(24, -17), HLUITheme.SNOW, 2.0)
			draw_circle(origin + Vector2(-4, -2), 2.0, HLUITheme.BLOOD)
			draw_circle(origin + Vector2(4, -2), 2.0, HLUITheme.BLOOD)
	_draw_health(origin)
	if slow_time > 0.0:
		for i in range(6):
			var angle := TAU * float(i) / 6.0
			draw_line(origin + Vector2(cos(angle), sin(angle)) * 16,
				origin + Vector2(cos(angle), sin(angle)) * 22, HLUITheme.CYAN, 1.5)
	if is_boss():
		var dia := PackedVector2Array([origin + Vector2(0, -36), origin + Vector2(6, -30),
			origin + Vector2(0, -24), origin + Vector2(-6, -30)])
		draw_colored_polygon(dia, HLUITheme.BLOOD)


func _draw_health(origin: Vector2) -> void:
	var width := 34.0 if is_boss() else 26.0
	var rect := Rect2(origin + Vector2(-width * 0.5, -25), Vector2(width, 4))
	draw_rect(rect.grow(1), HLUITheme.INK, true)
	draw_rect(rect, HLUITheme.WINDOW_DARK, true)
	var ratio := clampf(hp / maxf(max_hp, 1.0), 0.0, 1.0)
	draw_rect(Rect2(rect.position, Vector2(width * ratio, 4)),
		HLUITheme.BLOOD if ratio < 0.35 else HLUITheme.AMBER, true)


func _enemy_color() -> Color:
	match type_id:
		"barghest":
			return Color("#242c44")
		"night-rider":
			return HLUITheme.IRON
		"goblin":
			return Color("#4f7942")
		"banshee":
			return HLUITheme.CYAN
		"barrow-knight":
			return Color("#59647b")
		_:
			return HLUITheme.BLOOD
