extends PanelContainer
# A glass grid of icon chips with a Drift pill, left of the look rail. Used for the sound scenes (Sand & Rain, Midnight
# Chimes, Ocean Lullaby...) and for the music styles (Arpeggio Garden, Wind Chimes, Gamelan Dream...), so both are always one
# click away instead of inside a menu. Hover shows the name; what is playing is lit; Drift rotates it automatically.

signal chosen(index: int)
signal drift_toggled(on: bool)
signal fav_toggled(index: int)

const T = preload("res://scripts/atelier_theme.gd")
const Features = preload("res://scripts/features.gd")
const SvgIcons = preload("res://scripts/svg_icons.gd")

var _chips: Array = []          # Button per scene
var _names: Array = []
var _packs: Array = []
var _cap: Label
var _drift: Button
var _title: String = ""
var _drift_tip: String = ""
var _drift_short: String = ""
var _drift_hover: bool = false
var _favs: Array = []
var _now: int = -1
var _icon_prefix: String = ""   # "scene" or "style": picks the shared SVG icon for each chip
var _hover: int = -1

func setup(cfg: Dictionary) -> void:
	_names = cfg.names
	_packs = cfg.packs
	_title = String(cfg.title)
	_drift_tip = String(cfg.drift_tip)
	_drift_short = String(cfg.drift_short)
	_icon_prefix = String(cfg.get("icon_prefix", ""))
	var kinds: Array = cfg.kinds
	add_theme_stylebox_override("panel", T.box(Color(0.03, 0.034, 0.045, 0.62), Color(T.GOLD, 0.26), 26, 1, 8, 9))
	anchor_left = 1.0
	anchor_right = 1.0
	anchor_top = 0.5
	anchor_bottom = 0.5
	grow_horizontal = Control.GROW_DIRECTION_BEGIN
	grow_vertical = Control.GROW_DIRECTION_BOTH
	offset_right = -float(cfg.right)
	offset_left = -float(cfg.right)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	add_child(col)
	var grid = GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 4)
	grid.add_theme_constant_override("v_separation", 4)
	col.add_child(grid)
	for i in range(_names.size()):
		var b: Button = _chip(String(kinds[i]) if i < kinds.size() else "drone", i)
		grid.add_child(b)
		_chips.append(b)
		if (cfg.get("hide", []) as Array).has(i):      # a retired item keeps its number, but has no chip
			b.visible = false
		b.pressed.connect(func(): chosen.emit(i))
	_drift = Button.new()
	_drift.toggle_mode = true
	_drift.focus_mode = Control.FOCUS_NONE
	_drift.text = "Drift"
	_drift.custom_minimum_size = Vector2(84, 30)
	_drift.tooltip_text = _drift_tip + "  Right-click an icon to favourite it: Drift then rotates only through your favourites."
	_drift.add_theme_font_size_override("font_size", 11)
	_drift.add_theme_color_override("font_color", T.GOLD_DIM)
	_drift.add_theme_color_override("font_hover_color", T.GOLD_BRIGHT)
	_drift.add_theme_color_override("font_pressed_color", T.GOLD_BRIGHT)
	_drift.add_theme_color_override("font_hover_pressed_color", T.GOLD_BRIGHT)
	var none = Color(0, 0, 0, 0)
	var mk = func(bg: Color, border: Color) -> StyleBoxFlat:
		var sb = _sb(bg, border)
		sb.set_corner_radius_all(15)
		sb.content_margin_left = 22.0
		return sb
	_drift.add_theme_stylebox_override("normal", mk.call(none, Color(T.GOLD, 0.22)))
	_drift.add_theme_stylebox_override("hover", mk.call(Color(T.GOLD, 0.12), Color(T.GOLD, 0.3)))
	_drift.add_theme_stylebox_override("pressed", mk.call(Color(T.GOLD, 0.16), T.GOLD))
	_drift.add_theme_stylebox_override("hover_pressed", mk.call(Color(T.GOLD, 0.2), T.GOLD))
	_drift.draw.connect(_draw_shuffle)
	_drift.toggled.connect(func(on: bool): drift_toggled.emit(on))
	_drift.mouse_entered.connect(func():
		_drift_hover = true
		_refresh_cap())
	_drift.mouse_exited.connect(func():
		_drift_hover = false
		_refresh_cap())
	col.add_child(_drift)
	_cap = Label.new()
	_cap.add_theme_font_size_override("font_size", 11)
	_cap.add_theme_color_override("font_color", T.GOLD_DIM)
	_cap.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_cap.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_cap.custom_minimum_size = Vector2(84, 28)
	_cap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(_cap)
	sync(-1)

func _sb(bg: Color, border: Color) -> StyleBoxFlat:
	var s = StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(1)
	s.set_corner_radius_all(20)
	s.anti_aliasing = true
	return s

func _chip(kind: String, idx: int) -> Button:
	var b = Button.new()
	b.toggle_mode = true
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(38, 38)
	b.tooltip_text = String(_names[idx]) + ("  ·  Night & Nature" if bool(_packs[idx]) else "")
	var none = Color(0, 0, 0, 0)
	b.add_theme_stylebox_override("normal", _sb(none, none))
	b.add_theme_stylebox_override("hover", _sb(Color(T.GOLD, 0.12), none))
	b.add_theme_stylebox_override("pressed", _sb(Color(T.GOLD, 0.16), T.GOLD))
	b.add_theme_stylebox_override("hover_pressed", _sb(Color(T.GOLD, 0.2), T.GOLD))
	b.draw.connect(_draw_icon.bind(b, kind, idx))
	b.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_RIGHT:
			fav_toggled.emit(idx))
	b.mouse_entered.connect(func():
		_hover = idx
		_refresh_cap()
		b.queue_redraw())
	b.mouse_exited.connect(func():
		if _hover == idx:
			_hover = -1
		_refresh_cap()
		b.queue_redraw())
	return b

func _refresh_cap() -> void:
	var i: int = _hover if _hover >= 0 else _now
	if _drift_hover:
		_cap.text = _drift_short
	else:
		_cap.text = String(_names[i]) if i >= 0 else _title

func sync(now: int) -> void:
	_now = now
	for i in range(_chips.size()):
		(_chips[i] as Button).set_pressed_no_signal(i == now)
		(_chips[i] as Button).queue_redraw()
	_refresh_cap()

func set_favs(a: Array) -> void:
	_favs = a.duplicate()
	for c in _chips:
		(c as Button).queue_redraw()

func set_drift(on: bool) -> void:
	if _drift != null:
		_drift.set_pressed_no_signal(on)
		_drift.queue_redraw()

func _draw_shuffle() -> void:
	var col: Color = T.GOLD_BRIGHT if (_drift.button_pressed or _drift.is_hovered()) else T.GOLD_DIM
	var c = Vector2(19.0, _drift.size.y * 0.5)
	_drift.draw_polyline(PackedVector2Array([c + Vector2(-6, -3), c + Vector2(-2, -3), c + Vector2(2, 3), c + Vector2(6, 3)]), col, 1.2, true)
	_drift.draw_polyline(PackedVector2Array([c + Vector2(-6, 3), c + Vector2(-2, 3), c + Vector2(-0.8, 1.4)]), col, 1.2, true)
	_drift.draw_polyline(PackedVector2Array([c + Vector2(0.8, -1.4), c + Vector2(2, -3), c + Vector2(6, -3)]), col, 1.2, true)
	_drift.draw_polyline(PackedVector2Array([c + Vector2(4, 1), c + Vector2(6.4, 3), c + Vector2(4, 5)]), col, 1.2, true)
	_drift.draw_polyline(PackedVector2Array([c + Vector2(4, -5), c + Vector2(6.4, -3), c + Vector2(4, -1)]), col, 1.2, true)

func _wave(b: Button, c: Vector2, y: float, w: float, amp: float, col: Color) -> void:
	var pts = PackedVector2Array()
	for k in range(25):
		var s: float = float(k) / 24.0
		pts.append(Vector2(c.x - w + s * 2.0 * w, c.y + y + sin(s * TAU * 1.5) * amp))
	b.draw_polyline(pts, col, 1.3, true)

func _draw_icon(b: Button, kind: String, idx: int) -> void:
	var c: Vector2 = b.size * 0.5
	var col: Color = T.GOLD_BRIGHT if (b.button_pressed or b.is_hovered()) else T.GOLD_DIM
	var w: float = 1.3
	var drawn: bool = _icon_prefix != "" and SvgIcons.draw(b, _icon_prefix + str(idx), col, 20.0)
	match ("" if drawn else kind):     # the hand-drawn icons below are the fallback
		"rain":
			_wave(b, c, 6.0, 9.0, 1.6, col)
			for dx in [-5.0, 0.0, 5.0]:
				b.draw_line(c + Vector2(dx + 1.0, -8.0), c + Vector2(dx - 0.5, -4.0), col, w, true)
		"chimes":
			b.draw_line(c + Vector2(-9, -8), c + Vector2(9, -8), col, w, true)
			for k in range(3):
				var x: float = -5.0 + float(k) * 5.0
				var l: float = [7.0, 11.0, 4.0][k]
				b.draw_line(c + Vector2(x, -8), c + Vector2(x, -8 + l), col, w, true)
				b.draw_circle(c + Vector2(x, -8 + l + 1.6), 1.4, col)
		"crystal":
			var d = PackedVector2Array([c + Vector2(0, -9), c + Vector2(7.5, -2), c + Vector2(0, 9), c + Vector2(-7.5, -2), c + Vector2(0, -9)])
			b.draw_polyline(d, col, w, true)
			b.draw_line(c + Vector2(-7.5, -2), c + Vector2(7.5, -2), col, w, true)
			b.draw_line(c + Vector2(-3, -2), c + Vector2(0, -9), col, w, true)
			b.draw_line(c + Vector2(3, -2), c + Vector2(0, -9), col, w, true)
		"ripple":
			b.draw_arc(c, 2.0, 0.0, TAU, 16, col, w, true)
			b.draw_arc(c, 5.5, 0.0, TAU, 24, col, w, true)
			b.draw_arc(c, 9.0, 0.0, TAU, 32, Color(col, 0.6), w, true)
		"dawn":
			b.draw_line(c + Vector2(-9, 5), c + Vector2(9, 5), col, w, true)
			b.draw_arc(c + Vector2(0, 5), 5.0, PI, TAU, 16, col, w, true)
			b.draw_line(c + Vector2(0, -6), c + Vector2(0, -3.5), col, w, true)
			b.draw_line(c + Vector2(-6.5, -3), c + Vector2(-4.7, -1.2), col, w, true)
			b.draw_line(c + Vector2(6.5, -3), c + Vector2(4.7, -1.2), col, w, true)
		"flame":
			var f = PackedVector2Array()
			for k in range(21):
				var s: float = float(k) / 20.0
				var y: float = lerpf(-9.5, 8.5, s)
				var hw: float = 6.2 * pow(sin(PI * pow(s, 0.8)), 0.9)
				f.append(c + Vector2(hw, y))
			var g = PackedVector2Array()
			for k in range(20, -1, -1):
				var s2: float = float(k) / 20.0
				var y2: float = lerpf(-9.5, 8.5, s2)
				var hw2: float = 6.2 * pow(sin(PI * pow(s2, 0.8)), 0.9)
				g.append(c + Vector2(-hw2, y2))
			f.append_array(g)
			b.draw_polyline(f, col, w, true)
		"moon":
			b.draw_arc(c + Vector2(0.5, 0), 8.0, deg_to_rad(60), deg_to_rad(300), 28, col, w, true)
			b.draw_arc(c + Vector2(4.2, -2.0), 6.5, deg_to_rad(120), deg_to_rad(300), 20, col, w, true)
		"glass":
			b.draw_rect(Rect2(c - Vector2(9, 9), Vector2(18, 18)), col, false, w)
			for p in [Vector2(-3, -3), Vector2(3.5, 2.5)]:
				b.draw_circle(c + p + Vector2(0, 1.4), 1.8, Color(col, 0.0))
				b.draw_arc(c + p + Vector2(0, 1.4), 1.8, 0.0, TAU, 12, col, w, true)
				b.draw_line(c + p + Vector2(0, -0.4), c + p + Vector2(0, -3.0), col, w, true)
		"ocean":
			_wave(b, c, -4.0, 9.0, 2.2, col)
			_wave(b, c, 3.0, 9.0, 2.2, col)
			_wave(b, c, 9.5, 9.0, 1.2, Color(col, 0.6))
		"leaf":
			b.draw_arc(c + Vector2(2.5, 2.5), 11.0, deg_to_rad(180), deg_to_rad(270), 18, col, w, true)
			b.draw_arc(c + Vector2(-2.5, -2.5), 11.0, deg_to_rad(0), deg_to_rad(90), 18, col, w, true)
			b.draw_line(c + Vector2(-8, 8), c + Vector2(4, -4), col, w, true)
		"snow":
			for k in range(3):
				var a: float = float(k) * PI / 3.0 + PI * 0.5
				var v: Vector2 = Vector2(cos(a), sin(a)) * 9.0
				b.draw_line(c + v, c - v, col, w, true)
			for k in range(6):
				var a2: float = float(k) * PI / 3.0 + PI * 0.5
				var tip: Vector2 = Vector2(cos(a2), sin(a2)) * 9.0
				var dir: Vector2 = tip.normalized()
				var base: Vector2 = tip - dir * 3.0
				var perp: Vector2 = Vector2(-dir.y, dir.x)
				b.draw_line(base, base + (dir * 1.8 + perp * 1.8), col, w, true)
				b.draw_line(base, base + (dir * 1.8 - perp * 1.8), col, w, true)
		"bolt":
			b.draw_polyline(PackedVector2Array([c + Vector2(2.5, -10), c + Vector2(-5, 2), c + Vector2(-0.5, 2), c + Vector2(-2.5, 10), c + Vector2(5.5, -2), c + Vector2(0.8, -2), c + Vector2(2.5, -10)]), col, w, true)
		"drone":
			b.draw_line(c + Vector2(-10, 0), c + Vector2(10, 0), col, w, true)
			b.draw_arc(c, 3.2, 0.0, TAU, 20, col, w, true)
		"arp":
			var pts: Array = [Vector2(-8, 7), Vector2(-3, 3), Vector2(2, -1), Vector2(7, -5)]
			b.draw_polyline(PackedVector2Array(pts), Color(col, 0.5), w, true)
			for q in pts:
				b.draw_circle(c + q, 1.7, col)
		"notes":
			for q in [Vector2(-5, 6), Vector2(1, 8), Vector2(6, 2)]:
				b.draw_arc(c + q, 2.0, 0.0, TAU, 12, col, w, true)
				b.draw_line(c + q + Vector2(2.0, 0), c + q + Vector2(2.0, -11), col, w, true)
		"chord":
			for y in [-7.0, 0.0, 7.0]:
				b.draw_arc(c + Vector2(0, y), 2.6, 0.0, TAU, 14, col, w, true)
		"melody":
			var mp = PackedVector2Array()
			for k in range(25):
				var s2: float = float(k) / 24.0
				mp.append(c + Vector2(-10.0 + s2 * 18.0, sin(s2 * TAU * 1.5 + 0.4) * 6.0 * (1.0 - s2 * 0.4)))
			b.draw_polyline(mp, col, w, true)
			b.draw_circle(c + Vector2(9.5, -1.5), 1.4, col)
		"euclid":
			b.draw_arc(c, 8.0, 0.0, TAU, 28, Color(col, 0.5), w, true)
			for k in range(5):
				var a5: float = -PI * 0.5 + float(k) * TAU / 5.0
				b.draw_circle(c + Vector2(cos(a5), sin(a5)) * 8.0, 1.8, col)
		"bell":
			b.draw_arc(c + Vector2(0, -1), 6.0, PI, TAU, 16, col, w, true)
			b.draw_line(c + Vector2(-6, -1), c + Vector2(-6, 4), col, w, true)
			b.draw_line(c + Vector2(6, -1), c + Vector2(6, 4), col, w, true)
			b.draw_line(c + Vector2(-6, 4), c + Vector2(-9, 7), col, w, true)
			b.draw_line(c + Vector2(6, 4), c + Vector2(9, 7), col, w, true)
			b.draw_line(c + Vector2(-9, 7), c + Vector2(9, 7), col, w, true)
			b.draw_circle(c + Vector2(0, 9.4), 1.3, col)
		"bowl":
			b.draw_arc(c + Vector2(0, -1), 9.0, 0.0, PI, 24, col, w, true)
			b.draw_line(c + Vector2(-9, -1), c + Vector2(9, -1), col, w, true)
			for x in [-4.0, 0.0, 4.0]:
				b.draw_line(c + Vector2(x, -4), c + Vector2(x, -8), Color(col, 0.6), w, true)
		"tanpura":
			b.draw_arc(c + Vector2(-3, 5), 4.4, 0.0, TAU, 20, col, w, true)
			b.draw_line(c + Vector2(0.2, 2.0), c + Vector2(9, -8), col, w, true)
			b.draw_line(c + Vector2(1.5, 3.5), c + Vector2(4.5, 6.8), Color(col, 0.6), w, true)
		"musicbox":
			b.draw_rect(Rect2(c + Vector2(-9, -1), Vector2(18, 10)), col, false, w)
			b.draw_polyline(PackedVector2Array([c + Vector2(-9, -1), c + Vector2(-6.5, -6), c + Vector2(6.5, -6), c + Vector2(9, -1)]), col, w, true)
			b.draw_arc(c + Vector2(0, 4), 2.0, 0.0, TAU, 12, col, w, true)
		"chant":
			for yy in [-6.0, -2.0, 2.0, 6.0]:
				b.draw_line(c + Vector2(-10, yy), c + Vector2(10, yy), Color(col, 0.5), w, true)
			b.draw_rect(Rect2(c + Vector2(-6, -4), Vector2(3.6, 3.6)), col, true)
			b.draw_rect(Rect2(c + Vector2(0, -0.2), Vector2(3.6, 3.6)), col, true)
			b.draw_rect(Rect2(c + Vector2(5, -5.6), Vector2(3.2, 3.2)), col, true)
		"raga":
			b.draw_arc(c + Vector2(0, 6), 8.0, PI, TAU, 20, col, w, true)
			b.draw_arc(c + Vector2(0, -7), 1.4, 0.0, TAU, 10, col, w, true)
			b.draw_line(c + Vector2(0, -4), c + Vector2(0, -1), Color(col, 0.6), w, true)
			b.draw_line(c + Vector2(-3, 6), c + Vector2(3, 6), Color(col, 0.6), w, true)
		"neon":
			for bx in [[-9.5, 2.0, 3.0], [-5.5, -5.0, 3.0], [-1.5, -1.0, 3.0], [2.5, 3.0, 3.0]]:
				b.draw_rect(Rect2(c + Vector2(bx[0], bx[1]), Vector2(bx[2], 8.0 - bx[1])), col, false, w)
			b.draw_line(c + Vector2(-10.5, 8), c + Vector2(10.5, 8), col, w, true)
			b.draw_arc(c + Vector2(7, -6.5), 2.2, 0.0, TAU, 12, col, w, true)
		"nile":
			b.draw_polyline(PackedVector2Array([c + Vector2(-8.5, 5), c + Vector2(0, -7), c + Vector2(8.5, 5), c + Vector2(-8.5, 5)]), col, w, true)
			b.draw_line(c + Vector2(-10, 8.5), c + Vector2(10, 8.5), Color(col, 0.6), w, true)
			b.draw_circle(c + Vector2(0, -9.2), 0.8, col)
		"gong":
			b.draw_line(c + Vector2(-10, -9), c + Vector2(10, -9), col, w, true)
			b.draw_line(c + Vector2(-8, -9), c + Vector2(-8, 9), col, w, true)
			b.draw_line(c + Vector2(8, -9), c + Vector2(8, 9), col, w, true)
			b.draw_arc(c + Vector2(0, 1), 5.0, 0.0, TAU, 20, col, w, true)
			b.draw_arc(c + Vector2(0, 1), 1.6, 0.0, TAU, 10, col, w, true)
	if _favs.has(idx):          # a small gold star marks a Drift favourite
		var sc: Vector2 = Vector2(b.size.x - 8.0, b.size.y - 8.0)
		var star = PackedVector2Array()
		for k in range(10):
			var r: float = 3.6 if k % 2 == 0 else 1.5
			var a: float = -PI * 0.5 + float(k) * PI / 5.0
			star.append(sc + Vector2(cos(a), sin(a)) * r)
		b.draw_colored_polygon(star, T.GOLD)
	# a small gold dot marks items that belong to the full edition
	if bool(_packs[idx]) and not Features.can("packs"):
		b.draw_circle(Vector2(b.size.x - 7.0, 7.0), 2.4, Color(T.GOLD, 0.85))
