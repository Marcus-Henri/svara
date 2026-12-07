extends Control
# In-app gallery of everything saved to the captures folder.

const T = preload("res://scripts/atelier_theme.gd")
const THUMB: Vector2 = Vector2(228, 128)

var dir_path: String = ""
var grid: GridContainer
var viewer: TextureRect
var viewer_box: Control
var player: AudioStreamPlayer
var _queue: Array = []   # [TextureRect, path]
var _title: Label

func build(p_dir: String, p_theme: Theme) -> void:
	dir_path = p_dir
	theme = p_theme
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP

	var dim = ColorRect.new()
	dim.color = Color(0.01, 0.012, 0.018, 0.86)
	add_child(dim)
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	var card = PanelContainer.new()
	card.add_theme_stylebox_override("panel", T.box(Color(0.045, 0.05, 0.066, 0.98), Color(T.GOLD, 0.40), 22, 1, 24, 20))
	add_child(card)
	card.anchor_left = 0.06
	card.anchor_right = 0.94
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
	_title = Label.new()
	_title.text = "Gallery"
	_title.add_theme_font_override("font", T.serif_font(5))
	_title.add_theme_font_size_override("font_size", 28)
	_title.add_theme_color_override("font_color", T.GOLD)
	_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(_title)
	var folder = Button.new()
	folder.text = "Show Folder"
	folder.pressed.connect(func(): OS.shell_open(dir_path))
	head.add_child(folder)
	var close = Button.new()
	close.text = "Close"
	close.theme_type_variation = "Gold"
	close.pressed.connect(close_gallery)
	head.add_child(close)

	var sc = ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col.add_child(sc)
	grid = GridContainer.new()
	grid.columns = 4
	grid.add_theme_constant_override("h_separation", 14)
	grid.add_theme_constant_override("v_separation", 14)
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sc.add_child(grid)

	player = AudioStreamPlayer.new()
	add_child(player)

	viewer_box = ColorRect.new()
	(viewer_box as ColorRect).color = Color(0.0, 0.0, 0.0, 0.94)
	viewer_box.visible = false
	viewer_box.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed:
			viewer_box.visible = false
	)
	add_child(viewer_box)
	viewer_box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	viewer = TextureRect.new()
	viewer.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	viewer.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	viewer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	viewer_box.add_child(viewer)
	viewer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	_populate()
	modulate.a = 0.0
	create_tween().tween_property(self, "modulate:a", 1.0, 0.25)

func close_gallery() -> void:
	var tw = create_tween()
	tw.tween_property(self, "modulate:a", 0.0, 0.2)
	tw.tween_callback(queue_free)

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		if viewer_box.visible:
			viewer_box.visible = false
		else:
			close_gallery()
		get_viewport().set_input_as_handled()

func _populate() -> void:
	var files: Array = []
	var d = DirAccess.open(dir_path)
	if d != null:
		for f in d.get_files():
			var ext: String = f.get_extension().to_lower()
			if ext in ["png", "gif", "wav"]:
				files.append(f)
	files.sort()
	files.reverse()
	_title.text = "Gallery  ·  %d items" % files.size()
	if files.is_empty():
		var l = Label.new()
		l.text = "Nothing here yet. Press P for a 4K still, R to record sound, or use the Studio tab for GIFs."
		l.add_theme_color_override("font_color", T.MUTED)
		grid.add_child(l)
		return
	for f in files:
		_add_item(f)

func _add_item(f: String) -> void:
	var path: String = dir_path.path_join(f)
	var ext: String = f.get_extension().to_lower()
	var box = VBoxContainer.new()
	box.add_theme_constant_override("separation", 4)
	var thumb = TextureRect.new()
	thumb.custom_minimum_size = THUMB
	thumb.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	thumb.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	thumb.mouse_filter = Control.MOUSE_FILTER_STOP
	thumb.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var holder = PanelContainer.new()
	holder.add_theme_stylebox_override("panel", T.box(Color(0.02, 0.022, 0.03), Color(T.GOLD, 0.22), 10, 1, 0, 0))
	holder.clip_contents = true
	holder.add_child(thumb)
	box.add_child(holder)
	var cap = Label.new()
	cap.text = ("%s  ·  %s" % [ext.to_upper(), f.get_basename().replace("atelier_", "")])
	cap.add_theme_font_size_override("font_size", 10)
	cap.add_theme_color_override("font_color", T.MUTED)
	cap.clip_text = true
	cap.custom_minimum_size.x = THUMB.x
	box.add_child(cap)
	grid.add_child(box)
	match ext:
		"png":
			_queue.append([thumb, path])
			thumb.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					_show_big(path)
			)
		"gif":
			thumb.texture = _badge("GIF", Color(0.45, 0.30, 0.70))
			thumb.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					OS.shell_open(path)
			)
		"wav":
			thumb.texture = _badge("♪  WAV", Color(0.16, 0.42, 0.48))
			thumb.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					_play_wav(path)
			)

func _badge(text: String, col: Color) -> Texture2D:
	var img = Image.create(int(THUMB.x), int(THUMB.y), false, Image.FORMAT_RGBA8)
	for y in range(img.get_height()):
		var k: float = float(y) / float(img.get_height())
		var c: Color = col.darkened(0.78).lerp(col.darkened(0.45), k)
		for x in range(img.get_width()):
			img.set_pixel(x, y, c)
	return ImageTexture.create_from_image(img)

func _process(_delta: float) -> void:
	if _queue.is_empty():
		return
	var it = _queue.pop_front()
	var tr: TextureRect = it[0]
	if not is_instance_valid(tr):
		return
	var img = Image.load_from_file(it[1])
	if img != null:
		img.resize(int(THUMB.x * 2), int(THUMB.y * 2), Image.INTERPOLATE_BILINEAR)
		tr.texture = ImageTexture.create_from_image(img)

func _show_big(path: String) -> void:
	var img = Image.load_from_file(path)
	if img == null:
		return
	viewer.texture = ImageTexture.create_from_image(img)
	viewer_box.visible = true

func _play_wav(path: String) -> void:
	if player.playing:
		player.stop()
	var s = AudioStreamWAV.load_from_file(path)
	if s != null:
		player.stream = s
		player.play()
