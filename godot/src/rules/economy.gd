class_name EconomyRules
extends RefCounted

## Pure gold and refund rules.

const START_GOLD: int = 220
const SELL_REFUND: float = 0.7
const EARLY_CALL_PER_SEC: float = 2.0
const EARLY_CALL_CAP: float = 60.0


static func sell_value(total_spent: int) -> int:
	return floori(float(maxi(total_spent, 0)) * SELL_REFUND)


static func early_call_bonus(seconds_skipped: float) -> int:
	var earned := floori(maxf(seconds_skipped, 0.0) * EARLY_CALL_PER_SEC)
	return mini(earned, int(EARLY_CALL_CAP))


static func wave_clear_bonus(wave: int) -> int:
	return WaveData.clear_bonus(wave)


static func upgrade_cost(tower_id: String, to_tier: int) -> int:
	if to_tier < 1 or to_tier > 2:
		return 0
	var tier := TowerData.get_tier(tower_id, to_tier)
	return int(tier.get("upgrade_cost", 0))
