extends Node
class_name ThemeData

## Shared art tokens. Keep these in sync with GDD section 9.

const palette: Dictionary = {
	"nightIndigo": "#141a2e",
	"nightDeep": "#0d1120",
	"snow": "#e8f0ff",
	"snowShade": "#c6d6f2",
	"hearthAmber": "#f2a33c",
	"lanternGold": "#ffd166",
	"frostCyan": "#7fdbff",
	"ironGrey": "#8a93a6",
	"bloodEmber": "#d1495b",
	"mossGreen": "#4f7942",
	"windowDark": "#2a3048",
	"ink": "#070a12",
}


static func color(token: String) -> Color:
	var value := String(palette.get(token, palette["snow"]))
	return Color.from_string(value, Color.WHITE)
