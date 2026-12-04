extends Control

var _content: Control
var _new_run: Button
var _settings_button: Button
var _settings: SettingsPanel
var _best_label: Label


func _ready() -> void:
	theme = HLUITheme.make_theme()
	SaveService.load_record()
	HLApp.set_phase("menu")
	HLApp.set_paused(false)
	HLApp.music_duck(false)
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_PASS
	_build_content()
	_refresh_best()
	_new_run.grab_focus.call_deferred()


func _build_content() -> void:
	_content = Control.new()
	_content.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_content.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_content)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_content.add_child(center)
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(620, 570)
	center.add_child(panel)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 36)
	margin.add_theme_constant_override("margin_right", 36)
	margin.add_theme_constant_override("margin_top", 30)
	margin.add_theme_constant_override("margin_bottom", 30)
	panel.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	margin.add_child(box)

	var kicker := HLUITheme.body("A MIDWINTER FIXED-LANE DEFENCE", 14, HLUITheme.AMBER)
	kicker.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(kicker)
	var title := HLUITheme.title("HEARTHLIGHT", 54, HLUITheme.GOLD)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(title)
	var subtitle := HLUITheme.body("Hold one village through one night.", 19, HLUITheme.TEXT_MUTED)
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(subtitle)
	box.add_child(HSeparator.new())
	_best_label = HLUITheme.body("", 16, HLUITheme.TEXT)
	_best_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(_best_label)
	box.add_child(HLUITheme.body("Twenty windows. Twenty waves. Two snowbound roads.",
		15, HLUITheme.TEXT_MUTED))

	_new_run = _menu_button("New Run", true)
	_new_run.pressed.connect(_on_new_run)
	box.add_child(_new_run)
	_settings_button = _menu_button("Settings", false)
	_settings_button.pressed.connect(_on_settings)
	box.add_child(_settings_button)
	var quit_button := _menu_button("Quit", false)
	quit_button.pressed.connect(_on_quit)
	box.add_child(quit_button)
	box.add_child(HLUITheme.body(
		"Keyboard: 1–4 arm towers · arrows move · Enter builds\n[ ] select · U upgrade · S sell · T target\nQ/W/E speed · F cycle speed · Space early call · P or Esc pause",
		13, HLUITheme.TEXT_MUTED))

	var credits := HLUITheme.body("Placeholder geometry and generated tones only. No network.",
		12, Color(HLUITheme.TEXT_MUTED, 0.86))
	credits.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(credits)

	_settings = SettingsPanel.new()
	add_child(_settings)
	_settings.closed.connect(_on_settings_closed)


func _menu_button(text: String, primary: bool) -> Button:
	var button := Button.new()
	button.text = text
	HLUITheme.min_button(button)
	button.custom_minimum_size = Vector2(520, 54)
	if primary:
		button.add_theme_font_size_override("font_size", 20)
		button.add_theme_color_override("font_color", HLUITheme.INK)
		button.add_theme_color_override("font_focus_color", HLUITheme.INK)
		button.add_theme_stylebox_override("normal", HLUITheme.stylebox(HLUITheme.AMBER, HLUITheme.GOLD, 2))
		button.add_theme_stylebox_override("hover", HLUITheme.stylebox(HLUITheme.GOLD, HLUITheme.SNOW, 2))
		button.add_theme_stylebox_override("pressed", HLUITheme.stylebox(HLUITheme.GOLD, HLUITheme.SNOW, 2))
		button.add_theme_stylebox_override("focus",
			HLUITheme.stylebox(Color.TRANSPARENT, HLUITheme.INK, 3, 8, Vector4.ZERO))
	return button


func _refresh_best() -> void:
	var best := SaveService.best()
	var wave := int(best.get("wave", 0))
	var windows := int(best.get("windows", 0))
	if wave <= 0:
		_best_label.text = "Best run: no dawn recorded yet"
	else:
		_best_label.text = "Best run: wave %d / 20 · %d windows lit" % [wave, windows]


func _on_new_run() -> void:
	HLApp.reset_run()
	HLApp.set_phase("build")
	get_tree().change_scene_to_file("res://scenes/play.tscn")


func _on_settings() -> void:
	_content.visible = false
	_settings.open_panel()


func _on_settings_closed() -> void:
	_content.visible = true
	_settings_button.grab_focus()


func _on_quit() -> void:
	get_tree().quit()


func _draw() -> void:
	var rect := get_viewport_rect()
	draw_rect(Rect2(Vector2.ZERO, rect.size), HLUITheme.NIGHT, true)
	for band in range(8):
		var y := rect.size.y * float(band) / 8.0
		draw_rect(Rect2(0, y, rect.size.x, rect.size.y / 8.0),
			Color(HLUITheme.ROAD, 0.08 + float(band) * 0.025), true)
	for i in range(46):
		var x := fmod(float(i) * 97.0 + 31.0, rect.size.x)
		var y := fmod(float(i) * 53.0 + 17.0, rect.size.y * 0.66)
		draw_circle(Vector2(x, y), 1.2, Color(HLUITheme.SNOW, 0.55))
	var gate := PackedVector2Array([
		Vector2(rect.size.x - 260, rect.size.y - 190),
		Vector2(rect.size.x - 230, rect.size.y - 280),
		Vector2(rect.size.x - 80, rect.size.y - 280),
		Vector2(rect.size.x - 45, rect.size.y - 190),
	])
	draw_colored_polygon(gate, Color("#242e48"))
	for i in range(5):
		draw_rect(Rect2(rect.size.x - 202 + i * 30, rect.size.y - 238, 15, 23), HLUITheme.GOLD, true)
