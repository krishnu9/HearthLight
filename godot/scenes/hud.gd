extends Control

signal start_wave_requested(early: bool)
signal speed_requested(value: float)
signal pause_changed(paused: bool)
signal menu_requested
signal tower_card_selected(tower_id: String)
signal upgrade_requested
signal sell_requested
signal target_requested

var _main: Control
var _topbar: PanelContainer
var _right_panel: PanelContainer
var _gold_label: Label
var _windows_label: Label
var _wave_label: Label
var _clock_label: Label
var _marks: WindowMarks
var _speed_buttons: Dictionary = {}
var _pause_button: Button
var _cards: Dictionary = {}
var _start_button: Button
var _call_button: Button
var _preview_label: Label
var _selected_label: Label
var _target_button: Button
var _upgrade_button: Button
var _sell_button: Button
var _toast_panel: PanelContainer
var _toast_label: Label
var _toast_timer: Timer
var _banner_panel: PanelContainer
var _banner_label: Label
var _banner_timer: Timer
var _pause_overlay: Control
var _pause_content: Control
var _settings: SettingsPanel
var _resume_button: Button
var _settings_button: Button
var _pause_active := false
var _ending := false


func _ready() -> void:
	theme = HLUITheme.make_theme()
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build_main()
	_build_overlays()


func _build_main() -> void:
	_main = Control.new()
	_main.name = "MainHUD"
	_main.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_main.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_main)

	_topbar = PanelContainer.new()
	_topbar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	_topbar.offset_left = 8
	_topbar.offset_top = 8
	_topbar.offset_right = -328
	_topbar.offset_bottom = 72
	_topbar.mouse_filter = Control.MOUSE_FILTER_STOP
	_main.add_child(_topbar)
	var top_margin := MarginContainer.new()
	top_margin.add_theme_constant_override("margin_left", 10)
	top_margin.add_theme_constant_override("margin_right", 8)
	top_margin.add_theme_constant_override("margin_top", 4)
	top_margin.add_theme_constant_override("margin_bottom", 4)
	_topbar.add_child(top_margin)
	var top_row := HBoxContainer.new()
	top_row.add_theme_constant_override("separation", 8)
	top_row.alignment = BoxContainer.ALIGNMENT_CENTER
	top_margin.add_child(top_row)

	_gold_label = _small_label("Gold 220", 15, 75)
	top_row.add_child(_gold_label)
	_marks = WindowMarks.new()
	top_row.add_child(_marks)
	_windows_label = _small_label("Windows lit 20 / 20", 14, 122)
	top_row.add_child(_windows_label)
	_wave_label = _small_label("Wave 1 / 20", 14, 90)
	top_row.add_child(_wave_label)
	_clock_label = _small_label("Next wave in 20s", 13, 145)
	_clock_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	top_row.add_child(_clock_label)
	var speeds := HBoxContainer.new()
	speeds.add_theme_constant_override("separation", 2)
	top_row.add_child(speeds)
	for value in [1.0, 2.0, 3.0]:
		var button := Button.new()
		button.text = "%d×" % int(value)
		button.toggle_mode = true
		button.custom_minimum_size = Vector2(44, 44)
		button.focus_mode = Control.FOCUS_ALL
		var speed_key: String = ["Q", "W", "E"][int(value) - 1]
		button.tooltip_text = "Set game speed to %d× (%s)" % [int(value), speed_key]
		button.pressed.connect(func() -> void: speed_requested.emit(value))
		speeds.add_child(button)
		_speed_buttons[value] = button
	_pause_button = Button.new()
	_pause_button.text = "Pause"
	HLUITheme.min_button(_pause_button)
	_pause_button.custom_minimum_size = Vector2(68, 44)
	_pause_button.tooltip_text = "Pause or resume the night (P / Esc)"
	_pause_button.pressed.connect(request_toggle_pause)
	top_row.add_child(_pause_button)

	_right_panel = PanelContainer.new()
	_right_panel.set_anchors_preset(Control.PRESET_RIGHT_WIDE)
	_right_panel.offset_left = -320
	_right_panel.offset_top = 8
	_right_panel.offset_right = -8
	_right_panel.offset_bottom = -8
	_right_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	_right_panel.clip_contents = true
	_main.add_child(_right_panel)
	var right_margin := MarginContainer.new()
	right_margin.add_theme_constant_override("margin_left", 4)
	right_margin.add_theme_constant_override("margin_right", 4)
	right_margin.add_theme_constant_override("margin_top", 4)
	right_margin.add_theme_constant_override("margin_bottom", 4)
	_right_panel.add_child(right_margin)
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_margin.add_child(scroll)
	var right_box := VBoxContainer.new()
	right_box.add_theme_constant_override("separation", 5)
	right_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(right_box)
	right_box.add_child(HLUITheme.title("Build", 19, HLUITheme.GOLD))
	for i in range(TowerData.ids().size()):
		var id: String = TowerData.ids()[i]
		var card := BuildCard.new()
		card.setup(id, i + 1)
		card.custom_minimum_size = Vector2(270, 54)
		card.card_pressed.connect(func(tower_id: String) -> void: tower_card_selected.emit(tower_id))
		right_box.add_child(card)
		_cards[id] = card

	var wave_buttons := HBoxContainer.new()
	wave_buttons.add_theme_constant_override("separation", 5)
	right_box.add_child(wave_buttons)
	_start_button = Button.new()
	_start_button.text = "Start wave"
	HLUITheme.min_button(_start_button)
	_start_button.custom_minimum_size = Vector2(120, 44)
	_start_button.pressed.connect(func() -> void: start_wave_requested.emit(false))
	wave_buttons.add_child(_start_button)
	_call_button = Button.new()
	_call_button.text = "Call early +40g"
	HLUITheme.min_button(_call_button)
	_call_button.custom_minimum_size = Vector2(125, 44)
	_call_button.tooltip_text = "Start now. Earn 2 gold per whole prep second skipped, up to 60."
	_call_button.pressed.connect(func() -> void: start_wave_requested.emit(true))
	wave_buttons.add_child(_call_button)

	var preview_panel := PanelContainer.new()
	preview_panel.custom_minimum_size = Vector2(270, 112)
	right_box.add_child(preview_panel)
	var preview_margin := _small_margin(8)
	preview_panel.add_child(preview_margin)
	_preview_label = _small_label("Next: Hounds", 12, 96)
	_preview_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	preview_margin.add_child(_preview_label)

	var selected_panel := PanelContainer.new()
	selected_panel.custom_minimum_size = Vector2(270, 202)
	right_box.add_child(selected_panel)
	var selected_margin := _small_margin(8)
	selected_panel.add_child(selected_margin)
	var selected_box := VBoxContainer.new()
	selected_box.add_theme_constant_override("separation", 4)
	selected_margin.add_child(selected_box)
	_selected_label = _small_label("Select a tower to inspect it.", 12, 76)
	_selected_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	selected_box.add_child(_selected_label)
	_target_button = Button.new()
	_target_button.text = "Target: First"
	HLUITheme.min_button(_target_button)
	_target_button.custom_minimum_size = Vector2(230, 44)
	_target_button.visible = false
	_target_button.pressed.connect(func() -> void: target_requested.emit())
	selected_box.add_child(_target_button)
	_upgrade_button = Button.new()
	_upgrade_button.text = "Upgrade"
	HLUITheme.min_button(_upgrade_button)
	_upgrade_button.custom_minimum_size = Vector2(230, 44)
	_upgrade_button.add_theme_font_size_override("font_size", 12)
	_upgrade_button.visible = false
	_upgrade_button.pressed.connect(func() -> void: upgrade_requested.emit())
	selected_box.add_child(_upgrade_button)
	_sell_button = Button.new()
	_sell_button.text = "Sell"
	HLUITheme.min_button(_sell_button)
	_sell_button.custom_minimum_size = Vector2(230, 44)
	_sell_button.visible = false
	_sell_button.pressed.connect(func() -> void: sell_requested.emit())
	selected_box.add_child(_sell_button)

	_build_toast()


func _build_toast() -> void:
	_toast_panel = PanelContainer.new()
	_toast_panel.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_toast_panel.offset_left = 16
	_toast_panel.offset_top = -96
	_toast_panel.offset_right = 600
	_toast_panel.offset_bottom = -16
	_toast_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_toast_panel)
	var margin := _small_margin(8)
	_toast_panel.add_child(margin)
	_toast_label = _small_label("", 14, 40)
	_toast_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_toast_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_toast_label.clip_text = true
	margin.add_child(_toast_label)
	_toast_panel.visible = false
	_toast_timer = Timer.new()
	_toast_timer.one_shot = true
	_toast_timer.wait_time = 2.8
	_toast_timer.timeout.connect(func() -> void: _toast_panel.visible = false)
	add_child(_toast_timer)

	_banner_panel = PanelContainer.new()
	_banner_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_banner_panel.offset_left = -320
	_banner_panel.offset_top = 84
	_banner_panel.offset_right = 320
	_banner_panel.offset_bottom = 148
	_banner_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_banner_panel)
	var banner_margin := _small_margin(10)
	_banner_panel.add_child(banner_margin)
	_banner_label = _small_label("", 16, 44)
	_banner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_banner_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_banner_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	banner_margin.add_child(_banner_label)
	_banner_panel.visible = false
	_banner_timer = Timer.new()
	_banner_timer.one_shot = true
	_banner_timer.wait_time = 5.0
	_banner_timer.process_mode = Node.PROCESS_MODE_ALWAYS
	_banner_timer.ignore_time_scale = true
	_banner_timer.timeout.connect(dismiss_banner)
	add_child(_banner_timer)


func _build_overlays() -> void:
	_pause_overlay = Control.new()
	_pause_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_pause_overlay.mouse_filter = Control.MOUSE_FILTER_STOP
	_pause_overlay.visible = false
	add_child(_pause_overlay)
	var dim := ColorRect.new()
	dim.color = Color(HLUITheme.INK, 0.78)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_pause_overlay.add_child(dim)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_pause_overlay.add_child(center)
	_pause_content = PanelContainer.new()
	_pause_content.custom_minimum_size = Vector2(420, 320)
	center.add_child(_pause_content)
	var margin := _small_margin(24)
	_pause_content.add_child(margin)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	margin.add_child(box)
	var paused := HLUITheme.title("Paused", 36, HLUITheme.GOLD)
	paused.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(paused)
	box.add_child(HLUITheme.body("The night holds its breath.", 15, HLUITheme.TEXT_MUTED))
	_resume_button = _modal_button("Resume")
	_resume_button.pressed.connect(func() -> void: _set_pause(false))
	box.add_child(_resume_button)
	_settings_button = _modal_button("Settings")
	_settings_button.pressed.connect(_open_settings)
	box.add_child(_settings_button)
	var menu := _modal_button("Menu")
	menu.pressed.connect(func() -> void: menu_requested.emit())
	box.add_child(menu)

	_settings = SettingsPanel.new()
	add_child(_settings)
	_settings.closed.connect(_on_settings_closed)


func _modal_button(text: String) -> Button:
	var button := Button.new()
	button.text = text
	HLUITheme.min_button(button)
	button.custom_minimum_size = Vector2(360, 48)
	return button


func _small_margin(amount: int) -> MarginContainer:
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", amount)
	margin.add_theme_constant_override("margin_right", amount)
	margin.add_theme_constant_override("margin_top", amount)
	margin.add_theme_constant_override("margin_bottom", amount)
	return margin


func _small_label(text: String, font_size: int, min_width: float) -> Label:
	var label := Label.new()
	label.text = text
	label.custom_minimum_size = Vector2(min_width, 0)
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", HLUITheme.TEXT)
	label.clip_text = false
	return label


func set_state(state: Dictionary) -> void:
	if _main == null:
		return
	_gold_label.text = "Gold %d" % int(state.get("gold", 0))
	_gold_label.tooltip_text = "Gold: %d" % int(state.get("gold", 0))
	_windows_label.text = "Windows lit %d / 20" % int(state.get("windows", 0))
	_windows_label.tooltip_text = "Windows lit: %d of 20" % int(state.get("windows", 0))
	_marks.set_windows(int(state.get("windows", 0)))
	_wave_label.text = "Wave %d / 20" % int(state.get("wave", 1))
	_wave_label.tooltip_text = "Wave %d of 20" % int(state.get("wave", 1))
	var phase := String(state.get("phase", "build"))
	var phase_name := String(state.get("phase_name", ""))
	if phase == "wave":
		_clock_label.text = "Wave %d in progress" % int(state.get("wave", 1))
	else:
		_clock_label.text = "Next wave in %ds" % int(state.get("prep_seconds", 0))
	if not phase_name.is_empty():
		_clock_label.text += "\n" + phase_name
	_clock_label.tooltip_text = _clock_label.text
	var speed := float(state.get("speed", 1.0))
	for value in _speed_buttons:
		var button: Button = _speed_buttons[value]
		button.button_pressed = is_equal_approx(float(value), speed)
	_pause_button.text = "Resume" if bool(state.get("paused", false)) else "Pause"
	var prep := phase == "build"
	_start_button.disabled = not prep
	_call_button.disabled = not prep
	var bonus := HLRules.early_call_bonus(float(state.get("prep_clock", 0.0)))
	_call_button.text = "Call early +%dg" % bonus
	var gold := int(state.get("gold", 0))
	for id in _cards:
		var card: BuildCard = _cards[id]
		card.set_wallet(gold)
		card.set_armed(String(state.get("armed", "")) == String(id))
	_preview_label.text = String(state.get("preview", "Next: —"))


func update_selected(info: Dictionary) -> void:
	if info.is_empty():
		_selected_label.text = "Select a tower to inspect it."
		_target_button.visible = false
		_upgrade_button.visible = false
		_sell_button.visible = false
		return
	_selected_label.text = String(info.get("text", ""))
	_target_button.visible = true
	_target_button.text = "Target: %s" % String(info.get("target", "First"))
	_upgrade_button.visible = true
	_upgrade_button.text = String(info.get("upgrade_label", "Fully upgraded"))
	_upgrade_button.disabled = bool(info.get("upgrade_disabled", true))
	_sell_button.visible = true
	_sell_button.text = String(info.get("sell_label", "Sell"))


func show_toast(text: String) -> void:
	_toast_label.text = text
	_toast_panel.visible = true
	_toast_timer.start()


func show_banner(text: String) -> void:
	if text.is_empty():
		return
	_banner_label.text = text
	_banner_panel.visible = true
	_banner_timer.start()


func banner_visible() -> bool:
	return _banner_panel.visible


func dismiss_banner() -> void:
	_banner_timer.stop()
	_banner_panel.visible = false


func request_toggle_pause() -> void:
	if _ending:
		return
	_set_pause(not _pause_active)


func set_paused(value: bool) -> void:
	_set_pause(value)


func _set_pause(value: bool) -> void:
	if _ending or value == _pause_active:
		return
	_pause_active = value
	_main.visible = not value
	_pause_overlay.visible = value
	if value:
		_resume_button.grab_focus.call_deferred()
	else:
		_settings.visible = false
		_pause_button.text = "Pause"
		_pause_button.grab_focus.call_deferred()
		pause_changed.emit(false)
		return
	_pause_button.text = "Resume"
	pause_changed.emit(true)


func _open_settings() -> void:
	_pause_content.visible = false
	_settings.open_panel()


func _on_settings_closed() -> void:
	_pause_content.visible = true
	for card in _cards.values():
		card.queue_redraw()
	_settings_button.grab_focus.call_deferred()


func has_modal() -> bool:
	return _pause_active or (_settings != null and _settings.visible)


func settings_open() -> bool:
	return _settings != null and _settings.visible


func close_top_modal() -> bool:
	if _settings != null and _settings.visible:
		_settings.close()
		return true
	if _pause_active:
		_set_pause(false)
		return true
	return false


func hide_for_ending() -> void:
	_ending = true
	_pause_active = false
	_main.visible = false
	_pause_overlay.visible = false
	_settings.visible = false
	visible = false
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func release_board_focus() -> void:
	var focus := get_viewport().gui_get_focus_owner()
	if focus != null:
		get_viewport().gui_release_focus()
