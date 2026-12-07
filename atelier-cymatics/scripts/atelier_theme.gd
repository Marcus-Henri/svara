extends RefCounted
# Atelier "quiet luxury" UI theme: obsidian glass, burnished gold, ivory type.
# Built entirely in code from system fonts (no downloads, no paid assets).

const GOLD := Color(0.93, 0.78, 0.42)
const GOLD_BRIGHT := Color(1.0, 0.89, 0.60)
const GOLD_DIM := Color(0.82, 0.70, 0.42)
const IVORY := Color(0.93, 0.90, 0.84)
const MUTED := Color(0.76, 0.77, 0.82)
const INK := Color(0.045, 0.05, 0.065)

static var _body: Font
static var _serif: Font
static var _serif_italic: Font

static func body_font() -> Font:
	if _body == null:
		var f = SystemFont.new()
		f.font_names = PackedStringArray(["Segoe UI", "Helvetica Neue", "Inter", "Arial"])
		f.font_weight = 430
		f.antialiasing = TextServer.FONT_ANTIALIASING_LCD
		f.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_AUTO
		_body = f
	return _body

static func serif_font(tracking: int = 0) -> Font:
	if _serif == null:
		var f = SystemFont.new()
		f.font_names = PackedStringArray(["Cormorant Garamond", "Palatino Linotype", "Georgia", "Times New Roman"])
		f.font_weight = 400
		_serif = f
	if tracking == 0:
		return _serif
	var v = FontVariation.new()
	v.base_font = _serif
	v.spacing_glyph = tracking
	return v

static func serif_italic() -> Font:
	if _serif_italic == null:
		var f = SystemFont.new()
		f.font_names = PackedStringArray(["Cormorant Garamond", "Palatino Linotype", "Georgia", "Times New Roman"])
		f.font_italic = true
		_serif_italic = f
	return _serif_italic

static func tracked_body(tracking: int) -> Font:
	var v = FontVariation.new()
	v.base_font = body_font()
	v.spacing_glyph = tracking
	return v

static func circle_texture(diameter: int, fill: Color, ring: Color, ring_w: float = 1.5) -> ImageTexture:
	var img = Image.create_empty(diameter, diameter, false, Image.FORMAT_RGBA8)
	var c = Vector2(diameter, diameter) * 0.5
	var r: float = diameter * 0.5 - 1.0
	for y in range(diameter):
		for x in range(diameter):
			var d: float = Vector2(x + 0.5, y + 0.5).distance_to(c)
			var cover: float = clamp(r - d + 0.5, 0.0, 1.0)
			if cover <= 0.0:
				continue
			var col: Color = fill
			var edge: float = clamp(1.0 - (r - d) / ring_w, 0.0, 1.0)
			col = col.lerp(ring, edge)
			col.a *= cover
			img.set_pixel(x, y, col)
	return ImageTexture.create_from_image(img)

static func box(bg: Color, border: Color, radius: int = 10, bw: int = 1, mx: float = 14.0, my: float = 8.0) -> StyleBoxFlat:
	var s = StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(bw)
	s.set_corner_radius_all(radius)
	s.content_margin_left = mx
	s.content_margin_right = mx
	s.content_margin_top = my
	s.content_margin_bottom = my
	s.anti_aliasing = true
	return s

static func focus_ring() -> StyleBoxFlat:
	# Gold keyboard-focus outline (hidden after mouse clicks, see main._input).
	var s = StyleBoxFlat.new()
	s.bg_color = Color(0, 0, 0, 0)
	s.draw_center = false
	s.border_color = Color(GOLD, 0.95)
	s.set_border_width_all(2)
	s.set_corner_radius_all(10)
	s.anti_aliasing = true
	return s

static func _track(col: Color) -> StyleBoxFlat:
	var s = StyleBoxFlat.new()
	s.bg_color = col
	s.set_corner_radius_all(2)
	s.content_margin_top = 2
	s.content_margin_bottom = 2
	return s

static func _button_styles(t: Theme, type_name: String, normal: StyleBox, hover: StyleBox, pressed: StyleBox, fc: Color, fh: Color, fp: Color) -> void:
	t.set_stylebox("normal", type_name, normal)
	t.set_stylebox("hover", type_name, hover)
	t.set_stylebox("pressed", type_name, pressed)
	t.set_stylebox("hover_pressed", type_name, pressed)
	t.set_stylebox("focus", type_name, focus_ring())
	t.set_stylebox("disabled", type_name, normal)
	t.set_color("font_color", type_name, fc)
	t.set_color("font_hover_color", type_name, fh)
	t.set_color("font_pressed_color", type_name, fp)
	t.set_color("font_hover_pressed_color", type_name, fp)
	t.set_color("font_focus_color", type_name, fc)

static func build() -> Theme:
	var t = Theme.new()
	t.default_font = body_font()
	t.default_font_size = 15

	t.set_color("font_color", "Label", IVORY)

	# Standard buttons / dropdowns
	var n = box(Color(1, 1, 1, 0.035), Color(GOLD, 0.20))
	var h = box(Color(GOLD, 0.09), Color(GOLD, 0.55))
	var p = box(Color(GOLD, 0.22), Color(GOLD, 0.85))
	for tn in ["Button", "OptionButton"]:
		_button_styles(t, tn, n, h, p, IVORY, GOLD_BRIGHT, GOLD_BRIGHT)
		t.set_constant("h_separation", tn, 8)
	t.set_color("font_disabled_color", "Button", MUTED)

	# Segmented toggle (flat, small radius)
	t.set_type_variation("Segment", "Button")
	_button_styles(t, "Segment",
		box(Color(1, 1, 1, 0.03), Color(GOLD, 0.12), 8, 1, 8, 7),
		box(Color(GOLD, 0.08), Color(GOLD, 0.45), 8, 1, 8, 7),
		box(Color(GOLD, 0.20), Color(GOLD, 0.80), 8, 1, 8, 7),
		MUTED, GOLD_BRIGHT, GOLD_BRIGHT)

	# Primary gold action
	t.set_type_variation("Gold", "Button")
	_button_styles(t, "Gold",
		box(Color(GOLD, 0.14), Color(GOLD, 0.55), 10, 1, 14, 9),
		box(Color(GOLD, 0.26), Color(GOLD_BRIGHT, 0.90), 10, 1, 14, 9),
		box(Color(GOLD, 0.40), Color(GOLD_BRIGHT, 1.0), 10, 1, 14, 9),
		GOLD_BRIGHT, Color(1, 0.95, 0.78), Color(1, 0.97, 0.85))

	# Underlined tab
	t.set_type_variation("Tab", "Button")
	var tab_n = StyleBoxFlat.new()
	tab_n.bg_color = Color(0, 0, 0, 0)
	tab_n.border_color = Color(GOLD, 0.0)
	tab_n.border_width_bottom = 2
	tab_n.content_margin_left = 4
	tab_n.content_margin_right = 4
	tab_n.content_margin_top = 7
	tab_n.content_margin_bottom = 7
	var tab_h = tab_n.duplicate()
	tab_h.border_color = Color(GOLD, 0.35)
	var tab_p = tab_n.duplicate()
	tab_p.border_color = GOLD
	_button_styles(t, "Tab", tab_n, tab_h, tab_p, MUTED, IVORY, GOLD_BRIGHT)

	# Dock pill buttons
	t.set_type_variation("Dock", "Button")
	_button_styles(t, "Dock",
		box(Color(1, 1, 1, 0.0), Color(GOLD, 0.0), 18, 1, 16, 9),
		box(Color(GOLD, 0.12), Color(GOLD, 0.40), 18, 1, 16, 9),
		box(Color(GOLD, 0.28), Color(GOLD, 0.80), 18, 1, 16, 9),
		IVORY, GOLD_BRIGHT, GOLD_BRIGHT)

	# Sliders
	t.set_stylebox("slider", "HSlider", _track(Color(1, 1, 1, 0.10)))
	t.set_stylebox("grabber_area", "HSlider", _track(Color(GOLD, 0.85)))
	t.set_stylebox("grabber_area_highlight", "HSlider", _track(GOLD_BRIGHT))
	t.set_icon("grabber", "HSlider", circle_texture(18, Color(0.97, 0.84, 0.50), Color(1, 0.95, 0.78)))
	t.set_icon("grabber_highlight", "HSlider", circle_texture(22, Color(1.0, 0.91, 0.62), Color(1, 1, 0.9)))
	t.set_icon("grabber_disabled", "HSlider", circle_texture(18, Color(0.4, 0.4, 0.4), Color(0.5, 0.5, 0.5)))

	# Separators
	var line = StyleBoxLine.new()
	line.color = Color(GOLD, 0.16)
	line.thickness = 1
	t.set_stylebox("separator", "HSeparator", line)
	t.set_constant("separation", "HSeparator", 12)

	# Scrollbars
	var sc_empty = StyleBoxFlat.new()
	sc_empty.bg_color = Color(0, 0, 0, 0)
	sc_empty.content_margin_left = 5
	sc_empty.content_margin_right = 5
	var sc_grab = StyleBoxFlat.new()
	sc_grab.bg_color = Color(GOLD, 0.28)
	sc_grab.set_corner_radius_all(3)
	var sc_grab_h = sc_grab.duplicate()
	sc_grab_h.bg_color = Color(GOLD, 0.55)
	t.set_stylebox("scroll", "VScrollBar", sc_empty)
	t.set_stylebox("scroll_focus", "VScrollBar", sc_empty)
	t.set_stylebox("grabber", "VScrollBar", sc_grab)
	t.set_stylebox("grabber_highlight", "VScrollBar", sc_grab_h)
	t.set_stylebox("grabber_pressed", "VScrollBar", sc_grab_h)

	# Popups (dropdown lists)
	t.set_stylebox("panel", "PopupMenu", box(Color(0.045, 0.05, 0.068, 0.97), Color(GOLD, 0.40), 12, 1, 8, 8))
	t.set_stylebox("hover", "PopupMenu", box(Color(GOLD, 0.16), Color(GOLD, 0.0), 6, 0, 8, 4))
	t.set_color("font_color", "PopupMenu", IVORY)
	t.set_color("font_hover_color", "PopupMenu", GOLD_BRIGHT)
	t.set_constant("v_separation", "PopupMenu", 8)
	t.set_constant("item_start_padding", "PopupMenu", 8)
	t.set_constant("item_end_padding", "PopupMenu", 8)

	# Tooltips
	t.set_stylebox("panel", "TooltipPanel", box(Color(0.045, 0.05, 0.068, 0.96), Color(GOLD, 0.45), 8, 1, 10, 6))
	t.set_color("font_color", "TooltipLabel", IVORY)

	# Progress bars (journey / meters)
	t.set_stylebox("background", "ProgressBar", _track(Color(1, 1, 1, 0.08)))
	t.set_stylebox("fill", "ProgressBar", _track(Color(GOLD, 0.85)))
	return t
