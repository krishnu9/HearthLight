class_name SaveRules
extends RefCounted

## Versioned save-shape helpers. File I/O stays in the presentation layer.

const SAVE_VERSION: int = 1
const _MAX_BEST: int = 20


static func new_record() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"settings": {
			"volume": 1.0,
			"muted": false,
			"reduced_motion": false,
			"colorblind": false,
		},
		"best": {
			"wave": 0,
			"windows": 0,
		},
	}


static func serialize(record: Dictionary) -> String:
	return JSON.stringify(sanitize(record))


static func deserialize(text: String) -> Dictionary:
	var parsed: Variant = JSON.parse_string(text)
	if not (parsed is Dictionary):
		return new_record()
	var record: Dictionary = parsed
	return sanitize(record)


static func sanitize(record: Dictionary) -> Dictionary:
	var volume := 1.0
	var muted := false
	var reduced_motion := false
	var colorblind := false
	var settings_value: Variant = record.get("settings", null)
	if settings_value is Dictionary:
		var settings: Dictionary = settings_value
		volume = _coerce_volume(settings.get("volume", 1.0))
		muted = _coerce_bool(settings.get("muted", false), false)
		reduced_motion = _coerce_bool(settings.get("reduced_motion", false), false)
		colorblind = _coerce_bool(settings.get("colorblind", false), false)

	var best_wave := 0
	var best_windows := 0
	var best_value: Variant = record.get("best", null)
	if best_value is Dictionary:
		var best: Dictionary = best_value
		best_wave = _coerce_best(best.get("wave", 0))
		best_windows = _coerce_best(best.get("windows", 0))

	return {
		"version": SAVE_VERSION,
		"settings": {
			"volume": volume,
			"muted": muted,
			"reduced_motion": reduced_motion,
			"colorblind": colorblind,
		},
		"best": {
			"wave": best_wave,
			"windows": best_windows,
		},
	}


static func _coerce_volume(value: Variant) -> float:
	if value is int or value is float:
		var number := float(value)
		if is_nan(number):
			return 1.0
		return clampf(number, 0.0, 1.0)
	return 1.0


static func _coerce_bool(value: Variant, fallback: bool) -> bool:
	if value is bool:
		return bool(value)
	if value is int or value is float:
		return float(value) != 0.0
	if value is String:
		var text := String(value).strip_edges().to_lower()
		if text in ["true", "1", "yes", "on"]:
			return true
		if text in ["false", "0", "no", "off", ""]:
			return false
	return fallback


static func _coerce_best(value: Variant) -> int:
	if value is int or value is float:
		return clampi(int(value), 0, _MAX_BEST)
	return 0
