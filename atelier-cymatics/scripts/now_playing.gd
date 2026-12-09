extends PanelContainer
# Now Playing: every layer that is sounding or showing, each with its own switch,
# and the mixes you keep, to play again whenever you like. Opened from the round button beside day/night (W).

const T = preload("res://scripts/atelier_theme.gd")
const SvgIcons = preload("res://scripts/svg_icons.gd")
const PresetStore = preload("res://scripts/preset_store.gd")

var main: Node
var mem: Dictionary = {}           # what a layer was before it was switched off here, so on brings it back as it was
var _layers: Array = []
var _segs: Array = []              # pick-one rows: the plate (round, square, off) and the binaural beat
var _scroll: ScrollContainer
var _body: VBoxContainer
var _rows: VBoxContainer
var _mixes: VBoxContainer
var _name: LineEdit
var _key: String = ""
var _t: float = 0.0
var _del_armed: String = ""

func setup(m: Node) -> void:
	main = m
	visible = false
	mouse_filter = Control.MOUSE_FILTER_STOP
	anchor_left = 1.0
	anchor_right = 1.0
	offset_right = -22.0
	offset_left = -22.0 - 380.0
	offset_top = 76.0
	grow_horizontal = Control.GROW_DIRECTION_BEGIN
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.035, 0.04, 0.052, 0.95)
	sb.border_color = Color(T.GOLD, 0.3)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(18)
	sb.content_margin_left = 18
	sb.content_margin_right = 12
	sb.content_margin_top = 14
	sb.content_margin_bottom = 14
	sb.shadow_color = Color(0, 0, 0, 0.45)
	sb.shadow_size = 18
	add_theme_stylebox_override("panel", sb)
	_scroll = ScrollContainer.new()
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(_scroll)
	_body = VBoxContainer.new()
	_body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_body.custom_minimum_size = Vector2(338, 0)
	_body.add_theme_constant_override("separation", 4)
	_scroll.add_child(_body)

	var head := HBoxContainer.new()
	var title := Label.new()
	title.text = "Now playing"
	title.add_theme_font_override("font", T.serif_font())
	title.add_theme_font_size_override("font_size", 26)
	title.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(title)
	var close := Button.new()
	close.text = "×"
	close.tooltip_text = "Close  [W]"
	close.custom_minimum_size = Vector2(34, 34)
	close.pressed.connect(func(): open(false))
	head.add_child(close)
	_body.add_child(head)
	_body.add_child(_small("Everything you hear and see right now. Switch any layer off or on.", T.MUTED, 12))
	_rows = VBoxContainer.new()
	_rows.add_theme_constant_override("separation", 0)
	_body.add_child(_rows)

	var cap := _small("YOUR MIXES", T.GOLD, 11)
	cap.add_theme_constant_override("line_spacing", 0)
	var gap := Control.new()
	gap.custom_minimum_size = Vector2(0, 10)
	_body.add_child(gap)
	_body.add_child(HSeparator.new())
	_body.add_child(cap)
	var save := HBoxContainer.new()
	save.add_theme_constant_override("separation", 8)
	_name = LineEdit.new()
	_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_name.max_length = 48
	_name.text_submitted.connect(func(_t2: String): _save())
	save.add_child(_name)
	var sbtn := Button.new()
	sbtn.text = "Save this mix"
	sbtn.pressed.connect(_save)
	save.add_child(sbtn)
	_body.add_child(save)
	_mixes = VBoxContainer.new()
	_mixes.add_theme_constant_override("separation", 6)
	_body.add_child(_mixes)
	_build_layers()
	_build_segs()

func open(on = null) -> void:
	var show: bool = (not visible) if on == null else bool(on)
	visible = show
	if show:
		_key = ""
		_render()

func _process(delta: float) -> void:
	if not visible:
		return
	var vh: float = get_viewport_rect().size.y
	_scroll.custom_minimum_size = Vector2(0, minf(_body.get_combined_minimum_size().y, vh - 190.0))
	_t -= delta
	if _t <= 0.0:
		_t = 0.7
		_render()

func _input(e: InputEvent) -> void:
	if visible and e is InputEventMouseButton and e.pressed and not get_global_rect().has_point(e.position):
		var b: Control = main.ui.np_btn
		if b == null or not b.get_global_rect().has_point(e.position):
			open(false)

# ------------------------------------------------------------------ the layers
func _slider_layer(key: String, cat: String, icon: String, nm: String, s: HSlider, first: float) -> Dictionary:
	return {"key": key, "cat": cat, "icon": func(): return icon, "name": func(): return nm,
		"active": func(): return s.value > 0.001,
		"off": func(): mem[key] = s.value; s.value = 0.0,
		"on": func(): s.value = float(mem.get(key, 0.0)) if float(mem.get(key, 0.0)) > 0.001 else first}

func _opt_layer(key: String, cat: String, icon: Callable, nm: Callable, o: OptionButton, handler: Callable, first: int) -> Dictionary:
	return {"key": key, "cat": cat, "icon": icon, "name": nm,
		"active": func(): return o.get_selected_id() != 0,
		"off": func(): mem[key] = o.get_selected_id(); main.ui.pick(o, 0); handler.call(0),
		"on": func():
			var v: int = int(mem.get(key, first))
			if v == 0:
				v = first
			main.ui.pick(o, v)
			handler.call(v)}

func _run_layer(key: String, cat: String, icon: String, nm: Callable, is_on: Callable, stop: Callable, start: Callable) -> Dictionary:
	return {"key": key, "cat": cat, "icon": func(): return icon, "name": nm, "active": is_on,
		"off": func(): mem[key] = 1; stop.call(), "on": func(): start.call()}

func _build_layers() -> void:
	var ui = main.ui
	var mu = main.music
	var style_now := func() -> int: return mu.style if mu.style != 0 else int(mem.get("music", 2))
	var scape_now := func() -> int: return mu.scape if mu.scape != 0 else int(mem.get("scape", 9))
	_layers = [
		{"key": "music", "cat": "Music", "icon": func(): return "style%d" % style_now.call(),
			"name": func():
				var s: int = style_now.call()
				return mu.STYLES[s] + (("  ·  " + mu.INST_NAMES[mu.instrument]) if s <= 6 else ""),
			"active": func(): return mu.style != 0,
			"off": func():
				mem["music"] = mu.style
				if main.cycle_on:
					mem["wander"] = true
					ui.cycle_btn.button_pressed = false
				ui.pick(ui.style_opt, 0)
				main.on_style(0),
			"on": func():
				var s: int = int(mem.get("music", 2))
				ui.pick(ui.style_opt, s if s != 0 else 2)
				main.on_style(s if s != 0 else 2)
				if mem.has("wander"):
					mem.erase("wander")
					ui.cycle_btn.button_pressed = true},
		{"key": "scape", "cat": "Ambience", "icon": func(): return "scape%d" % scape_now.call(),
			"name": func(): return main.SCAPE_NAMES[scape_now.call()],
			"active": func(): return mu.scape != 0,
			"off": func():
				mem["scape"] = mu.scape
				main.np_off["scape"] = true
				ui.pick(ui.scape_opt, 0)
				main.on_scape(0),
			"on": func():
				main.np_off.erase("scape")
				var v: int = int(mem.get("scape", 9))
				ui.pick(ui.scape_opt, v if v != 0 else 9)
				main.on_scape(v if v != 0 else 9)},
		_slider_layer("rain", "Texture", "texRain", "Soft rain on the glass", ui.rain_slider, 0.4),
		_slider_layer("wind", "Texture", "texWind", "Distant wind", ui.wind_slider, 0.35),
		_slider_layer("sand", "Texture", "texSand", "Sand whisper", ui.sand_slider, 0.3),
		{"key": "drops", "cat": "Texture", "icon": func(): return "texDrops", "name": func(): return "Water drops",
			"active": func(): return mu.drop_rate > 0.001,
			"off": func(): mem["drops"] = mu.drop_rate; mu.drop_rate = 0.0,
			"on": func(): mu.drop_rate = float(mem.get("drops", 0.4)) if float(mem.get("drops", 0.0)) > 0.001 else 0.4},
		{"key": "fig", "cat": "Figure", "icon": func(): return "fig%d" % ui.fig_opt.get_selected_id(),
			"name": func():
				var id: int = ui.fig_opt.get_selected_id()
				return "Drifting from figure to figure" if id == 6 else ui.fig_opt.get_item_text(ui.fig_opt.selected),
			"active": func(): return ui.figamt_slider.value > 0.001,
			"off": func(): mem["fig"] = ui.figamt_slider.value; ui.figamt_slider.value = 0.0,
			"on": func(): ui.figamt_slider.value = float(mem.get("fig", 1.0)) if float(mem.get("fig", 0.0)) > 0.001 else 1.0},
		_slider_layer("gas", "Sky", "gas", "Gas clouds", ui.gas_slider, 0.7),
		_slider_layer("stars", "Sky", "stars", "Stars", ui.stars_slider, 0.6),
		_opt_layer("quotes", "Words", func(): return "quote",
			func():
				var t: String = ui.quotes_opt.get_item_text(ui.quotes_opt.selected)
				var cut: int = t.find("(")
				if cut > 0:
					t = t.substr(0, cut).strip_edges()
				if t.begins_with("Quotes: "):
					t = t.substr(8)
				return "Quotes" if ui.quotes_opt.get_selected_id() == 0 else "Quotes, " + t.to_lower(),
			ui.quotes_opt, main.on_quotes, 2),
		_opt_layer("breath", "Breath", func(): return "breath",
			func(): return ui.breath_opt.get_item_text(ui.breath_opt.get_item_index(ui.breath_opt.get_selected_id() if ui.breath_opt.get_selected_id() != 0 else int(mem.get("breath", 3)))),
			ui.breath_opt, main.on_breath, 3),
		{"key": "wander", "cat": "Drift", "icon": func(): return "fig6", "name": func(): return "The music changes on its own",
			"active": func(): return main.cycle_on,
			"off": func(): mem["wander"] = true; ui.cycle_btn.button_pressed = false,
			"on": func(): ui.cycle_btn.button_pressed = true},
		_run_layer("focus", "Focus", "focus", func(): return "Binaural beats", func(): return main.focus_active, func(): main._stop_focus(false), func(): main._start_focus()),
		_run_layer("sleep", "Sleep", "sleep", func(): return "Sleep mode", func(): return main.sleep_active, func(): main._stop_sleep(false), func(): main._start_sleep()),
		_run_layer("sit", "Stillness", "sit", func(): return "Stillness timer", func(): return main.sit_active, func(): main._stop_sit(false), func(): main._start_sit()),
		_run_layer("sess", "Session", "journey", func(): return "Guided session", func(): return main.sess_active, func(): main._stop_session(false), func(): main._start_session()),
		_run_layer("journey", "Journey", "journey", func(): return "Chakra journey", func(): return main.journey_active, func(): main._stop_journey(), func(): main._start_journey()),
	]

# pick-one rows, the same two as the web edition's NP_SEGS: the plate, and the beat between the ears
func _build_segs() -> void:
	var ui = main.ui
	_segs = [
		{"cat": "Cymatic plate", "icon": func(): return "plateRound" if main.plate_mode() != 1 else "plateSquare",
			"opts": [[2, "Round"], [1, "Square"], [0, "Off"]],
			"cur": func(): return main.plate_mode(),
			"name": func(v: int): return ["No plate", "Square plate", "Round plate"][v],
			"set": func(v: int): main.set_plate_mode(v)},
		{"cat": "Binaural beat", "icon": func(): return "focus",
			"opts": [[0, "Off"], [4, "Delta"], [1, "Theta"], [3, "Alpha"]],
			"cur": func(): return ui.bin_opt.get_selected_id(),
			"name": func(v: int):
				var n: Dictionary = {0: "Off", 4: "Delta  ·  2 Hz", 1: "Theta  ·  4 Hz", 2: "Schumann  ·  7.83 Hz", 3: "Alpha  ·  10 Hz"}
				return String(n.get(v, "Off")),
			"set": func(v: int):
				ui.pick(ui.bin_opt, v)
				main.on_binaural(v)},
	]

func _seg_row(G: Dictionary) -> Control:
	var cur: int = G.cur.call()
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	h.custom_minimum_size = Vector2(0, 50)
	h.add_child(_icon(String(G.icon.call()), 22.0, T.GOLD_BRIGHT))
	var v := VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 0)
	v.add_child(_small(String(G.cat).to_upper(), T.GOLD, 10))
	v.add_child(_small(String(G.name.call(cur)), T.IVORY, 14))
	h.add_child(v)
	var g := HBoxContainer.new()
	g.add_theme_constant_override("separation", 0)
	g.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	for o in G.opts:
		var b := Button.new()
		b.text = String(o[1])
		b.toggle_mode = true
		b.theme_type_variation = "Segment"
		b.set_pressed_no_signal(cur == int(o[0]))
		var val: int = int(o[0])
		b.pressed.connect(func():
			G.set.call(val)
			_key = ""
			_t = 0.08)
		g.add_child(b)
	h.add_child(g)
	return h

# ------------------------------------------------------------------ drawing
func _render() -> void:
	var shown: Array = []
	var key: String = str(main.current_chakra_idx) + str(main.free_mode_active)
	for L in _layers:
		var on: bool = L.active.call()
		if on or mem.has(L.key):
			shown.append(L)
			key += "|" + L.key + ("1" if on else "0") + String(L.name.call())
	var names: Array = main.presets.keys()
	names.sort()
	for G in _segs:
		key += "|seg" + str(G.cur.call())
	key += "|" + ",".join(names) + _del_armed
	if key == _key:
		return
	_key = key
	for c in _rows.get_children():
		c.queue_free()
	var hz: float = main.synth.target_freq
	var tone: String = ("%d Hz" % int(round(hz))) if main.free_mode_active else ("%s  ·  %.1f Hz" % [main.SCALES[main.current_scale_name][main.current_chakra_idx].name, hz])
	_rows.add_child(_row("tone", "Tone", tone, null))
	for L in shown:
		_rows.add_child(_row(String(L.icon.call()), String(L.cat), String(L.name.call()), L))
	for G in _segs:
		_rows.add_child(_seg_row(G))
	if shown.is_empty():
		_rows.add_child(_small("Only the tone is sounding. Choose music, a soundscape or an ambience, and it will appear here.", T.MUTED, 12))
	for c in _mixes.get_children():
		c.queue_free()
	if names.is_empty():
		_mixes.add_child(_small("Nothing saved yet. Save what is playing now, and it will wait here for you.", T.MUTED, 12))
	for nm in names:
		_mixes.add_child(_mix_row(String(nm)))
	var ph: Array = [String(main.SCALES[main.current_scale_name][main.current_chakra_idx].name)]
	if main.music.style != 0:
		ph.append(main.music.STYLES[main.music.style])
	if main.music.scape != 0:
		ph.append(main.SCAPE_NAMES[main.music.scape])
	_name.placeholder_text = "  ·  ".join(ph)

func _small(text: String, col: Color, px: int) -> Label:
	var l := Label.new()
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_font_size_override("font_size", px)
	l.add_theme_color_override("font_color", col)
	return l

func _icon(key: String, px: float, col: Color) -> Control:
	var c := Control.new()
	c.custom_minimum_size = Vector2(px + 8.0, px + 8.0)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func(): SvgIcons.draw(c, key, col, px))
	return c

func _row(icon: String, cat: String, nm: String, L) -> Control:
	var on: bool = L == null or L.active.call()
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	h.custom_minimum_size = Vector2(0, 50)
	var ic := _icon(icon, 22.0, T.GOLD_BRIGHT)
	ic.modulate.a = 1.0 if on else 0.42
	h.add_child(ic)
	var v := VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 0)
	var c := _small(cat.to_upper(), T.GOLD, 10)
	v.add_child(c)
	var n := _small(nm, T.IVORY, 14)
	n.modulate.a = 1.0 if on else 0.45
	v.add_child(n)
	h.add_child(v)
	if L != null:
		h.add_child(_switch(on, func():
			if L.active.call():
				L.off.call()
			else:
				L.on.call()
			_key = ""
			_t = 0.08))
	return h

func _switch(on: bool, cb: Callable) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(48, 30)
	b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	b.focus_mode = Control.FOCUS_ALL
	b.tooltip_text = "Switch off" if on else "Switch on"
	for st in ["normal", "hover", "pressed", "disabled"]:
		b.add_theme_stylebox_override(st, StyleBoxEmpty.new())
	var ring := StyleBoxFlat.new()
	ring.draw_center = false
	ring.border_color = Color(T.GOLD, 0.7)
	ring.set_border_width_all(1)
	ring.set_corner_radius_all(14)
	b.add_theme_stylebox_override("focus", ring)
	b.pressed.connect(cb)
	b.draw.connect(func():
		var r := Rect2(Vector2(2, (b.size.y - 24.0) * 0.5), Vector2(44, 24))
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(T.GOLD, 0.28) if on else Color(1, 1, 1, 0.05)
		sb.border_color = T.GOLD if on else Color(T.GOLD, 0.25)
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(12)
		sb.anti_aliasing = true
		b.draw_style_box(sb, r)
		b.draw_circle(r.position + Vector2(32.0 if on else 12.0, 12.0), 9.0, T.GOLD_BRIGHT if on else T.MUTED))
	return b

func _mix_row(nm: String) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	var play := Button.new()
	play.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	play.custom_minimum_size = Vector2(0, 42)
	play.tooltip_text = "Play this mix"
	play.text = "        " + nm
	play.alignment = HORIZONTAL_ALIGNMENT_LEFT
	play.clip_text = true
	play.pressed.connect(func():
		for k in mem.keys():
			mem.erase(k)
		main.np_off.clear()
		main.apply_state(main.presets[nm])
		main.ui.toast("Playing  ·  %s" % nm)
		_key = ""
		_t = 0.1)
	var o: Dictionary = main.presets[nm]
	var bits: Array = ["mixes"]
	if int(o.get("style", 0)) > 0:
		bits.append("style%d" % int(o.style))
	if int(o.get("scape", 0)) > 0:
		bits.append("scape%d" % int(o.scape))
	play.draw.connect(func():
		SvgIcons.draw_at(play, "mixes", T.GOLD_BRIGHT, Vector2(18, play.size.y * 0.5), 20.0)
		var x: float = play.size.x - 14.0
		for i in range(bits.size() - 1, 0, -1):
			SvgIcons.draw_at(play, bits[i], Color(T.GOLD, 0.8), Vector2(x - 8.0, play.size.y * 0.5), 16.0)
			x -= 20.0)
	h.add_child(play)
	var del := Button.new()
	del.custom_minimum_size = Vector2(42, 42)
	del.text = "Sure?" if _del_armed == nm else "×"
	del.tooltip_text = "Delete this mix"
	del.pressed.connect(func():
		if _del_armed != nm:
			_del_armed = nm
			_key = ""
			_t = 0.0
			get_tree().create_timer(3.0).timeout.connect(func():
				if _del_armed == nm:
					_del_armed = ""
					_key = "")
			return
		_del_armed = ""
		main.presets.erase(nm)
		PresetStore.save_all(main.presets)
		main._refresh_preset_list()
		main.ui.toast("Deleted  ·  %s" % nm)
		_key = ""
		_t = 0.0)
	h.add_child(del)
	return h

func _save() -> void:
	var nm: String = _name.text.strip_edges()
	if nm == "":
		nm = _name.placeholder_text.strip_edges()
	if nm == "":
		nm = "My mix"
	main.presets[nm] = main.get_state()
	var ok: bool = PresetStore.save_all(main.presets)
	main._refresh_preset_list(nm)
	_name.text = ""
	main.ui.toast(("Saved  ·  %s  ·  play it again from Now playing" % nm) if ok else "Could not write the presets file")
	_key = ""
	_t = 0.0
