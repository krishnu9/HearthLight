extends SceneTree

## Headless CCGS rules-core test runner.
##
##   godot --headless --path godot --import
##   godot --headless --path godot --script res://tests/test_runner.gd
##
## The runner counts every assertion itself and quits non-zero when any
## assertion fails. It never uses bare assert(), which aborts _initialize()
## before quit() and leaves CI hanging instead of failing.

var passed := 0
var failed := 0
var skipped := 0
var _root_children := 0


func _initialize() -> void:
	await process_frame
	_root_children = root.get_child_count()

	var tests: Array[String] = [
		"test_path_cell_to_world",
		"test_path_lane_lengths",
		"test_path_progress",
		"test_targeting_all_modes",
		"test_targeting_tie_breaks",
		"test_targeting_air_filter",
		"test_waves_metadata",
		"test_economy",
		"test_combat_armor_and_pierce",
		"test_combat_slow",
		"test_combat_chain",
		"test_combat_splash",
		"test_save_new_record",
		"test_save_roundtrip",
		"test_save_sanitize",
		"test_save_malformed",
		"test_facade_resolution",
		"test_facade_parity",
		"test_facade_save_version_guard",
		"test_save_service_atomic_and_bak",
		"test_autoload_boot",
		"test_ui_structural_smoke",
		"test_ui_layout_focus_and_settings",
		"test_full_loop_victory",
		"test_defeat_run",
		"test_save_relaunch_and_bak",
		"test_sim_clock_frame_rate_invariance",
		"test_sim_clock_speed_scaling",
		"test_sim_clock_pause_and_clamp",
		"test_sim_clock_sequence_determinism",
		"test_play_fixed_step_determinism",
		"test_keyboard_only_path",
	]

	var executed := 0
	for test_name in tests:
		executed += 1
		var before_failed := failed
		var outcome: Variant = await call(test_name)
		if outcome != true:
			failed += 1
			push_error("FAIL %s: test did not complete (runtime error?)" % test_name)
		elif failed == before_failed:
			print("PASS %s" % test_name)
		else:
			print("FAIL %s (%d assertion(s) failed)" % [test_name, failed - before_failed])

	print("RESULTS passed=%d failed=%d skipped=%d" % [passed, failed, skipped])
	print("TESTS executed=%d" % executed)
	SaveService._record = {}
	SaveService._loaded = false
	HLApp.audio_volume(1.0)
	HLApp.audio_mute(false)
	quit(1 if failed > 0 else 0)


# --- assertion helpers (no bare assert()) -----------------------------------

func check_true(condition: bool, label: String) -> bool:
	if condition:
		passed += 1
		return true
	failed += 1
	push_error("FAIL %s: expected true" % label)
	return false


func check_eq(actual: Variant, expected: Variant, label: String) -> bool:
	if actual == expected:
		passed += 1
		return true
	failed += 1
	push_error("FAIL %s: expected %s, got %s" % [label, str(expected), str(actual)])
	return false


func check_approx(actual: float, expected: float, tolerance: float, label: String) -> bool:
	if absf(actual - expected) <= tolerance:
		passed += 1
		return true
	failed += 1
	push_error(
		"FAIL %s: expected %.6f +/- %.6f, got %.6f"
		% [label, expected, tolerance, actual]
	)
	return false


# --- polyline sampling helper (used by pathing tests) -----------------------

func _point_on_polyline(points: Array, fraction: float) -> Vector2:
	if points.is_empty():
		return Vector2.ZERO
	if points.size() == 1:
		var only: Vector2 = points[0]
		return only

	var total := 0.0
	for i in range(points.size() - 1):
		var a: Vector2 = points[i]
		var b: Vector2 = points[i + 1]
		total += a.distance_to(b)

	var target: float = clampf(fraction, 0.0, 1.0) * total
	var travelled := 0.0
	for i in range(points.size() - 1):
		var a: Vector2 = points[i]
		var b: Vector2 = points[i + 1]
		var segment: float = a.distance_to(b)
		if segment <= 0.0:
			continue
		if travelled + segment >= target:
			var local: float = (target - travelled) / segment
			return a.lerp(b, local)
		travelled += segment

	var last_point: Vector2 = points[points.size() - 1]
	return last_point


# --- pathing ----------------------------------------------------------------

func test_path_cell_to_world() -> bool:
	var tile: float = float(MapData.TILE)
	var origin: Vector2 = MapData.ORIGIN

	var p0: Vector2 = PathRules.cell_to_world(0, 0)
	check_approx(p0.x, origin.x + 0.5 * tile, 0.001, "cell_to_world(0,0).x")
	check_approx(p0.y, origin.y + 0.5 * tile, 0.001, "cell_to_world(0,0).y")

	var p34: Vector2 = PathRules.cell_to_world(3, 4)
	check_approx(p34.x, origin.x + 3.5 * tile, 0.001, "cell_to_world(3,4).x")
	check_approx(p34.y, origin.y + 4.5 * tile, 0.001, "cell_to_world(3,4).y")

	for c_raw in [-1, 0, 7, 28]:
		for r_raw in [3, 11, 17]:
			var c: int = int(c_raw)
			var r: int = int(r_raw)
			var actual: Vector2 = PathRules.cell_to_world(c, r)
			var expected: Vector2 = origin + Vector2(
				(float(c) + 0.5) * tile,
				(float(r) + 0.5) * tile
			)
			check_true(actual.is_equal_approx(expected), "cell_to_world formula c=%d r=%d" % [c, r])
	return true


func test_path_lane_lengths() -> bool:
	var lane_ids: Array = MapData.lane_ids()
	check_eq(lane_ids.size(), 2, "lane_ids count")
	check_eq(lane_ids, ["north", "south"], "lane_ids order")
	for lane_raw in lane_ids:
		var lane_id: String = String(lane_raw)
		var cells: Array = MapData.lane_cells(lane_id)
		var expected := 0.0
		for i in range(cells.size() - 1):
			var a: Dictionary = cells[i]
			var b: Dictionary = cells[i + 1]
			var wa: Vector2 = PathRules.cell_to_world(int(a["c"]), int(a["r"]))
			var wb: Vector2 = PathRules.cell_to_world(int(b["c"]), int(b["r"]))
			expected += wa.distance_to(wb)
		var actual: float = PathRules.lane_length(lane_id)
		check_approx(actual, expected, 0.001, "lane_length %s" % lane_id)
		check_true(actual > 0.0, "lane_length %s positive" % lane_id)

	check_approx(PathRules.lane_length("nowhere"), 0.0, 0.0001, "lane_length unknown lane")
	check_eq(PathRules.lane_waypoints("nowhere").size(), 0, "lane_waypoints unknown lane empty")
	return true


func test_path_progress() -> bool:
	var lane_ids: Array = MapData.lane_ids()
	for lane_raw in lane_ids:
		var lane_id: String = String(lane_raw)
		var length: float = PathRules.lane_length(lane_id)
		var waypoints: Array = PathRules.lane_waypoints(lane_id)
		check_true(waypoints.size() >= 2, "waypoints %s >= 2" % lane_id)

		var first_wp: Vector2 = waypoints[0]
		var last_wp: Vector2 = waypoints[waypoints.size() - 1]
		check_approx(PathRules.progress_at(lane_id, first_wp), 0.0, 0.001, "progress start %s" % lane_id)
		check_approx(PathRules.progress_at(lane_id, last_wp), length, 0.001, "progress end %s" % lane_id)

		var samples := 33
		var total_steps := samples - 1
		var previous := -1.0
		for i in range(samples):
			var t: float = float(i) / float(total_steps)
			var pos: Vector2 = _point_on_polyline(waypoints, t)
			var progress: float = PathRules.progress_at(lane_id, pos)
			check_true(
				progress >= previous - 0.001,
				"progress monotonic %s at sample %d" % [lane_id, i]
			)
			check_true(
				progress >= 0.0 and progress <= length + 0.001,
				"progress clamped %s at sample %d" % [lane_id, i]
			)
			previous = progress

		var beyond: Vector2 = PathRules.cell_to_world(60, 11)
		var clamped: float = PathRules.progress_at(lane_id, beyond)
		check_true(
			clamped >= 0.0 and clamped <= length + 0.001,
			"progress clamp beyond end %s" % lane_id
		)

	check_approx(PathRules.progress_at("nowhere", Vector2.ZERO), 0.0, 0.0001, "progress unknown lane")
	return true


# --- targeting --------------------------------------------------------------

func _candidate(id_value: int, hp: float, progress: float, pos: Vector2, flying: bool) -> Dictionary:
	return {
		"id": id_value,
		"hp": hp,
		"progress": progress,
		"position": pos,
		"flying": flying,
	}


func test_targeting_all_modes() -> bool:
	var candidates: Array = [
		_candidate(1, 100.0, 10.0, Vector2(0.0, 0.0), false),
		_candidate(2, 200.0, 30.0, Vector2(100.0, 0.0), false),
		_candidate(3, 50.0, 50.0, Vector2(50.0, 0.0), false),
		_candidate(4, 300.0, 99.0, Vector2(90.0, 0.0), true),
	]
	var tower := Vector2.ZERO

	var first: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.FIRST, tower, false)
	check_eq(int(first.get("id", -1)), 3, "FIRST greatest progress")
	var last: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.LAST, tower, false)
	check_eq(int(last.get("id", -1)), 1, "LAST least progress")
	var closest: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.CLOSEST, tower, false)
	check_eq(int(closest.get("id", -1)), 1, "CLOSEST nearest")
	var strongest: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.STRONGEST, tower, false)
	check_eq(int(strongest.get("id", -1)), 2, "STRONGEST greatest hp (air skipped)")
	var weakest: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.WEAKEST, tower, false)
	check_eq(int(weakest.get("id", -1)), 3, "WEAKEST least hp")

	var first_air: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.FIRST, tower, true)
	check_eq(int(first_air.get("id", -1)), 4, "FIRST includes air when allowed")
	var strongest_air: Dictionary = TargetingRules.pick_target(candidates, TargetingRules.Mode.STRONGEST, tower, true)
	check_eq(int(strongest_air.get("id", -1)), 4, "STRONGEST includes air when allowed")

	var invalid_high: Dictionary = TargetingRules.pick_target(candidates, 99, tower, true)
	check_true(invalid_high.is_empty(), "invalid mode high returns empty")
	var invalid_low: Dictionary = TargetingRules.pick_target(candidates, -1, tower, true)
	check_true(invalid_low.is_empty(), "invalid mode low returns empty")
	var none: Dictionary = TargetingRules.pick_target([], TargetingRules.Mode.FIRST, tower, true)
	check_true(none.is_empty(), "empty candidates returns empty")
	return true


func test_targeting_tie_breaks() -> bool:
	# Equal primary score (hp) -> greater progress wins.
	var tie_progress: Array = [
		_candidate(10, 100.0, 10.0, Vector2.ZERO, false),
		_candidate(11, 100.0, 20.0, Vector2.ZERO, false),
	]
	var tp: Dictionary = TargetingRules.pick_target(tie_progress, TargetingRules.Mode.STRONGEST, Vector2.ZERO, true)
	check_eq(int(tp.get("id", -1)), 11, "tie-break greater progress")

	# Equal primary and progress -> smaller id wins.
	var tie_id: Array = [
		_candidate(7, 100.0, 10.0, Vector2.ZERO, false),
		_candidate(3, 100.0, 10.0, Vector2.ZERO, false),
	]
	var ti: Dictionary = TargetingRules.pick_target(tie_id, TargetingRules.Mode.STRONGEST, Vector2.ZERO, true)
	check_eq(int(ti.get("id", -1)), 3, "tie-break smaller id")

	# Equal distance -> greater progress wins.
	var tie_close: Array = [
		_candidate(20, 50.0, 5.0, Vector2(10.0, 0.0), false),
		_candidate(21, 50.0, 9.0, Vector2(-10.0, 0.0), false),
	]
	var tc: Dictionary = TargetingRules.pick_target(tie_close, TargetingRules.Mode.CLOSEST, Vector2.ZERO, true)
	check_eq(int(tc.get("id", -1)), 21, "closest tie-break greater progress")

	# Equal progress under FIRST/LAST -> smaller id wins.
	var tie_first: Array = [
		_candidate(9, 10.0, 10.0, Vector2.ZERO, false),
		_candidate(2, 10.0, 10.0, Vector2.ZERO, false),
	]
	var tf: Dictionary = TargetingRules.pick_target(tie_first, TargetingRules.Mode.FIRST, Vector2.ZERO, true)
	check_eq(int(tf.get("id", -1)), 2, "FIRST equal progress smaller id")
	return true


func test_targeting_air_filter() -> bool:
	var air_only: Array = [
		_candidate(9, 10.0, 1.0, Vector2.ZERO, true),
	]
	var ground_only_tower: Dictionary = TargetingRules.pick_target(air_only, TargetingRules.Mode.FIRST, Vector2.ZERO, false)
	check_true(ground_only_tower.is_empty(), "flying filtered for ground-only tower")
	var air_tower: Dictionary = TargetingRules.pick_target(air_only, TargetingRules.Mode.FIRST, Vector2.ZERO, true)
	check_eq(int(air_tower.get("id", -1)), 9, "flying allowed for air tower")

	var mixed: Array = [
		_candidate(1, 10.0, 50.0, Vector2.ZERO, true),
		_candidate(2, 10.0, 5.0, Vector2.ZERO, false),
	]
	var picked: Dictionary = TargetingRules.pick_target(mixed, TargetingRules.Mode.FIRST, Vector2.ZERO, false)
	check_eq(int(picked.get("id", -1)), 2, "air skipped even with higher progress")
	return true


# --- waves ------------------------------------------------------------------

func test_waves_metadata() -> bool:
	check_eq(WaveRules.total(), 20, "WaveRules.total")
	check_eq(WaveData.total(), 20, "WaveData.total")
	var waves: Array = WaveData.all()
	check_eq(waves.size(), 20, "WaveData.all size")

	for i in range(waves.size()):
		var entry: Dictionary = waves[i]
		check_eq(int(entry.get("index", -1)), i + 1, "wave index order %d" % (i + 1))
		var bonus: int = int(entry.get("clear_bonus", -1))
		check_true(bonus >= 30 and bonus <= 150, "clear bonus range wave %d = %d" % [i + 1, bonus])

	check_eq(WaveData.clear_bonus(1), 30, "clear bonus wave 1")
	check_eq(WaveData.clear_bonus(20), 150, "clear bonus wave 20")
	check_eq(WaveData.clear_bonus(0), 0, "clear bonus invalid 0")
	check_eq(WaveData.clear_bonus(21), 0, "clear bonus invalid 21")

	for raw in [11, 15, 19]:
		var wave: int = int(raw)
		check_true(WaveRules.is_breather(wave), "breather wave %d" % wave)
	for raw in [1, 2, 10, 12, 14, 16, 18, 20]:
		var wave: int = int(raw)
		check_true(not WaveRules.is_breather(wave), "not breather wave %d" % wave)

	check_true(WaveRules.is_boss_wave(20), "boss wave 20")
	for raw in [1, 10, 19]:
		var wave: int = int(raw)
		check_true(not WaveRules.is_boss_wave(wave), "not boss wave %d" % wave)
	return true


# --- economy ----------------------------------------------------------------

func test_economy() -> bool:
	check_eq(EconomyRules.START_GOLD, 220, "START_GOLD")
	check_approx(EconomyRules.SELL_REFUND, 0.7, 0.0001, "SELL_REFUND")
	check_approx(EconomyRules.EARLY_CALL_PER_SEC, 2.0, 0.0001, "EARLY_CALL_PER_SEC")
	check_approx(EconomyRules.EARLY_CALL_CAP, 60.0, 0.0001, "EARLY_CALL_CAP")

	# Sell = floor(spent * 0.7).
	check_eq(EconomyRules.sell_value(100), 70, "sell 100 -> 70")
	check_eq(EconomyRules.sell_value(15), 10, "sell 15 -> floor(10.5)")
	check_eq(EconomyRules.sell_value(1), 0, "sell 1 -> floor(0.7)")
	check_eq(EconomyRules.sell_value(0), 0, "sell 0 -> 0")
	check_eq(EconomyRules.sell_value(-50), 0, "sell negative clamps to 0")

	# Early call = min(floor(sec * 2), 60).
	check_eq(EconomyRules.early_call_bonus(10.0), 20, "early 10s -> 20")
	check_eq(EconomyRules.early_call_bonus(1.0), 2, "early 1s -> 2")
	check_eq(EconomyRules.early_call_bonus(30.0), 60, "early 30s -> cap 60")
	check_eq(EconomyRules.early_call_bonus(100.0), 60, "early 100s -> cap 60")
	check_eq(EconomyRules.early_call_bonus(-5.0), 0, "early negative -> 0")
	check_eq(EconomyRules.early_call_bonus(10.5), 21, "early fractional floor")

	# Upgrade cost = tier.upgrade_cost for valid zero-based target tiers 1/2.
	check_eq(EconomyRules.upgrade_cost("lantern", 1), 55, "upgrade lantern tier 1")
	check_eq(EconomyRules.upgrade_cost("lantern", 2), 100, "upgrade lantern tier 2")
	check_eq(EconomyRules.upgrade_cost("spear", 1), 85, "upgrade spear tier 1")
	check_eq(EconomyRules.upgrade_cost("lantern", 0), 0, "upgrade tier 0 invalid")
	check_eq(EconomyRules.upgrade_cost("lantern", 3), 0, "upgrade tier 3 invalid")
	check_eq(EconomyRules.upgrade_cost("nope", 1), 0, "upgrade unknown tower")

	check_eq(EconomyRules.wave_clear_bonus(1), 30, "economy clear bonus delegates")
	return true


# --- combat -----------------------------------------------------------------

func test_combat_armor_and_pierce() -> bool:
	check_approx(CombatRules.apply_damage(100.0, 0.45, false), 55.0, 0.001, "armor 0.45 reduces to 55")
	check_approx(CombatRules.apply_damage(100.0, 0.0, false), 100.0, 0.001, "armor 0 keeps damage")
	check_approx(CombatRules.apply_damage(100.0, 1.0, false), 0.0, 0.001, "armor 1 blocks all")
	check_approx(CombatRules.apply_damage(100.0, 1.5, false), 0.0, 0.001, "armor clamped above 1")
	check_approx(CombatRules.apply_damage(100.0, -0.5, false), 100.0, 0.001, "armor clamped below 0")
	check_approx(CombatRules.apply_damage(100.0, 0.45, true), 100.0, 0.001, "pierce ignores armor")

	check_true(CombatRules.can_target(true, true), "air tower targets flying")
	check_true(CombatRules.can_target(true, false), "air tower targets ground")
	check_true(CombatRules.can_target(false, false), "ground tower targets ground")
	check_true(not CombatRules.can_target(false, true), "ground tower cannot target flying")
	return true


func test_combat_slow() -> bool:
	check_true(CombatRules.slow_apply(1.0, 0.55), "stronger slow applies")
	check_true(not CombatRules.slow_apply(0.55, 0.55), "equal slow does not apply")
	check_true(not CombatRules.slow_apply(0.55, 1.0), "weaker slow does not apply")
	check_true(CombatRules.slow_apply(0.9, 0.1), "much stronger slow applies")
	return true


func test_combat_chain() -> bool:
	var primary: Dictionary = {
		"id": 1,
		"position": Vector2(0.0, 0.0),
		"damage": 100.0,
	}
	var enemies: Array = [
		{"id": 2, "position": Vector2(10.0, 0.0)},
		{"id": 3, "position": Vector2(25.0, 0.0)},
		{"id": 4, "position": Vector2(100.0, 0.0)},
	]
	var hits: Array = CombatRules.chain_hits(primary, enemies, 2, 0.7)
	check_eq(hits.size(), 3, "chain 2 jumps -> 3 hits")
	if hits.size() == 3:
		check_eq(int(hits[0].get("id", -1)), 1, "chain primary id")
		check_approx(float(hits[0].get("damage", 0.0)), 100.0, 0.001, "chain primary full damage")
		check_eq(int(hits[1].get("id", -1)), 2, "chain jump 1 nearest id")
		check_approx(float(hits[1].get("damage", 0.0)), 70.0, 0.001, "chain jump 1 falloff 0.7")
		check_eq(int(hits[2].get("id", -1)), 3, "chain jump 2 nearest id")
		check_approx(float(hits[2].get("damage", 0.0)), 49.0, 0.001, "chain jump 2 falloff 0.49")

	check_eq(CombatRules.chain_hits({}, enemies, 2, 0.7).size(), 0, "chain empty primary -> []")
	check_eq(CombatRules.chain_hits(primary, [], 2, 0.7).size(), 1, "chain no enemies -> primary only")

	# Fewer candidates than jumps: stop early without duplicating.
	var one_extra: Array = [{"id": 2, "position": Vector2(10.0, 0.0)}]
	var short_chain: Array = CombatRules.chain_hits(primary, one_extra, 2, 0.7)
	check_eq(short_chain.size(), 2, "chain stops when no candidates remain")
	return true


func test_combat_splash() -> bool:
	var enemies: Array = [
		{"id": 1, "position": Vector2(0.0, 0.0), "flying": false},
		{"id": 2, "position": Vector2(10.0, 0.0), "flying": false},
		{"id": 3, "position": Vector2(0.0, 10.0), "flying": true},
		{"id": 4, "position": Vector2(200.0, 0.0), "flying": false},
	]
	var ground: Array = CombatRules.splash_targets(Vector2.ZERO, enemies, 15.0, false)
	check_eq(ground.size(), 2, "splash ground-only skips flying")
	var ids: Array = []
	for enemy in ground:
		ids.append(int(enemy.get("id", -1)))
	check_eq(ids, [1, 2], "splash preserves order and skips flying")

	var air: Array = CombatRules.splash_targets(Vector2.ZERO, enemies, 15.0, true)
	check_eq(air.size(), 3, "splash with air includes flying")

	check_eq(CombatRules.splash_targets(Vector2.ZERO, enemies, -1.0, true).size(), 0, "splash negative radius -> []")

	var boundary_enemy: Array = [{"id": 9, "position": Vector2(5.0, 0.0), "flying": false}]
	check_eq(
		CombatRules.splash_targets(Vector2.ZERO, boundary_enemy, 5.0, false).size(),
		1,
		"splash boundary inclusive"
	)
	return true


# --- save -------------------------------------------------------------------

func test_save_new_record() -> bool:
	var record: Dictionary = SaveRules.new_record()
	check_true(record.has("version"), "new record has version")
	check_true(record.has("settings"), "new record has settings")
	check_true(record.has("best"), "new record has best")
	check_eq(int(record.get("version", -1)), SaveRules.SAVE_VERSION, "new record version")

	var settings: Dictionary = record.get("settings", {})
	check_approx(float(settings.get("volume", -1.0)), 1.0, 0.0001, "new record volume")
	check_eq(settings.get("muted", true), false, "new record muted")
	check_eq(settings.get("reduced_motion", true), false, "new record reduced_motion")
	check_eq(settings.get("colorblind", true), false, "new record colorblind")

	var best: Dictionary = record.get("best", {})
	check_eq(int(best.get("wave", -1)), 0, "new record best.wave")
	check_eq(int(best.get("windows", -1)), 0, "new record best.windows")
	return true


func test_save_roundtrip() -> bool:
	var record: Dictionary = SaveRules.new_record()
	var settings: Dictionary = record["settings"]
	settings["volume"] = 0.42
	settings["muted"] = true
	settings["colorblind"] = true
	var best: Dictionary = record["best"]
	best["wave"] = 7
	best["windows"] = 3

	var text: String = SaveRules.serialize(record)
	check_true(text.length() > 0, "serialize non-empty")
	var back: Dictionary = SaveRules.deserialize(text)
	check_eq(int(back.get("version", -1)), 1, "roundtrip version")
	var back_settings: Dictionary = back.get("settings", {})
	check_approx(float(back_settings.get("volume", -1.0)), 0.42, 0.0001, "roundtrip volume")
	check_eq(back_settings.get("muted", false), true, "roundtrip muted")
	check_eq(back_settings.get("colorblind", false), true, "roundtrip colorblind")
	var back_best: Dictionary = back.get("best", {})
	check_eq(int(back_best.get("wave", -1)), 7, "roundtrip best.wave")
	check_eq(int(back_best.get("windows", -1)), 3, "roundtrip best.windows")

	# serialize() sanitizes before writing.
	var dirty: Dictionary = {
		"settings": {"volume": 9.0},
		"best": {"wave": 999},
	}
	var sanitized_text: String = SaveRules.serialize(dirty)
	var parsed: Dictionary = SaveRules.deserialize(sanitized_text)
	var parsed_settings: Dictionary = parsed.get("settings", {})
	var parsed_best: Dictionary = parsed.get("best", {})
	check_approx(float(parsed_settings.get("volume", -1.0)), 1.0, 0.0001, "serialize sanitizes volume")
	check_eq(int(parsed_best.get("wave", -1)), 20, "serialize sanitizes best.wave")
	return true


func test_save_sanitize() -> bool:
	var bad: Dictionary = {
		"settings": {
			"volume": 5.0,
			"muted": "yes",
			"reduced_motion": 1,
			"colorblind": "off",
		},
		"best": {"wave": 999, "windows": -3},
	}
	var clamped: Dictionary = SaveRules.sanitize(bad)
	var clamped_settings: Dictionary = clamped["settings"]
	var clamped_best: Dictionary = clamped["best"]
	check_approx(float(clamped_settings["volume"]), 1.0, 0.0001, "sanitize volume clamp high")
	check_eq(clamped_settings["muted"], true, "sanitize muted 'yes'")
	check_eq(clamped_settings["reduced_motion"], true, "sanitize reduced_motion 1")
	check_eq(clamped_settings["colorblind"], false, "sanitize colorblind 'off'")
	check_eq(int(clamped_best["wave"]), 20, "sanitize best.wave clamp 20")
	check_eq(int(clamped_best["windows"]), 0, "sanitize best.windows clamp 0")

	var negative: Dictionary = {"settings": {"volume": -2.0}}
	var negative_result: Dictionary = SaveRules.sanitize(negative)
	var negative_settings: Dictionary = negative_result["settings"]
	check_approx(float(negative_settings["volume"]), 0.0, 0.0001, "sanitize volume clamp low")

	var nan_record: Dictionary = {"settings": {"volume": NAN}}
	var nan_result: Dictionary = SaveRules.sanitize(nan_record)
	var nan_settings: Dictionary = nan_result["settings"]
	check_approx(float(nan_settings["volume"]), 1.0, 0.0001, "sanitize NaN volume -> default 1.0")

	# Wrong-typed sections fall back to the full default shape.
	var wrong: Dictionary = {"settings": 5, "best": "nope"}
	var wrong_result: Dictionary = SaveRules.sanitize(wrong)
	var wrong_settings: Dictionary = wrong_result["settings"]
	var wrong_best: Dictionary = wrong_result["best"]
	check_approx(float(wrong_settings["volume"]), 1.0, 0.0001, "sanitize wrong settings -> default volume")
	check_eq(int(wrong_best["wave"]), 0, "sanitize wrong best -> default wave")

	# Numeric best values are floored to ints and clamped non-negative.
	var fractional: Dictionary = {"best": {"wave": 4.9, "windows": 3.2}}
	var fractional_result: Dictionary = SaveRules.sanitize(fractional)
	var fractional_best: Dictionary = fractional_result["best"]
	check_eq(int(fractional_best["wave"]), 4, "sanitize best.wave floors 4.9")
	check_eq(int(fractional_best["windows"]), 3, "sanitize best.windows floors 3.2")
	return true


func test_save_malformed() -> bool:
	var malformed_texts: Array = ["", "not json", "{broken", "[1,2,3]", "42", "null", "\"hello\""]
	for raw in malformed_texts:
		var text: String = String(raw)
		var record: Dictionary = SaveRules.deserialize(text)
		check_eq(int(record.get("version", -1)), 1, "malformed fallback version: %s" % text)
		check_true(
			record.has("settings") and record.get("settings") is Dictionary,
			"malformed fallback settings: %s" % text
		)
		check_true(
			record.has("best") and record.get("best") is Dictionary,
			"malformed fallback best: %s" % text
		)
	return true


# --- facade -----------------------------------------------------------------

func _script_has_method(script: Script, method_name: String) -> bool:
	return script != null and script.has_method(method_name)


func test_facade_resolution() -> bool:
	var modules: Array = [
		{
			"path": "res://src/rules/path.gd",
			"class": PathRules,
			"methods": ["cell_to_world", "lane_waypoints", "lane_length", "progress_at"],
		},
		{
			"path": "res://src/rules/targeting.gd",
			"class": TargetingRules,
			"methods": ["pick_target"],
		},
		{
			"path": "res://src/rules/economy.gd",
			"class": EconomyRules,
			"methods": ["sell_value", "early_call_bonus", "wave_clear_bonus", "upgrade_cost"],
		},
		{
			"path": "res://src/rules/combat.gd",
			"class": CombatRules,
			"methods": ["apply_damage", "can_target", "slow_apply", "chain_hits", "splash_targets"],
		},
		{
			"path": "res://src/rules/waves.gd",
			"class": WaveRules,
			"methods": ["total", "story_beat", "is_breather", "is_boss_wave"],
		},
		{
			"path": "res://src/rules/save.gd",
			"class": SaveRules,
			"methods": ["new_record", "serialize", "deserialize", "sanitize"],
		},
	]

	for entry_raw in modules:
		var entry: Dictionary = entry_raw
		var path: String = String(entry["path"])
		check_true(ResourceLoader.exists(path), "rule script exists: %s" % path)
		var script: Script = load(path) as Script
		check_true(script != null, "rule script loads: %s" % path)
		check_eq(script, entry["class"], "class_name resolves to script: %s" % path)
		for method_raw in entry["methods"]:
			var method_name: String = String(method_raw)
			check_true(
				_script_has_method(script, method_name),
				"rule method %s::%s exists" % [path, method_name]
			)

	var facade_methods: Array = [
		"cell_to_world", "lane_waypoints", "lane_length", "progress_at",
		"pick_target",
		"sell_value", "early_call_bonus", "wave_clear_bonus", "upgrade_cost",
		"apply_damage", "can_target", "slow_apply", "chain_hits", "splash_targets",
		"wave_total", "story_beat", "is_breather", "is_boss_wave",
		"new_save_record", "save_serialize", "save_deserialize", "sanitize_save",
	]
	for method_raw in facade_methods:
		var method_name: String = String(method_raw)
		check_true(_script_has_method(HLRules, method_name), "HLRules.%s exists" % method_name)

	# The facade's targeting enum mirrors the rules class.
	check_eq(HLRules.Mode.FIRST, TargetingRules.Mode.FIRST, "facade Mode.FIRST")
	check_eq(HLRules.Mode.LAST, TargetingRules.Mode.LAST, "facade Mode.LAST")
	check_eq(HLRules.Mode.CLOSEST, TargetingRules.Mode.CLOSEST, "facade Mode.CLOSEST")
	check_eq(HLRules.Mode.STRONGEST, TargetingRules.Mode.STRONGEST, "facade Mode.STRONGEST")
	check_eq(HLRules.Mode.WEAKEST, TargetingRules.Mode.WEAKEST, "facade Mode.WEAKEST")
	return true


func test_facade_parity() -> bool:
	# Path rules.
	check_eq(HLRules.cell_to_world(3, 4), PathRules.cell_to_world(3, 4), "facade cell_to_world")
	check_eq(HLRules.lane_waypoints("north"), PathRules.lane_waypoints("north"), "facade lane_waypoints")
	check_eq(HLRules.lane_length("north"), PathRules.lane_length("north"), "facade lane_length")
	var mid: Vector2 = _point_on_polyline(PathRules.lane_waypoints("north"), 0.5)
	check_approx(
		HLRules.progress_at("north", mid),
		PathRules.progress_at("north", mid),
		0.0001,
		"facade progress_at"
	)

	# Targeting rules.
	var candidates: Array = [
		_candidate(1, 100.0, 10.0, Vector2(0.0, 0.0), false),
		_candidate(2, 200.0, 30.0, Vector2(100.0, 0.0), false),
		_candidate(3, 50.0, 50.0, Vector2(50.0, 0.0), false),
	]
	for mode in [
		TargetingRules.Mode.FIRST,
		TargetingRules.Mode.LAST,
		TargetingRules.Mode.CLOSEST,
		TargetingRules.Mode.STRONGEST,
		TargetingRules.Mode.WEAKEST,
	]:
		check_eq(
			HLRules.pick_target(candidates, mode, Vector2.ZERO, false),
			TargetingRules.pick_target(candidates, mode, Vector2.ZERO, false),
			"facade pick_target mode %d" % mode
		)

	# Economy rules.
	check_eq(HLRules.sell_value(100), EconomyRules.sell_value(100), "facade sell_value")
	check_eq(HLRules.sell_value(15), EconomyRules.sell_value(15), "facade sell_value floor")
	check_eq(HLRules.early_call_bonus(10.5), EconomyRules.early_call_bonus(10.5), "facade early_call_bonus")
	check_eq(HLRules.wave_clear_bonus(1), EconomyRules.wave_clear_bonus(1), "facade wave_clear_bonus")
	check_eq(HLRules.upgrade_cost("lantern", 2), EconomyRules.upgrade_cost("lantern", 2), "facade upgrade_cost")

	# Combat rules.
	check_approx(
		HLRules.apply_damage(100.0, 0.45, false),
		CombatRules.apply_damage(100.0, 0.45, false),
		0.0001,
		"facade apply_damage"
	)
	check_eq(HLRules.can_target(false, true), CombatRules.can_target(false, true), "facade can_target")
	check_eq(HLRules.slow_apply(1.0, 0.55), CombatRules.slow_apply(1.0, 0.55), "facade slow_apply")
	var primary: Dictionary = {"id": 1, "position": Vector2(0.0, 0.0), "damage": 100.0}
	var enemies: Array = [
		{"id": 2, "position": Vector2(10.0, 0.0)},
		{"id": 3, "position": Vector2(25.0, 0.0)},
	]
	check_eq(
		HLRules.chain_hits(primary, enemies, 2, 0.7),
		CombatRules.chain_hits(primary, enemies, 2, 0.7),
		"facade chain_hits"
	)
	var splash_candidates: Array = [
		{"id": 1, "position": Vector2(0.0, 0.0), "flying": false},
		{"id": 2, "position": Vector2(0.0, 10.0), "flying": true},
	]
	check_eq(
		HLRules.splash_targets(Vector2.ZERO, splash_candidates, 15.0, false),
		CombatRules.splash_targets(Vector2.ZERO, splash_candidates, 15.0, false),
		"facade splash_targets"
	)

	# Wave rules.
	check_eq(HLRules.wave_total(), WaveRules.total(), "facade wave_total")
	check_eq(HLRules.story_beat(10), WaveRules.story_beat(10), "facade story_beat")
	check_eq(HLRules.story_beat(5), WaveRules.story_beat(5), "facade story_beat empty")
	check_eq(HLRules.is_breather(11), WaveRules.is_breather(11), "facade is_breather")
	check_eq(HLRules.is_boss_wave(20), WaveRules.is_boss_wave(20), "facade is_boss_wave")

	# Save rules.
	check_eq(HLRules.new_save_record(), SaveRules.new_record(), "facade new_save_record")
	var record: Dictionary = SaveRules.new_record()
	var settings: Dictionary = record["settings"]
	settings["volume"] = 0.42
	settings["muted"] = true
	var best: Dictionary = record["best"]
	best["wave"] = 7
	check_eq(HLRules.sanitize_save(record), SaveRules.sanitize(record), "facade sanitize_save")
	var text: String = SaveRules.serialize(record)
	check_eq(HLRules.save_serialize(record), SaveRules.serialize(record), "facade save_serialize")
	check_eq(HLRules.save_deserialize(text), SaveRules.deserialize(text), "facade save_deserialize")
	return true


func test_facade_save_version_guard() -> bool:
	# A version-2 record must be rejected by the facade, not silently sanitized.
	var version_two: Dictionary = SaveRules.new_record()
	version_two["version"] = 2
	var version_two_best: Dictionary = version_two["best"]
	version_two_best["wave"] = 9
	var version_two_text: String = JSON.stringify(version_two)

	var rejected: Dictionary = HLRules.save_deserialize(version_two_text)
	check_eq(int(rejected.get("version", -1)), 1, "facade version 2 -> default version")
	var rejected_best: Dictionary = rejected.get("best", {})
	check_eq(int(rejected_best.get("wave", -1)), 0, "facade version 2 -> default record")

	# SaveRules.deserialize itself does not reject the version (M-1), proving the
	# guard lives in the facade and still protects presentation callers.
	var direct: Dictionary = SaveRules.deserialize(version_two_text)
	check_eq(int(direct.get("version", -1)), 1, "SaveRules.deserialize sanitizes version to 1")
	var direct_best: Dictionary = direct.get("best", {})
	check_eq(int(direct_best.get("wave", -1)), 9, "SaveRules.deserialize keeps version-2 payload")

	# A version-1 record passes through to SaveRules.deserialize unchanged.
	var version_one: Dictionary = SaveRules.new_record()
	var version_one_best: Dictionary = version_one["best"]
	version_one_best["wave"] = 7
	var accepted: Dictionary = HLRules.save_deserialize(JSON.stringify(version_one))
	var accepted_best: Dictionary = accepted.get("best", {})
	check_eq(int(accepted_best.get("wave", -1)), 7, "facade accepts version 1")

	# Malformed text still returns a default record rather than throwing.
	var malformed: Dictionary = HLRules.save_deserialize("{broken")
	check_eq(int(malformed.get("version", -1)), 1, "facade malformed -> default version")
	return true


# --- save service -----------------------------------------------------------

func test_save_service_atomic_and_bak() -> bool:
	var base := "user://hearthlight_test_%d" % Time.get_ticks_usec()
	var path := base + ".json"
	var bak := path + ".bak"
	for stale_raw in [path, bak, path + ".tmp"]:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(String(stale_raw)))

	var first: Dictionary = SaveRules.new_record()
	var first_best: Dictionary = first["best"]
	first_best["wave"] = 3
	var second: Dictionary = SaveRules.new_record()
	var second_best: Dictionary = second["best"]
	second_best["wave"] = 5

	# Atomic write creates the primary, then rotates the previous file to .bak.
	check_eq(
		SaveService._write_atomic(path, SaveRules.serialize(first)),
		OK,
		"atomic write first"
	)
	check_true(FileAccess.file_exists(path), "primary exists after first write")
	check_eq(
		SaveService._write_atomic(path, SaveRules.serialize(second)),
		OK,
		"atomic write second"
	)
	check_true(FileAccess.file_exists(path), "primary exists after second write")
	check_true(FileAccess.file_exists(bak), ".bak exists after second write")

	var primary: Dictionary = SaveService._read_record(path)
	var primary_best: Dictionary = primary.get("best", {})
	check_eq(int(primary_best.get("wave", -1)), 5, "primary holds newest record")
	var backup: Dictionary = SaveService._read_record(bak)
	var backup_best: Dictionary = backup.get("best", {})
	check_eq(int(backup_best.get("wave", -1)), 3, ".bak holds previous record")

	# Simulate a crash-truncated primary; the loader must fall back to .bak.
	var file := FileAccess.open(path, FileAccess.WRITE)
	check_true(file != null, "open primary for corruption")
	if file != null:
		file.store_string("{\"version\": 1, \"bes")
		file.close()
	check_true(SaveService._read_record(path).is_empty(), "corrupt primary rejected")
	var recovered: Dictionary = SaveService._read_record(path)
	if recovered.is_empty():
		recovered = SaveService._read_record(bak)
	var recovered_best: Dictionary = recovered.get("best", {})
	check_eq(int(recovered_best.get("wave", -1)), 3, ".bak fallback recovers previous record")

	for stale_raw in [path, bak, path + ".tmp"]:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(String(stale_raw)))
	check_true(
		not FileAccess.file_exists(path) and not FileAccess.file_exists(bak),
		"temp save files removed"
	)
	return true


# --- boot -------------------------------------------------------------------

func _object_has_property(object: Object, property_name: String) -> bool:
	for entry_raw in object.get_property_list():
		var entry: Dictionary = entry_raw
		if String(entry.get("name", "")) == property_name:
			return true
	return false


func test_autoload_boot() -> bool:
	var state := root.get_node_or_null("GameState")
	check_true(state != null, "GameState autoload exists")
	check_eq(HLApp.state(), state, "HLApp.state resolves GameState")
	if state != null:
		for state_property_raw in [
			"gold", "windows", "wave", "phase", "speed", "paused", "best_wave", "best_windows",
		]:
			var state_property: String = String(state_property_raw)
			check_true(
				_object_has_property(state, state_property),
				"GameState.%s exists" % state_property
			)
		for state_method_raw in ["reset_run", "can_afford", "spend", "gain", "lose_window"]:
			var state_method: String = String(state_method_raw)
			check_true(state.has_method(state_method), "GameState.%s() exists" % state_method)

	var audio := root.get_node_or_null("AudioBus")
	check_true(audio != null, "AudioBus autoload exists")
	check_eq(HLApp.audio(), audio, "HLApp.audio resolves AudioBus")
	if audio != null:
		for audio_property_raw in ["music_ducked", "volume", "muted"]:
			var audio_property: String = String(audio_property_raw)
			check_true(
				_object_has_property(audio, audio_property),
				"AudioBus.%s exists" % audio_property
			)
		for audio_method_raw in ["set_music_duck", "set_volume", "set_muted", "play_tone"]:
			var audio_method: String = String(audio_method_raw)
			check_true(audio.has_method(audio_method), "AudioBus.%s() exists" % audio_method)
	return true


# --- scene/UI helpers -------------------------------------------------------

func _instantiate_scene(path: String) -> Node:
	var packed := load(path) as PackedScene
	if packed == null:
		return null
	return packed.instantiate()


func _dispose_nodes(nodes: Array) -> void:
	for node in nodes:
		if node != null and is_instance_valid(node):
			node.queue_free()
	await process_frame
	await process_frame


func _texts_of(node: Node, type_name: String) -> Array[String]:
	var texts: Array[String] = []
	if node == null or not is_instance_valid(node):
		return texts
	for child in node.find_children("*", type_name, true, false):
		texts.append(String(child.get("text")))
	return texts


func _reset_task_state() -> void:
	HLApp.reset_run()
	HLApp.set_phase("menu")
	HLApp.set_paused(false)
	HLApp.set_speed(1.0)
	# A 20/20 test best keeps the loop tests from writing the real user save.
	var record: Dictionary = HLRules.new_save_record()
	var best: Dictionary = record["best"]
	best["wave"] = 20
	best["windows"] = 20
	SaveService._record = record
	SaveService._loaded = true
	HLApp.audio_mute(true)


func _key_event(keycode: Key) -> InputEventKey:
	var event := InputEventKey.new()
	event.pressed = true
	event.echo = false
	event.keycode = keycode
	event.physical_keycode = keycode
	return event


func _press(play: Node, keycode: Key) -> void:
	play._unhandled_key_input(_key_event(keycode))


func _read_text(path: String) -> Variant:
	if not FileAccess.file_exists(path):
		return null
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return null
	var text := file.get_as_text()
	file.close()
	return text


func _write_text(path: String, text: String) -> bool:
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(text)
	file.close()
	return true


func _remove_file(path: String) -> void:
	if FileAccess.file_exists(path):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path))


# --- UI structural smoke ----------------------------------------------------

func test_ui_structural_smoke() -> bool:
	_reset_task_state()

	# main.tscn boots SaveService and defers into the menu.
	var main_scene := load("res://scenes/main.tscn") as PackedScene
	check_true(main_scene != null, "main.tscn loads")
	if main_scene == null:
		return true
	var main_node: Node = main_scene.instantiate()
	check_true(main_node != null, "main.tscn instantiates")
	check_eq(main_node.name, "Main", "main root name")
	check_true(main_node.get_script() != null, "main root has a script")
	root.add_child(main_node)
	await process_frame
	await process_frame
	var booted: Node = current_scene
	check_true(booted != null, "main defers into a scene")
	check_eq(booted.name if booted != null else "", "Menu", "main boots to menu")
	if booted != null:
		check_true(booted.get("_new_run") is Button, "booted menu has New Run")
		check_true(booted.get("_settings_button") is Button, "booted menu has Settings")
		check_true(booted.get("_best_label") is Label, "booted menu has best label")
	current_scene = null
	await _dispose_nodes([main_node, booted])
	check_eq(root.get_child_count(), _root_children, "main boot leaves no orphan root children")

	# menu.tscn on its own.
	var menu: Node = _instantiate_scene("res://scenes/menu.tscn")
	check_true(menu != null, "menu.tscn instantiates")
	if menu == null:
		return true
	root.add_child(menu)
	await process_frame
	await process_frame
	check_true(menu._new_run is Button, "menu New Run is a Button")
	check_eq(menu._new_run.text, "New Run", "menu New Run copy")
	check_eq(menu._settings_button.text, "Settings", "menu Settings copy")
	check_true(menu._best_label is Label, "menu best label exists")
	check_true(menu._settings is SettingsPanel, "menu owns a settings panel")
	check_true(root.gui_get_focus_owner() == menu._new_run, "menu opens with New Run focused")
	await _dispose_nodes([menu])
	check_eq(root.get_child_count(), _root_children, "menu leaves no orphan root children")

	# hud.tscn structure.
	var hud: Node = _instantiate_scene("res://scenes/hud.tscn")
	check_true(hud != null, "hud.tscn instantiates")
	if hud == null:
		return true
	root.add_child(hud)
	await process_frame
	await process_frame
	check_true(hud._gold_label is Label, "HUD gold label exists")
	check_eq(hud._gold_label.text, "Gold 220", "HUD gold initial copy")
	check_true(hud._windows_label is Label, "HUD windows label exists")
	check_eq(hud._windows_label.text, "Windows lit 20 / 20", "HUD windows initial copy")
	check_true(hud._wave_label is Label, "HUD wave label exists")
	check_eq(hud._wave_label.text, "Wave 1 / 20", "HUD wave initial copy")
	check_true(hud._clock_label is Label, "HUD clock label exists")
	check_true(hud._marks is WindowMarks, "HUD window marks exist")
	check_true(hud._topbar != null and hud._right_panel != null, "HUD top bar and right panel exist")
	check_true(hud._pause_button is Button, "HUD pause button exists")
	check_true(hud._start_button is Button, "HUD start button exists")
	check_true(hud._call_button is Button, "HUD call-early button exists")
	check_true(hud._cards.size() == 4, "HUD has exactly four build cards")
	for tower_id in ["lantern", "cider", "frost", "spear"]:
		check_true(hud._cards.has(tower_id), "build card %s exists" % tower_id)
		if hud._cards.has(tower_id):
			var card = hud._cards[tower_id]
			check_true(card is BuildCard, "build card %s is BuildCard" % tower_id)
			check_eq(card.tower_id, tower_id, "build card id %s" % tower_id)
			check_eq(card.custom_minimum_size, Vector2(270, 54), "build card %s is 270x54" % tower_id)
			check_true(card.custom_minimum_size.y >= 44.0, "build card %s >=44px tall" % tower_id)
	check_true(hud._target_button != null and not hud._target_button.visible, "target button hidden empty")
	check_true(hud._upgrade_button != null and not hud._upgrade_button.visible, "upgrade button hidden empty")
	check_true(hud._sell_button != null and not hud._sell_button.visible, "sell button hidden empty")
	check_true(hud._settings is SettingsPanel, "HUD settings panel exists")
	check_eq(hud._settings.visible, false, "HUD settings start hidden")
	check_eq(hud._pause_overlay.visible, false, "pause overlay starts hidden")
	check_eq(hud.has_modal(), false, "HUD starts with no modal")
	await _dispose_nodes([hud])
	check_eq(root.get_child_count(), _root_children, "HUD leaves no orphan root children")

	# play.tscn boots the HUD and board without a null dereference.
	_reset_task_state()
	var play: Node = _instantiate_scene("res://scenes/play.tscn")
	check_true(play != null, "play.tscn instantiates")
	if play == null:
		return true
	root.add_child(play)
	await process_frame
	await process_frame
	check_true(play.hud is Control, "play HUD is a Control")
	check_eq(play.get_node_or_null("HUDLayer/HUD"), play.hud, "play HUD path resolves")
	check_eq(play._phase, "build", "play starts in build phase")
	check_eq(HLApp.phase(), "build", "play publishes build phase")
	check_eq(HLApp.wave(), 1, "play starts at wave 1")
	check_eq(HLApp.windows(), 20, "play starts with 20 windows")
	check_eq(HLApp.gold(), 220, "play starts with 220 gold")
	check_eq(play._towers.size(), 0, "play starts with no towers")
	check_true(play._selected_tower == null, "play starts with no selection")
	check_eq(play._lane_paths.size(), 2, "play builds both lane paths")
	check_eq(play._village_cells.size(), MapData.VILLAGE_CELLS.size(), "play maps village cells")
	check_eq(play._blocked_cells.size(), MapData.BLOCKED_CELLS.size(), "play maps blocked cells")
	await _dispose_nodes([play])
	check_eq(root.get_child_count(), _root_children, "play leaves no orphan root children")

	# ending.tscn exposes exactly Restart and Menu with the authored copy.
	HLApp.set_wave(20)
	HLApp.state().windows = 7
	var victory: Node = _instantiate_scene("res://scenes/victory.tscn")
	check_true(victory != null, "victory.tscn instantiates")
	if victory != null:
		root.add_child(victory)
		await process_frame
		await process_frame
		var victory_buttons: Array = victory.find_children("*", "Button", true, false)
		check_eq(victory_buttons.size(), 2, "victory exposes exactly two buttons")
		var victory_texts: Array[String] = []
		for child in victory_buttons:
			victory_texts.append((child as Button).text)
			check_true((child as Button).custom_minimum_size.y >= 44.0, "victory button is >=44px tall")
		check_eq(victory_texts, ["Restart", "Menu"], "victory button order and copy")
		if victory_buttons.size() == 2:
			check_true(root.gui_get_focus_owner() == victory_buttons[0], "victory focuses Restart")
		var victory_labels: Array[String] = _texts_of(victory, "Label")
		check_true(victory_labels.has("Victory"), "victory title copy")
		check_true(
			victory_labels.has("Dawn breaks over Emberwick. Every window still burns."),
			"victory body copy"
		)
		check_true(victory_labels.has("Wave 20 / 20 · 7 windows lit"), "victory result copy")
		await _dispose_nodes([victory])

	HLApp.set_wave(6)
	HLApp.state().windows = 0
	var defeat: Node = _instantiate_scene("res://scenes/defeat.tscn")
	check_true(defeat != null, "defeat.tscn instantiates")
	if defeat != null:
		root.add_child(defeat)
		await process_frame
		await process_frame
		var defeat_buttons: Array = defeat.find_children("*", "Button", true, false)
		check_eq(defeat_buttons.size(), 2, "defeat exposes exactly two buttons")
		var defeat_texts: Array[String] = []
		for child in defeat_buttons:
			defeat_texts.append((child as Button).text)
		check_eq(defeat_texts, ["Restart", "Menu"], "defeat button order and copy")
		if defeat_buttons.size() == 2:
			check_true(root.gui_get_focus_owner() == defeat_buttons[0], "defeat focuses Restart")
		var defeat_labels: Array[String] = _texts_of(defeat, "Label")
		check_true(defeat_labels.has("Defeat"), "defeat title copy")
		check_true(
			defeat_labels.has("The last window goes dark. The Wild Hunt takes the village."),
			"defeat body copy"
		)
		check_true(defeat_labels.has("Wave 6 / 20 · 0 windows lit"), "defeat result copy")
		await _dispose_nodes([defeat])

	check_eq(root.get_child_count(), _root_children, "ending scenes leave no orphan root children")
	return true


# --- UI layout, focus and settings -----------------------------------------

func test_ui_layout_focus_and_settings() -> bool:
	_reset_task_state()

	var hud: Node = _instantiate_scene("res://scenes/hud.tscn")
	check_true(hud != null, "layout HUD instantiates")
	if hud == null:
		return true
	root.add_child(hud)
	await process_frame
	await process_frame

	check_true(
		hud._marks.size.x >= 163.0 and hud._marks.size.y >= 44.0,
		"WindowMarks is at least 163x44"
	)
	var marks_rect: Rect2 = hud._marks.get_global_rect()
	var windows_rect: Rect2 = hud._windows_label.get_global_rect()
	check_true(
		marks_rect.end.x <= windows_rect.position.x + 0.01,
		"WindowMarks does not overlap the windows label"
	)
	check_true(marks_rect.position.x >= 0.0, "WindowMarks stays on screen")
	check_true(windows_rect.end.x <= hud.size.x, "windows label stays on screen")

	hud.set_paused(true)
	await process_frame
	await process_frame
	check_true(hud.has_modal(), "pause opens a modal")
	check_eq(hud._main.visible, false, "pause hides the main HUD")
	check_eq(hud._pause_overlay.visible, true, "pause overlay is visible")
	check_true(root.gui_get_focus_owner() == hud._resume_button, "pause focuses Resume")

	hud._open_settings()
	await process_frame
	await process_frame
	check_true(hud.settings_open(), "pause opens settings")
	check_eq(hud._pause_content.visible, false, "settings hides pause content")
	check_eq(hud._settings.visible, true, "settings panel is visible")
	check_true(
		root.gui_get_focus_owner() == hud._settings._volume,
		"settings opens with the volume slider focused"
	)
	check_true(hud._settings._volume is HSlider, "settings volume is a slider")
	check_true(hud._settings._mute is CheckButton, "settings mute toggle exists")
	check_true(hud._settings._motion is CheckButton, "settings reduced-motion toggle exists")
	check_true(hud._settings._colorblind is CheckButton, "settings colourblind toggle exists")
	check_eq(hud._settings._mute.text, "Mute: Off", "settings mute copy")
	check_eq(hud._settings._motion.text, "Reduced motion: Off", "settings reduced-motion copy")
	check_eq(
		hud._settings._colorblind.text,
		"Colourblind patterns: Off",
		"settings colourblind copy"
	)

	check_true(hud.close_top_modal(), "escape-equivalent closes settings")
	await process_frame
	await process_frame
	check_eq(hud._settings.visible, false, "settings closes")
	check_eq(hud._pause_content.visible, true, "settings close restores pause content")
	check_true(
		root.gui_get_focus_owner() == hud._settings_button,
		"settings close returns focus to the pause Settings button"
	)
	check_true(HLApp.paused() == false, "standalone HUD pause does not write run state")

	check_true(hud.close_top_modal(), "second escape-equivalent closes pause")
	await process_frame
	await process_frame
	check_eq(hud.has_modal(), false, "pause closes")
	check_eq(hud._main.visible, true, "pause close restores the main HUD")
	check_true(root.gui_get_focus_owner() == hud._pause_button, "pause close returns focus to Pause")
	await _dispose_nodes([hud])
	check_eq(root.get_child_count(), _root_children, "layout HUD leaves no orphan root children")

	# Standalone settings panel: focus, 44px minimums and close signal.
	var panel := SettingsPanel.new()
	root.add_child(panel)
	await process_frame
	var closed_count := [0]
	panel.closed.connect(func() -> void: closed_count[0] += 1)
	panel.open_panel()
	await process_frame
	await process_frame
	check_eq(panel.visible, true, "standalone settings opens")
	check_true(root.gui_get_focus_owner() == panel._volume, "standalone settings focuses volume")
	check_approx(panel._volume.min_value, 0.0, 0.0001, "settings volume min")
	check_approx(panel._volume.max_value, 1.0, 0.0001, "settings volume max")
	check_approx(panel._volume.step, 0.01, 0.0001, "settings volume step")
	for control in [panel._volume, panel._mute, panel._motion, panel._colorblind, panel._back]:
		check_true((control as Control).custom_minimum_size.y >= 44.0, "settings control is >=44px tall")
	panel.close()
	await process_frame
	check_eq(closed_count[0], 1, "settings close emits closed once")
	check_eq(panel.visible, false, "standalone settings closes")
	await _dispose_nodes([panel])
	check_eq(root.get_child_count(), _root_children, "settings panel leaves no orphan root children")

	# Menu-origin settings hides content and returns focus to the menu Settings button.
	_reset_task_state()
	var menu: Node = _instantiate_scene("res://scenes/menu.tscn")
	check_true(menu != null, "menu settings scene instantiates")
	if menu != null:
		root.add_child(menu)
		await process_frame
		await process_frame
		menu._on_settings()
		await process_frame
		await process_frame
		check_eq(menu._content.visible, false, "menu settings hides menu content")
		check_eq(menu._settings.visible, true, "menu settings panel is visible")
		check_true(
			root.gui_get_focus_owner() == menu._settings._volume,
			"menu settings focuses volume"
		)
		menu._settings.close()
		await process_frame
		await process_frame
		check_eq(menu._content.visible, true, "menu settings close restores content")
		check_true(
			root.gui_get_focus_owner() == menu._settings_button,
			"menu settings close returns focus to Settings"
		)
		await _dispose_nodes([menu])
	check_eq(root.get_child_count(), _root_children, "menu settings leaves no orphan root children")
	return true


# --- full-loop integration --------------------------------------------------

func test_full_loop_victory() -> bool:
	_reset_task_state()
	var play: Node = _instantiate_scene("res://scenes/play.tscn")
	check_true(play != null, "victory play scene instantiates")
	if play == null:
		return true
	root.add_child(play)
	await process_frame
	await process_frame
	play.set_process(false)
	HLApp.set_speed(3.0)
	HLApp.gain(500000)
	check_eq(HLApp.wave(), 1, "victory run starts at wave 1")

	# Strong deterministic defence: every second open cell adjacent to a lane,
	# armed and upgraded through the real play.gd paths.
	var cells: Array[Vector2i] = []
	var seen: Dictionary = {}
	for lane in ["north", "south"]:
		for key in play._lane_cells[lane]:
			var lane_cell: Vector2i = key
			for dy in [-1, 0, 1]:
				for dx in [-1, 0, 1]:
					if dx == 0 and dy == 0:
						continue
					var candidate: Vector2i = lane_cell + Vector2i(dx, dy)
					if seen.has(candidate):
						continue
					if play._placement_reason(candidate).is_empty():
						seen[candidate] = true
						cells.append(candidate)
	check_true(cells.size() >= 40, "victory defence has enough open cells")
	for i in range(cells.size()):
		if i % 2 != 0:
			continue
		play._armed_id = "spear"
		play._try_place(cells[i])
	check_true(play._towers.size() >= 20, "victory defence placed towers")
	for tower in play._towers:
		play._selected_tower = tower
		play._upgrade_selected()
		play._upgrade_selected()
	check_true(play._towers.size() > 0 and play._towers[0].tier_index == 2, "victory defence upgraded")

	# Bounded accelerated simulation: drive play.gd's own _process directly.
	# 0.2s * 3x speed = 0.6 game-seconds per step, capped at 4000 game-seconds.
	var steps := 0
	while not play._ended and steps < 20000:
		play._process(0.2)
		steps += 1
	check_true(play._ended, "victory run ended")
	check_eq(HLApp.phase(), "victory", "victory phase")
	check_eq(HLApp.wave(), 20, "victory reached wave 20")
	check_true(HLApp.windows() >= 1, "victory keeps at least one window")
	var layer: Node = play.get_node_or_null("HUDLayer")
	check_true(layer != null, "victory HUD layer exists")
	if layer != null:
		check_true(layer.get_node_or_null("Victory") != null, "victory overlay exists")
	print("VICTORY SIM steps=%d wave=%d windows=%d" % [steps, HLApp.wave(), HLApp.windows()])
	await _dispose_nodes([play])
	check_eq(root.get_child_count(), _root_children, "victory run leaves no orphan root children")
	return true


func test_defeat_run() -> bool:
	_reset_task_state()
	var play: Node = _instantiate_scene("res://scenes/play.tscn")
	check_true(play != null, "defeat play scene instantiates")
	if play == null:
		return true
	root.add_child(play)
	await process_frame
	await process_frame
	play.set_process(false)
	HLApp.set_speed(3.0)

	var steps := 0
	while not play._ended and steps < 20000:
		play._process(0.2)
		steps += 1
	check_true(play._ended, "defeat run ended")
	check_eq(HLApp.phase(), "defeat", "defeat phase")
	check_eq(HLApp.windows(), 0, "defeat has zero windows")
	check_true(HLApp.wave() >= 1 and HLApp.wave() <= 20, "defeat records a wave between 1 and 20")

	var layer: Node = play.get_node_or_null("HUDLayer")
	check_true(layer != null, "defeat HUD layer exists")
	if layer != null:
		var overlay: Node = layer.get_node_or_null("Defeat")
		check_true(overlay != null, "defeat overlay exists")
		if overlay != null:
			var labels: Array[String] = _texts_of(overlay, "Label")
			check_true(labels.has("Defeat"), "defeat title copy")
			check_true(
				labels.has("The last window goes dark. The Wild Hunt takes the village."),
				"defeat body copy"
			)
			check_true(
				labels.has("Wave %d / 20 · 0 windows lit" % HLApp.wave()),
				"defeat result copy"
			)

	print("DEFEAT SIM steps=%d wave=%d" % [steps, HLApp.wave()])
	check_eq(int(EnemyData.get_by_id("horned-hunter").get("windows_cost", 0)), 5, "boss leak costs 5")
	HLApp.reset_run()
	check_eq(HLApp.windows(), 20, "defeat reset restores 20 windows")
	HLApp.lose_window(5)
	check_eq(HLApp.windows(), 15, "boss leak subtracts 5 windows")
	HLApp.lose_window(99)
	check_eq(HLApp.windows(), 0, "leak clamps at zero")
	HLApp.lose_window(1)
	check_eq(HLApp.windows(), 0, "leak stays clamped at zero")
	await _dispose_nodes([play])
	check_eq(root.get_child_count(), _root_children, "defeat run leaves no orphan root children")
	return true


# --- save/relaunch ----------------------------------------------------------

func test_save_relaunch_and_bak() -> bool:
	var primary_path: String = SaveService.SAVE_PATH
	var bak_path: String = SaveService.SAVE_BAK
	var tmp_path: String = primary_path + ".tmp"
	var original_primary: Variant = _read_text(primary_path)
	var original_bak: Variant = _read_text(bak_path)

	_remove_file(tmp_path)
	_remove_file(primary_path)
	_remove_file(bak_path)
	SaveService._record = {}
	SaveService._loaded = false

	var defaults: Dictionary = SaveService.load_record()
	check_eq(int(defaults.get("version", -1)), 1, "save starts at version 1")
	check_approx(float(SaveService.settings().get("volume", -1.0)), 1.0, 0.0001, "save default volume")
	check_eq(int(SaveService.best().get("wave", -1)), 0, "save default best wave")

	check_eq(SaveService.set_volume(0.37), OK, "save settings volume")
	check_eq(SaveService.set_muted(true), OK, "save settings mute")
	check_eq(SaveService.set_reduced_motion(true), OK, "save settings reduced motion")
	check_eq(SaveService.set_colorblind(true), OK, "save settings colourblind")
	check_eq(SaveService.update_best(14, 9), OK, "save settings best run")
	check_true(FileAccess.file_exists(primary_path), "primary save file exists")

	# Simulate a full quit/relaunch by clearing the in-memory cache.
	SaveService._record = {}
	SaveService._loaded = false
	var relaunched: Dictionary = SaveService.load_record()
	var relaunched_settings: Dictionary = relaunched.get("settings", {})
	var relaunched_best: Dictionary = relaunched.get("best", {})
	check_approx(float(relaunched_settings.get("volume", -1.0)), 0.37, 0.0001, "relaunch volume")
	check_eq(bool(relaunched_settings.get("muted", false)), true, "relaunch muted")
	check_eq(bool(relaunched_settings.get("reduced_motion", false)), true, "relaunch reduced motion")
	check_eq(bool(relaunched_settings.get("colorblind", false)), true, "relaunch colourblind")
	check_eq(int(relaunched_best.get("wave", -1)), 14, "relaunch best wave")
	check_eq(int(relaunched_best.get("windows", -1)), 9, "relaunch best windows")
	check_eq(relaunched.size(), 3, "save stores only version/settings/best")
	check_true(
		relaunched.has("version") and relaunched.has("settings") and relaunched.has("best"),
		"save has no run-state keys"
	)

	# Rotate the good primary into .bak, then corrupt the primary.
	check_eq(SaveService.set_volume(0.37), OK, "save rotates backup")
	check_true(FileAccess.file_exists(bak_path), ".bak exists after second write")
	check_true(_write_text(primary_path, "{\"version\": 1, \"bes"), "corrupt primary written")
	check_true(SaveService._read_record(primary_path).is_empty(), "corrupt primary rejected")
	SaveService._record = {}
	SaveService._loaded = false
	var recovered: Dictionary = SaveService.load_record()
	var recovered_settings: Dictionary = recovered.get("settings", {})
	var recovered_best: Dictionary = recovered.get("best", {})
	check_approx(float(recovered_settings.get("volume", -1.0)), 0.37, 0.0001, ".bak fallback volume")
	check_eq(bool(recovered_settings.get("colorblind", false)), true, ".bak fallback colourblind")
	check_eq(int(recovered_best.get("wave", -1)), 14, ".bak fallback best wave")
	check_eq(int(recovered_best.get("windows", -1)), 9, ".bak fallback best windows")

	# Restore whatever the user had before this test.
	SaveService._record = {}
	SaveService._loaded = false
	_remove_file(tmp_path)
	if original_primary == null:
		_remove_file(primary_path)
	else:
		check_true(_write_text(primary_path, String(original_primary)), "restore primary save")
	if original_bak == null:
		_remove_file(bak_path)
	else:
		check_true(_write_text(bak_path, String(original_bak)), "restore backup save")
	check_eq(_read_text(primary_path), original_primary, "primary save restored byte-for-byte")
	check_eq(_read_text(bak_path), original_bak, "backup save restored byte-for-byte")
	HLApp.audio_volume(1.0)
	HLApp.audio_mute(false)
	return true


# --- fixed-step simulation clock -------------------------------------------

func test_sim_clock_frame_rate_invariance() -> bool:
	var totals: Array[int] = []
	for fps_raw in [30, 60, 144]:
		var fps: int = int(fps_raw)
		var clock := SimClock.new()
		var frames: int = int(round(2.0 * float(fps)))
		var delta := 1.0 / float(fps)
		var steps := 0
		for _frame in range(frames):
			steps += clock.feed(delta)
		totals.append(steps)
		check_approx(clock.step_size(), 1.0 / 60.0, 1.0e-12, "default step at %d fps" % fps)
		check_eq(clock.max_steps(), 8, "default catch-up clamp at %d fps" % fps)
		check_approx(clock.total_dropped_time(), 0.0, 1.0e-9, "no dropped time at %d fps" % fps)
		check_approx(clock.accumulator(), 0.0, 1.0e-9, "accumulator drains at %d fps" % fps)
		check_eq(steps, 120, "%d fps runs 120 steps in two seconds" % fps)
	check_eq(totals[0], totals[1], "30 fps and 60 fps total steps match")
	check_eq(totals[1], totals[2], "60 fps and 144 fps total steps match")
	return true


func test_sim_clock_speed_scaling() -> bool:
	var per_speed: Array[int] = []
	var wall_frame := 1.0 / 60.0
	for speed_raw in [1.0, 2.0, 3.0]:
		var speed: float = float(speed_raw)
		var clock := SimClock.new()
		var steps := 0
		for _frame in range(60):
			steps += clock.feed(wall_frame * speed)
		per_speed.append(steps)
		check_eq(steps, int(60.0 * speed), "speed %.0fx scales steps proportionally" % speed)
	check_eq(per_speed[1], per_speed[0] * 2, "2x doubles the step count")
	check_eq(per_speed[2], per_speed[0] * 3, "3x triples the step count")
	return true


func test_sim_clock_pause_and_clamp() -> bool:
	var paused := SimClock.new()
	check_eq(
		paused.feed(0.5 * SimClock.DEFAULT_STEP_SECONDS),
		0,
		"partial frame waits for a whole step"
	)
	var held := paused.accumulator()
	check_true(held > 0.0, "partial frame retained in the accumulator")
	for frame in range(5):
		check_eq(paused.feed(0.0), 0, "pause frame %d feeds zero steps" % frame)
	check_approx(paused.accumulator(), held, 1.0e-12, "pause preserves the accumulator")
	check_approx(paused.total_dropped_time(), 0.0, 1.0e-12, "pause drops no time")

	var clamped := SimClock.new()
	var steps := clamped.feed(1.0)
	check_eq(steps, 8, "catch-up clamp bounds work to 8 steps")
	check_approx(clamped.dropped_time(), 52.0 / 60.0, 1.0e-9, "clamped feed reports dropped time")
	check_approx(clamped.total_dropped_time(), 52.0 / 60.0, 1.0e-9, "dropped time accumulates")
	check_true(clamped.accumulator() < clamped.step_size(), "clamped accumulator stays below one step")
	check_approx(
		float(steps) * clamped.step_size() + clamped.dropped_time(),
		1.0,
		1.0e-9,
		"steps plus dropped time account for the fed wall time"
	)
	check_eq(clamped.feed(0.0), 0, "zero feed after a clamp runs no catch-up")
	check_approx(clamped.dropped_time(), 0.0, 1.0e-12, "zero feed reports no new dropped time")

	var exact := SimClock.new()
	check_eq(exact.feed(8.0 / 60.0), 8, "exactly the clamp limit is not clamped")
	check_approx(exact.dropped_time(), 0.0, 1.0e-12, "exactly the clamp limit drops nothing")
	return true


func test_sim_clock_sequence_determinism() -> bool:
	var at_30 := _clock_sequence(30, 2.0)
	var at_144 := _clock_sequence(144, 2.0)
	check_eq(int(at_30["steps"]), 120, "sequence at 30 fps has 120 steps")
	check_eq(int(at_144["steps"]), 120, "sequence at 144 fps has 120 steps")
	check_eq(at_30["ticks"], at_144["ticks"], "same elapsed time yields the same tick sequence")
	check_eq(at_30["position"], at_144["position"], "same elapsed time yields the same state")
	var replay := _clock_sequence(30, 2.0)
	check_eq(at_30["ticks"], replay["ticks"], "same inputs replay the same tick sequence")
	check_eq(at_30["position"], replay["position"], "same inputs replay the same state")
	return true


func _clock_sequence(fps: int, seconds: float) -> Dictionary:
	var clock := SimClock.new()
	var frames: int = int(round(seconds * float(fps)))
	var delta := 1.0 / float(fps)
	var ticks: Array[int] = []
	var position := 0.0
	var velocity := 37.0
	for _frame in range(frames):
		var steps := clock.feed(delta)
		for _tick in range(steps):
			position += velocity * clock.step_size()
			ticks.append(ticks.size() + 1)
	return {
		"steps": ticks.size(),
		"ticks": ticks,
		"position": position,
	}


func test_play_fixed_step_determinism() -> bool:
	var play_30: Node = await _prepare_deterministic_play()
	check_true(play_30 != null, "deterministic play scene instantiates at 30 fps")
	if play_30 == null:
		return true
	_run_play_frames(play_30, 30, 1.0)
	var steps_before_pause := int(play_30._sim_steps_run)
	var elapsed_before_pause := float(play_30._wave_elapsed)
	play_30.hud.set_paused(true)
	for _frame in range(5):
		play_30._process(1.0)
	play_30.hud.set_paused(false)
	check_eq(int(play_30._sim_steps_run), steps_before_pause, "paused play runs no fixed steps")
	check_eq(float(play_30._wave_elapsed), elapsed_before_pause, "paused play keeps the wave clock")
	check_approx(float(play_30._sim_clock.accumulator()), 0.0, 1.0e-12, "paused play adds no time")
	var run_30: Dictionary = _run_play_frames(play_30, 30, 0.0)
	await _dispose_nodes([play_30])

	var play_100: Node = await _prepare_deterministic_play()
	check_true(play_100 != null, "deterministic play scene instantiates at 100 fps")
	if play_100 == null:
		return true
	var run_100: Dictionary = _run_play_frames(play_100, 100, 1.0)
	await _dispose_nodes([play_100])

	check_eq(root.get_child_count(), _root_children, "determinism runs leave no orphan root children")
	check_eq(int(run_30["steps"]), 60, "30 fps runs 60 fixed steps in one second")
	check_eq(int(run_100["steps"]), 60, "100 fps runs 60 fixed steps in one second")
	check_eq(int(run_30["steps"]), int(run_100["steps"]), "step count is frame-rate invariant")
	check_eq(run_30["wave_elapsed"], run_100["wave_elapsed"], "wave clock state matches exactly")
	check_eq(run_30["enemy_distance"], run_100["enemy_distance"], "enemy distance matches exactly")
	check_eq(run_30["enemy_x"], run_100["enemy_x"], "enemy x matches exactly")
	check_eq(run_30["enemy_y"], run_100["enemy_y"], "enemy y matches exactly")
	check_eq(int(run_30["next_enemy_id"]), int(run_100["next_enemy_id"]), "spawn id state matches")
	check_eq(int(run_30["windows"]), int(run_100["windows"]), "windows state matches")
	check_eq(int(run_30["wave"]), int(run_100["wave"]), "wave state matches")
	check_approx(float(run_30["accumulator"]), 0.0, 1.0e-9, "30 fps accumulator drains")
	check_approx(float(run_100["accumulator"]), 0.0, 1.0e-9, "100 fps accumulator drains")
	check_approx(float(run_30["dropped"]), 0.0, 1.0e-9, "30 fps drops no time")
	check_approx(float(run_100["dropped"]), 0.0, 1.0e-9, "100 fps drops no time")
	return true


func _prepare_deterministic_play() -> Node:
	_reset_task_state()
	var play: Node = _instantiate_scene("res://scenes/play.tscn")
	if play == null:
		return null
	root.add_child(play)
	await process_frame
	await process_frame
	play.set_process(false)
	play._phase = "wave"
	play._wave_started = true
	play._spawn_schedule = []
	play._spawn_cursor = 0
	play._wave_total = 0
	play._wave_elapsed = 0.0
	play._towers.clear()
	play._enemies.clear()
	play._projectiles.clear()
	play._next_enemy_id = 1
	play._spawn_enemy("barghest", "north")
	play._sim_clock.reset()
	play._sim_steps_run = 0
	play._sim_time_dropped = 0.0
	HLApp.set_wave(1)
	HLApp.set_phase("wave")
	HLApp.set_speed(1.0)
	HLApp.set_paused(false)
	return play


func _run_play_frames(play: Node, fps: int, seconds: float) -> Dictionary:
	var frames: int = int(round(seconds * float(fps)))
	var delta := 1.0 / float(fps)
	for _frame in range(frames):
		play._process(delta)
	var enemy: Node2D = play._enemies[0] if not play._enemies.is_empty() else null
	var result: Dictionary = {
		"steps": int(play._sim_steps_run),
		"wave_elapsed": float(play._wave_elapsed),
		"enemy_distance": -1.0,
		"enemy_x": -1.0,
		"enemy_y": -1.0,
		"next_enemy_id": int(play._next_enemy_id),
		"windows": HLApp.windows(),
		"wave": HLApp.wave(),
		"accumulator": float(play._sim_clock.accumulator()),
		"dropped": float(play._sim_time_dropped),
	}
	if enemy != null:
		result["enemy_distance"] = float(enemy.distance)
		result["enemy_x"] = float(enemy.position.x)
		result["enemy_y"] = float(enemy.position.y)
	return result


# --- keyboard-only path -----------------------------------------------------

func test_keyboard_only_path() -> bool:
	_reset_task_state()
	var play: Node = _instantiate_scene("res://scenes/play.tscn")
	check_true(play != null, "keyboard play scene instantiates")
	if play == null:
		return true
	root.add_child(play)
	await process_frame
	await process_frame
	play.set_process(false)

	for action in [
		"build_1", "build_2", "build_3", "build_4",
		"speed_1", "speed_2", "speed_3",
		"sell_mode", "upgrade_tower", "toggle_pause", "ui_cancel", "call_early",
		"ui_left", "ui_right", "ui_up", "ui_down",
	]:
		check_true(InputMap.has_action(action), "input action %s exists" % action)
		check_true(InputMap.action_get_events(action).size() >= 1, "input action %s has a binding" % action)

	# build_1..4 arm and disarm. Tab traversal itself is viewport-driven and is
	# not simulated headless; these drive play.gd's real keyboard handler.
	var build_keys: Array[Key] = [KEY_1, KEY_2, KEY_3, KEY_4]
	var tower_ids: Array[String] = ["lantern", "cider", "frost", "spear"]
	for i in range(build_keys.size()):
		_press(play, build_keys[i])
		check_eq(play._armed_id, tower_ids[i], "key %d arms %s" % [i + 1, tower_ids[i]])
		_press(play, build_keys[i])
		check_eq(play._armed_id, "", "key %d disarms" % (i + 1))

	# Arrow movement and Enter placement.
	play._cursor = Vector2i(12, 8)
	_press(play, KEY_1)
	_press(play, KEY_RIGHT)
	check_eq(play._cursor, Vector2i(13, 8), "right arrow moves the board cursor")
	_press(play, KEY_ENTER)
	check_eq(play._towers.size(), 1, "Enter places the armed tower")
	check_eq(HLApp.gold(), 160, "placement spends 60 gold")
	check_true(play._selected_tower != null, "placement selects the new tower")

	_press(play, KEY_BRACKETRIGHT)
	check_true(play._selected_tower == play._towers[0], "] selects the placed tower")
	_press(play, KEY_BRACKETLEFT)
	check_true(play._selected_tower == play._towers[0], "[ keeps the placed tower selected")

	_press(play, KEY_U)
	check_eq(play._towers[0].tier_index, 1, "U upgrades the selected tower")
	check_eq(HLApp.gold(), 105, "upgrade spends 55 gold")
	_press(play, KEY_T)
	check_eq(play._towers[0].targeting_mode, 1, "T cycles targeting to Last")
	_press(play, KEY_S)
	check_eq(play._towers.size(), 0, "S sells the selected tower")
	check_eq(HLApp.gold(), 185, "S refunds floor(115 * 0.7) = 80 gold")

	# Re-place for speed, pause and early-call checks.
	_press(play, KEY_1)
	_press(play, KEY_ENTER)
	check_eq(play._towers.size(), 1, "second Enter placement succeeds")
	check_eq(HLApp.gold(), 125, "second placement spends 60 gold")

	_press(play, KEY_Q)
	check_approx(HLApp.speed(), 1.0, 0.0001, "Q sets speed 1")
	_press(play, KEY_W)
	check_approx(HLApp.speed(), 2.0, 0.0001, "W sets speed 2")
	_press(play, KEY_E)
	check_approx(HLApp.speed(), 3.0, 0.0001, "E sets speed 3")
	_press(play, KEY_F)
	check_approx(HLApp.speed(), 1.0, 0.0001, "F cycles 3 -> 1")

	_press(play, KEY_P)
	check_eq(HLApp.paused(), true, "P pauses")
	_press(play, KEY_P)
	check_eq(HLApp.paused(), false, "P resumes")
	_press(play, KEY_ESCAPE)
	check_eq(HLApp.paused(), true, "Escape pauses when nothing is armed or open")
	_press(play, KEY_ESCAPE)
	check_eq(HLApp.paused(), false, "Escape resumes")

	# Escape pops settings before pause; the pause surface stays active.
	_press(play, KEY_P)
	check_true(play.hud._pause_active, "pause active before settings")
	play.hud._open_settings()
	await process_frame
	check_true(play.hud.settings_open(), "settings opened over pause")
	_press(play, KEY_ESCAPE)
	check_eq(play.hud.settings_open(), false, "Escape closes settings first")
	check_true(play.hud._pause_active, "pause remains active after closing settings")
	_press(play, KEY_ESCAPE)
	check_eq(HLApp.paused(), false, "second Escape closes pause")

	# Escape disarms an armed tower instead of opening pause.
	_press(play, KEY_1)
	check_eq(play._armed_id, "lantern", "tower armed before disarm")
	_press(play, KEY_ESCAPE)
	check_eq(play._armed_id, "", "Escape disarms the armed tower")
	check_eq(HLApp.paused(), false, "disarm Escape does not pause")

	# Space starts the wave early with the prep bonus.
	root.gui_release_focus()
	check_eq(play._phase, "build", "still in build before early call")
	var gold_before := HLApp.gold()
	_press(play, KEY_SPACE)
	check_eq(play._phase, "wave", "Space calls the wave early")
	check_eq(HLApp.phase(), "wave", "early call publishes wave phase")
	check_true(HLApp.gold() > gold_before, "early call grants a gold bonus")

	_press(play, KEY_P)
	check_eq(HLApp.paused(), true, "P pauses during a wave")
	_press(play, KEY_ESCAPE)
	check_eq(HLApp.paused(), false, "Escape resumes a paused wave")

	await _dispose_nodes([play])
	check_eq(root.get_child_count(), _root_children, "keyboard run leaves no orphan root children")
	return true
