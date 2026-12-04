class_name WaveData
extends RefCounted

## Frozen wave data transcribed from the design source. Each group spawns
## `count` enemies with `spacing` seconds between consecutive spawns.


static func all() -> Array[Dictionary]:
	var waves: Array[Dictionary] = [
		{
			"index": 1,
			"groups": [{"enemy": "barghest", "count": 5, "spacing": 5.3}],
			"clear_bonus": 30,
			"preview_tag": "Hounds",
		},
		{
			"index": 2,
			"groups": [{"enemy": "barghest", "count": 7, "spacing": 3.35}],
			"clear_bonus": 33,
			"preview_tag": "Hounds",
		},
		{
			"index": 3,
			"groups": [{"enemy": "night-rider", "count": 7, "spacing": 3.35}],
			"clear_bonus": 36,
			"preview_tag": "Riders",
		},
		{
			"index": 4,
			"groups": [
				{"enemy": "barghest", "count": 6, "spacing": 2.3},
				{"enemy": "night-rider", "count": 5, "spacing": 2.3},
			],
			"clear_bonus": 39,
			"preview_tag": "Hounds and Riders",
		},
		{
			"index": 5,
			"groups": [{"enemy": "goblin", "count": 25, "spacing": 0.9}],
			"clear_bonus": 42,
			"preview_tag": "Goblins",
		},
		{
			"index": 6,
			"groups": [
				{"enemy": "goblin", "count": 18, "spacing": 0.9},
				{"enemy": "barghest", "count": 9, "spacing": 0.9},
			],
			"clear_bonus": 46,
			"preview_tag": "Goblin Swarm",
		},
		{
			"index": 7,
			"groups": [{"enemy": "banshee", "count": 10, "spacing": 2.4}],
			"clear_bonus": 50,
			"preview_tag": "Banshees",
		},
		{
			"index": 8,
			"groups": [
				{"enemy": "banshee", "count": 7, "spacing": 1.7},
				{"enemy": "night-rider", "count": 7, "spacing": 1.7},
			],
			"clear_bonus": 54,
			"preview_tag": "Wailing Air",
		},
		{
			"index": 9,
			"groups": [{"enemy": "barrow-knight", "count": 3, "spacing": 11.3}],
			"clear_bonus": 58,
			"preview_tag": "Iron",
		},
		{
			"index": 10,
			"groups": [
				{"enemy": "barghest", "count": 5, "spacing": 2.0},
				{"enemy": "night-rider", "count": 5, "spacing": 2.0},
				{"enemy": "banshee", "count": 4, "spacing": 2.0},
				{"enemy": "barrow-knight", "count": 3, "spacing": 2.0},
			],
			"clear_bonus": 64,
			"preview_tag": "Midnight Hunt",
		},
		{
			"index": 11,
			"groups": [
				{"enemy": "barghest", "count": 8, "spacing": 1.5},
				{"enemy": "banshee", "count": 8, "spacing": 1.5},
			],
			"clear_bonus": 66,
			"preview_tag": "Snowfall",
		},
		{
			"index": 12,
			"groups": [
				{"enemy": "banshee", "count": 4, "spacing": 3.7},
				{"enemy": "barrow-knight", "count": 4, "spacing": 3.7},
			],
			"clear_bonus": 70,
			"preview_tag": "Bells and Iron",
		},
		{
			"index": 13,
			"groups": [
				{"enemy": "night-rider", "count": 27, "spacing": 0.5},
				{"enemy": "barghest", "count": 27, "spacing": 0.5},
			],
			"clear_bonus": 74,
			"preview_tag": "The Rush",
		},
		{
			"index": 14,
			"groups": [
				{"enemy": "goblin", "count": 6, "spacing": 2.1},
				{"enemy": "barrow-knight", "count": 6, "spacing": 2.1},
			],
			"clear_bonus": 80,
			"preview_tag": "Swarm and Iron",
		},
		{
			"index": 15,
			"groups": [
				{"enemy": "banshee", "count": 4, "spacing": 3.7},
				{"enemy": "barrow-knight", "count": 4, "spacing": 3.7},
			],
			"clear_bonus": 84,
			"preview_tag": "Cold Air",
		},
		{
			"index": 16,
			"groups": [
				{"enemy": "night-rider", "count": 7, "spacing": 1.3},
				{"enemy": "banshee", "count": 7, "spacing": 1.3},
				{"enemy": "barrow-knight", "count": 6, "spacing": 1.3},
			],
			"clear_bonus": 90,
			"preview_tag": "The Hunt",
		},
		{
			"index": 17,
			"groups": [
				{"enemy": "goblin", "count": 7, "spacing": 1.9},
				{"enemy": "barrow-knight", "count": 7, "spacing": 1.9},
			],
			"clear_bonus": 96,
			"preview_tag": "Goblin Raiders",
		},
		{
			"index": 18,
			"groups": [
				{"enemy": "night-rider", "count": 7, "spacing": 1.12},
				{"enemy": "banshee", "count": 7, "spacing": 1.12},
				{"enemy": "barrow-knight", "count": 7, "spacing": 1.12},
			],
			"clear_bonus": 104,
			"preview_tag": "The Hunt",
		},
		{
			"index": 19,
			"groups": [
				{"enemy": "banshee", "count": 5, "spacing": 2.5},
				{"enemy": "barrow-knight", "count": 5, "spacing": 2.5},
			],
			"clear_bonus": 116,
			"preview_tag": "Last Breath",
		},
		{
			"index": 20,
			"groups": [
				{"enemy": "barghest", "count": 8, "spacing": 1.0},
				{"enemy": "night-rider", "count": 8, "spacing": 1.0},
				{"enemy": "barrow-knight", "count": 8, "spacing": 1.0},
				{"enemy": "horned-hunter", "count": 1, "spacing": 1.0},
			],
			"clear_bonus": 150,
			"preview_tag": "The Horned Hunter",
		},
	]
	return waves


static func get_wave(wave: int) -> Dictionary:
	for entry in all():
		if int(entry.get("index", 0)) == wave:
			return entry
	return {}


static func clear_bonus(wave: int) -> int:
	var entry := get_wave(wave)
	return int(entry.get("clear_bonus", 0))


static func preview_tag(wave: int) -> String:
	var entry := get_wave(wave)
	return String(entry.get("preview_tag", ""))


static func total() -> int:
	return all().size()
