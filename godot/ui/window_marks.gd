extends Control
class_name WindowMarks

const GRID_COLS := 10
const GRID_ROWS := 2
const CELL := Vector2(16, 9)
const MARK_SIZE := Vector2(15, 7)
const PADDING := Vector2(2, 2)

var lit := 20
var total := 20


func _ready() -> void:
	var grid_height := PADDING.y * 2.0 + (GRID_ROWS - 1) * CELL.y + MARK_SIZE.y
	custom_minimum_size = Vector2(
		PADDING.x * 2.0 + (GRID_COLS - 1) * CELL.x + MARK_SIZE.x,
		maxf(44.0, grid_height))
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	tooltip_text = "Windows lit: 20 of 20"


func set_windows(value: int) -> void:
	lit = clampi(value, 0, total)
	tooltip_text = "Windows lit: %d of %d" % [lit, total]
	queue_redraw()


func _draw() -> void:
	for i in total:
		var x := PADDING.x + float(i % GRID_COLS) * CELL.x
		var y := PADDING.y + float(i / GRID_COLS) * CELL.y
		var rect := Rect2(Vector2(x, y), MARK_SIZE)
		if i < lit:
			draw_rect(rect, HLUITheme.GOLD, true)
			draw_circle(rect.get_center(), 1.7, HLUITheme.INK)
		else:
			draw_rect(rect, HLUITheme.WINDOW_DARK, true)
			draw_line(rect.position, rect.end, HLUITheme.TEXT_MUTED, 1.2)
			draw_line(Vector2(rect.end.x, rect.position.y), Vector2(rect.position.x, rect.end.y), HLUITheme.TEXT_MUTED, 1.2)
