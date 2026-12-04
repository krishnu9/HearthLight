extends RefCounted
class_name SaveService

const SAVE_PATH := "user://hearthlight_save.json"
const SAVE_BAK := SAVE_PATH + ".bak"

static var _record: Dictionary = {}
static var _loaded := false


static func load_record() -> Dictionary:
	if _loaded:
		return _record
	_loaded = true
	var loaded := _read_record(SAVE_PATH)
	if loaded.is_empty():
		loaded = _read_record(SAVE_BAK)
	if loaded.is_empty():
		loaded = HLRules.new_save_record()
	_record = HLRules.sanitize_save(loaded)
	apply_audio()
	return _record


static func _read_record(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	var text := file.get_as_text()
	var parsed = JSON.parse_string(text)
	if not (parsed is Dictionary) or int(parsed.get("version", -1)) != 1:
		return {}
	return HLRules.save_deserialize(text)


static func record() -> Dictionary:
	return load_record()


static func settings() -> Dictionary:
	return load_record().get("settings", {})


static func best() -> Dictionary:
	return load_record().get("best", {})


static func reduced_motion() -> bool:
	return bool(settings().get("reduced_motion", false))


static func colorblind_patterns() -> bool:
	return bool(settings().get("colorblind", false))


static func set_volume(value: float) -> Error:
	load_record()
	_record["settings"]["volume"] = clampf(value, 0.0, 1.0)
	apply_audio()
	return save()


static func set_muted(value: bool) -> Error:
	load_record()
	_record["settings"]["muted"] = value
	apply_audio()
	return save()


static func set_reduced_motion(value: bool) -> Error:
	load_record()
	_record["settings"]["reduced_motion"] = value
	return save()


static func set_colorblind(value: bool) -> Error:
	load_record()
	_record["settings"]["colorblind"] = value
	return save()


static func update_best(wave: int, windows: int) -> Error:
	load_record()
	var best_wave := int(_record["best"].get("wave", 0))
	var best_windows := int(_record["best"].get("windows", 0))
	if wave > best_wave or (wave == best_wave and windows > best_windows):
		_record["best"]["wave"] = maxi(wave, 0)
		_record["best"]["windows"] = maxi(windows, 0)
		return save()
	return OK


static func save() -> Error:
	if not _loaded:
		return OK
	return _write_atomic(SAVE_PATH, HLRules.save_serialize(_record))


static func _write_atomic(path: String, text: String) -> Error:
	var tmp := path + ".tmp"
	var file := FileAccess.open(tmp, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	var wrote := file.store_string(text)
	file.close()
	if not wrote:
		DirAccess.remove_absolute(tmp)
		return ERR_FILE_CANT_WRITE
	var bak := path + ".bak"
	if FileAccess.file_exists(path):
		if FileAccess.file_exists(bak):
			var remove_error := DirAccess.remove_absolute(bak)
			if remove_error != OK:
				DirAccess.remove_absolute(tmp)
				return remove_error
		var backup_error := DirAccess.rename_absolute(path, bak)
		if backup_error != OK:
			DirAccess.remove_absolute(tmp)
			return backup_error
	var rename_error := DirAccess.rename_absolute(tmp, path)
	if rename_error != OK and FileAccess.file_exists(bak) and not FileAccess.file_exists(path):
		DirAccess.rename_absolute(bak, path)
	return rename_error


static func apply_audio() -> void:
	if not _loaded or _record.is_empty():
		return
	var config: Dictionary = _record.get("settings", {})
	HLApp.audio_volume(float(config.get("volume", 1.0)))
	HLApp.audio_mute(bool(config.get("muted", false)))
