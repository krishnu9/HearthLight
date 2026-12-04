extends RefCounted
class_name HLApp

## Small runtime bridge for autoload access. Keeping autoload identifiers out of
## script source lets `--check-only --script` validate each presentation script
## without the editor's autoload analyzer.


static func _autoload(name: String) -> Node:
	var loop := Engine.get_main_loop()
	if loop == null or not loop is SceneTree:
		return null
	return (loop as SceneTree).root.get_node_or_null(name)


static func state() -> Node:
	return _autoload("GameState")


static func audio() -> Node:
	return _autoload("AudioBus")


static func gold() -> int:
	var node := state()
	return int(node.gold) if node != null else EconomyRules.START_GOLD


static func windows() -> int:
	var node := state()
	return int(node.windows) if node != null else MapData.VILLAGE_WINDOWS


static func wave() -> int:
	var node := state()
	return int(node.wave) if node != null else 0


static func set_wave(value: int) -> void:
	var node := state()
	if node != null:
		node.wave = value


static func phase() -> String:
	var node := state()
	return String(node.phase) if node != null else "menu"


static func set_phase(value: String) -> void:
	var node := state()
	if node != null:
		node.phase = value


static func speed() -> float:
	var node := state()
	return float(node.speed) if node != null else 1.0


static func set_speed(value: float) -> void:
	var node := state()
	if node != null:
		node.speed = value


static func paused() -> bool:
	var node := state()
	return bool(node.paused) if node != null else false


static func set_paused(value: bool) -> void:
	var node := state()
	if node != null:
		node.paused = value


static func reset_run() -> void:
	var node := state()
	if node != null:
		node.reset_run()


static func can_afford(cost: int) -> bool:
	var node := state()
	return bool(node.can_afford(cost)) if node != null else cost >= 0 and gold() >= cost


static func spend(cost: int) -> void:
	var node := state()
	if node != null:
		node.spend(cost)


static func gain(amount: int) -> void:
	var node := state()
	if node != null:
		node.gain(amount)


static func lose_window(count: int) -> void:
	var node := state()
	if node != null:
		node.lose_window(count)


static func music_duck(ducked: bool) -> void:
	var node := audio()
	if node != null:
		node.set_music_duck(ducked)


static func play_tone(freq: float, duration: float) -> void:
	var node := audio()
	if node != null:
		node.play_tone(freq, duration)


static func audio_volume(value: float) -> void:
	var node := audio()
	if node != null:
		node.set_volume(value)


static func audio_mute(value: bool) -> void:
	var node := audio()
	if node != null:
		node.set_muted(value)
