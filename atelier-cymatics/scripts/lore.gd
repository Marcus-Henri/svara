extends Control
# Reading room: the history and meaning of each chakra, colour, note and frequency.
# Content lives in data/lore.json (shared with the web edition).

const T = preload("res://scripts/atelier_theme.gd")
const Lotus = preload("res://scripts/lotus.gd")

var data: Dictionary = {}
var colors: Array = []
var body: RichTextLabel
var page: VBoxContainer
var head_row: HBoxContainer
var chart: VBoxContainer
var scroll: ScrollContainer
var nav_buttons: Array = []
var _on_pick: Callable = Callable()

func build(p_theme: Theme, p_colors: Array, start_idx: int, on_pick: Callable = Callable()) -> void:
	theme = p_theme
	colors = p_colors
	_on_pick = on_pick
	var f = FileAccess.open("res://data/lore.json", FileAccess.READ)
	if f != null:
		var parsed = JSON.parse_string(f.get_as_text())
		if parsed is Dictionary:
			data = parsed
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP

	var dim = ColorRect.new()
	dim.color = Color(0.01, 0.012, 0.018, 0.88)
	add_child(dim)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	var card = PanelContainer.new()
	card.add_theme_stylebox_override("panel", T.box(Color(0.045, 0.05, 0.066, 0.98), Color(T.GOLD, 0.40), 22, 1, 26, 20))
	add_child(card)
	card.anchor_left = 0.10
	card.anchor_right = 0.90
	card.anchor_top = 0.07
	card.anchor_bottom = 0.93
	card.offset_left = 0
	card.offset_right = 0
	card.offset_top = 0
	card.offset_bottom = 0

	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 10)
	card.add_child(col)

	var head = HBoxContainer.new()
	col.add_child(head)
	var title = Label.new()
	title.text = "Lore"
	title.add_theme_font_override("font", T.serif_font(5))
	title.add_theme_font_size_override("font_size", 28)
	title.add_theme_color_override("font_color", T.GOLD)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(title)
	var close = Button.new()
	close.text = "Close"
	close.theme_type_variation = "Gold"
	close.pressed.connect(queue_free)
	head.add_child(close)

	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 22)
	row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col.add_child(row)

	var nav = VBoxContainer.new()
	nav.add_theme_constant_override("separation", 4)
	nav.custom_minimum_size.x = 190
	row.add_child(nav)
	var chakras: Array = data.get("chakras", [])
	var ov = Button.new()
	ov.text = "Overview chart"
	ov.alignment = HORIZONTAL_ALIGNMENT_LEFT
	ov.toggle_mode = true
	ov.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	ov.pressed.connect(show_overview)
	nav.add_child(ov)
	nav_buttons.append(ov)
	for i in range(chakras.size()):
		var b = Button.new()
		b.text = "%s  ·  %s" % [chakras[i].note, chakras[i].name]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.toggle_mode = true
		b.add_theme_color_override("font_color", colors[i].lerp(Color.WHITE, 0.35))
		b.pressed.connect(show_chakra.bind(i))
		nav.add_child(b)
		nav_buttons.append(b)
	nav.add_child(HSeparator.new())
	var topics = ["svara", "frequencies", "colour", "cymatics", "breath", "legal"]
	var topic_names = ["About the name", "Frequencies", "Colour", "Patterns", "Breath", "Legal and rights"]
	for i in range(topics.size()):
		var b = Button.new()
		b.text = topic_names[i]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.toggle_mode = true
		b.pressed.connect(show_topic.bind(topics[i], 8 + i))
		nav.add_child(b)
		nav_buttons.append(b)
	var intro = Button.new()
	intro.text = "Introduction"
	intro.alignment = HORIZONTAL_ALIGNMENT_LEFT
	intro.toggle_mode = true
	intro.pressed.connect(show_intro)
	nav.add_child(intro)
	nav_buttons.append(intro)

	scroll = ScrollContainer.new()
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	row.add_child(scroll)
	page = VBoxContainer.new()
	page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	page.add_theme_constant_override("separation", 10)
	scroll.add_child(page)
	head_row = HBoxContainer.new()
	head_row.add_theme_constant_override("separation", 18)
	page.add_child(head_row)
	chart = VBoxContainer.new()
	chart.add_theme_constant_override("separation", 4)
	chart.visible = false
	page.add_child(chart)
	body = RichTextLabel.new()
	body.bbcode_enabled = true
	body.fit_content = true
	body.scroll_active = false
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_font_size_override("normal_font_size", 18)
	body.add_theme_font_size_override("italics_font_size", 18)
	body.add_theme_font_size_override("bold_font_size", 18)
	body.add_theme_font_size_override("bold_italics_font_size", 18)
	body.add_theme_color_override("default_color", Color(0.86, 0.84, 0.78))
	body.add_theme_constant_override("line_separation", 6)
	page.add_child(body)

	var foot = Label.new()
	foot.text = data.get("disclaimer", "")
	foot.add_theme_font_size_override("font_size", 13)
	foot.add_theme_color_override("font_color", T.MUTED)
	col.add_child(foot)

	show_chakra(clampi(start_idx, 0, 6))

func _select_nav(i: int) -> void:
	for k in range(nav_buttons.size()):
		nav_buttons[k].set_pressed_no_signal(k == i)
	scroll.scroll_vertical = 0

func _hex(c: Color) -> String:
	return "#" + c.lerp(Color.WHITE, 0.25).to_html(false)

func show_chakra(i: int) -> void:
	var chakras: Array = data.get("chakras", [])
	if i >= chakras.size():
		return
	_select_nav(i + 1)
	chart.visible = false
	body.visible = true
	if _on_pick.is_valid():
		_on_pick.call(i)
	var c: Dictionary = chakras[i]
	var hx: String = _hex(colors[i])
	_set_head(i, c)
	var t = "[font_size=34][color=%s]%s[/color][/font_size]\n" % [hx, c.sanskrit]
	t += "[i]%s  ·  %s chakra[/i]\n\n" % [c.meaning, c.name]
	t += "[color=#c9a24a]COLOUR[/color]  %s     [color=#c9a24a]NOTE[/color]  %s  (%s)     [color=#c9a24a]ELEMENT[/color]  %s\n" % [c.colour, c.note, c.ratio, c.element]
	t += "[color=#c9a24a]PLACE[/color]  %s     [color=#c9a24a]LOTUS[/color]  %s     [color=#c9a24a]SEED SOUND[/color]  %s  %s     [color=#c9a24a]MODERN ELEMENT[/color]  %s\n\n" % [c.location, c.petals, c.bija, c.get("bija_deva", ""), c.get("element_modern", "")]
	t += "[color=#c9a24a]TRADITION[/color]\n%s\n\n" % c.tradition
	t += "[color=#c9a24a]COLOUR[/color]\n%s\n\n" % c.colour_note
	t += "[color=#c9a24a]SOUND[/color]\n%s\n\n" % c.sound_note
	t += "[color=#c9a24a]THEMES[/color]\n%s\n\n" % c.themes
	t += "[color=#c9a24a]CONTEMPLATION[/color]\n"
	for line in c.contemplation:
		t += "[i]%s[/i]\n" % line
	body.text = t

func show_topic(key: String, nav_i: int) -> void:
	_select_nav(nav_i)
	_clear_head()
	chart.visible = false
	body.visible = true
	var d: Dictionary = data.get(key, {})
	body.text = "[font_size=30][color=#e8c872]%s[/color][/font_size]\n\n%s" % [d.get("title", ""), _format_topic(str(d.get("body", "")))]

# paragraphs that open with a short heading line get a gold heading
func _format_topic(txt: String) -> String:
	var out: Array = []
	for para in txt.split("\n\n"):
		var lines: PackedStringArray = para.split("\n")
		if lines.size() == 2 and lines[0].length() < 40:
			out.append("[font_size=20][color=#d6b25e]%s[/color][/font_size]\n%s" % [lines[0].to_upper(), lines[1]])
		else:
			out.append(para)
	return "\n\n".join(out)

func show_intro() -> void:
	_select_nav(nav_buttons.size() - 1)
	_clear_head()
	chart.visible = false
	body.visible = true
	body.text = "[font_size=30][color=#e8c872]The seven wheels[/color][/font_size]\n\n%s" % data.get("intro", "")

func _clear_head() -> void:
	for ch in head_row.get_children():
		ch.queue_free()

func _set_head(i: int, c: Dictionary) -> void:
	_clear_head()
	var ic = Lotus.new()
	ic.setup(i, colors[i].lerp(Color.WHITE, 0.15), 112.0, c.get("bija_deva", ""))
	head_row.add_child(ic)
	var v = VBoxContainer.new()
	v.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	head_row.add_child(v)
	var l = Label.new()
	l.text = c.get("sanskrit_deva", "")
	l.add_theme_font_size_override("font_size", 30)
	l.add_theme_color_override("font_color", colors[i].lerp(Color.WHITE, 0.25))
	v.add_child(l)
	var m = Label.new()
	m.text = "%s  ·  %s" % [c.sanskrit, c.petals]
	m.add_theme_font_size_override("font_size", 14)
	m.add_theme_color_override("font_color", T.MUTED)
	v.add_child(m)

# The whole chart at a glance: symbol, name, Sanskrit, location, colour, seed sound, element, note.
func show_overview() -> void:
	_select_nav(0)
	_clear_head()
	body.visible = false
	chart.visible = true
	for ch in chart.get_children():
		ch.queue_free()
	var t = Label.new()
	t.text = "The seven chakras"
	t.add_theme_font_override("font", T.serif_font(5))
	t.add_theme_font_size_override("font_size", 28)
	t.add_theme_color_override("font_color", Color("e8c872"))
	chart.add_child(t)
	var widths = [64, 118, 118, 104, 78, 112, 104, 40]
	var heads = ["", "NAME", "SANSKRIT", "LOCATION", "COLOUR", "SEED SOUND", "ELEMENT", "NOTE"]
	var hr = HBoxContainer.new()
	hr.add_theme_constant_override("separation", 8)
	chart.add_child(hr)
	for k in range(heads.size()):
		var h = Label.new()
		h.text = heads[k]
		h.custom_minimum_size.x = widths[k]
		h.add_theme_font_size_override("font_size", 12)
		h.add_theme_color_override("font_color", Color("c9a24a"))
		hr.add_child(h)
	chart.add_child(HSeparator.new())
	var chakras: Array = data.get("chakras", [])
	for i in range(chakras.size()):
		var c: Dictionary = chakras[i]
		var row = Button.new()
		row.flat = true
		row.focus_mode = Control.FOCUS_ALL
		row.custom_minimum_size.y = 62
		row.pressed.connect(show_chakra.bind(i))
		chart.add_child(row)
		var hb = HBoxContainer.new()
		hb.add_theme_constant_override("separation", 8)
		hb.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(hb)
		var ic = Lotus.new()
		ic.setup(i, colors[i].lerp(Color.WHITE, 0.15), 58.0)
		ic.custom_minimum_size = Vector2(64, 58)
		hb.add_child(ic)
		var cells = ["%d. %s" % [i + 1, c.name], "%s
%s" % [c.sanskrit, c.get("sanskrit_deva", "")], c.get("place_short", ""), c.get("colour_short", ""), "%s
%s" % [c.bija, c.get("bija_deva", "")], c.get("element_modern", ""), c.note]
		for k in range(cells.size()):
			var l = Label.new()
			l.text = cells[k]
			l.custom_minimum_size.x = widths[k + 1]
			l.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			l.add_theme_font_size_override("font_size", 14)
			l.mouse_filter = Control.MOUSE_FILTER_IGNORE
			if k == 0:
				l.add_theme_color_override("font_color", colors[i].lerp(Color.WHITE, 0.25))
			hb.add_child(l)
	var note = Label.new()
	note.text = data.get("chart_note", "")
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	note.add_theme_font_size_override("font_size", 14)
	note.add_theme_color_override("font_color", T.MUTED)
	chart.add_child(note)
