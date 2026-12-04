extends Node2D

const ENEMY_SCENE := preload("res://scenes/enemy.tscn")
const TOWER_SCENE := preload("res://scenes/tower.tscn")
const PROJECTILE_SCENE := preload("res://scenes/projectile.tscn")
const IMPACT_SCENE := preload("res://scenes/impact_effect.tscn")
const VICTORY_SCENE := preload("res://scenes/victory.tscn")
const DEFEAT_SCENE := preload("res://scenes/defeat.tscn")

const BOARD_RECT := Rect2(0, 80, 960, 640)
const PREP_SECONDS := 20.0
const SIM_STEP_SECONDS := SimClock.DEFAULT_STEP_SECONDS
const SIM_MAX_CATCHUP_STEPS := SimClock.DEFAULT_MAX_STEPS

var hud: Control
var _tower_layer: Node2D
var _enemy_layer: Node2D
var _projectile_layer: Node2D
var _effect_layer: Node2D

var _lane_paths: Dictionary = {}
var _lane_cells: Dictionary = {}
var _village_cells: Dictionary = {}
var _blocked_cells: Dictionary = {}
var _occupied: Dictionary = {}
var _towers: Array[Node2D] = []
var _enemies: Array[Node2D] = []
var _projectiles: Array[Node2D] = []

var _selected_tower: Node2D = null
var _armed_id := ""
var _cursor := Vector2i(12, 8)
var _cursor_active := false
var _mouse_in_board := false
var _last_mouse_position := Vector2(-1, -1)
var _next_enemy_id := 1

var _phase := "build"
var _prep_clock := PREP_SECONDS
var _spawn_schedule: Array = []
var _spawn_cursor := 0
var _wave_elapsed := 0.0
var _wave_total := 0
var _wave_started := false
var _ended := false
var _hud_timer := 0.0
var _shot_tone_cooldown := 0.0
var _sim_clock: SimClock = null
var _sim_steps_run: int = 0
var _sim_time_dropped: float = 0.0


func _ready() -> void:
	SaveService.load_record()
	if HLApp.phase() == "menu" or HLApp.wave() <= 0:
		HLApp.reset_run()
	HLApp.set_phase("build")
	HLApp.set_paused(false)
	HLApp.set_wave(maxi(HLApp.wave(), 1))
	if HLApp.wave() > 20:
		HLApp.set_wave(20)
	_hud_timer = 0.0
	_sim_clock = SimClock.new(SIM_STEP_SECONDS, SIM_MAX_CATCHUP_STEPS)
	hud = $HUDLayer/HUD
	_tower_layer = $Towers
	_enemy_layer = $Enemies
	_projectile_layer = $Projectiles
	_effect_layer = $Effects
	_build_map_sets()
	_connect_hud()
	HLApp.music_duck(false)
	_begin_build(true)


func _build_map_sets() -> void:
	for lane in MapData.lane_ids():
		_lane_paths[String(lane)] = HLRules.lane_waypoints(String(lane))
		var cells := _expanded_lane_cells(String(lane))
		_lane_cells[String(lane)] = cells
	for cell in MapData.VILLAGE_CELLS:
		_village_cells[Vector2i(int(cell["c"]), int(cell["r"]))] = true
	for cell in MapData.BLOCKED_CELLS:
		_blocked_cells[Vector2i(int(cell["c"]), int(cell["r"]))] = true


func _expanded_lane_cells(lane_id: String) -> Dictionary:
	var result: Dictionary = {}
	var raw := MapData.lane_cells(lane_id)
	for i in range(1, raw.size()):
		var a := Vector2i(int(raw[i - 1]["c"]), int(raw[i - 1]["r"]))
		var b := Vector2i(int(raw[i]["c"]), int(raw[i]["r"]))
		var step := Vector2i(signi(b.x - a.x), signi(b.y - a.y))
		var current := a
		result[current] = true
		while current != b:
			current += step
			result[current] = true
	return result


func _connect_hud() -> void:
	hud.start_wave_requested.connect(_on_start_wave_requested)
	hud.speed_requested.connect(_set_speed)
	hud.pause_changed.connect(_on_pause_changed)
	hud.menu_requested.connect(_on_menu_requested)
	hud.tower_card_selected.connect(_on_card_selected)
	hud.upgrade_requested.connect(_upgrade_selected)
	hud.sell_requested.connect(_sell_selected)
	hud.target_requested.connect(_cycle_selected_target)


func _begin_build(reset_clock: bool) -> void:
	if reset_clock:
		_prep_clock = PREP_SECONDS
	_phase = "build"
	_wave_started = false
	HLApp.set_phase("build")
	HLApp.set_paused(false)
	hud.set_paused(false)
	HLApp.music_duck(false)
	_spawn_schedule.clear()
	_spawn_cursor = 0
	_wave_elapsed = 0.0
	_wave_total = 0
	_update_hud()
	_refresh_selected()
	queue_redraw()


func _process(delta: float) -> void:
	_update_mouse_hover()
	if _ended:
		return
	_hud_timer += delta
	if _hud_timer >= 0.08:
		_hud_timer = 0.0
		_update_hud()
	if HLApp.paused() or hud.has_modal():
		_sim_clock.feed(0.0)
		return
	var steps := _sim_clock.feed(delta * HLApp.speed())
	_sim_time_dropped += _sim_clock.dropped_time()
	for _step in range(steps):
		if _ended:
			break
		_step_simulation(_sim_clock.step_size())


func _step_simulation(dt: float) -> void:
	if _ended:
		return
	_sim_steps_run += 1
	_shot_tone_cooldown = maxf(_shot_tone_cooldown - dt, 0.0)
	if _phase == "build":
		_prep_clock = maxf(_prep_clock - dt, 0.0)
		if _prep_clock <= 0.0:
			_start_wave(false)
		return
	if _phase != "wave":
		return
	_wave_elapsed += dt
	_update_spawning()
	_update_towers(dt)
	_update_enemies(dt)
	_update_projectiles(dt)
	if _ended:
		return
	if HLApp.windows() <= 0:
		_end_run(false)
		return
	if not _wave_started:
		return
	if _spawn_cursor >= _wave_total and _enemies.is_empty():
		_finish_wave()


func _update_mouse_hover() -> void:
	if _ended:
		return
	var mouse := get_global_mouse_position()
	var inside := BOARD_RECT.has_point(mouse)
	_mouse_in_board = inside
	if mouse == _last_mouse_position:
		return
	_last_mouse_position = mouse
	if not inside:
		return
	var cell := _world_to_cell(mouse)
	var old := _cursor
	_cursor = cell
	_cursor_active = true
	if old != _cursor:
		queue_redraw()


func _unhandled_input(event: InputEvent) -> void:
	if _ended:
		return
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if hud.banner_visible():
			hud.dismiss_banner()
		var world := get_global_mouse_position()
		if not BOARD_RECT.has_point(world):
			return
		var cell := _world_to_cell(world)
		if not _armed_id.is_empty():
			_try_place(cell)
		else:
			var tower = _occupied.get(cell)
			if tower != null and is_instance_valid(tower):
				_select_tower(tower)
			else:
				_select_tower(null)
		get_viewport().set_input_as_handled()


func _unhandled_key_input(event: InputEvent) -> void:
	if _ended or not event is InputEventKey or not event.pressed or event.echo:
		return
	var key := event as InputEventKey
	var physical := key.physical_keycode

	if physical == KEY_ESCAPE or key.is_action_pressed("ui_cancel"):
		if hud.close_top_modal():
			get_viewport().set_input_as_handled()
			return
		if not _armed_id.is_empty():
			_disarm()
		else:
			hud.request_toggle_pause()
		get_viewport().set_input_as_handled()
		return

	if physical == KEY_P:
		if hud.settings_open():
			return
		hud.request_toggle_pause()
		get_viewport().set_input_as_handled()
		return

	if hud.has_modal():
		return

	if physical == KEY_SPACE:
		var focused := get_viewport().gui_get_focus_owner()
		if focused is Button or focused is CheckButton or focused is HSlider:
			return
		if _phase == "build":
			_start_wave(true)
		elif hud.banner_visible():
			hud.dismiss_banner()
		get_viewport().set_input_as_handled()
		return

	for i in range(1, 5):
		if key.is_action_pressed("build_%d" % i):
			var ids := TowerData.ids()
			if i <= ids.size():
				_arm_tower(ids[i - 1])
			get_viewport().set_input_as_handled()
			return

	if physical == KEY_BRACKETLEFT:
		_select_adjacent_tower(-1)
		get_viewport().set_input_as_handled()
		return
	if physical == KEY_BRACKETRIGHT:
		_select_adjacent_tower(1)
		get_viewport().set_input_as_handled()
		return
	if physical == KEY_U:
		_upgrade_selected()
		get_viewport().set_input_as_handled()
		return
	if physical == KEY_S:
		_sell_selected()
		get_viewport().set_input_as_handled()
		return
	if physical == KEY_T:
		_cycle_selected_target()
		get_viewport().set_input_as_handled()
		return
	if physical == KEY_F:
		_cycle_speed()
		get_viewport().set_input_as_handled()
		return
	if key.is_action_pressed("speed_1"):
		_set_speed(1.0)
		get_viewport().set_input_as_handled()
		return
	if key.is_action_pressed("speed_2"):
		_set_speed(2.0)
		get_viewport().set_input_as_handled()
		return
	if key.is_action_pressed("speed_3"):
		_set_speed(3.0)
		get_viewport().set_input_as_handled()
		return

	if not _armed_id.is_empty():
		var moved := false
		if key.is_action_pressed("ui_left"):
			_cursor.x = maxi(_cursor.x - 1, 0)
			moved = true
		elif key.is_action_pressed("ui_right"):
			_cursor.x = mini(_cursor.x + 1, MapData.COLS - 1)
			moved = true
		elif key.is_action_pressed("ui_up"):
			_cursor.y = maxi(_cursor.y - 1, 0)
			moved = true
		elif key.is_action_pressed("ui_down"):
			_cursor.y = mini(_cursor.y + 1, MapData.ROWS - 1)
			moved = true
		if moved:
			_cursor_active = true
			queue_redraw()
			get_viewport().set_input_as_handled()
			return
		if physical == KEY_ENTER or physical == KEY_KP_ENTER:
			var focused := get_viewport().gui_get_focus_owner()
			if focused is Button:
				return
			_try_place(_cursor)
			get_viewport().set_input_as_handled()
			return


func _arm_tower(tower_id: String) -> void:
	if _armed_id == tower_id:
		_disarm()
		return
	var data := TowerData.get_by_id(tower_id)
	var cost := int(data.get("cost", 0))
	if not HLApp.can_afford(cost):
		hud.show_toast("Need %dg more gold." % maxi(cost - HLApp.gold(), 0))
		return
	_armed_id = tower_id
	_select_tower(null)
	_cursor_active = true
	hud.release_board_focus.call_deferred()
	hud.show_toast("%s armed. Choose an open cell." % String(data.get("name", tower_id)))
	_update_hud()
	queue_redraw()


func _disarm() -> void:
	_armed_id = ""
	_update_hud()
	queue_redraw()


func _find_first_open_cell() -> Vector2i:
	for r in range(MapData.ROWS):
		for c in range(MapData.COLS):
			if _placement_reason(Vector2i(c, r)).is_empty():
				return Vector2i(c, r)
	return Vector2i(12, 8)


func _try_place(cell: Vector2i) -> void:
	if _armed_id.is_empty():
		return
	var reason := _placement_reason(cell)
	if not reason.is_empty():
		hud.show_toast(reason)
		HLApp.play_tone(115, 0.08)
		return
	var data := TowerData.get_by_id(_armed_id)
	var cost := int(data.get("cost", 0))
	if not HLApp.can_afford(cost):
		hud.show_toast("Need %dg more gold." % maxi(cost - HLApp.gold(), 0))
		return
	HLApp.spend(cost)
	var tower := TOWER_SCENE.instantiate()
	_tower_layer.add_child(tower)
	tower.configure(_armed_id, cell)
	_occupied[cell] = tower
	_towers.append(tower)
	var built_name := String(data.get("name", _armed_id))
	var keeper := String(data.get("keeper", "")).capitalize()
	hud.show_toast("%s built. %s: “%s”" % [built_name, keeper, String(data.get("keeper_line", ""))])
	HLApp.play_tone(190, 0.11)
	_armed_id = ""
	_select_tower(tower)
	_update_hud()
	queue_redraw()


func _placement_reason(cell: Vector2i) -> String:
	if cell.x < 0 or cell.x >= MapData.COLS or cell.y < 0 or cell.y >= MapData.ROWS:
		return "That cell is not open."
	if _lane_cells.get("north", {}).has(cell) or _lane_cells.get("south", {}).has(cell):
		return "The road must stay clear."
	if _village_cells.has(cell):
		return "Emberwick's village is not open ground."
	if _blocked_cells.has(cell):
		return "That cell is blocked."
	if _occupied.has(cell):
		return "That cell already holds a tower."
	return ""


func _select_tower(tower: Node2D) -> void:
	if _selected_tower != null and is_instance_valid(_selected_tower):
		_selected_tower.set_selected(false)
	_selected_tower = tower
	if _selected_tower != null and is_instance_valid(_selected_tower):
		_selected_tower.set_selected(true)
		if _armed_id.is_empty():
			hud.release_board_focus.call_deferred()
	_refresh_selected()
	_update_hud()
	queue_redraw()


func _select_adjacent_tower(direction: int) -> void:
	if _towers.is_empty():
		hud.show_toast("No towers placed yet.")
		return
	_towers.sort_custom(func(a: Node2D, b: Node2D) -> bool:
		if a.cell.y == b.cell.y:
			return a.cell.x < b.cell.x
		return a.cell.y < b.cell.y)
	var index := _towers.find(_selected_tower)
	if index < 0:
		index = 0
	else:
		index = posmod(index + direction, _towers.size())
	_select_tower(_towers[index])


func _upgrade_selected() -> void:
	if _selected_tower == null or not is_instance_valid(_selected_tower):
		hud.show_toast("Select a tower to upgrade.")
		return
	if _selected_tower.tier_index >= 2:
		hud.show_toast("Fully upgraded.")
		return
	var cost: int = _selected_tower.next_upgrade_cost()
	if not HLApp.can_afford(cost):
		hud.show_toast("Need %dg more gold." % maxi(cost - HLApp.gold(), 0))
		return
	if _selected_tower.upgrade():
		hud.show_toast("%s ready." % _selected_tower.display_name())
		HLApp.play_tone(440, 0.08)
		HLApp.play_tone(660, 0.11)
		_refresh_selected()
		_update_hud()


func _sell_selected() -> void:
	if _selected_tower == null or not is_instance_valid(_selected_tower):
		hud.show_toast("Select a tower to sell.")
		return
	var tower := _selected_tower
	var refund: int = tower.refund_value()
	var name_text: String = tower.display_name()
	HLApp.gain(refund)
	_occupied.erase(tower.cell)
	_towers.erase(tower)
	_select_tower(null)
	tower.queue_free()
	hud.show_toast("%s sold for %dg." % [name_text, refund])
	HLApp.play_tone(150, 0.1)
	_update_hud()
	queue_redraw()


func _cycle_selected_target() -> void:
	if _selected_tower == null or not is_instance_valid(_selected_tower):
		hud.show_toast("Select a tower to change targeting.")
		return
	_selected_tower.cycle_targeting()
	HLApp.play_tone(360, 0.04)
	_refresh_selected()


func _refresh_selected() -> void:
	if _selected_tower == null or not is_instance_valid(_selected_tower):
		hud.update_selected({})
		return
	var tower := _selected_tower
	var data: Dictionary = tower.data()
	var target_names: Array[String] = ["First", "Last", "Closest", "Strongest", "Weakest"]
	var dps: float = tower.current_damage() * tower.current_fire_rate()
	var air := "Yes" if bool(data.get("targets_air", false)) else "No"
	var text := "%s\n%s\nDamage %d · DPS %.1f · Range %d\nHits air: %s · Kills %d\n%s" % [
		tower.display_name(),
		HLUITheme.keeper_title(tower.tower_id),
		int(round(tower.current_damage())),
		dps,
		int(round(tower.current_range())),
		air,
		tower.kills,
		tower.special_text(),
	]
	text += "\n“%s”" % String(data.get("keeper_line", ""))
	var info: Dictionary = {
		"text": text,
		"target": target_names[tower.targeting_mode],
		"sell_label": "Sell — +%dg" % tower.refund_value(),
	}
	if tower.tier_index >= 2:
		info["upgrade_label"] = "Fully upgraded"
		info["upgrade_disabled"] = true
	else:
		var next_tier := TowerData.get_tier(tower.tower_id, tower.tier_index + 1)
		var cost: int = tower.next_upgrade_cost()
		info["upgrade_label"] = "Upgrade to %s — %dg" % [String(next_tier.get("label", "next tier")), cost]
		info["upgrade_disabled"] = not HLApp.can_afford(cost)
	hud.update_selected(info)


func _start_wave(early: bool) -> void:
	if _phase != "build" or _ended:
		return
	if early:
		var bonus := HLRules.early_call_bonus(_prep_clock)
		HLApp.gain(bonus)
		if bonus > 0:
			hud.show_toast("Called early: +%dg." % bonus)
		HLApp.play_tone(260, 0.1)
	HLApp.set_phase("wave")
	_phase = "wave"
	_wave_started = true
	_wave_elapsed = 0.0
	_spawn_cursor = 0
	_spawn_schedule = _build_spawn_schedule(HLApp.wave())
	_wave_total = _spawn_schedule.size()
	_cursor_active = false
	HLApp.music_duck(true)
	HLApp.play_tone(172, 0.3)
	var story := HLRules.story_beat(HLApp.wave())
	if not story.is_empty():
		hud.show_banner(story)
	hud.show_toast("Wave %d begins. %s" % [HLApp.wave(), WaveData.preview_tag(HLApp.wave())])
	_update_hud()
	queue_redraw()


func _build_spawn_schedule(wave: int) -> Array:
	var wave_data := WaveData.get_wave(wave)
	var schedule: Array = []
	var t := 0.0
	for group in wave_data.get("groups", []):
		var count := int(group.get("count", 0))
		var spacing := float(group.get("spacing", 0.0))
		var enemy_type := String(group.get("enemy", ""))
		for i in range(count):
			schedule.append({"time": t, "enemy": enemy_type})
			if i < count - 1:
				t += spacing
	return schedule


func _update_spawning() -> void:
	while _spawn_cursor < _wave_total:
		var item: Dictionary = _spawn_schedule[_spawn_cursor]
		if float(item.get("time", 0.0)) > _wave_elapsed:
			break
		var lane := "north" if _spawn_cursor % 2 == 0 else "south"
		_spawn_enemy(String(item.get("enemy", "barghest")), lane)
		_spawn_cursor += 1


func _spawn_enemy(enemy_type: String, lane: String) -> void:
	var enemy := ENEMY_SCENE.instantiate()
	_enemy_layer.add_child(enemy)
	enemy.setup(_next_enemy_id, enemy_type, lane, _lane_paths[lane])
	_next_enemy_id += 1
	_enemies.append(enemy)


func _update_towers(dt: float) -> void:
	var candidates := _enemy_candidates()
	for tower in _towers:
		if not is_instance_valid(tower):
			continue
		var target: Dictionary = tower.tick(dt, candidates)
		if target.is_empty():
			continue
		var target_enemy = _find_enemy(int(target.get("id", -1)))
		if target_enemy == null:
			continue
		_fire_tower(tower, target_enemy)


func _fire_tower(tower: Node2D, target_enemy: Node2D) -> void:
	var data: Dictionary = tower.data()
	var stats := {
		"damage": tower.current_damage(),
		"targets_air": bool(data.get("targets_air", false)),
		"armor_pierce": bool(data.get("armor_pierce", false)),
		"splash_radius": float(data.get("splash_radius", 0.0)),
		"slow_factor": float(data.get("slow_factor", 1.0)),
		"slow_duration": float(data.get("slow_duration", 0.0)),
		"chain_jumps": int(data.get("chain_jumps", 0)),
		"chain_falloff": float(data.get("chain_falloff", 0.0)),
	}
	var projectile := PROJECTILE_SCENE.instantiate()
	_projectile_layer.add_child(projectile)
	projectile.setup(tower, tower.position, target_enemy, float(data.get("projectile_speed", 500.0)), stats)
	_projectiles.append(projectile)
	if _shot_tone_cooldown <= 0.0:
		_shot_tone_cooldown = 0.055
		var freq := 720.0
		match tower.tower_id:
			"cider":
				freq = 250.0
			"frost":
				freq = 880.0
			"spear":
				freq = 640.0
		HLApp.play_tone(freq, 0.035)


func _update_enemies(dt: float) -> void:
	for i in range(_enemies.size() - 1, -1, -1):
		var enemy: Node2D = _enemies[i]
		if not is_instance_valid(enemy):
			_enemies.remove_at(i)
			continue
		if enemy.advance(dt):
			var cost: int = enemy.windows_cost()
			HLApp.lose_window(cost)
			hud.show_toast("%s reached the gate. %d window%s lost." % [
				String(enemy.data.get("name", "Enemy")), cost, "" if cost == 1 else "s"])
			HLApp.play_tone(84, 0.22)
			_spawn_impact(enemy.position, HLUITheme.BLOOD, 20.0)
			_enemies.remove_at(i)
			enemy.queue_free()
			queue_redraw()
			_update_hud()
			if HLApp.windows() <= 0:
				_end_run(false)
				return


func _update_projectiles(dt: float) -> void:
	for i in range(_projectiles.size() - 1, -1, -1):
		var projectile: Node2D = _projectiles[i]
		if not is_instance_valid(projectile):
			_projectiles.remove_at(i)
			continue
		if projectile.advance(dt):
			_resolve_projectile(projectile)
			_projectiles.remove_at(i)
			projectile.queue_free()


func _resolve_projectile(projectile: Node2D) -> void:
	var stats: Dictionary = projectile.shot_stats
	var source: Node2D = projectile.source_tower
	var impact: Vector2 = projectile.position
	var target_node: Node2D = projectile.target if is_instance_valid(projectile.target) else null
	var tint: Color = projectile.tint
	var radius := 10.0
	if float(stats.get("splash_radius", 0.0)) > 0.0:
		radius = float(stats.get("splash_radius", 0.0))
		var candidates := _enemy_candidates()
		var hit_dicts := HLRules.splash_targets(impact, candidates, radius,
			bool(stats.get("targets_air", false)))
		for hit in hit_dicts:
			var enemy = _find_enemy(int(hit.get("id", -1)))
			if enemy != null:
				_damage_enemy(enemy, float(stats.get("damage", 0.0)),
					bool(stats.get("armor_pierce", false)), source)
		_spawn_impact(impact, tint, radius)
		return
	if target_node == null or not is_instance_valid(target_node):
		_spawn_impact(impact, tint, 8.0)
		return
	var damage := float(stats.get("damage", 0.0))
	var pierce := bool(stats.get("armor_pierce", false))
	var primary_id: int = target_node.enemy_id
	_damage_enemy(target_node, damage, pierce, source)
	if float(stats.get("slow_factor", 1.0)) < 1.0 and is_instance_valid(target_node):
		target_node.apply_slow(float(stats.get("slow_factor", 1.0)), float(stats.get("slow_duration", 0.0)))
	_spawn_impact(impact, tint, 9.0 if int(stats.get("chain_jumps", 0)) == 0 else 13.0)
	var jumps := int(stats.get("chain_jumps", 0))
	if jumps > 0:
		var candidates := _enemy_candidates()
		var primary := {
			"id": target_node.enemy_id,
			"position": target_node.position,
			"damage": damage,
		}
		var chain := HLRules.chain_hits(primary, candidates, jumps,
			float(stats.get("chain_falloff", 0.7)))
		for hit in chain:
			if int(hit.get("id", -1)) == primary_id:
				continue
			var chained = _find_enemy(int(hit.get("id", -1)))
			if chained != null:
				_damage_enemy(chained, float(hit.get("damage", 0.0)), pierce, source)
				_spawn_impact(chained.position, tint, 10.0)


func _damage_enemy(enemy: Node2D, damage: float, pierce: bool, source: Node2D) -> void:
	if not is_instance_valid(enemy) or enemy.hp <= 0.0:
		return
	var killed: bool = enemy.take_damage(damage, pierce)
	if not killed:
		return
	var bounty: int = enemy.bounty()
	HLApp.gain(bounty)
	if source != null and is_instance_valid(source):
		source.kills += 1
	var pos: Vector2 = enemy.position
	var boss: bool = enemy.is_boss()
	_enemies.erase(enemy)
	enemy.queue_free()
	_spawn_impact(pos, HLUITheme.BLOOD if boss else HLUITheme.AMBER, 22.0 if boss else 11.0)
	if boss:
		HLApp.play_tone(120, 0.25)
		hud.show_toast("The Horned Hunter falls. +%dg" % bounty)


func _spawn_impact(at: Vector2, tint: Color, radius: float) -> void:
	var effect := IMPACT_SCENE.instantiate()
	_effect_layer.add_child(effect)
	effect.setup(at, tint, radius, SaveService.reduced_motion())


func _enemy_candidates() -> Array:
	var result: Array = []
	for enemy in _enemies:
		if not is_instance_valid(enemy) or enemy.hp <= 0.0:
			continue
		result.append({
			"id": enemy.enemy_id,
			"hp": enemy.hp,
			"progress": enemy.progress(),
			"position": enemy.position,
			"flying": enemy.flying(),
		})
	return result


func _find_enemy(id: int) -> Node2D:
	for enemy in _enemies:
		if is_instance_valid(enemy) and enemy.enemy_id == id and enemy.hp > 0.0:
			return enemy
	return null


func _finish_wave() -> void:
	if _ended:
		return
	var completed_wave := HLApp.wave()
	var bonus := HLRules.wave_clear_bonus(completed_wave)
	HLApp.gain(bonus)
	HLApp.music_duck(false)
	HLApp.play_tone(523, 0.18)
	hud.show_toast("Wave %d cleared. +%dg" % [completed_wave, bonus])
	if completed_wave >= HLRules.wave_total():
		_end_run(true)
		return
	for projectile in _projectiles:
		if is_instance_valid(projectile):
			projectile.queue_free()
	_projectiles.clear()
	HLApp.set_wave(HLApp.wave() + 1)
	_begin_build(true)


func _end_run(victory: bool) -> void:
	if _ended:
		return
	_ended = true
	HLApp.set_paused(true)
	HLApp.set_phase("victory" if victory else "defeat")
	HLApp.music_duck(false)
	var save_error := SaveService.update_best(HLApp.wave(), HLApp.windows())
	if save_error != OK:
		hud.show_toast("Save failed (error %d)." % save_error)
	hud.hide_for_ending()
	var overlay: Control = (VICTORY_SCENE if victory else DEFEAT_SCENE).instantiate()
	overlay.victory = victory
	$HUDLayer.add_child(overlay)
	if victory:
		HLApp.play_tone(523, 0.18)
		HLApp.play_tone(659, 0.22)
	else:
		HLApp.play_tone(98, 0.35)


func _update_hud() -> void:
	if hud == null:
		return
	var phase_name := ""
	if HLApp.wave() in [1, 10, 20]:
		match HLApp.wave():
			1:
				phase_name = "Dusk"
			10:
				phase_name = "Midnight"
			20:
				phase_name = "First light"
	hud.set_state({
		"gold": HLApp.gold(),
		"windows": HLApp.windows(),
		"wave": HLApp.wave(),
		"phase": _phase,
		"phase_name": phase_name,
		"prep_clock": _prep_clock,
		"prep_seconds": ceili(_prep_clock),
		"speed": HLApp.speed(),
		"paused": HLApp.paused(),
		"armed": _armed_id,
		"preview": _preview_text(),
	})


func _preview_text() -> String:
	var target_wave := HLApp.wave() if _phase == "build" else HLApp.wave() + 1
	if target_wave < 1 or target_wave > HLRules.wave_total():
		return "Next: —"
	var wave_data := WaveData.get_wave(target_wave)
	var lines: Array[String] = ["Next: %s" % String(wave_data.get("preview_tag", ""))]
	for group in wave_data.get("groups", []):
		var enemy_id := String(group.get("enemy", ""))
		var enemy_data := EnemyData.get_by_id(enemy_id)
		var marker := ""
		if bool(enemy_data.get("flying", false)):
			marker += "ᛉ "
		if enemy_id == "horned-hunter":
			marker += "◆ "
		lines.append("%s%d× %s" % [marker, int(group.get("count", 0)),
			String(enemy_data.get("name", enemy_id))])
	if HLRules.is_boss_wave(target_wave):
		lines.append("◆ Boss this wave")
	var first_wave := _first_wave_for_enemies(target_wave)
	for group in wave_data.get("groups", []):
		var enemy_id := String(group.get("enemy", ""))
		if int(first_wave.get(enemy_id, 0)) == target_wave:
			lines.append("New this wave: %s" % String(EnemyData.get_by_id(enemy_id).get("name", enemy_id)))
	return "\n".join(lines)


func _first_wave_for_enemies(target_wave: int) -> Dictionary:
	var first: Dictionary = {}
	for wave in WaveData.all():
		var index := int(wave.get("index", 0))
		if index > target_wave:
			break
		for group in wave.get("groups", []):
			var enemy_id := String(group.get("enemy", ""))
			if not first.has(enemy_id):
				first[enemy_id] = index
	return first


func _on_start_wave_requested(early: bool) -> void:
	if _phase == "build" and not HLApp.paused():
		_start_wave(early)


func _on_pause_changed(value: bool) -> void:
	HLApp.set_paused(value)
	_update_hud()


func _on_menu_requested() -> void:
	HLApp.music_duck(false)
	HLApp.set_paused(false)
	HLApp.set_phase("menu")
	get_tree().change_scene_to_file("res://scenes/menu.tscn")


func _on_card_selected(tower_id: String) -> void:
	if HLApp.paused():
		return
	_arm_tower(tower_id)


func _set_speed(value: float) -> void:
	HLApp.set_speed(clampf(value, 1.0, 3.0))
	HLApp.play_tone(330.0 + value * 40.0, 0.035)
	_update_hud()


func _cycle_speed() -> void:
	var next := 1.0
	if is_equal_approx(HLApp.speed(), 1.0):
		next = 2.0
	elif is_equal_approx(HLApp.speed(), 2.0):
		next = 3.0
	_set_speed(next)


func _world_to_cell(world: Vector2) -> Vector2i:
	return Vector2i(
		floori((world.x - MapData.ORIGIN.x) / float(MapData.TILE)),
		floori((world.y - MapData.ORIGIN.y) / float(MapData.TILE)))


func _draw() -> void:
	_draw_board()
	var hover_tower = _occupied.get(_cursor)
	if _armed_id.is_empty() and hover_tower != null and hover_tower != _selected_tower:
		var hover_radius: float = hover_tower.current_range()
		var hover_pos: Vector2 = hover_tower.position
		draw_circle(hover_pos, hover_radius, Color(HLUITheme.SNOW, 0.035))
		draw_arc(hover_pos, hover_radius, 0, TAU, 64, Color(HLUITheme.SNOW, 0.38), 1.0, true)
	if _cursor_active and not _armed_id.is_empty():
		_draw_placement_preview(_cursor, _armed_id)
	elif _cursor_active and _selected_tower == null and _mouse_in_board:
		var cell_rect := _cell_rect(_cursor)
		draw_rect(cell_rect, Color(HLUITheme.GOLD, 0.8), false, 1.0)


func _draw_board() -> void:
	var cell_size := float(MapData.TILE)
	draw_rect(BOARD_RECT, Color("#dfe8f8"), true)
	for r in range(MapData.ROWS):
		for c in range(MapData.COLS):
			var rect := Rect2(MapData.ORIGIN + Vector2(c, r) * cell_size, Vector2(cell_size, cell_size))
			var shade := Color("#e6eefb") if (c + r) % 2 == 0 else Color("#dbe7f7")
			draw_rect(rect, shade, true)
			if (c * 7 + r * 11) % 23 == 0:
				draw_circle(rect.position + Vector2(9, 21), 1.2, Color(HLUITheme.SNOW_SHADE, 0.72))
			if (c * 13 + r * 5) % 31 == 0:
				draw_line(rect.position + Vector2(20, 9), rect.position + Vector2(26, 9),
					Color("#ffffff"), 1.0)
	for x in range(MapData.COLS + 1):
		var px := MapData.ORIGIN.x + x * cell_size
		draw_line(Vector2(px, MapData.ORIGIN.y), Vector2(px, BOARD_RECT.end.y),
			Color(HLUITheme.SNOW_SHADE, 0.55), 1.0)
	for y in range(MapData.ROWS + 1):
		var py := MapData.ORIGIN.y + y * cell_size
		draw_line(Vector2(0, py), Vector2(BOARD_RECT.end.x, py),
			Color(HLUITheme.SNOW_SHADE, 0.55), 1.0)

	for lane in MapData.lane_ids():
		var points: Array[Vector2] = _lane_paths[lane]
		draw_polyline(PackedVector2Array(points), HLUITheme.ROAD, 24.0, true)
		draw_polyline(PackedVector2Array(points), Color("#202944"), 2.0, true)
		for i in range(1, points.size()):
			var a := points[i - 1]
			var b := points[i]
			var length := a.distance_to(b)
			var count := maxi(int(length / 18.0), 1)
			for j in range(count):
				var p := a.lerp(b, float(j) / count)
				draw_circle(p, 1.1, Color(HLUITheme.SNOW_SHADE, 0.55))

	_draw_village()
	for blocked in _blocked_cells:
		var center := HLRules.cell_to_world(blocked.x, blocked.y)
		var rock := PackedVector2Array([center + Vector2(-11, 9), center + Vector2(-7, -7),
			center + Vector2(3, -12), center + Vector2(12, 3), center + Vector2(8, 11)])
		draw_colored_polygon(rock, Color("#59647b"))
		draw_polyline(PackedVector2Array([rock[0], rock[1], rock[2], rock[3], rock[4], rock[0]]),
			HLUITheme.INK, 1.2, true)
		draw_circle(center + Vector2(0, -12), 4.0, Color("#d9e5f8"))

	var spawn_n := HLRules.cell_to_world(-1, 3)
	var spawn_s := HLRules.cell_to_world(-1, 17)
	draw_colored_polygon(PackedVector2Array([spawn_n + Vector2(16, -8), spawn_n + Vector2(28, 0),
		spawn_n + Vector2(16, 8)]), HLUITheme.BLOOD)
	draw_colored_polygon(PackedVector2Array([spawn_s + Vector2(16, -8), spawn_s + Vector2(28, 0),
		spawn_s + Vector2(16, 8)]), HLUITheme.BLOOD)
	draw_rect(BOARD_RECT, Color("#34415d"), false, 2.0)


func _draw_village() -> void:
	var stone_rect := Rect2(HLRules.cell_to_world(26, 9) - Vector2(16, 16),
		Vector2(4 * MapData.TILE, 6 * MapData.TILE))
	draw_rect(stone_rect, HLUITheme.STONE, true)
	draw_rect(stone_rect, HLUITheme.INK, false, 2.0)
	var window_index := 0
	for r in [9, 10, 12, 13, 14]:
		for c in range(26, 30):
			if window_index >= MapData.VILLAGE_WINDOWS:
				break
			var rect := Rect2(HLRules.cell_to_world(c, r) - Vector2(8, 7), Vector2(16, 14))
			if window_index < HLApp.windows():
				draw_rect(rect, HLUITheme.GOLD, true)
				draw_circle(rect.get_center(), 2.3, HLUITheme.INK)
			else:
				draw_rect(rect, HLUITheme.WINDOW_DARK, true)
				draw_line(rect.position, rect.end, HLUITheme.TEXT_MUTED, 1.4)
				draw_line(Vector2(rect.end.x, rect.position.y), Vector2(rect.position.x, rect.end.y),
					HLUITheme.TEXT_MUTED, 1.4)
			window_index += 1
	var gate := Rect2(HLRules.cell_to_world(26, 11) - Vector2(16, 11), Vector2(70, 22))
	draw_rect(gate, Color("#1a2238"), true)
	draw_rect(gate, HLUITheme.GOLD, false, 2.0)
	draw_colored_polygon(PackedVector2Array([
		Vector2(gate.end.x - 8, gate.position.y + 3), Vector2(gate.end.x + 9, gate.position.y + 11),
		Vector2(gate.end.x - 8, gate.end.y - 3)]), HLUITheme.GOLD)


func _draw_placement_preview(cell: Vector2i, tower_id: String) -> void:
	var center := HLRules.cell_to_world(cell.x, cell.y)
	var data := TowerData.get_by_id(tower_id)
	var range := float(data.get("range", 0.0))
	var valid := _placement_reason(cell).is_empty() and HLApp.can_afford(int(data.get("cost", 0)))
	var tint := HLUITheme.GOLD if valid else HLUITheme.BLOOD
	draw_circle(center, range, Color(tint, 0.07))
	draw_arc(center, range, 0, TAU, 72, Color(tint, 0.7), 1.5, true)
	var rect := _cell_rect(cell)
	draw_rect(rect, tint, false, 2.0)
	if valid:
		draw_line(rect.position + Vector2(4, 4), rect.position + Vector2(10, 4), tint, 2.0)
		draw_line(rect.position + Vector2(4, 4), rect.position + Vector2(4, 10), tint, 2.0)
	else:
		draw_line(rect.position + Vector2(4, 4), rect.end - Vector2(4, 4), tint, 2.4)
		draw_line(Vector2(rect.end.x - 4, rect.position.y + 4), Vector2(rect.position.x + 4, rect.end.y - 4),
			tint, 2.4)


func _cell_rect(cell: Vector2i) -> Rect2:
	return Rect2(MapData.ORIGIN + Vector2(cell.x, cell.y) * float(MapData.TILE),
		Vector2(MapData.TILE, MapData.TILE))
