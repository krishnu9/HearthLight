extends Node2D

var tower_id := ""
var source_tower: Node2D = null
var shot_stats: Dictionary = {}
var speed := 500.0
var target: Node2D = null
var target_position := Vector2.ZERO
var last_position := Vector2.ZERO
var kind := "bolt"
var tint := Color.WHITE
var age := 0.0
var reduced_motion := false


func setup(source: Node2D, start: Vector2, target_node: Node2D, shot_speed: float, stats: Dictionary) -> void:
	source_tower = source
	tower_id = String(source.get("tower_id")) if source != null else ""
	shot_stats = stats.duplicate(true)
	position = start
	target = target_node
	speed = maxf(shot_speed, 40.0)
	if is_instance_valid(target):
		target_position = target.position
		last_position = target_position
	match tower_id:
		"cider":
			kind = "glob"
			tint = HLUITheme.AMBER
		"frost":
			kind = "ring"
			tint = HLUITheme.CYAN
		"spear":
			kind = "spear"
			tint = Color("#dfe7f5")
		_:
			kind = "bolt"
			tint = HLUITheme.GOLD
	reduced_motion = SaveService.reduced_motion()
	z_index = 8
	queue_redraw()


func advance(dt: float) -> bool:
	age += dt
	if is_instance_valid(target):
		target_position = target.position
		last_position = target_position
	var to_target := target_position - position
	var step := speed * dt
	if to_target.length() <= step or age > 2.4:
		position = target_position
		return true
	position += to_target.normalized() * step
	rotation = to_target.angle()
	queue_redraw()
	return false


func _draw() -> void:
	if not reduced_motion:
		draw_line(Vector2(-16, 0), Vector2(-5, 0), Color(tint, 0.18), 2.0)
		draw_line(Vector2(-12, 2), Vector2(-4, 2), Color(tint, 0.32), 1.0)
	match kind:
		"glob":
			draw_circle(Vector2.ZERO, 5.0, HLUITheme.INK)
			draw_circle(Vector2.ZERO, 3.5, tint)
			draw_arc(Vector2.ZERO, 8, 0, TAU, 16, Color(tint, 0.45), 1.5, true)
		"ring":
			draw_arc(Vector2.ZERO, 6, 0, TAU, 18, tint, 2.0, true)
			draw_circle(Vector2.ZERO, 1.8, HLUITheme.SNOW)
		"spear":
			draw_line(Vector2(-10, 0), Vector2(7, 0), HLUITheme.INK, 5.0)
			draw_line(Vector2(-9, 0), Vector2(7, 0), tint, 2.0)
			draw_colored_polygon(PackedVector2Array([Vector2(7, 0), Vector2(2, -4),
				Vector2(2, 4)]), HLUITheme.SNOW)
		_:
			draw_colored_polygon(PackedVector2Array([Vector2(-6, -2), Vector2(6, 0),
				Vector2(-6, 2)]), tint)
