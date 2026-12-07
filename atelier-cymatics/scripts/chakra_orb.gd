extends Control
# A single chakra "jewel": a muted gemstone orb with a soft gold halo when selected.

signal pressed

const Lotus = preload("res://scripts/lotus.gd")

var orb_color: Color = Color.WHITE
var info: Dictionary = {}      # the chakra's lore record: shown as a card on hover
var kind: int = 4              # petal count of this chakra's lotus (4, 6, 10, 12, 16, 2, 1000)
var selected: bool = false
var glow: float = 0.0
var hover: float = 0.0
var _pulse: float = 0.0
var _glow_tween: Tween
var _hover_tween: Tween

func _init() -> void:
	custom_minimum_size = Vector2(44, 50)
	mouse_filter = Control.MOUSE_FILTER_STOP
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	focus_mode = Control.FOCUS_NONE

func _ready() -> void:
	set_process(false)
	mouse_entered.connect(func(): _tween_hover(1.0))
	mouse_exited.connect(func(): _tween_hover(0.0))

func _tween_hover(target: float) -> void:
	if _hover_tween != null:
		_hover_tween.kill()
	_hover_tween = create_tween()
	_hover_tween.tween_method(func(v: float): hover = v; queue_redraw(), hover, target, 0.18)

func set_selected(v: bool) -> void:
	if selected == v:
		return
	selected = v
	set_process(v)
	if _glow_tween != null:
		_glow_tween.kill()
	_glow_tween = create_tween()
	_glow_tween.tween_method(func(g: float): glow = g; queue_redraw(), glow, 1.0 if v else 0.0, 0.4)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		pressed.emit()
		accept_event()

func _process(delta: float) -> void:
	_pulse += delta
	queue_redraw()

func _draw() -> void:
	var c: Vector2 = Vector2(size.x * 0.5, size.y * 0.5)
	var r: float = 14.0 + hover * 1.6
	var pulse: float = 0.5 + 0.5 * sin(_pulse * 2.1)
	# Halo
	for i in range(6):
		var rad: float = r + 3.0 + float(i) * 2.4
		var a: float = (0.10 + 0.05 * pulse) * glow * (1.0 - float(i) / 6.0)
		draw_circle(c, rad, Color(orb_color.lerp(Color(1.0, 0.86, 0.5), 0.35), a))
	# Gemstone body
	draw_circle(c, r, orb_color.darkened(0.45))
	draw_circle(c + Vector2(0, -0.8), r * 0.86, orb_color.darkened(0.12))
	draw_circle(c + Vector2(0, -1.6), r * 0.62, orb_color.lightened(0.10))
	draw_circle(c + Vector2(-3.2, -4.0), r * 0.26, Color(1, 1, 1, 0.18 + 0.10 * hover))
	# Engraved lotus: dark ink on the jewel, turning slowly when selected
	var spin: float = (_pulse * 0.25 if selected else 0.0)
	draw_set_transform(c, spin, Vector2.ONE)
	Lotus.draw_symbol(self, Vector2.ZERO, r * 0.92, kind, Color(0.04, 0.035, 0.05, 0.84), 1.2 + hover * 0.3)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	# Gold ring
	draw_arc(c, r + 2.6, 0.0, TAU, 56, Color(0.93, 0.78, 0.42, 0.22 + 0.68 * glow + 0.2 * hover), 1.3, true)

# A beautiful hover card: the lotus, its Sanskrit name, colour, note, element and a line of tradition.
func _make_custom_tooltip(_for_text: String) -> Object:
	if info.is_empty():
		return null
	var card = PanelContainer.new()
	var sb = StyleBoxFlat.new()
	sb.bg_color = Color(0.045, 0.048, 0.062, 0.97)
	sb.border_color = Color(0.93, 0.78, 0.42, 0.45)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(18)
	sb.content_margin_left = 18
	sb.content_margin_right = 18
	sb.content_margin_top = 16
	sb.content_margin_bottom = 14
	card.custom_minimum_size = Vector2(0, 0)
	sb.shadow_color = Color(orb_color, 0.30)
	sb.shadow_size = 26
	card.add_theme_stylebox_override("panel", sb)
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 7)
	col.custom_minimum_size.x = 340
	card.add_child(col)
	var head = HBoxContainer.new()
	head.add_theme_constant_override("separation", 14)
	col.add_child(head)
	var ic = Lotus.new()
	ic.setup(Lotus.KINDS.find(kind), orb_color.lightened(0.25), 84.0, str(info.get("bija_deva", "")))
	head.add_child(ic)
	var t = VBoxContainer.new()
	t.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	head.add_child(t)
	var l1 = Label.new()
	l1.text = str(info.get("sanskrit_deva", info.get("sanskrit", "")))
	l1.add_theme_font_size_override("font_size", 26)
	l1.add_theme_color_override("font_color", orb_color.lightened(0.3))
	t.add_child(l1)
	var l2 = Label.new()
	l2.text = "%s  ·  %s" % [info.get("sanskrit", ""), info.get("meaning", "")]
	l2.add_theme_font_size_override("font_size", 14)
	l2.add_theme_color_override("font_color", Color(0.80, 0.78, 0.72))
	t.add_child(l2)
	var l3 = Label.new()
	l3.text = "%s chakra" % info.get("name", "")
	l3.add_theme_font_size_override("font_size", 14)
	l3.add_theme_color_override("font_color", Color(0.80, 0.78, 0.72))
	t.add_child(l3)
	var facts = Label.new()
	facts.text = "%s     %s  %s     %s     %s" % [info.get("colour", ""), info.get("note", ""), info.get("ratio", ""), info.get("element_modern", ""), info.get("petals", "")]
	facts.add_theme_font_size_override("font_size", 14)
	facts.add_theme_color_override("font_color", Color(0.93, 0.78, 0.42))
	facts.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	facts.custom_minimum_size.x = 340
	col.add_child(facts)
	var seed = HBoxContainer.new()
	seed.add_theme_constant_override("separation", 12)
	col.add_child(seed)
	var sk = Label.new()
	sk.text = "SEED SOUND"
	sk.add_theme_font_size_override("font_size", 12)
	sk.add_theme_color_override("font_color", Color(0.80, 0.68, 0.40))
	sk.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	seed.add_child(sk)
	var sd = Label.new()
	sd.text = str(info.get("bija_deva", ""))
	sd.add_theme_font_size_override("font_size", 26)
	sd.add_theme_color_override("font_color", orb_color.lightened(0.3))
	seed.add_child(sd)
	var sr = Label.new()
	sr.text = str(info.get("bija", ""))
	sr.add_theme_font_size_override("font_size", 22)
	sr.add_theme_color_override("font_color", Color(0.96, 0.94, 0.89))
	sr.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	seed.add_child(sr)
	var trad: String = str(info.get("tradition", "")).split(". ")[0]
	var body = Label.new()
	body.text = trad + ("." if not trad.ends_with(".") else "")
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.add_theme_font_size_override("font_size", 15)
	body.add_theme_color_override("font_color", Color(0.96, 0.94, 0.89))
	body.custom_minimum_size.x = 340
	col.add_child(body)
	var q = Label.new()
	var lines: Array = info.get("contemplation", [])
	q.text = "“%s”" % (lines[0] if lines.size() > 0 else "")
	q.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	q.add_theme_font_size_override("font_size", 16)
	q.custom_minimum_size.x = 340
	q.add_theme_color_override("font_color", Color(0.93, 0.78, 0.42))
	col.add_child(q)
	var hint = Label.new()
	hint.text = "CLICK TO TUNE  ·  L FOR THE FULL LORE"
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", Color(0.80, 0.68, 0.40))
	col.add_child(hint)
	return card
