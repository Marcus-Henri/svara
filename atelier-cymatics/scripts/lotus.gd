extends Control
# Original lotus yantras for the seven chakras (drawn in code, shared with the web edition).
# Petal counts and inner figures follow the Sat-Chakra-Nirupana tradition:
#   Muladhara    4 petals, a square holding a downward triangle
#   Svadhisthana 6 petals, a circle holding a crescent moon
#   Manipura    10 petals, a downward triangle
#   Anahata     12 petals, a hexagram (two interlaced triangles)
#   Vishuddha   16 petals, a circle holding a downward triangle
#   Ajna         2 petals, a circle holding a downward triangle
#   Sahasrara  1000 petals, drawn as rings of petals around a still centre
#
# As a Control it is a large icon (lore reader); the static draw_symbol() is also used by the jewels.

const KINDS = [4, 6, 10, 12, 16, 2, 1000]
const DRAW_COUNT = {4: 4, 6: 6, 10: 10, 12: 12, 16: 16, 2: 2, 1000: 24}

var kind: int = 4
var ink: Color = Color.WHITE
var line_w: float = 1.3
var deva: String = ""
var _label: Label

func setup(chakra_idx: int, p_ink: Color, px: float, p_deva: String = "") -> void:
	kind = KINDS[clampi(chakra_idx, 0, 6)]
	ink = p_ink
	deva = p_deva
	custom_minimum_size = Vector2(px, px)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	if deva != "":
		_label = Label.new()
		_label.text = deva
		_label.add_theme_font_size_override("font_size", int(px * 0.17))
		_label.add_theme_color_override("font_color", ink)
		_label.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(_label)
	queue_redraw()

func _draw() -> void:
	draw_symbol(self, size * 0.5, minf(size.x, size.y) * 0.5, kind, ink, line_w, deva != "")

# `rad` is the on-screen radius that corresponds to 50 units of the design grid.
static func draw_symbol(ci: CanvasItem, c: Vector2, rad: float, p_kind: int, ink: Color, lw: float = 1.3, soft_inner: bool = false) -> void:
	var sc: float = rad / 50.0
	var n: int = DRAW_COUNT.get(p_kind, 12)
	if n == 2:
		_ring(ci, c, sc, 2, 11.0, 47.0, 90.0, 0.22, lw * 1.1, ink)
	elif n >= 24:
		_ring(ci, c, sc, 24, 25.0, 48.0, 0.0, 0.12, lw * 0.8, ink)
		_ring(ci, c, sc, 12, 19.0, 39.0, 15.0, 0.22, lw, ink)
	else:
		_ring(ci, c, sc, n, 19.0, 47.0, 0.0, 0.20, lw, ink)
	var fa: float = 0.62 if soft_inner else 1.0
	var col := Color(ink, ink.a * fa)
	match p_kind:
		4:
			var s: float = 12.5 * sc
			ci.draw_polyline(PackedVector2Array([c + Vector2(-s, -s), c + Vector2(s, -s), c + Vector2(s, s), c + Vector2(-s, s), c + Vector2(-s, -s)]), col, lw, true)
			_tri(ci, c, 9.0 * sc, true, col, lw)
		6:
			ci.draw_arc(c, 14.0 * sc, 0.0, TAU, 40, col, lw, true)
			_crescent(ci, c, sc, Color(ink, ink.a * (0.35 if soft_inner else 0.8)), lw)
		10:
			_tri(ci, c, 14.0 * sc, true, col, lw)
		12:
			_tri(ci, c, 14.0 * sc, false, col, lw)
			_tri(ci, c, 14.0 * sc, true, col, lw)
		16:
			ci.draw_arc(c, 14.0 * sc, 0.0, TAU, 40, col, lw, true)
			_tri(ci, c, 10.0 * sc, true, col, lw)
		2:
			ci.draw_arc(c, 14.0 * sc, 0.0, TAU, 40, col, lw, true)
			_tri(ci, c, 9.0 * sc, true, col, lw)
		_:
			ci.draw_arc(c, 14.0 * sc, 0.0, TAU, 40, col, lw, true)
			ci.draw_arc(c, 9.0 * sc, 0.0, TAU, 32, Color(col, col.a * 0.7), lw, true)
			if not soft_inner:
				ci.draw_circle(c, 3.6 * sc, Color(ink, ink.a * 0.85))

static func _tri(ci: CanvasItem, c: Vector2, r: float, down: bool, col: Color, lw: float) -> void:
	var s: float = 1.0 if down else -1.0
	var a := c + Vector2(0.0, s * r)
	var b := c + Vector2(r * 0.866, -s * r * 0.5)
	var d := c + Vector2(-r * 0.866, -s * r * 0.5)
	ci.draw_polyline(PackedVector2Array([a, b, d, a]), col, lw, true)

static func _crescent(ci: CanvasItem, c: Vector2, sc: float, col: Color, lw: float) -> void:
	# Horns up: the lower arc of a circle centred (0, 0.87) r 8.5, closed by a shallower arc.
	var pts := PackedVector2Array()
	var co := Vector2(0.0, 0.87)
	var a0: float = deg_to_rad(199.7)
	var a1: float = deg_to_rad(-19.7)
	for i in range(21):
		var a: float = lerpf(a0, a1, float(i) / 20.0)
		pts.append(c + (co + Vector2(cos(a), sin(a)) * 8.5) * sc)
	var ci_c := Vector2(0.0, -7.1)
	var b0: float = deg_to_rad(32.5)
	var b1: float = deg_to_rad(147.5)
	for i in range(21):
		var b: float = lerpf(b0, b1, float(i) / 20.0)
		pts.append(c + (ci_c + Vector2(cos(b), sin(b)) * 9.5) * sc)
	# fill as a strip of small triangles (outer point i faces inner point 20 - i); skip slivers at the horns
	var fill := Color(col, col.a * 0.7)
	for i in range(20):
		var o0: Vector2 = pts[i]
		var o1: Vector2 = pts[i + 1]
		var i0: Vector2 = pts[21 + (20 - i)]
		var i1: Vector2 = pts[21 + (20 - (i + 1))]
		for tri in [[o0, o1, i0], [o1, i1, i0]]:
			var area: float = absf((tri[1] - tri[0]).cross(tri[2] - tri[0]))
			if area > 0.02:
				ci.draw_colored_polygon(PackedVector2Array(tri), fill)
	var outline := pts.duplicate()
	outline.append(pts[0])
	ci.draw_polyline(outline, col, lw * 0.8, true)

static func _ring(ci: CanvasItem, c: Vector2, sc: float, n: int, r0: float, r1: float, rot_deg: float, fill_a: float, lw: float, ink: Color) -> void:
	var circ: float = TAU * ((r0 + r1) * 0.5 * 0.62)
	var w: float = clampf(circ / float(n) * 0.46, 2.2, 10.0)
	for k in range(n):
		_petal(ci, c, sc, rot_deg + 360.0 / float(n) * float(k), r0, r1, w, ink, fill_a, lw)

static func _petal(ci: CanvasItem, c: Vector2, sc: float, a_deg: float, r0: float, r1: float, w: float, ink: Color, fill_a: float, lw: float) -> void:
	const STEPS: int = 10
	var rot: float = deg_to_rad(a_deg)
	var side := PackedVector2Array()
	for i in range(STEPS + 1):
		var s: float = float(i) / float(STEPS)
		side.append(Vector2(w * 0.8 * pow(sin(PI * s), 0.8), -(r0 + (r1 - r0) * s)))
	var pts := PackedVector2Array()
	for p in side:
		pts.append(c + p.rotated(rot) * sc)
	for i in range(STEPS - 1, 0, -1):
		var q: Vector2 = Vector2(-side[i].x, side[i].y)
		pts.append(c + q.rotated(rot) * sc)
	if pts.size() >= 3:
		ci.draw_colored_polygon(pts, Color(ink, ink.a * fill_a))
		var outline := pts.duplicate()
		outline.append(pts[0])
		ci.draw_polyline(outline, Color(ink, ink.a * 0.95), lw, true)
