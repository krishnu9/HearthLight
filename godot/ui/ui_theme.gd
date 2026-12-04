extends RefCounted
class_name HLUITheme

const PANEL := Color("#1a2238")
const PANEL_DEEP := Color("#11182a")
const CARD := Color("#202a42")
const TEXT := Color("#e8f0ff")
const TEXT_MUTED := Color("#c6d6f2")
const GOLD := Color("#ffd166")
const AMBER := Color("#f2a33c")
const INK := Color("#070a12")
const CYAN := Color("#7fdbff")
const IRON := Color("#8a93a6")
const DANGER := Color("#ffb3bd")
const BLOOD := Color("#d1495b")
const SNOW := Color("#e8f0ff")
const SNOW_SHADE := Color("#c6d6f2")
const ROAD := Color("#141a2e")
const NIGHT := Color("#0d1120")
const STONE := Color("#3c455e")
const WINDOW_DARK := Color("#2a3048")


static func stylebox(fill: Color, border: Color = Color.TRANSPARENT, border_width := 0,
		radius := 6, padding := Vector4(10, 8, 10, 8)) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = fill
	box.border_color = border
	box.set_border_width_all(border_width)
	box.set_corner_radius_all(radius)
	box.content_margin_left = padding.x
	box.content_margin_top = padding.y
	box.content_margin_right = padding.z
	box.content_margin_bottom = padding.w
	return box


static func make_theme() -> Theme:
	var theme := Theme.new()
	theme.default_font_size = 16
	theme.set_color("font_color", "Label", TEXT)
	theme.set_color("font_shadow_color", "Label", Color(0, 0, 0, 0.35))
	theme.set_constant("shadow_offset_x", "Label", 1)
	theme.set_constant("shadow_offset_y", "Label", 1)

	theme.set_color("font_color", "Button", TEXT)
	theme.set_color("font_hover_color", "Button", GOLD)
	theme.set_color("font_pressed_color", "Button", INK)
	theme.set_color("font_focus_color", "Button", GOLD)
	theme.set_color("font_disabled_color", "Button", Color(TEXT_MUTED, 0.62))
	theme.set_stylebox("normal", "Button", stylebox(CARD, IRON, 1))
	theme.set_stylebox("hover", "Button", stylebox(Color("#283753"), GOLD, 2))
	theme.set_stylebox("pressed", "Button", stylebox(AMBER, GOLD, 2))
	theme.set_stylebox("disabled", "Button", stylebox(Color("#172033"), Color("#303a50"), 1))
	theme.set_stylebox("focus", "Button", stylebox(Color.TRANSPARENT, GOLD, 2, 8, Vector4.ZERO))

	theme.set_stylebox("panel", "PanelContainer", stylebox(PANEL, Color("#38445f"), 1, 8))
	theme.set_stylebox("panel", "Panel", stylebox(PANEL, Color("#38445f"), 1, 8))
	theme.set_color("font_color", "CheckButton", TEXT)
	theme.set_color("font_hover_color", "CheckButton", GOLD)
	theme.set_color("font_pressed_color", "CheckButton", GOLD)
	theme.set_color("font_focus_color", "CheckButton", GOLD)
	theme.set_color("font_color", "RichTextLabel", TEXT)
	theme.set_color("default_color", "RichTextLabel", TEXT)
	theme.set_color("font_color", "HSlider", TEXT)
	theme.set_stylebox("slider", "HSlider", stylebox(PANEL_DEEP, IRON, 1, 5, Vector4(0, 4, 0, 4)))
	theme.set_stylebox("grabber_area", "HSlider", stylebox(AMBER, AMBER, 0, 5, Vector4.ZERO))
	theme.set_stylebox("grabber_area_highlight", "HSlider", stylebox(GOLD, GOLD, 0, 5, Vector4.ZERO))
	return theme


static func min_button(button: Button) -> void:
	button.custom_minimum_size = Vector2(44, 44)
	button.focus_mode = Control.FOCUS_ALL


static func title(text: String, size := 32, color := GOLD) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	return label


static func body(text: String, size := 16, color := TEXT) -> Label:
	var label := Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return label


static func keeper_title(tower_id: String) -> String:
	match tower_id:
		"lantern":
			return "Wren · Lamplighter"
		"cider":
			return "Osric · Innkeeper"
		"frost":
			return "Maren · Bell-ringer"
		"spear":
			return "Sir Aldous · Knight"
		_:
			return "Keeper"


static func panel_style(panel: Control, fill: Color = PANEL) -> void:
	panel.add_theme_stylebox_override("panel", stylebox(fill, Color("#38445f"), 1, 8))
