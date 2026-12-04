extends Node

## Run-scoped state shared by rules and presentation. This autoload has no
## scene dependencies; best-run values intentionally survive reset_run().

var gold: int = EconomyRules.START_GOLD
var windows: int = MapData.VILLAGE_WINDOWS
var wave: int = 0
var phase: String = "menu"
var speed: float = 1.0
var paused: bool = false
var best_wave: int = 0
var best_windows: int = 0


func reset_run() -> void:
	gold = EconomyRules.START_GOLD
	windows = MapData.VILLAGE_WINDOWS
	wave = 0
	phase = "menu"
	speed = 1.0
	paused = false


func can_afford(cost: int) -> bool:
	return cost >= 0 and gold >= cost


func spend(cost: int) -> void:
	gold = maxi(gold - maxi(cost, 0), 0)


func gain(amount: int) -> void:
	gold += maxi(amount, 0)


func lose_window(count: int) -> void:
	windows = maxi(windows - maxi(count, 0), 0)
