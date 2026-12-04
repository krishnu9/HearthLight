extends Node2D

var color := Color.WHITE
var radius := 12.0
var age := 0.0
var duration := 0.32
var reduced := false


func setup(at: Vector2, tint: Color, effect_radius: float, is_reduced: bool) -> void:
	position = at
	color = tint
	radius = effect_radius
	reduced = is_reduced
	z_index = 9
	queue_redraw()


func _process(delta: float) -> void:
	age += delta
	if age >= duration:
		queue_free()
		return
	queue_redraw()


func _draw() -> void:
	var t := clampf(age / duration, 0.0, 1.0)
	var current := radius if reduced else lerpf(radius * 0.35, radius, t)
	var alpha := 0.85 if reduced else (1.0 - t)
	draw_arc(Vector2.ZERO, current, 0, TAU, 24, Color(color, alpha), 2.0, true)
	if not reduced:
		for i in range(4):
			var angle := TAU * float(i) / 4.0 + age
			draw_line(Vector2(cos(angle), sin(angle)) * current * 0.5,
				Vector2(cos(angle), sin(angle)) * current, Color(color, alpha * 0.7), 1.0)
