extends Control
class_name SettingsPanel

signal closed

var _volume: HSlider
var _mute: CheckButton
var _motion: CheckButton
var _colorblind: CheckButton
var _back: Button
var _was_visible := false
var _error_label: Label
var _save_timer: Timer
var _pending_volume := 1.0


func _ready() -> void:
	visible = false
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	theme = HLUITheme.make_theme()
	mouse_filter = Control.MOUSE_FILTER_STOP
	var dim := ColorRect.new()
	dim.color = Color(HLUITheme.INK, 0.84)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(dim)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(center)
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(480, 430)
	center.add_child(panel)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	panel.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	margin.add_child(box)

	box.add_child(HLUITheme.title("Settings", 30, HLUITheme.GOLD))
	var hint := HLUITheme.body("Master volume", 16, HLUITheme.TEXT_MUTED)
	box.add_child(hint)
	_volume = HSlider.new()
	_volume.min_value = 0.0
	_volume.max_value = 1.0
	_volume.step = 0.01
	_volume.custom_minimum_size = Vector2(400, 44)
	_volume.focus_mode = Control.FOCUS_ALL
	_volume.value_changed.connect(_on_volume_changed)
	box.add_child(_volume)
	_mute = _check("Mute: Off")
	_mute.toggled.connect(_on_mute_toggled)
	box.add_child(_mute)
	_motion = _check("Reduced motion: Off")
	_motion.toggled.connect(_on_motion_toggled)
	box.add_child(_motion)
	_colorblind = _check("Colourblind patterns: Off")
	_colorblind.toggled.connect(_on_colorblind_toggled)
	box.add_child(_colorblind)
	var help := HLUITheme.body("Reduced motion stops slides, shake and trails. Patterns add written shapes to critical states.",
		13, HLUITheme.TEXT_MUTED)
	box.add_child(help)
	_back = Button.new()
	_back.text = "Back"
	HLUITheme.min_button(_back)
	_back.custom_minimum_size = Vector2(400, 44)
	_back.pressed.connect(close)
	box.add_child(_back)
	_error_label = Label.new()
	_error_label.add_theme_color_override("font_color", HLUITheme.DANGER)
	_error_label.custom_minimum_size = Vector2(400, 20)
	_error_label.visible = false
	box.add_child(_error_label)
	_save_timer = Timer.new()
	_save_timer.one_shot = true
	_save_timer.wait_time = 0.25
	_save_timer.timeout.connect(_on_save_timeout)
	add_child(_save_timer)


func _check(label: String) -> CheckButton:
	var check := CheckButton.new()
	check.text = label
	check.custom_minimum_size = Vector2(400, 44)
	check.focus_mode = Control.FOCUS_ALL
	return check


func open_panel() -> void:
	visible = true
	_was_visible = true
	var save := SaveService.settings()
	_volume.set_value_no_signal(float(save.get("volume", 1.0)))
	_mute.set_pressed_no_signal(bool(save.get("muted", false)))
	_motion.set_pressed_no_signal(bool(save.get("reduced_motion", false)))
	_colorblind.set_pressed_no_signal(bool(save.get("colorblind", false)))
	_refresh_toggle_text()
	_volume.grab_focus.call_deferred()


func close() -> void:
	if not visible:
		return
	visible = false
	_was_visible = false
	closed.emit()


func was_open() -> bool:
	return _was_visible


func _unhandled_key_input(event: InputEvent) -> void:
	if not visible or not event is InputEventKey or not event.pressed or event.echo:
		return
	if (event as InputEventKey).physical_keycode == KEY_ESCAPE:
		close()
		get_viewport().set_input_as_handled()


func _refresh_toggle_text() -> void:
	_mute.text = "Mute: %s" % ("On" if _mute.button_pressed else "Off")
	_motion.text = "Reduced motion: %s" % ("On" if _motion.button_pressed else "Off")
	_colorblind.text = "Colourblind patterns: %s" % ("On" if _colorblind.button_pressed else "Off")


func _on_volume_changed(value: float) -> void:
	_pending_volume = value
	HLApp.audio_volume(value)
	_save_timer.start()


func _on_save_timeout() -> void:
	_show_save_error(SaveService.set_volume(_pending_volume))


func _show_save_error(err: Error) -> void:
	if err == OK:
		_error_label.visible = false
	else:
		_error_label.text = "Save failed (error %d)." % err
		_error_label.visible = true


func _on_mute_toggled(value: bool) -> void:
	_show_save_error(SaveService.set_muted(value))
	_refresh_toggle_text()


func _on_motion_toggled(value: bool) -> void:
	_show_save_error(SaveService.set_reduced_motion(value))
	_refresh_toggle_text()


func _on_colorblind_toggled(value: bool) -> void:
	_show_save_error(SaveService.set_colorblind(value))
	_refresh_toggle_text()
