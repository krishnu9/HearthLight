class_name PathRules
extends RefCounted

## Pure lane geometry helpers. Positions are world-space pixels.


static func cell_to_world(c: int, r: int) -> Vector2:
	var tile := float(MapData.TILE)
	return MapData.ORIGIN + Vector2(
		(float(c) + 0.5) * tile,
		(float(r) + 0.5) * tile
	)


static func lane_waypoints(lane_id: String) -> Array[Vector2]:
	var waypoints: Array[Vector2] = []
	var cells: Array = MapData.lane_cells(lane_id)
	for cell in cells:
		if not (cell is Dictionary):
			continue
		var entry: Dictionary = cell
		waypoints.append(cell_to_world(int(entry.get("c", 0)), int(entry.get("r", 0))))
	return waypoints


static func lane_length(lane_id: String) -> float:
	var waypoints := lane_waypoints(lane_id)
	if waypoints.size() < 2:
		return 0.0
	var total := 0.0
	for i in range(waypoints.size() - 1):
		total += waypoints[i].distance_to(waypoints[i + 1])
	return total


static func progress_at(lane_id: String, pos: Vector2) -> float:
	var waypoints := lane_waypoints(lane_id)
	if waypoints.size() < 2:
		return 0.0

	var best_distance := INF
	var best_progress := 0.0
	var travelled := 0.0
	for i in range(waypoints.size() - 1):
		var start := waypoints[i]
		var finish := waypoints[i + 1]
		var segment := finish - start
		var segment_length := segment.length()
		if segment_length <= 0.0:
			continue

		var projection := clampf(
			(pos - start).dot(segment) / (segment_length * segment_length),
			0.0,
			1.0
		)
		var nearest := start + segment * projection
		var distance := pos.distance_squared_to(nearest)
		if distance < best_distance:
			best_distance = distance
			best_progress = travelled + projection * segment_length
		travelled += segment_length

	return clampf(best_progress, 0.0, lane_length(lane_id))
