extends Button
class_name BuildCard

signal card_pressed(tower_id: String)

var tower_id := ""
var hotkey := 1
var cost := 0
var _armed := false
var _affordable := true
var _shortfall := 0


func setup(id: String, key_number: int) -> void:
	tower_id = id
	hotkey = key_number
	var data := TowerData.get_by_id(id)
	cost = int(data.get("cost", 0))
	custom_minimum_size = Vector2(280, 62)
	focus_mode = Control.FOCUS_ALL
	text = _card_text(data)
	alignment = HORIZONTAL_ALIGNMENT_LEFT
	clip_text = true
	text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	add_theme_font_size_override("font_size", 14)
	tooltip_text = "%s — %dg. %s" % [String(data.get("name", id)), cost, String(data.get("role", ""))]
	pressed.connect(func() -> void: card_pressed.emit(tower_id))
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND


func _card_text(data: Dictionary) -> String:
	return "   %d   %s — %dg\n       %s" % [
		hotkey, String(data.get("name", tower_id)), cost, HLUITheme.keeper_title(tower_id)]


func set_armed(value: bool) -> void:
	_armed = value
	queue_redraw()


func set_wallet(gold: int) -> void:
	_affordable = gold >= cost
	_shortfall = maxi(cost - gold, 0)
	button_pressed = _armed
	queue_redraw()


func _draw() -> void:
	var data := TowerData.get_by_id(tower_id)
	var accent := HLUITheme.GOLD if _armed else _tower_color(tower_id)
	if _armed:
		draw_rect(Rect2(Vector2(2, 2), size - Vector2(4, 4)), HLUITheme.GOLD, false, 2.0)
	draw_rect(Rect2(0, 0, 8, size.y), accent, true)
	var pattern_x := 10.0
	for i in range(3):
		draw_line(Vector2(pattern_x, 8 + i * 4), Vector2(pattern_x + 4, 10 + i * 4), accent, 1.0)
	_draw_silhouette(Vector2(34, 31), data.get("id", ""), accent)
	if not _affordable:
		draw_string(ThemeDB.fallback_font, Vector2(98, size.y - 6), "Need %dg" % _shortfall,
			HORIZONTAL_ALIGNMENT_LEFT, -1, 12, HLUITheme.DANGER)
	if _armed:
		draw_string(ThemeDB.fallback_font, Vector2(size.x - 66, 16), "ARMED",
			HORIZONTAL_ALIGNMENT_LEFT, -1, 11, HLUITheme.GOLD)
	if SaveService.colorblind_patterns():
		var letter := _family_letter()
		draw_string(ThemeDB.fallback_font, Vector2(size.x - 24, size.y - 8), letter,
			HORIZONTAL_ALIGNMENT_LEFT, -1, 13, accent)
		for i in range(6):
			draw_line(Vector2(90 + i * 10, size.y - 2), Vector2(95 + i * 10, size.y - 6),
				Color(accent, 0.55), 1.0)


func _tower_color(id: String) -> Color:
	match id:
		"cider":
			return HLUITheme.AMBER
		"frost":
			return HLUITheme.CYAN
		"spear":
			return Color("#dfe7f5")
		_:
			return HLUITheme.GOLD


func _family_letter() -> String:
	match tower_id:
		"cider":
			return "C"
		"frost":
			return "F"
		"spear":
			return "S"
		_:
			return "L"


func _draw_silhouette(center: Vector2, id: String, color: Color) -> void:
	match id:
		"cider":
			draw_rect(Rect2(center - Vector2(9, 11), Vector2(18, 22)), color, true)
			draw_line(center + Vector2(-9, -5), center + Vector2(9, -5), HLUITheme.INK, 2.0)
			draw_line(center + Vector2(-9, 5), center + Vector2(9, 5), HLUITheme.INK, 2.0)
		"frost":
			var bell := PackedVector2Array([center + Vector2(-10, 8), center + Vector2(-6, -9),
				center + Vector2(6, -9), center + Vector2(10, 8)])
			draw_polygon(bell, PackedColorArray([color]))
			draw_circle(center + Vector2(0, 11), 3, HLUITheme.INK)
		"spear":
			draw_line(center + Vector2(-10, 10), center + Vector2(8, -10), color, 4.0)
			draw_colored_polygon(PackedVector2Array([center + Vector2(8, -10),
				center + Vector2(4, -2), center + Vector2(12, -5)]), HLUITheme.SNOW)
		_:
			draw_rect(Rect2(center + Vector2(-2.5, -8), Vector2(5, 18)), color, true)
			var diamond := PackedVector2Array([center + Vector2(0, -16), center + Vector2(7, -8),
				center + Vector2(0, -1), center + Vector2(-7, -8)])
			draw_colored_polygon(diamond, HLUITheme.GOLD)
