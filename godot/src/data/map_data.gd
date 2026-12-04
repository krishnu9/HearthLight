class_name MapData
extends RefCounted

## Frozen board layout. Cell coordinates are grid coordinates; world
## coordinates are derived by PathRules from ORIGIN and TILE.

const COLS: int = 30
const ROWS: int = 20
const TILE: int = 32
const ORIGIN := Vector2(0.0, 80.0)
const VILLAGE_WINDOWS: int = 20
const EXIT := {"c": 28, "r": 11}

const LANES: Dictionary = {
	"north": [
		{"c": -1, "r": 3},
		{"c": 0, "r": 3},
		{"c": 6, "r": 3},
		{"c": 6, "r": 7},
		{"c": 12, "r": 7},
		{"c": 12, "r": 2},
		{"c": 17, "r": 2},
		{"c": 17, "r": 7},
		{"c": 24, "r": 7},
		{"c": 24, "r": 11},
		{"c": 28, "r": 11},
	],
	"south": [
		{"c": -1, "r": 17},
		{"c": 0, "r": 17},
		{"c": 6, "r": 17},
		{"c": 6, "r": 12},
		{"c": 12, "r": 12},
		{"c": 12, "r": 17},
		{"c": 18, "r": 17},
		{"c": 18, "r": 12},
		{"c": 24, "r": 12},
		{"c": 24, "r": 11},
		{"c": 28, "r": 11},
	],
}

const VILLAGE_CELLS: Array = [
	{"c": 26, "r": 9},
	{"c": 27, "r": 9},
	{"c": 28, "r": 9},
	{"c": 29, "r": 9},
	{"c": 26, "r": 10},
	{"c": 27, "r": 10},
	{"c": 28, "r": 10},
	{"c": 29, "r": 10},
	{"c": 26, "r": 11},
	{"c": 27, "r": 11},
	{"c": 28, "r": 11},
	{"c": 29, "r": 11},
	{"c": 26, "r": 12},
	{"c": 27, "r": 12},
	{"c": 28, "r": 12},
	{"c": 29, "r": 12},
	{"c": 26, "r": 13},
	{"c": 27, "r": 13},
	{"c": 28, "r": 13},
	{"c": 29, "r": 13},
	{"c": 26, "r": 14},
	{"c": 27, "r": 14},
	{"c": 28, "r": 14},
	{"c": 29, "r": 14},
]

const BLOCKED_CELLS: Array = [
	{"c": 3, "r": 10},
	{"c": 3, "r": 11},
	{"c": 9, "r": 14},
	{"c": 15, "r": 6},
	{"c": 21, "r": 4},
	{"c": 27, "r": 4},
	{"c": 2, "r": 5},
	{"c": 20, "r": 10},
	{"c": 10, "r": 1},
	{"c": 5, "r": 19},
]


static func lane_cells(lane_id: String) -> Array:
	if not LANES.has(lane_id):
		return []
	var cells: Array = LANES[lane_id]
	return cells.duplicate(true)


static func is_blocked(c: int, r: int) -> bool:
	for cell in BLOCKED_CELLS:
		if int(cell["c"]) == c and int(cell["r"]) == r:
			return true
	return false


static func lane_ids() -> Array:
	return ["north", "south"]
