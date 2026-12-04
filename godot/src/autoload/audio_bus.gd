extends Node

## Runtime audio buses and generated placeholder tones. Presentation may swap
## in richer synthesis later without changing the bus names.

const DUCK_DB: float = -5.0

var music_ducked: bool = false
var volume: float = 1.0
var muted: bool = false


func _ready() -> void:
	_ensure_bus("Master")
	_ensure_bus("SFX")
	_ensure_bus("Music")
	_apply_master_volume()
	_apply_music_duck()


func set_music_duck(ducked: bool) -> void:
	music_ducked = ducked
	_apply_music_duck()


func set_volume(value: float) -> void:
	volume = clampf(value, 0.0, 1.0)
	_apply_master_volume()


func set_muted(value: bool) -> void:
	muted = value
	_apply_master_volume()


func play_tone(freq: float, duration: float) -> void:
	if freq <= 0.0 or duration <= 0.0 or muted:
		return

	var player := AudioStreamPlayer.new()
	var generator := AudioStreamGenerator.new()
	generator.mix_rate = 22050.0
	generator.buffer_length = duration + 0.1
	player.stream = generator
	player.bus = "SFX"
	add_child(player)
	player.play()

	var playback := player.get_stream_playback() as AudioStreamGeneratorPlayback
	if playback == null:
		player.queue_free()
		return

	var frame_count := int(generator.mix_rate * duration)
	for frame in range(frame_count):
		var attack := minf(float(frame) / 64.0, 1.0)
		var release := minf(float(frame_count - frame) / 256.0, 1.0)
		var sample := sin(TAU * freq * float(frame) / generator.mix_rate)
		sample *= 0.18 * attack * release
		if not playback.push_frame(Vector2(sample, sample)):
			break

	var cleanup := Timer.new()
	cleanup.one_shot = true
	cleanup.wait_time = duration + 0.15
	cleanup.timeout.connect(player.queue_free)
	cleanup.timeout.connect(cleanup.queue_free)
	add_child(cleanup)
	cleanup.start()


func _ensure_bus(bus_name: String) -> int:
	var index := AudioServer.get_bus_index(bus_name)
	if index >= 0:
		return index
	AudioServer.add_bus()
	index = AudioServer.bus_count - 1
	AudioServer.set_bus_name(index, bus_name)
	return index


func _apply_master_volume() -> void:
	var master := AudioServer.get_bus_index("Master")
	if master < 0:
		return
	AudioServer.set_bus_volume_db(master, linear_to_db(maxf(volume, 0.0001)))
	AudioServer.set_bus_mute(master, muted)


func _apply_music_duck() -> void:
	var music := AudioServer.get_bus_index("Music")
	if music < 0:
		return
	AudioServer.set_bus_volume_db(music, DUCK_DB if music_ducked else 0.0)
