extends Control

@export var victory := false


func setup(is_victory: bool) -> void:
	victory = is_victory
	if is_inside_tree():
		_build()


func _ready() -> void:
	theme = HLUITheme.make_theme()
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if name == "Victory":
		victory = true
	_build()


func _build() -> void:
	for child in get_children():
		child.queue_free()
	var dim := ColorRect.new()
	dim.color = Color(HLUITheme.INK, 0.86)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(dim)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(660, 410)
	center.add_child(panel)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 34)
	margin.add_theme_constant_override("margin_right", 34)
	margin.add_theme_constant_override("margin_top", 30)
	margin.add_theme_constant_override("margin_bottom", 30)
	panel.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 16)
	margin.add_child(box)
	var title := HLUITheme.title("Victory" if victory else "Defeat", 44,
		HLUITheme.GOLD if victory else HLUITheme.DANGER)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(title)
	var body_text := ("Dawn breaks over Emberwick. Every window still burns." if victory
		else "The last window goes dark. The Wild Hunt takes the village.")
	var body := HLUITheme.body(body_text, 22, HLUITheme.TEXT)
	body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(body)
	var result := HLUITheme.body("Wave %d / 20 · %d windows lit" % [HLApp.wave(), HLApp.windows()],
		16, HLUITheme.TEXT_MUTED)
	result.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(result)
	var buttons := HBoxContainer.new()
	buttons.alignment = BoxContainer.ALIGNMENT_CENTER
	buttons.add_theme_constant_override("separation", 16)
	box.add_child(buttons)
	var restart := Button.new()
	restart.text = "Restart"
	HLUITheme.min_button(restart)
	restart.custom_minimum_size = Vector2(190, 52)
	restart.pressed.connect(_on_restart)
	buttons.add_child(restart)
	var menu := Button.new()
	menu.text = "Menu"
	HLUITheme.min_button(menu)
	menu.custom_minimum_size = Vector2(190, 52)
	menu.pressed.connect(_on_menu)
	buttons.add_child(menu)
	restart.grab_focus.call_deferred()


func _on_restart() -> void:
	HLApp.reset_run()
	HLApp.set_phase("build")
	get_tree().change_scene_to_file("res://scenes/play.tscn")


func _on_menu() -> void:
	HLApp.reset_run()
	HLApp.set_phase("menu")
	get_tree().change_scene_to_file("res://scenes/menu.tscn")
