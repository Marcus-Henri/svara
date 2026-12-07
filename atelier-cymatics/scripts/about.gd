extends Control
# A welcome pop-up: the word Svara, what cymatics is, and how to begin.
# Text lives in data/lore.json ("about"), shared with the web edition.

const T = preload("res://scripts/atelier_theme.gd")

signal read_lore
signal read_legal

func build(p_theme: Theme) -> void:
	theme = p_theme
	var data: Dictionary = {}
	var f = FileAccess.open("res://data/lore.json", FileAccess.READ)
	if f != null:
		var parsed = JSON.parse_string(f.get_as_text())
		if parsed is Dictionary:
			data = parsed
	var a: Dictionary = data.get("about", {})
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP

	var dim = ColorRect.new()
	dim.color = Color(0.01, 0.012, 0.018, 0.88)
	add_child(dim)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	var card = PanelContainer.new()
	card.add_theme_stylebox_override("panel", T.box(Color(0.045, 0.05, 0.066, 0.98), Color(T.GOLD, 0.40), 22, 1, 30, 22))
	add_child(card)
	card.custom_minimum_size = Vector2(700, 0)
	card.grow_horizontal = Control.GROW_DIRECTION_BOTH
	card.grow_vertical = Control.GROW_DIRECTION_BOTH

	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 12)
	card.add_child(col)

	var head = HBoxContainer.new()
	col.add_child(head)
	var title = Label.new()
	title.text = str(a.get("title", "Welcome to Svara"))
	title.add_theme_font_override("font", T.serif_font(4))
	title.add_theme_font_size_override("font_size", 30)
	title.add_theme_color_override("font_color", T.GOLD)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(title)
	var begin = Button.new()
	begin.text = "Begin"
	begin.theme_type_variation = "Gold"
	begin.pressed.connect(queue_free)
	head.add_child(begin)

	var chakras: Array = data.get("chakras", [])
	var scroll = ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.custom_minimum_size = Vector2(0, clampf(get_viewport_rect().size.y * 0.62, 300.0, 580.0))
	col.add_child(scroll)
	var inner = VBoxContainer.new()
	inner.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	inner.add_theme_constant_override("separation", 6)
	scroll.add_child(inner)
	var rt = RichTextLabel.new()
	rt.bbcode_enabled = true
	rt.fit_content = true
	rt.scroll_active = false
	rt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rt.add_theme_font_size_override("normal_font_size", 18)
	rt.add_theme_color_override("default_color", Color(0.93, 0.91, 0.85))
	inner.add_child(rt)
	var t: String = "[font_size=62][color=#f6d98b]%s[/color][/font_size]   [font_size=28]%s[/font_size]   [i][color=#b9a56c]%s[/color][/i]\n[color=#e8c872]%s[/color]\n" % [a.get("deva", ""), a.get("roman", ""), a.get("say", ""), a.get("gloss", "")]
	for s in a.get("sections", []):
		t += "\n[font_size=24][color=#f6d98b]%s[/color][/font_size]\n%s\n" % [s.get("h", ""), s.get("p", "")]
	t += "\n[font_size=24][color=#f6d98b]How to begin[/color][/font_size]\n"
	var n: int = 1
	for st in a.get("steps", []):
		t += "%d.  %s\n" % [n, st]
		n += 1
	rt.text = t
	# the seven seed sounds, each with its lotus
	var seed_head = RichTextLabel.new()
	seed_head.bbcode_enabled = true
	seed_head.fit_content = true
	seed_head.scroll_active = false
	seed_head.add_theme_font_size_override("normal_font_size", 18)
	seed_head.add_theme_color_override("default_color", Color(0.93, 0.91, 0.85))
	seed_head.text = "[font_size=24][color=#f6d98b]The seven seed sounds[/color][/font_size]\nEach chakra has a bija, a one-syllable seed sound, chanted or imagined at its centre. They are the sounds written inside the symbols."
	inner.add_child(seed_head)
	var seeds = HBoxContainer.new()
	seeds.add_theme_constant_override("separation", 6)
	seeds.alignment = BoxContainer.ALIGNMENT_CENTER
	inner.add_child(seeds)
	var cols: Array = load("res://scripts/atelier_ui.gd").CHAKRA_COLORS
	for i in range(mini(chakras.size(), 7)):
		var cc: Dictionary = chakras[i]
		var cell = VBoxContainer.new()
		cell.add_theme_constant_override("separation", 2)
		cell.custom_minimum_size.x = 84
		var lo = load("res://scripts/lotus.gd").new()
		lo.setup(i, Color(cols[i]).lightened(0.2), 62.0, str(cc.get("bija_deva", "")))
		lo.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		cell.add_child(lo)
		var bl = Label.new()
		bl.text = str(cc.get("bija", "")).split(",")[0]
		bl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		bl.add_theme_font_size_override("font_size", 17)
		bl.add_theme_color_override("font_color", Color(0.96, 0.94, 0.89))
		cell.add_child(bl)
		var nl = Label.new()
		nl.text = str(cc.get("name", ""))
		nl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		nl.add_theme_font_size_override("font_size", 13)
		nl.add_theme_color_override("font_color", T.MUTED)
		cell.add_child(nl)
		seeds.add_child(cell)

	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	col.add_child(row)
	var lore_b = Button.new()
	lore_b.text = "Read the lore"
	lore_b.pressed.connect(func(): read_lore.emit(); queue_free())
	row.add_child(lore_b)
	var legal_b = Button.new()
	legal_b.text = "Legal and rights"
	legal_b.pressed.connect(func(): read_legal.emit(); queue_free())
	row.add_child(legal_b)
	var x_b = Button.new()
	x_b.text = "X  ·  soon"
	x_b.tooltip_text = "Svara on X: coming soon"
	x_b.pressed.connect(func(): OS.shell_open(load("res://scripts/main.gd").X_URL))
	row.add_child(x_b)
	var tg_b = Button.new()
	tg_b.text = "Telegram  ·  soon"
	tg_b.tooltip_text = "Svara on Telegram: coming soon"
	tg_b.pressed.connect(func(): OS.shell_open(load("res://scripts/main.gd").TELEGRAM_URL))
	row.add_child(tg_b)
	var yt_b = Button.new()
	yt_b.text = "YouTube  ·  soon"
	yt_b.tooltip_text = "Svara on YouTube: coming soon"
	yt_b.pressed.connect(func(): OS.shell_open(load("res://scripts/main.gd").YOUTUBE_URL))
	row.add_child(yt_b)
	var foot = Label.new()
	foot.text = "%s  © Svara. All rights reserved." % a.get("note", "")
	foot.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	foot.custom_minimum_size.x = 640
	foot.add_theme_font_size_override("font_size", 13)
	foot.add_theme_color_override("font_color", T.MUTED)
	col.add_child(foot)
	begin.grab_focus()
	if OS.get_cmdline_user_args().has("--about-scroll"):
		(func(): scroll.scroll_vertical = 9999).call_deferred()
	card.set_anchors_and_offsets_preset.call_deferred(Control.PRESET_CENTER, Control.PRESET_MODE_MINSIZE)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and (event.keycode == KEY_ESCAPE or event.keycode == KEY_ENTER):
		get_viewport().set_input_as_handled()
		queue_free()
