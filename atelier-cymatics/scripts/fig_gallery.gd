extends PanelContainer
# The gallery: every sacred figure, grouped by tradition, each with a line of its story and the chakra it pairs with.
# Opens beside the look rail. A star pins a figure to the rail; the paired chakra can be tuned to in one click.

signal figure_picked(fig: int)
signal tune_picked(fig: int, chakra: int)
signal pin_toggled(fig: int)
signal music_picked(fig: int, style_i: int)
signal closed()

const T = preload("res://scripts/atelier_theme.gd")
const Features = preload("res://scripts/features.gd")
const Rail = preload("res://scripts/look_rail.gd")

const INFO = {
	0: {"n": "Lotus only", "kind": "lotus", "lore": "Just the lotus, and the sound."},
	6: {"n": "Drift", "kind": "drift", "lore": "Let the figure change itself, every few minutes."},
	1: {"n": "Flower of Life", "kind": "fol", "c": 6, "lore": "Nineteen overlapping circles, drawn by many traditions to hold the unity of all things."},
	2: {"n": "Metatron's Cube", "kind": "meta", "c": 5, "lore": "Thirteen circles joined by straight lines; in it, the old teachers found every Platonic solid."},
	7: {"n": "Seed of Life", "kind": "seed", "c": 1, "lore": "Seven circles from one: the pattern said to hold the seven days of creation."},
	8: {"n": "Vesica Piscis", "kind": "vesica", "c": 3, "lore": "Two circles, each through the other's centre. The almond between them is an ancient doorway of form."},
	9: {"n": "Sri Yantra", "kind": "sri", "c": 6, "m": 12, "lore": "Nine interlocking triangles round a single point: in the Shakta tradition, all of creation drawn on one plane."},
	10: {"n": "Bagua and Yin Yang", "kind": "bagua", "c": 2, "lore": "The turning pair and the eight trigrams of the I Ching: change, held in balance."},
	11: {"n": "Triple Moon", "kind": "moon3", "c": 1, "lore": "Waxing, full and waning: the three faces of the moon, long taken as maiden, mother and crone."},
	12: {"n": "Girih star", "kind": "girih", "c": 4, "lore": "Ten-pointed stars nested and counter-turning, as in the tilework of Islamic architecture, made for contemplation without images."},
	13: {"n": "Latin Cross", "kind": "cross", "c": 3, "m": 11, "lore": "A cross of light, held in a halo: for many, the plainest sign of love given freely."},
	14: {"n": "Ichthys, the fish", "kind": "fish", "c": 1, "m": 11, "lore": "Two arcs that make a fish: the quiet sign the first Christians drew in the sand to know one another."},
	15: {"n": "Dove", "kind": "dove", "c": 6, "m": 11, "lore": "The dove with an olive branch: peace after the flood, and the descending Spirit."},
	16: {"n": "Chi-Rho", "kind": "chirho", "c": 5, "m": 11, "lore": "The first two Greek letters of Christ laid one on the other, with alpha and omega, the beginning and the end."},
	17: {"n": "Triquetra", "kind": "triq", "c": 2, "m": 11, "lore": "One unbroken line, woven over and under itself three times: an old Celtic and Christian knot of the Trinity."},
	18: {"n": "Gothic rose window", "kind": "rose", "c": 6, "m": 11, "lore": "Twelve lancets round a flower of stone, as in the great cathedrals, where light itself is the sermon."},
	19: {"n": "Event Horizon", "kind": "blackhole", "c": 6, "m": 14, "lore": "The edge of a black hole, where even light bends home: a dark centre, a ring of fire, and stillness at the heart of motion."},
	20: {"n": "Spiral Galaxy", "kind": "galaxy", "c": 5, "m": 14, "lore": "Two arms of a hundred billion suns, turning so slowly that a human life is a single breath."},
	21: {"n": "Rain City", "kind": "city", "c": 1, "m": 14, "lore": "Towers in the rain, seen through a round window late at night: the city as a place to be quiet in."},
	22: {"n": "Neon Horizon", "kind": "synthsun", "c": 2, "m": 14, "lore": "A banded sun going down behind the hills, and a grid of light running out to meet it."},
	23: {"n": "Orbital Station", "kind": "station", "c": 3, "m": 14, "lore": "A great wheel turning above the curve of a world, its windows lit, the night all round it."},
	24: {"n": "Hyperspace", "kind": "warp", "c": 4, "m": 14, "lore": "Stars drawn out into lines as you drift towards a single point of light."},
	25: {"n": "Night Runway", "kind": "runway", "c": 3, "m": 16, "lore": "Seen from a quiet departure lounge window: wet-tarmac runways, a distant glowing ATC tower, and slow silent departures and arrivals."},
	26: {"n": "Midnight Skyline", "kind": "skyline", "c": 5, "m": 17, "lore": "A future world-capitals skyline over a moonlit bay — Eiffel Tower, Shard, Empire State, Taipei 101, Burj Khalifa, Petronas, Marina Bay Sands & Sydney Opera House beneath mountains, with waterfront monorails and fountains."},
	27: {"n": "2049 Rain", "kind": "neorain", "c": 6, "m": 18, "lore": "Three depths of futuristic rain-veiled skyline anchored by a monumental stepped Tyrell pyramid, a translucent SVARA स्वर geisha hologram floating in the mist above a rooftop projector, a gliding spinner, and wet mirror streets."},
	28: {"n": "Midnight Lighthouse", "kind": "lighthouse", "c": 4, "m": 7, "lore": "Rolling coastal swells, breaking surf, ships gliding past with red and green navigation lights, a piercing Fresnel beam, and Earth’s real live lunar phase above."},
	29: {"n": "Alpine Cabin", "kind": "alpine", "c": 3, "m": 19, "lore": "A warm glowing A-frame chalet beneath snow-dusted peaks, a distant illuminated night-skiing slope with carving skiers and moving ski-lift chairs, curling woodsmoke, and gentle snowfall."},
	30: {"n": "Rain on Glass", "kind": "penthouse", "c": 5, "m": 16, "lore": "Slow parallax gaze through a rain-streaked penthouse pane across bokeh skyscrapers, harbour lights, gliding traffic, and Earth’s real live Moon."},
	31: {"n": "Night Train", "kind": "train", "c": 1, "m": 20, "lore": "A quiet sleeper window gliding past moonlit hills, occasional warm village clusters, a distant passing airliner, and softly sagging telegraph wires."},
	32: {"n": "Cloud Sea", "kind": "cloudsea", "c": 6, "m": 22, "lore": "Through a panoramic Gulfstream G800 oval window at 35,000 feet: a sleek blended winglet above an endless sea of clouds that parts to reveal 5 nocturnal worlds by night and 8 sunlit global aerial wonders by day — Tesla Gigafactory Texas, SpaceX Starbase, Mount Fuji, Grand Canyon & Horseshoe Bend, Maldives Atolls, Golden Gate Bridge in marine fog, Great Pyramids of Giza & the Nile, and Icelandic Glacial Braided Rivers."},
	33: {"n": "Kyoto Courtyard", "kind": "kyoto", "c": 3, "m": 27, "lore": "Dark wooden engawa veranda framing a warm stone tōrō lantern, swaying twilight bamboo, and two golden koi gliding beneath rain ripples."},
	34: {"n": "Orbital Cupola", "kind": "cupola", "c": 5, "m": 22, "lore": "The seven-window hexagonal observation cupola looking down at Earth’s glowing sapphire atmosphere, golden night city webs, and emerald aurora bands."},
	35: {"n": "Mist Forest", "kind": "mistforest", "c": 3, "m": 28, "lore": "Four layered depths of Black Forest pines rising through drifting silver mist, moonbeam shafts, and quiet golden fireflies beneath Earth’s live Moon."},
	36: {"n": "Desert Highway", "kind": "highway", "c": 1, "m": 29, "lore": "An endless 2 AM Southwestern desert highway stretching toward moonlit mesas under the Milky Way, warm horizon glow, and distant receding taillights."},
	37: {"n": "Library in the Rain", "kind": "library", "c": 4, "m": 32, "lore": "A quiet Oxford & Kyoto deep-work study framing mahogany bookshelves, a walnut desk, and a glowing emerald-brass banker’s lamp looking out tall leaded glass onto live falling raindrops and soft city bokeh."},
	38: {"n": "Venetian Canal", "kind": "venice", "c": 1, "m": 33, "lore": "Dark glassy lagoon canal between shadowy Gothic palazzos, stretching amber lantern reflections across gentle ripples, an arched stone footbridge, and one silent dark gondola gliding beneath Earth’s real live Moon."},
	39: {"n": "Abyssal Observatory", "kind": "abyssal", "c": 5, "m": 25, "lore": "A warm riveted brushed-brass bathysphere porthole looking into deep midnight-indigo pelagic water where bioluminescent jellyfish, drifting marine snow, and a gliding manta ray breathe to low chakra sub-harmonics."},
	40: {"n": "Sahara Nomad", "kind": "sahara", "c": 2, "m": 13, "lore": "Four wind-sculpted twilight erg dune ridges stretching edge-to-edge beneath the blazing real-date Milky Way arch, seasonal constellations, live Moon, and a lone glowing brass camp lantern by a nomad tent."},
	41: {"n": "Shinkansen Sakura", "kind": "sakura", "c": 3, "m": 35, "lore": "Misty Japanese mountain valley at twilight with distant Mount Fuji, an arched viaduct carrying a quiet glowing bullet train over river reflections, silhouette sakura branches, and weightless falling cherry-blossom petals."},
	42: {"n": "Mediterranean Superyacht", "kind": "superyacht", "c": 4, "m": 21, "lore": "Serene aft-deck vantage from a varnished teak & glass motor superyacht cruising effortlessly past Santorini’s whitewashed caldera & cobalt domes, Capri’s Faraglioni sea-arch, Côte d’Azur pines, and Sardinia’s emerald white-sand coves."},
	43: {"n": "Aegean Grand Schooner", "kind": "schooner", "c": 4, "m": 17, "lore": "Varnished teak foredeck & bowsprit of a grand two-masted luxury sailing schooner under two towering billowing mainsails and a sweeping jib, gliding across turquoise Aegean swells past sunlit island coves and a turning Cycladic windmill."},
	3: {"n": "Infinity streams", "kind": "inf", "c": 3, "lore": "One unbroken loop, with no start and no end."},
	4: {"n": "Golden tunnel", "kind": "tunnel", "c": 5, "lore": "A corridor of light that draws the eye to a still point."},
	5: {"n": "Gold filigree", "kind": "fili", "c": 2, "lore": "Lace of gold, folded twelve ways, like the screen of a quiet courtyard."},
}
const GROUPS = [
	["Essentials", [0, 6]],
	["Horizons · nineteen living worlds", [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43]],
	["Sacred geometry", [1, 2, 7, 8]],
	["Hindu · Tantric", [9]],
	["Taoist", [10]],
	["Lunar · Pagan", [11]],
	["Islamic geometric", [12]],
	["Christian · contemplative", [13, 14, 15, 16, 17, 18]],
	["Sci-fi · the far future", [19, 20, 21, 22, 23, 24]],
	["Light and motion", [3, 4, 5]],
]

var chakra_text: Callable = Callable()      # (chakra index) -> "Heart · 639 Hz", set by the app
var exclude: Control                        # clicks on this (the rail) do not close the gallery
var _body: VBoxContainer
var _cur: int = 1
var _pins: Array = []

func _ready() -> void:
	add_theme_stylebox_override("panel", T.box(Color(0.03, 0.034, 0.045, 0.94), Color(T.GOLD, 0.30), 18, 1, 14, 12))
	anchor_left = 1.0
	anchor_right = 1.0
	anchor_top = 0.07
	anchor_bottom = 0.86
	offset_left = -452.0
	offset_right = -76.0
	mouse_filter = Control.MOUSE_FILTER_STOP
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	add_child(col)
	var head = HBoxContainer.new()
	col.add_child(head)
	var title = Label.new()
	title.text = "Sacred figures"
	title.add_theme_font_override("font", T.serif_font(2))
	title.add_theme_font_size_override("font_size", 19)
	title.add_theme_color_override("font_color", T.IVORY)
	head.add_child(title)
	var hint = Label.new()
	hint.text = "   Click to show  ·  ★ pins to the rail"
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", T.GOLD_DIM)
	hint.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hint.size_flags_vertical = Control.SIZE_SHRINK_END
	head.add_child(hint)
	var x = Button.new()
	x.text = "×"
	x.flat = true
	x.focus_mode = Control.FOCUS_NONE
	x.pressed.connect(func(): closed.emit())
	head.add_child(x)
	var sc = ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col.add_child(sc)
	_body = VBoxContainer.new()
	_body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_body.add_theme_constant_override("separation", 4)
	sc.add_child(_body)

func refresh(cur: int, pins: Array) -> void:
	_cur = cur
	_pins = pins
	if _body == null:
		return
	for ch in _body.get_children():
		ch.queue_free()
	for g in GROUPS:
		var gl = Label.new()
		gl.text = String(g[0]).to_upper()
		gl.add_theme_font_size_override("font_size", 11)
		gl.add_theme_color_override("font_color", T.GOLD_DIM)
		gl.add_theme_constant_override("line_spacing", 0)
		var gm = MarginContainer.new()
		gm.add_theme_constant_override("margin_top", 10)
		gm.add_theme_constant_override("margin_left", 4)
		gm.add_child(gl)
		_body.add_child(gm)
		for fig in g[1]:
			_body.add_child(_card(int(fig)))

func _card(fig: int) -> Control:
	var info: Dictionary = INFO[fig]
	var on: bool = fig == _cur
	var card = PanelContainer.new()
	card.add_theme_stylebox_override("panel", T.box(Color(T.GOLD, 0.10) if on else Color(0, 0, 0, 0), T.GOLD if on else Color(0, 0, 0, 0), 12, 1, 8, 6))
	card.mouse_filter = Control.MOUSE_FILTER_STOP
	card.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	card.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			figure_picked.emit(fig))
	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card.add_child(row)
	var ic = Control.new()
	ic.custom_minimum_size = Vector2(44, 44)
	ic.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ic.draw.connect(func(): Rail.draw_kind(ic, String(info.kind), T.GOLD_BRIGHT))
	row.add_child(ic)
	var vb = VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 2)
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(vb)
	var nm = Label.new()
	var pro: bool = fig > 1 and not Rail.fig_free(fig) and not Features.can("figures")
	nm.text = String(info.n) + ("   ·  PRO" if pro else "")
	nm.add_theme_font_size_override("font_size", 15)
	nm.add_theme_color_override("font_color", T.IVORY)
	nm.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(nm)
	var lo = Label.new()
	lo.text = String(info.lore)
	lo.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lo.add_theme_font_size_override("font_size", 12)
	lo.add_theme_color_override("font_color", Color(T.MUTED, 0.82))
	lo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(lo)
	if info.has("c") and chakra_text.is_valid():
		var tb = Button.new()
		tb.text = "Pairs with %s: tune to it" % String(chakra_text.call(int(info.c)))
		tb.flat = true
		tb.focus_mode = Control.FOCUS_NONE
		tb.alignment = HORIZONTAL_ALIGNMENT_LEFT
		tb.add_theme_font_size_override("font_size", 11)
		tb.add_theme_color_override("font_color", T.GOLD_DIM)
		tb.add_theme_color_override("font_hover_color", T.GOLD_BRIGHT)
		tb.pressed.connect(func(): tune_picked.emit(fig, int(info.c)))
		vb.add_child(tb)
	if info.has("m"):
		var mb = Button.new()
		mb.text = "♪  Hear its music: %s" % String(load("res://scripts/music_engine.gd").STYLES[int(info.m)])
		mb.flat = true
		mb.focus_mode = Control.FOCUS_NONE
		mb.alignment = HORIZONTAL_ALIGNMENT_LEFT
		mb.add_theme_font_size_override("font_size", 11)
		mb.add_theme_color_override("font_color", T.GOLD_DIM)
		mb.add_theme_color_override("font_hover_color", T.GOLD_BRIGHT)
		mb.pressed.connect(func(): music_picked.emit(fig, int(info.m)))
		vb.add_child(mb)
	var pin = Button.new()
	pin.flat = true
	pin.focus_mode = Control.FOCUS_NONE
	pin.custom_minimum_size = Vector2(30, 30)
	pin.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	pin.tooltip_text = "Unpin from the rail" if _pins.has(fig) else "Pin to the rail"
	var pinned: bool = _pins.has(fig)
	pin.draw.connect(func():
		var cc: Vector2 = pin.size * 0.5
		var sp = PackedVector2Array()
		for k in range(11):
			var a5: float = -PI * 0.5 + float(k) * PI / 5.0
			sp.append(cc + Vector2(cos(a5), sin(a5)) * (7.5 if k % 2 == 0 else 3.2))
		var col: Color = T.GOLD_BRIGHT if (pinned or pin.is_hovered()) else Color(T.GOLD, 0.35)
		if pinned:
			pin.draw_colored_polygon(sp, Color(col, 0.9))
		pin.draw_polyline(sp, col, 1.2, true))
	pin.mouse_entered.connect(pin.queue_redraw)
	pin.mouse_exited.connect(pin.queue_redraw)
	pin.pressed.connect(func(): pin_toggled.emit(fig))
	row.add_child(pin)
	return card

func _input(ev: InputEvent) -> void:
	if not visible:
		return
	if ev is InputEventKey and ev.pressed and ev.keycode == KEY_ESCAPE:
		closed.emit()
		get_viewport().set_input_as_handled()
	elif ev is InputEventMouseButton and ev.pressed:
		var p: Vector2 = ev.global_position
		if not get_global_rect().has_point(p) and not (exclude != null and exclude.get_global_rect().has_point(p)):
			closed.emit()
