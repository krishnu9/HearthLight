class_name TowerData
extends RefCounted

## Frozen tower design data. Optional modifiers use neutral sentinels:
## splash_radius=0.0, slow_factor=1.0/slow_duration=0.0, and
## chain_jumps=0/chain_falloff=0.0.


static func all() -> Array[Dictionary]:
	var towers: Array[Dictionary] = [
		{
			"id": "lantern",
			"name": "Lantern Post",
			"keeper": "wren",
			"keeper_line": "I will set the lantern where the road turns.",
			"role": "Cheap single-target light bolts. Good against every enemy.",
			"cost": 60,
			"range": 112,
			"damage": 14,
			"fire_rate": 1.6,
			"projectile_speed": 520,
			"targets_air": true,
			"armor_pierce": false,
			"splash_radius": 0.0,
			"slow_factor": 1.0,
			"slow_duration": 0.0,
			"chain_jumps": 0,
			"chain_falloff": 0.0,
			"tiers": [
				{"upgrade_cost": 0, "damage": 14, "range": 112, "fire_rate": 1.6, "label": "Lantern Post"},
				{"upgrade_cost": 55, "damage": 22, "range": 128, "fire_rate": 1.7, "label": "Lantern Post II"},
				{"upgrade_cost": 100, "damage": 34, "range": 144, "fire_rate": 1.8, "label": "Lantern Post III"},
			],
		},
		{
			"id": "cider",
			"name": "Cider Barrel",
			"keeper": "osric",
			"keeper_line": "The cider is hot. The barrel is ready.",
			"role": "Hot splash. Ground only. Good against goblin swarms.",
			"cost": 75,
			"range": 120,
			"damage": 20,
			"fire_rate": 0.9,
			"projectile_speed": 300,
			"targets_air": false,
			"armor_pierce": false,
			"splash_radius": 48.0,
			"slow_factor": 1.0,
			"slow_duration": 0.0,
			"chain_jumps": 0,
			"chain_falloff": 0.0,
			"tiers": [
				{"upgrade_cost": 0, "damage": 20, "range": 120, "fire_rate": 0.9, "label": "Cider Barrel"},
				{"upgrade_cost": 65, "damage": 30, "range": 128, "fire_rate": 0.95, "label": "Cider Barrel II"},
				{"upgrade_cost": 110, "damage": 44, "range": 136, "fire_rate": 1.0, "label": "Cider Barrel III"},
			],
		},
		{
			"id": "frost",
			"name": "Frost Bell",
			"keeper": "maren",
			"keeper_line": "One bell for the frost. One bell for the gate.",
			"role": "A slow ring of frost. Low damage. Good against Night Riders.",
			"cost": 70,
			"range": 128,
			"damage": 9,
			"fire_rate": 1.2,
			"projectile_speed": 480,
			"targets_air": true,
			"armor_pierce": false,
			"splash_radius": 0.0,
			"slow_factor": 0.55,
			"slow_duration": 2.2,
			"chain_jumps": 0,
			"chain_falloff": 0.0,
			"tiers": [
				{"upgrade_cost": 0, "damage": 9, "range": 128, "fire_rate": 1.2, "label": "Frost Bell"},
				{"upgrade_cost": 60, "damage": 14, "range": 140, "fire_rate": 1.3, "label": "Frost Bell II"},
				{"upgrade_cost": 100, "damage": 20, "range": 152, "fire_rate": 1.4, "label": "Frost Bell III"},
			],
		},
		{
			"id": "spear",
			"name": "Silver Spear",
			"keeper": "aldous",
			"keeper_line": "Sharpen the silver. I will hold the line.",
			"role": "Chain of silver. Ignores armour. Good against Barrow Knights.",
			"cost": 100,
			"range": 136,
			"damage": 32,
			"fire_rate": 0.8,
			"projectile_speed": 640,
			"targets_air": true,
			"armor_pierce": true,
			"splash_radius": 0.0,
			"slow_factor": 1.0,
			"slow_duration": 0.0,
			"chain_jumps": 2,
			"chain_falloff": 0.7,
			"tiers": [
				{"upgrade_cost": 0, "damage": 32, "range": 136, "fire_rate": 0.8, "label": "Silver Spear"},
				{"upgrade_cost": 85, "damage": 46, "range": 148, "fire_rate": 0.85, "label": "Silver Spear II"},
				{"upgrade_cost": 140, "damage": 64, "range": 160, "fire_rate": 0.9, "label": "Silver Spear III"},
			],
		},
	]
	return towers


static func get_by_id(tower_id: String) -> Dictionary:
	for tower in all():
		if String(tower.get("id", "")) == tower_id:
			return tower
	return {}


static func get_tier(tower_id: String, tier_index: int) -> Dictionary:
	var tower := get_by_id(tower_id)
	if tower.is_empty():
		return {}
	var tiers: Array = tower.get("tiers", [])
	if tier_index < 0 or tier_index >= tiers.size():
		return {}
	return tiers[tier_index]


static func ids() -> Array[String]:
	var result: Array[String] = []
	for tower in all():
		result.append(String(tower["id"]))
	return result
