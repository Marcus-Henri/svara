extends PanelContainer
# A slim glass rail on the right of the stage: choose the sacred figure, and show or hide the cymatic plate.
# Always one click away, so what you see is never buried in a menu.

signal figure_chosen(index: int)
signal plate_toggled(on: bool)
signal focus_opened
signal gallery_toggled()
signal pins_changed()

const T = preload("res://scripts/atelier_theme.gd")
const Features = preload("res://scripts/features.gd")
const SvgIcons = preload("res://scripts/svg_icons.gd")

const LOOKS = [
	{"fig": 1, "kind": "fol", "tip": "Flower of Life"},
	{"fig": 2, "kind": "meta", "tip": "Metatron's Cube"},
	{"fig": 3, "kind": "inf", "tip": "Infinity streams"},
	{"fig": 4, "kind": "tunnel", "tip": "Golden tunnel"},
	{"fig": 5, "kind": "fili", "tip": "Gold filigree"},
	{"fig": 0, "kind": "lotus", "tip": "Lotus only"},
	{"fig": 6, "kind": "drift", "tip": "Drift: the figure changes every few minutes"},
	{"fig": 7, "kind": "seed", "tip": "Seed of Life"},
	{"fig": 8, "kind": "vesica", "tip": "Vesica Piscis"},
	{"fig": 9, "kind": "sri", "tip": "Sri Yantra"},
	{"fig": 10, "kind": "bagua", "tip": "Bagua and Yin Yang"},
	{"fig": 11, "kind": "moon3", "tip": "Triple Moon"},
	{"fig": 12, "kind": "girih", "tip": "Girih star"},
	{"fig": 13, "kind": "cross", "tip": "Latin Cross"},
	{"fig": 14, "kind": "fish", "tip": "Ichthys, the fish"},
	{"fig": 15, "kind": "dove", "tip": "Dove"},
	{"fig": 16, "kind": "chirho", "tip": "Chi-Rho"},
	{"fig": 17, "kind": "triq", "tip": "Triquetra, the Trinity knot"},
	{"fig": 18, "kind": "rose", "tip": "Gothic rose window"},
	{"fig": 19, "kind": "blackhole", "tip": "Event Horizon"},
	{"fig": 20, "kind": "galaxy", "tip": "Spiral Galaxy"},
	{"fig": 21, "kind": "city", "tip": "Rain City"},
	{"fig": 22, "kind": "synthsun", "tip": "Neon Horizon"},
	{"fig": 23, "kind": "station", "tip": "Orbital Station"},
	{"fig": 24, "kind": "warp", "tip": "Hyperspace"},
	{"fig": 25, "kind": "runway", "tip": "Night Runway"},
	{"fig": 26, "kind": "skyline", "tip": "Midnight Skyline"},
	{"fig": 27, "kind": "neorain", "tip": "2049 Rain"},
	{"fig": 28, "kind": "lighthouse", "tip": "Midnight Lighthouse"},
	{"fig": 29, "kind": "alpine", "tip": "Alpine Cabin"},
	{"fig": 30, "kind": "penthouse", "tip": "Rain on Glass"},
	{"fig": 31, "kind": "train", "tip": "Night Train"},
	{"fig": 32, "kind": "cloudsea", "tip": "Cloud Sea"},
	{"fig": 33, "kind": "kyoto", "tip": "Kyoto Courtyard"},
	{"fig": 34, "kind": "cupola", "tip": "Orbital Cupola"},
	{"fig": 35, "kind": "mistforest", "tip": "Mist Forest"},
	{"fig": 36, "kind": "highway", "tip": "Desert Highway"},
	{"fig": 37, "kind": "library", "tip": "Library in the Rain"},
	{"fig": 38, "kind": "venice", "tip": "Venetian Canal"},
	{"fig": 39, "kind": "abyssal", "tip": "Abyssal Observatory"},
	{"fig": 40, "kind": "sahara", "tip": "Sahara Nomad"},
	{"fig": 41, "kind": "sakura", "tip": "Shinkansen Sakura"},
	{"fig": 42, "kind": "superyacht", "tip": "Mediterranean Superyacht"},
	{"fig": 43, "kind": "schooner", "tip": "Aegean Grand Schooner"},
]
const PINS_PATH = "user://look_pins.cfg"
const DEFAULT_PINS = [1, 2, 3, 4, 5, 0, 6]

var _chips: Array = []          # [Button, fig index]
var _plate_chip: Button
var _focus_chip: Button
var focus_on: bool = false        # a Focus session is playing
# Which shared icon (atelier-web/js/icons.js) draws each kind of chip.
static func _icon_key(kind: String) -> String:
	if kind == "plate":
		return "plateRound" if plate_round else "plateSquare"
	if kind == "gallery" or kind == "focus":
		return kind
	for L in LOOKS:
		if String(L.kind) == kind:
			return "fig" + str(int(L.fig))
	return ""

static var plate_round: bool = true     # the plate chip draws the shape the plate shows (or comes back as)
var _gallery_chip: Button
var pins: Array = []            # the figures pinned to the rail (the active one always shows too)
var _cur: int = 1

# Figures free to everyone: the Lotus, the Flower of Life, and a taste of each new wave (Seed of Life, Triple Moon).
static func fig_free(fig: int) -> bool:
	return fig <= 1 or fig == 7 or fig == 11 or fig == 13 or fig == 15 or fig == 19 or fig == 21

func _ready() -> void:
	add_theme_stylebox_override("panel", T.box(Color(0.03, 0.034, 0.045, 0.62), Color(T.GOLD, 0.26), 30, 1, 6, 8))
	anchor_left = 1.0
	anchor_right = 1.0
	anchor_top = 0.5
	anchor_bottom = 0.5
	grow_horizontal = Control.GROW_DIRECTION_BEGIN
	grow_vertical = Control.GROW_DIRECTION_BOTH
	offset_right = -18.0
	offset_left = -18.0
	mouse_filter = Control.MOUSE_FILTER_STOP
	_load_pins()
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	add_child(col)
	for L in LOOKS:
		var b: Button = _chip(String(L.kind), String(L.tip) + "   (right-click to pin or unpin)", int(L.fig))
		col.add_child(b)
		_chips.append([b, int(L.fig)])
		b.pressed.connect(func(): figure_chosen.emit(int(L.fig)))
		b.gui_input.connect(func(ev: InputEvent):
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_RIGHT:
				toggle_pin(int(L.fig))
				accept_event())
	_gallery_chip = _chip("gallery", "All sacred figures", -2)
	_gallery_chip.pressed.connect(func(): gallery_toggled.emit())
	col.add_child(_gallery_chip)
	var sep = ColorRect.new()
	sep.color = Color(T.GOLD, 0.25)
	sep.custom_minimum_size = Vector2(22, 1)
	sep.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	sep.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(sep)
	_focus_chip = _chip("focus", "Focus: binaural beats", -3)
	col.add_child(_focus_chip)
	_focus_chip.pressed.connect(func(): focus_opened.emit())
	_plate_chip = _chip("plate", "Cymatic plate: off, round or square  [D]", -1)
	col.add_child(_plate_chip)
	_plate_chip.pressed.connect(func(): plate_toggled.emit(_plate_chip.button_pressed))
	sync(1, false)

func _sb(bg: Color, border: Color) -> StyleBoxFlat:
	var s = StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(1)
	s.set_corner_radius_all(22)
	s.anti_aliasing = true
	return s

func _chip(kind: String, tip: String, fig: int) -> Button:
	var b = Button.new()
	b.toggle_mode = true
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(42, 42)
	b.tooltip_text = tip
	var none = Color(0, 0, 0, 0)
	b.add_theme_stylebox_override("normal", _sb(none, none))
	b.add_theme_stylebox_override("hover", _sb(Color(T.GOLD, 0.12), none))
	b.add_theme_stylebox_override("pressed", _sb(Color(T.GOLD, 0.16), T.GOLD))
	b.add_theme_stylebox_override("hover_pressed", _sb(Color(T.GOLD, 0.2), T.GOLD))
	b.draw.connect(_draw_icon.bind(b, kind, fig))
	b.mouse_entered.connect(b.queue_redraw)
	b.mouse_exited.connect(b.queue_redraw)
	return b

func _load_pins() -> void:
	pins = DEFAULT_PINS.duplicate()
	var cf = ConfigFile.new()
	if cf.load(PINS_PATH) == OK:
		var a = cf.get_value("rail", "pins", null)
		if a is Array:
			pins = []
			for v in a:
				pins.append(int(v))

func toggle_pin(fig: int) -> void:
	var k: int = pins.find(fig)
	if k >= 0:
		pins.remove_at(k)
	else:
		pins.append(fig)
	var cf = ConfigFile.new()
	cf.set_value("rail", "pins", pins)
	cf.save(PINS_PATH)
	sync(_cur, _plate_chip != null and _plate_chip.button_pressed)
	pins_changed.emit()

func set_gallery_open(on: bool) -> void:
	if _gallery_chip != null:
		_gallery_chip.set_pressed_no_signal(on)
		_gallery_chip.queue_redraw()

func sync(fig: int, plate_on: bool) -> void:
	_cur = fig
	for c in _chips:
		var cb: Button = c[0]
		cb.set_pressed_no_signal(int(c[1]) == fig)
		cb.visible = int(c[1]) == fig or pins.has(int(c[1]))
		cb.queue_redraw()
	if _focus_chip != null:
		_focus_chip.set_pressed_no_signal(focus_on)
		_focus_chip.queue_redraw()
	if _plate_chip != null:
		_plate_chip.set_pressed_no_signal(plate_on)
		_plate_chip.queue_redraw()

static func _petal(b: Control, base: Vector2, ang: float, length: float, half: float, col: Color) -> void:
	var dir = Vector2(sin(ang), -cos(ang))
	var perp = Vector2(cos(ang), sin(ang))
	var left = PackedVector2Array()
	var right = PackedVector2Array()
	for k in range(13):
		var s: float = float(k) / 12.0
		var hw: float = half * pow(sin(PI * s), 0.85)
		left.append(base + dir * length * s + perp * hw)
		right.append(base + dir * length * s - perp * hw)
	right.reverse()
	left.append_array(right)
	b.draw_polyline(left, col, 1.3, true)

func _draw_icon(b: Button, kind: String, fig: int) -> void:
	var col: Color = T.GOLD_BRIGHT if (b.button_pressed or b.is_hovered()) else T.GOLD_DIM
	draw_kind(b, kind, col)
	# a small gold dot marks figures that belong to the full edition
	if fig > 1 and not fig_free(fig) and not Features.can("figures"):
		b.draw_circle(Vector2(b.size.x - 9.0, 9.0), 2.6, Color(T.GOLD, 0.85))

# The icon for each figure, drawn into any control (the rail's chips and the gallery's cards share it).
static func draw_kind(b: Control, kind: String, col: Color) -> void:
	if SvgIcons.draw(b, _icon_key(kind), col, minf(22.0, b.size.x * 0.56)):
		return                         # the shared SVG icon; the hand-drawn icons below are the fallback
	var c: Vector2 = b.size * 0.5
	var w: float = 1.4
	match kind:
		"fol":
			var r: float = 5.0
			b.draw_arc(c, r, 0.0, TAU, 28, col, w, true)
			for k in range(6):
				var a: float = float(k) * TAU / 6.0
				b.draw_arc(c + Vector2(cos(a), sin(a)) * r, r, 0.0, TAU, 28, col, w, true)
		"meta":
			var hexp = PackedVector2Array()
			for k in range(7):
				var a: float = -PI * 0.5 + float(k % 6) * TAU / 6.0
				hexp.append(c + Vector2(cos(a), sin(a)) * 9.5)
			b.draw_polyline(hexp, col, w, true)
			for k in range(3):
				var a2: float = -PI * 0.5 + float(k) * TAU / 6.0
				var v: Vector2 = Vector2(cos(a2), sin(a2)) * 9.5
				b.draw_line(c + v, c - v, col, w, true)
			b.draw_arc(c, 3.0, 0.0, TAU, 20, col, w, true)
		"inf":
			var lp = PackedVector2Array()
			for k in range(49):
				var th: float = float(k) / 48.0 * TAU
				var den: float = 1.0 + sin(th) * sin(th)
				lp.append(c + Vector2(cos(th) / den * 10.5, sin(th) * cos(th) / den * 10.5))
			b.draw_polyline(lp, col, w, true)
		"tunnel":
			b.draw_rect(Rect2(c - Vector2(9.5, 9.5), Vector2(19, 19)), col, false, w)
			b.draw_rect(Rect2(c - Vector2(5, 5), Vector2(10, 10)), col, false, w)
			b.draw_rect(Rect2(c - Vector2(1.8, 1.8), Vector2(3.6, 3.6)), col, false, w)
			for sx in [-1.0, 1.0]:
				for sy in [-1.0, 1.0]:
					b.draw_line(c + Vector2(sx * 9.5, sy * 9.5), c + Vector2(sx * 5.0, sy * 5.0), col, w, true)
		"fili":
			b.draw_arc(c, 2.0, 0.0, TAU, 16, col, w, true)
			for k in range(8):
				var a3: float = float(k) * TAU / 8.0
				b.draw_arc(c + Vector2(cos(a3), sin(a3)) * 6.6, 2.4, 0.0, TAU, 16, col, w, true)
		"lotus":
			var base: Vector2 = c + Vector2(0, 9)
			_petal(b, base, 0.0, 16.0, 4.6, col)
			_petal(b, base, -0.8, 13.0, 3.8, col)
			_petal(b, base, 0.8, 13.0, 3.8, col)
		"drift":
			b.draw_polyline(PackedVector2Array([c + Vector2(-10, -5), c + Vector2(-4, -5), c + Vector2(4, 5), c + Vector2(9, 5)]), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(-10, 5), c + Vector2(-4, 5), c + Vector2(-1.5, 2.2)]), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(1.5, -2.2), c + Vector2(4, -5), c + Vector2(9, -5)]), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(6.2, 2.4), c + Vector2(9.4, 5), c + Vector2(6.2, 7.6)]), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(6.2, -7.6), c + Vector2(9.4, -5), c + Vector2(6.2, -2.4)]), col, w, true)
		"plate":
			if plate_round:
				b.draw_arc(c, 9.5, 0.0, TAU, 40, col, w, true)
				b.draw_arc(c, 4.8, 0.0, TAU, 28, Color(col, col.a * 0.6), w, true)
				b.draw_line(c + Vector2(0, -9.5), c + Vector2(0, 9.5), Color(col, col.a * 0.6), w, true)
				b.draw_line(c + Vector2(-9.5, 0), c + Vector2(9.5, 0), Color(col, col.a * 0.6), w, true)
			else:
				b.draw_rect(Rect2(c - Vector2(9, 9), Vector2(18, 18)), col, false, w)
				b.draw_line(c + Vector2(0, -9), c + Vector2(0, 9), col, w, true)
				b.draw_line(c + Vector2(-9, 0), c + Vector2(9, 0), col, w, true)
				b.draw_polyline(PackedVector2Array([c + Vector2(0, -5), c + Vector2(5, 0), c + Vector2(0, 5), c + Vector2(-5, 0), c + Vector2(0, -5)]), col, w, true)
		"seed":
			var rs: float = 4.2
			b.draw_arc(c, rs, 0.0, TAU, 24, col, w, true)
			for k in range(6):
				var a4: float = float(k) * TAU / 6.0
				b.draw_arc(c + Vector2(cos(a4), sin(a4)) * rs, rs, 0.0, TAU, 24, col, w, true)
			b.draw_arc(c, rs * 2.0 + 1.2, 0.0, TAU, 40, Color(col, 0.5), w, true)
		"vesica":
			b.draw_arc(c + Vector2(-3.4, 0), 7.0, 0.0, TAU, 32, col, w, true)
			b.draw_arc(c + Vector2(3.4, 0), 7.0, 0.0, TAU, 32, col, w, true)
		"sri":
			b.draw_polyline(PackedVector2Array([c + Vector2(0, -10), c + Vector2(9.5, 7), c + Vector2(-9.5, 7), c + Vector2(0, -10)]), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(0, 10), c + Vector2(-9.5, -7), c + Vector2(9.5, -7), c + Vector2(0, 10)]), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(0, -4.5), c + Vector2(5, 4), c + Vector2(-5, 4), c + Vector2(0, -4.5)]), col, w, true)
			b.draw_circle(c + Vector2(0, 0.4), 1.2, col)
		"bagua":
			b.draw_arc(c, 9.5, 0.0, TAU, 40, col, w, true)
			b.draw_arc(c + Vector2(0, -4.75), 4.75, -PI * 0.5, PI * 0.5, 16, col, w, true)
			b.draw_arc(c + Vector2(0, 4.75), 4.75, PI * 0.5, PI * 1.5, 16, col, w, true)
			b.draw_circle(c + Vector2(0, -4.75), 1.1, col)
			b.draw_arc(c + Vector2(0, 4.75), 1.1, 0.0, TAU, 12, col, w, true)
		"moon3":
			b.draw_arc(c, 3.0, 0.0, TAU, 20, col, w, true)
			b.draw_arc(c + Vector2(-11.96, 0), 6.5, -1.009, 1.009, 14, col, w, true)
			b.draw_arc(c + Vector2(-19.17, 0), 12.0, -0.4756, 0.4756, 10, col, w, true)
			b.draw_arc(c + Vector2(11.96, 0), 6.5, PI - 1.009, PI + 1.009, 14, col, w, true)
			b.draw_arc(c + Vector2(19.17, 0), 12.0, PI - 0.4756, PI + 0.4756, 10, col, w, true)
		"girih":
			var sp = PackedVector2Array()
			for k in range(21):
				var a5: float = -PI * 0.5 + float(k) * PI / 10.0
				var rr: float = 10.0 if k % 2 == 0 else 5.2
				sp.append(c + Vector2(cos(a5), sin(a5)) * rr)
			b.draw_polyline(sp, col, w, true)
			b.draw_arc(c, 2.0, 0.0, TAU, 14, col, w, true)
		"cross":
			b.draw_line(c + Vector2(0, -10), c + Vector2(0, 10), col, w, true)
			b.draw_line(c + Vector2(-6, -4), c + Vector2(6, -4), col, w, true)
			b.draw_arc(c + Vector2(0, -4), 3.4, 0.0, TAU, 16, Color(col, 0.35), w, true)
		"fish":
			b.draw_arc(c + Vector2(1.5, 4.6), 9.0, -PI * 0.5 - 0.95, -PI * 0.5 + 0.95, 18, col, w, true)
			b.draw_arc(c + Vector2(1.5, -4.6), 9.0, PI * 0.5 - 0.95, PI * 0.5 + 0.95, 18, col, w, true)
			b.draw_line(c + Vector2(-5.5, 0), c + Vector2(-9.5, -4), col, w, true)
			b.draw_line(c + Vector2(-5.5, 0), c + Vector2(-9.5, 4), col, w, true)
		"dove":
			b.draw_arc(c + Vector2(-1, 4), 6.5, 0.15, PI - 0.3, 16, col, w, true)
			b.draw_line(c + Vector2(-7.2, 5.4), c + Vector2(-10, 2.5), col, w, true)
			b.draw_polyline(PackedVector2Array([c + Vector2(-2, 3), c + Vector2(-4, -6), c + Vector2(1, -10), c + Vector2(2, -3)]), col, w, true)
			b.draw_arc(c + Vector2(6, 1), 2.2, 0.0, TAU, 12, col, w, true)
			b.draw_line(c + Vector2(8, 1.5), c + Vector2(10.5, 3), col, w, true)
		"chirho":
			b.draw_line(c + Vector2(0, -10), c + Vector2(0, 10), col, w, true)
			b.draw_line(c + Vector2(-6, -3), c + Vector2(6, 7), col, w, true)
			b.draw_line(c + Vector2(6, -3), c + Vector2(-6, 7), col, w, true)
			b.draw_arc(c + Vector2(0, -7), 3.0, -PI * 0.5, PI * 0.5, 12, col, w, true)
		"triq":
			var tp = PackedVector2Array()
			for k in range(61):
				var tq: float = float(k) / 60.0 * TAU
				tp.append(c + Vector2(sin(tq) + 2.0 * sin(2.0 * tq), -(cos(tq) - 2.0 * cos(2.0 * tq))) * 2.9)
			b.draw_polyline(tp, col, w, true)
		"rose":
			b.draw_arc(c, 9.5, 0.0, TAU, 36, col, w, true)
			b.draw_arc(c, 2.2, 0.0, TAU, 14, col, w, true)
			for k in range(8):
				var a6: float = float(k) * TAU / 8.0
				b.draw_line(c + Vector2(cos(a6), sin(a6)) * 2.2, c + Vector2(cos(a6), sin(a6)) * 9.5, Color(col, 0.8), w, true)
		"blackhole":
			b.draw_arc(c, 3.8, 0.0, TAU, 18, col, w, true)
			var ep = PackedVector2Array()
			for k in range(41):
				var ea: float = float(k) / 40.0 * TAU
				ep.append(c + Vector2(cos(ea) * 10.0, sin(ea) * 2.4 + 0.6))
			b.draw_polyline(ep, col, w, true)
			b.draw_arc(c, 5.2, PI + 0.35, TAU - 0.35, 14, Color(col, 0.7), w, true)
		"galaxy":
			for arm in range(2):
				var gp = PackedVector2Array()
				for k in range(30):
					var gt: float = float(k) / 29.0
					var gr: float = 1.0 + gt * 9.0
					var ga: float = float(arm) * PI + gt * 4.2
					gp.append(c + Vector2(cos(ga), sin(ga) * 0.7) * gr)
				b.draw_polyline(gp, col, w, true)
		"city":
			b.draw_arc(c, 9.8, 0.0, TAU, 32, Color(col, 0.6), w, true)
			for bx in [[-6.0, 0.0], [-2.5, -4.5], [1.0, -1.5], [4.5, 1.0]]:
				b.draw_rect(Rect2(c + Vector2(bx[0], bx[1]), Vector2(2.6, 5.0 - bx[1])), col, false, w)
			b.draw_line(c + Vector2(-7.5, 5), c + Vector2(7.5, 5), col, w, true)
		"synthsun":
			b.draw_arc(c, 9.8, 0.0, TAU, 32, Color(col, 0.6), w, true)
			b.draw_arc(c + Vector2(0, -0.5), 4.5, PI, TAU, 14, col, w, true)
			b.draw_line(c + Vector2(-9, 0.5), c + Vector2(9, 0.5), col, w, true)
			for gx in [-6.0, 0.0, 6.0]:
				b.draw_line(c + Vector2(gx * 0.4, 0.5), c + Vector2(gx, 8.0), Color(col, 0.7), w, true)
			b.draw_line(c + Vector2(-7, 4), c + Vector2(7, 4), Color(col, 0.7), w, true)
		"station":
			var sp = PackedVector2Array()
			for k in range(41):
				var sa: float = float(k) / 40.0 * TAU
				sp.append(c + Vector2(cos(sa) * 9.5, sin(sa) * 3.4 - 1.5))
			b.draw_polyline(sp, col, w, true)
			b.draw_arc(c + Vector2(0, -1.5), 1.4, 0.0, TAU, 10, col, w, true)
			b.draw_line(c + Vector2(0, -6.5), c + Vector2(0, 3.5), col, w, true)
			b.draw_arc(c + Vector2(0, 21.0), 14.0, -PI * 0.5 - 0.6, -PI * 0.5 + 0.6, 16, Color(col, 0.6), w, true)
		"warp":
			b.draw_circle(c, 1.2, col)
			for k in range(8):
				var wa: float = float(k) * TAU / 8.0
				b.draw_line(c + Vector2(cos(wa), sin(wa)) * 4.0, c + Vector2(cos(wa), sin(wa)) * 9.5, col, w, true)
		"gallery":
			for gx in [-1.0, 1.0]:
				for gy in [-1.0, 1.0]:
					b.draw_rect(Rect2(c + Vector2(gx * 5.5 - 4.2, gy * 5.5 - 4.2), Vector2(8.4, 8.4)), col, false, w)
