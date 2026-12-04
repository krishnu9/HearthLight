class_name EnemyData
extends RefCounted

## Frozen enemy design data. Speeds are world pixels per second and armour is
## a fractional damage reduction in the range 0.0..1.0.


static func all() -> Array[Dictionary]:
	var enemies: Array[Dictionary] = [
		{
			"id": "barghest",
			"name": "Barghest",
			"hp": 84,
			"speed": 55,
			"armor": 0.0,
			"bounty": 7,
			"flying": false,
			"windows_cost": 1,
			"radius": 10,
		},
		{
			"id": "night-rider",
			"name": "Night Rider",
			"hp": 105,
			"speed": 110,
			"armor": 0.0,
			"bounty": 3,
			"flying": false,
			"windows_cost": 1,
			"radius": 11,
		},
		{
			"id": "barrow-knight",
			"name": "Barrow Knight",
			"hp": 700,
			"speed": 40,
			"armor": 0.45,
			"bounty": 12,
			"flying": false,
			"windows_cost": 1,
			"radius": 14,
		},
		{
			"id": "banshee",
			"name": "Banshee",
			"hp": 220,
			"speed": 70,
			"armor": 0.0,
			"bounty": 5,
			"flying": true,
			"windows_cost": 1,
			"radius": 12,
		},
		{
			"id": "goblin",
			"name": "Goblin",
			"hp": 55,
			"speed": 65,
			"armor": 0.0,
			"bounty": 1,
			"flying": false,
			"windows_cost": 1,
			"radius": 9,
		},
		{
			"id": "horned-hunter",
			"name": "The Horned Hunter",
			"hp": 2200,
			"speed": 38,
			"armor": 0.25,
			"bounty": 100,
			"flying": false,
			"windows_cost": 5,
			"radius": 16,
		},
	]
	return enemies


static func get_by_id(enemy_id: String) -> Dictionary:
	for enemy in all():
		if String(enemy.get("id", "")) == enemy_id:
			return enemy
	return {}


static func ids() -> Array[String]:
	var result: Array[String] = []
	for enemy in all():
		result.append(String(enemy["id"]))
	return result
