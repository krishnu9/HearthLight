class_name WaveRules
extends RefCounted

## Pure wave metadata: totals, story beats and pacing flags.

const _STORY_BEATS: Dictionary = {
	1: "The square is lit. Emberwick holds the gate until dawn.",
	10: "Midnight. The Wild Hunt circles the gate.",
	20: "First light comes near. The Horned Hunter rides.",
}


static func total() -> int:
	return WaveData.total()


static func story_beat(wave: int) -> String:
	return String(_STORY_BEATS.get(wave, ""))


static func is_breather(wave: int) -> bool:
	return wave == 11 or wave == 15 or wave == 19


static func is_boss_wave(wave: int) -> bool:
	return wave == 20
