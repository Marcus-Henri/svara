extends CanvasLayer
# Atelier Cymatics interface: frosted-glass panel, jewel chakra orbs, tabbed pages,
# floating dock, toasts, journey line and breath guide. All wiring goes to `main`.

const T = preload("res://scripts/atelier_theme.gd")
const Orb = preload("res://scripts/chakra_orb.gd")
const Lotus = preload("res://scripts/lotus.gd")
const QuoteLine = preload("res://scripts/quote_line.gd")
const SvgIcons = preload("res://scripts/svg_icons.gd")

const CHAKRA_COLORS = [
	Color(0.74, 0.24, 0.22), Color(0.84, 0.48, 0.20), Color(0.92, 0.76, 0.28),
	Color(0.30, 0.66, 0.46), Color(0.30, 0.56, 0.86), Color(0.40, 0.36, 0.80),
	Color(0.72, 0.54, 0.90)
]
const PANEL_W: float = 392.0
const TAB_NAMES = ["Sound", "Look", "Calm", "Studio"]

var main: Node
var root_theme: Theme

var panel: Control
var glass_mat: ShaderMaterial
var dock: PanelContainer
var zen_hint: Label
var toast_panel: PanelContainer
var toast_label: Label
var breath_label: Label
var journey_bar: ProgressBar
var veil: ColorRect

var hz_label: Label
var name_label: Label
var sans_label: Label
var theme_label: Label
var orbs: Array = []
var tab_buttons: Array = []
var pages: Array = []
var page_holder: Control
var active_page: int = 0

var scale_opt: OptionButton
var freq_slider: HSlider
var amp_slider: HSlider
var medium_seg: HBoxContainer
var mat_opt: OptionButton
var mat_title: Label
var plate_mode_seg: HBoxContainer   # Off, Square, Round
var tool_seg: HBoxContainer
var blueprint_btn: Button
var voice_opt: OptionButton
var room_opt: OptionButton
var roomkind_opt: OptionButton
var space_opt: OptionButton
var bin_opt: OptionButton
var mute_btn: Button
var dual_opt: OptionButton
var dual_slider: HSlider
var dual_mix_slider: HSlider
var journey_opt: OptionButton
var journey_btn: Button
var sit_opt: OptionButton
var sit_bell_opt: OptionButton
var sit_btn: Button
var sleep_opt: OptionButton
var sleep_btn: Button
var sleep_status: Label
var sleep_veil: ColorRect
var daily_card: PanelContainer
var daily_name: Label
var daily_deva: Label
var daily_sub: Label
var daily_dots: Label
var daily_btn: Button
var sit_status: Label
var hg_dur_opt: OptionButton
var hg_style_opt: OptionButton
var hg_btn: Button
var hg_flip_btn: Button
var hg_status: Label
var focus_goal_opt: OptionButton
var focus_note: Label
var focus_dur_opt: OptionButton
var focus_vol_slider: HSlider
var focus_spk_btn: Button
var focus_btn: Button
var focus_status: Label
var loop_len_opt: OptionButton
var loop_btn: Button
var loop_status: Label
var loop_bar: ProgressBar
var sess_opt: OptionButton
var sess_btn: Button
var sess_status: Label
var caption_label: Label
var journey_status: Label
var breath_opt: OptionButton
var record_btn: Button
var dock_record_btn: Button
var record_time: Label
var audio_in_btn: Button
var audio_in_dev: OptionButton
var audio_in_sens: HSlider
var audio_in_meter: ProgressBar
var audio_in_label: Label

var pour_seg: HBoxContainer
var pour_slider: HSlider
var style_opt: OptionButton
var inst_opt: OptionButton
var mscale_opt: OptionButton
var key_opt: OptionButton
var tuning_seg: HBoxContainer
var ref_opt: OptionButton
var bpm_slider: HSlider
var dens_slider: HSlider
var swing_slider: HSlider
var mvol_slider: HSlider
var drone_slider: HSlider
var soft_slider: HSlider
var wander_btn: Button
var arc_opt: OptionButton
var wscape_btn: Button
var scape_opt: OptionButton
var scape_slider: HSlider
var pause_btn: Button
var motif: Control
var cycle_btn: Button
var cycle_opt: OptionButton
var drift_btn: Button
var drift_opt: OptionButton
var playplate_btn: Button
var sand_slider: HSlider
var rain_slider: HSlider
var wind_slider: HSlider
var scene_opt: OptionButton
var midi_btn: Button
var midi_label: Label
var preset_opt: OptionButton
var preset_name: LineEdit
var gif_btn: Button
var film_status: Label
var bg_btn: Button
var theme_opt: OptionButton
var fig_opt: OptionButton
var figamt_slider: HSlider
var stars_slider: HSlider
var gas_slider: HSlider
var quotes_opt: OptionButton
var quote_box: Control
var look_rail: PanelContainer
var fig_gallery: PanelContainer
var scene_rail: PanelContainer
var music_rail: PanelContainer
var scene_drift_btn: Button
var scenefig_btn: Button
var figmusic_btn: Button
var now_label: Label
var affirm_box: VBoxContainer
var affirm_hour: Label
var affirm_text: Label
var _affirm_tw: Tween
var bell_btn: Button
var bell_from_opt: OptionButton
var bell_to_opt: OptionButton
var bell_vol_slider: HSlider
var bell_aff_btn: Button
var _now_tw: Tween
var scene_drift_opt: OptionButton
var reson_slider: HSlider
var glass_slider: HSlider
var figsize_slider: HSlider
var orbit_btn: Button
var orbit_slider: HSlider
var kiosk_btn: Button
var proj_btn: Button
var motion_btn: Button
var text_opt: OptionButton
var contrast_btn: Button
var lang_opt: OptionButton
var music_status: Label

var _disp_hz: float = 528.0
var _target_hz: float = 528.0
var _toast_tween: Tween
var _zen_timer: float = 0.0
var _zen: bool = false
var _stash: VBoxContainer            # controls that still hold state but are chosen elsewhere now (the rails, the top bar)
var auto_theme_btn: Button
var skyevent_opt: OptionButton
var focus_fold: VBoxContainer
var theme_btn: Button
var top_bar: HBoxContainer
var np_btn: Button
var now_playing: PanelContainer
var _paused: bool = false

func build(p_main: Node) -> void:
	main = p_main
	root_theme = T.build()

	var holder = Control.new()
	holder.theme = root_theme
	holder.set_anchors_preset(Control.PRESET_FULL_RECT)
	holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(holder)

	_build_panel(holder)
	_build_hud(holder)
	_build_dock(holder)
	_build_now_playing(holder)
	sleep_veil = ColorRect.new()
	sleep_veil.color = Color(0, 0, 0, 0)
	sleep_veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	sleep_veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	holder.add_child(sleep_veil)

	# Gentle intro: fade up from black, panel glides in
	veil = ColorRect.new()
	veil.color = Color(0.012, 0.014, 0.02, 1.0)
	veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	holder.add_child(veil)
	var vt = create_tween()
	vt.tween_property(veil, "color:a", 0.0, 1.8).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	vt.tween_callback(veil.queue_free)

	get_viewport().size_changed.connect(_fit)
	_fit()
	panel.position.x = -PANEL_W - 40.0
	var pt = create_tween()
	pt.tween_property(panel, "position:x", 24.0, 1.1).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT).set_delay(0.35)
	set_process(true)

# ------------------------------------------------------------------ layout
func _fit() -> void:
	var vs: Vector2 = get_viewport().get_visible_rect().size
	panel.size = Vector2(PANEL_W, max(420.0, vs.y - 48.0))
	if motif != null:
		motif.position = Vector2(PANEL_W - 370.0, panel.size.y - 450.0)
	panel.position.y = 24.0
	glass_mat.set_shader_parameter("rect_size", panel.size)

func _build_panel(parent: Control) -> void:
	panel = Control.new()
	panel.position = Vector2(24, 24)
	panel.size = Vector2(PANEL_W, 800)
	panel.mouse_filter = Control.MOUSE_FILTER_STOP
	parent.add_child(panel)

	var glass = ColorRect.new()
	glass.set_anchors_preset(Control.PRESET_FULL_RECT)
	glass.mouse_filter = Control.MOUSE_FILTER_IGNORE
	glass_mat = ShaderMaterial.new()
	glass_mat.shader = load("res://shaders/ui_glass.gdshader")
	glass.material = glass_mat
	panel.add_child(glass)

	# A very large, very faint lotus as the panel's motif; it turns once in a very long while.
	panel.clip_contents = true
	motif = Lotus.new()
	motif.setup(2, T.GOLD, 640.0)
	motif.modulate.a = 0.075
	motif.size = Vector2(640, 640)
	motif.pivot_offset = Vector2(320, 320)
	motif.position = Vector2(PANEL_W - 370.0, 900.0 - 450.0)
	panel.add_child(motif)

	var margin = MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 22)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 16)
	panel.add_child(margin)

	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	margin.add_child(col)

	# Brand
	var brand = HBoxContainer.new()
	col.add_child(brand)
	var brand_col = VBoxContainer.new()
	brand_col.add_theme_constant_override("separation", -2)
	brand_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	brand.add_child(brand_col)
	var title = Label.new()
	title.text = "SVARA"
	title.add_theme_font_override("font", T.serif_font(5))
	title.add_theme_font_size_override("font_size", 30)
	title.add_theme_color_override("font_color", T.GOLD)
	brand_col.add_child(title)
	var sub = Label.new()
	sub.text = "SOUND YOU CAN SEE"
	sub.add_theme_font_override("font", T.tracked_body(2))
	sub.add_theme_font_size_override("font_size", 12)
	sub.add_theme_color_override("font_color", T.MUTED)
	brand_col.add_child(sub)
	var ver = Label.new()
	ver.text = main.APP_VERSION
	ver.add_theme_font_size_override("font_size", 13)
	ver.add_theme_color_override("font_color", T.GOLD_DIM)
	ver.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	brand.add_child(ver)

	col.add_child(_spacer(6))

	# Frequency readout
	var hz_row = HBoxContainer.new()
	hz_row.add_theme_constant_override("separation", 8)
	col.add_child(hz_row)
	hz_label = Label.new()
	hz_label.text = "528.0"
	hz_label.add_theme_font_override("font", T.serif_font())
	hz_label.add_theme_font_size_override("font_size", 58)
	hz_label.add_theme_color_override("font_color", T.IVORY)
	hz_row.add_child(hz_label)
	var hz_unit = Label.new()
	hz_unit.text = "Hz"
	hz_unit.add_theme_font_override("font", T.serif_italic())
	hz_unit.add_theme_font_size_override("font_size", 20)
	hz_unit.add_theme_color_override("font_color", T.GOLD_DIM)
	hz_unit.size_flags_vertical = Control.SIZE_SHRINK_END
	hz_unit.custom_minimum_size.y = 52
	hz_unit.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	hz_row.add_child(hz_unit)

	name_label = Label.new()
	name_label.add_theme_font_override("font", T.serif_italic())
	name_label.add_theme_font_size_override("font_size", 22)
	name_label.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	col.add_child(name_label)

	sans_label = Label.new()
	sans_label.add_theme_font_size_override("font_size", 14)
	sans_label.add_theme_color_override("font_color", T.GOLD)
	col.add_child(sans_label)

	theme_label = Label.new()
	theme_label.add_theme_font_size_override("font_size", 14)
	theme_label.add_theme_color_override("font_color", T.MUTED)
	col.add_child(theme_label)

	var lore_btn = Button.new()
	lore_btn.text = "Read the lore  [L]"
	lore_btn.flat = true
	lore_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
	lore_btn.focus_mode = Control.FOCUS_ALL
	lore_btn.add_theme_font_size_override("font_size", 13)
	lore_btn.add_theme_color_override("font_color", T.GOLD_DIM)
	lore_btn.add_theme_color_override("font_hover_color", T.GOLD_BRIGHT)
	lore_btn.add_theme_stylebox_override("normal", StyleBoxEmpty.new())
	lore_btn.add_theme_stylebox_override("hover", StyleBoxEmpty.new())
	lore_btn.add_theme_stylebox_override("pressed", StyleBoxEmpty.new())
	lore_btn.pressed.connect(main.open_lore)
	col.add_child(lore_btn)

	col.add_child(_spacer(2))

	# Chakra jewels
	var orb_row = HBoxContainer.new()
	orb_row.alignment = BoxContainer.ALIGNMENT_BEGIN
	orb_row.add_theme_constant_override("separation", 6)
	col.add_child(orb_row)
	for i in range(7):
		var orb = Orb.new()
		orb.orb_color = CHAKRA_COLORS[i]
		orb.kind = Lotus.KINDS[i]
		orb.tooltip_text = _chakra_tip(i)
		var ch: Array = main.lore_data.get("chakras", [])
		if i < ch.size():
			orb.info = ch[i]
		orb.pressed.connect(main.on_chakra.bind(i))
		orb_row.add_child(orb)
		orbs.append(orb)

	# Tabs
	var tabs = HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 6)
	col.add_child(tabs)
	var group = ButtonGroup.new()
	for i in range(TAB_NAMES.size()):
		var b = Button.new()
		b.text = TAB_NAMES[i]
		b.toggle_mode = true
		b.button_group = group
		b.theme_type_variation = "Tab"
		b.add_theme_font_size_override("font_size", 13)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(_show_page.bind(i))
		tabs.add_child(b)
		tab_buttons.append(b)
	tab_buttons[0].button_pressed = true
	var rule = HSeparator.new()
	col.add_child(rule)

	page_holder = Control.new()
	page_holder.size_flags_vertical = Control.SIZE_EXPAND_FILL
	page_holder.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	page_holder.clip_contents = true
	col.add_child(page_holder)
	_stash = VBoxContainer.new()
	_stash.visible = false
	col.add_child(_stash)

	_build_page_sound()
	_build_page_medium()
	_build_page_journey()
	_build_page_studio()
	_show_page(0, true)

func _build_hud(parent: Control) -> void:
	zen_hint = Label.new()
	zen_hint.text = "H  show controls   ·   M  medium   ·   G  pour sand   ·   J  journey   ·   F  projector   ·   P  capture   ·   R  record"
	zen_hint.add_theme_font_override("font", T.tracked_body(1))
	zen_hint.add_theme_font_size_override("font_size", 13)
	zen_hint.add_theme_color_override("font_color", Color(T.GOLD, 0.70))
	zen_hint.anchor_left = 0.5
	zen_hint.anchor_right = 0.5
	zen_hint.anchor_top = 1.0
	zen_hint.anchor_bottom = 1.0
	zen_hint.offset_left = -420.0
	zen_hint.offset_right = 420.0
	zen_hint.offset_top = -52.0
	zen_hint.offset_bottom = -24.0
	zen_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	zen_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	zen_hint.modulate.a = 0.0
	parent.add_child(zen_hint)

	journey_bar = ProgressBar.new()
	journey_bar.show_percentage = false
	journey_bar.min_value = 0.0
	journey_bar.max_value = 1.0
	journey_bar.step = 0.0001
	journey_bar.anchor_right = 1.0
	journey_bar.anchor_top = 1.0
	journey_bar.anchor_bottom = 1.0
	journey_bar.offset_top = -3.0
	journey_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	journey_bar.visible = false
	parent.add_child(journey_bar)

	breath_label = Label.new()
	breath_label.anchor_left = 0.5
	breath_label.anchor_right = 0.5
	breath_label.offset_left = -200.0
	breath_label.offset_right = 200.0
	breath_label.offset_top = 34.0
	breath_label.offset_bottom = 90.0
	breath_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	breath_label.add_theme_font_override("font", T.serif_italic())
	breath_label.add_theme_font_size_override("font_size", 30)
	breath_label.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	breath_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	breath_label.visible = false
	parent.add_child(breath_label)

	caption_label = Label.new()
	caption_label.anchor_left = 0.5
	caption_label.anchor_right = 0.5
	caption_label.anchor_top = 1.0
	caption_label.anchor_bottom = 1.0
	caption_label.offset_left = -380.0
	caption_label.offset_right = 380.0
	caption_label.offset_top = -170.0
	caption_label.offset_bottom = -110.0
	caption_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	caption_label.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	caption_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	caption_label.add_theme_font_override("font", T.serif_italic())
	caption_label.add_theme_font_size_override("font_size", 24)
	caption_label.add_theme_color_override("font_color", Color(T.IVORY, 0.92))
	caption_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	caption_label.modulate.a = 0.0
	parent.add_child(caption_label)

	# A line to read near the top of the stage, always there while Quotes is on (quote_line.gd animates each one)
	quote_box = Control.new()
	quote_box.anchor_left = 0.5
	quote_box.anchor_right = 0.5
	quote_box.offset_left = -330.0 + 190.0
	quote_box.offset_right = 330.0 + 190.0
	quote_box.offset_top = 24.0
	quote_box.offset_bottom = 24.0 + 220.0
	quote_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	quote_box.modulate.a = 0.0
	parent.add_child(quote_box)

	# The look rail: figures and the plate, always one click away
	look_rail = load("res://scripts/look_rail.gd").new()
	parent.add_child(look_rail)
	look_rail.figure_chosen.connect(main.on_figure_chip)
	look_rail.plate_toggled.connect(func(_on: bool): main.cycle_plate())
	look_rail.focus_opened.connect(main.open_focus)
	fig_gallery = load("res://scripts/fig_gallery.gd").new()
	parent.add_child(fig_gallery)
	fig_gallery.visible = false
	fig_gallery.exclude = look_rail
	fig_gallery.chakra_text = main.chakra_label
	look_rail.gallery_toggled.connect(toggle_gallery)
	fig_gallery.closed.connect(close_gallery)
	fig_gallery.figure_picked.connect(func(f: int): main.on_figure_chip(f); close_gallery())
	fig_gallery.tune_picked.connect(func(f: int, c: int): main.on_chakra(c); main.on_figure_chip(f); close_gallery())
	fig_gallery.pin_toggled.connect(look_rail.toggle_pin)
	fig_gallery.music_picked.connect(func(f: int, m: int): main.on_fig_music(f, m); close_gallery())
	look_rail.pins_changed.connect(func(): if fig_gallery.visible: fig_gallery.refresh(fig_opt.selected, look_rail.pins))
	scene_rail = load("res://scripts/chip_rail.gd").new()
	parent.add_child(scene_rail)
	var scene_names: Array = []
	var scene_packs: Array = []
	var scene_off: Array = []
	for k in range(main.SCENES.size()):
		var sc = main.SCENES[k]
		scene_names.append(String(sc.name))
		scene_packs.append(bool(sc.get("pack", false)))
		if bool(sc.get("off", false)):
			scene_off.append(k)
	scene_rail.setup({"names": scene_names, "packs": scene_packs, "hide": scene_off, "title": "Soundscapes", "right": 88,
		"kinds": ["rain", "chimes", "crystal", "ripple", "dawn", "flame", "moon", "glass", "ocean", "leaf", "snow", "bolt", "leaf", "glass", "crystal", "dawn", "chimes", "ocean"], "icon_prefix": "scene",
		"drift_tip": "Drift: move from soundscape to soundscape on its own", "drift_short": "Drift between soundscapes"})
	scene_rail.chosen.connect(main.on_scene_chip)
	scene_rail.drift_toggled.connect(func(on: bool): scene_drift_btn.button_pressed = on)
	scene_rail.fav_toggled.connect(main.on_scene_fav)
	music_rail = load("res://scripts/chip_rail.gd").new()
	parent.add_child(music_rail)
	var music_names: Array = []
	var music_packs: Array = []
	for nm in load("res://scripts/music_engine.gd").STYLES:
		music_names.append(String(nm).replace("  (drone only)", ": pure tone"))
		music_packs.append(false)
	music_rail.setup({"names": music_names, "packs": music_packs, "hide": main.GONE_STYLES, "title": "Music", "right": 194,
		"kinds": ["drone", "arp", "notes", "chord", "melody", "euclid", "bell", "bowl", "tanpura", "musicbox", "gong", "chant", "raga", "nile", "neon"], "icon_prefix": "style",
		"drift_tip": "Drift: let the music change by itself, style, key and instrument", "drift_short": "Drift the music"})
	music_rail.chosen.connect(main.on_music_chip)
	music_rail.drift_toggled.connect(func(on: bool): cycle_btn.button_pressed = on)
	music_rail.fav_toggled.connect(main.on_style_fav)
	now_label = Label.new()
	now_label.anchor_left = 0.5
	now_label.anchor_right = 0.5
	now_label.anchor_top = 1.0
	now_label.anchor_bottom = 1.0
	now_label.offset_left = -300.0 + 190.0
	now_label.offset_right = 300.0 + 190.0
	now_label.offset_top = -86.0
	now_label.offset_bottom = -62.0
	now_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	now_label.add_theme_font_override("font", T.serif_italic())
	now_label.add_theme_font_size_override("font_size", 17)
	now_label.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	now_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	now_label.modulate.a = 0.0
	parent.add_child(now_label)
	affirm_box = VBoxContainer.new()
	affirm_box.anchor_left = 0.5
	affirm_box.anchor_right = 0.5
	affirm_box.anchor_top = 0.33
	affirm_box.anchor_bottom = 0.33
	affirm_box.offset_left = -340.0 + 190.0
	affirm_box.offset_right = 340.0 + 190.0
	affirm_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	affirm_box.modulate.a = 0.0
	affirm_hour = Label.new()
	affirm_hour.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	affirm_hour.add_theme_font_size_override("font_size", 13)
	affirm_hour.add_theme_color_override("font_color", T.GOLD)
	affirm_hour.mouse_filter = Control.MOUSE_FILTER_IGNORE
	affirm_text = Label.new()
	affirm_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	affirm_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	affirm_text.add_theme_font_override("font", T.serif_italic())
	affirm_text.add_theme_font_size_override("font_size", 34)
	affirm_text.add_theme_color_override("font_color", T.IVORY)
	affirm_text.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.75))
	affirm_text.add_theme_constant_override("shadow_offset_y", 2)
	affirm_text.add_theme_constant_override("shadow_outline_size", 8)
	affirm_text.mouse_filter = Control.MOUSE_FILTER_IGNORE
	affirm_box.add_child(affirm_hour)
	affirm_box.add_child(affirm_text)
	parent.add_child(affirm_box)

	toast_panel = PanelContainer.new()
	toast_panel.add_theme_stylebox_override("panel", T.box(Color(0.04, 0.045, 0.06, 0.92), Color(T.GOLD, 0.45), 18, 1, 20, 10))
	toast_panel.anchor_left = 0.5
	toast_panel.anchor_right = 0.5
	toast_panel.anchor_top = 1.0
	toast_panel.anchor_bottom = 1.0
	toast_panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	toast_panel.grow_vertical = Control.GROW_DIRECTION_BEGIN
	toast_panel.offset_bottom = -96.0
	toast_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_panel.modulate.a = 0.0
	toast_label = Label.new()
	toast_label.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	toast_panel.add_child(toast_label)
	parent.add_child(toast_panel)

func _build_dock(parent: Control) -> void:
	dock = PanelContainer.new()
	dock.add_theme_stylebox_override("panel", T.box(Color(0.035, 0.04, 0.055, 0.78), Color(T.GOLD, 0.28), 26, 1, 8, 6))
	dock.anchor_left = 0.5
	dock.anchor_right = 0.5
	dock.anchor_top = 1.0
	dock.anchor_bottom = 1.0
	dock.grow_horizontal = Control.GROW_DIRECTION_BOTH
	dock.grow_vertical = Control.GROW_DIRECTION_BEGIN
	dock.offset_bottom = -22.0
	parent.add_child(dock)
	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 2)
	dock.add_child(row)
	var items = [
		["Strike", main.on_strike],
		["Share Card", main.share_card],
		["Capture 4K", main.capture_still],
		["Record", main.toggle_record],
		["Hide Panel", main.toggle_zen],
	]
	for it in items:
		var b = Button.new()
		b.text = it[0]
		b.theme_type_variation = "Dock"
		b.pressed.connect(it[1])
		b.focus_mode = Control.FOCUS_NONE
		row.add_child(b)
		if it[0] == "Record":
			dock_record_btn = b

	# Day or night, always at the top beside Pause
	top_bar = HBoxContainer.new()
	top_bar.add_theme_constant_override("separation", 8)
	top_bar.anchor_left = 1.0
	top_bar.anchor_right = 1.0
	top_bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	top_bar.offset_right = -22.0
	top_bar.offset_top = 22.0
	parent.add_child(top_bar)
	np_btn = _round_btn("Now playing: every layer, and your mixes  [W]", func(): now_playing.open(), func(b: Button): SvgIcons.draw(b, "nowplaying", T.GOLD_BRIGHT, 20.0))
	top_bar.add_child(np_btn)
	theme_btn = _round_btn("Day or night  [T]", main.toggle_theme, _draw_theme_icon)
	top_bar.add_child(theme_btn)
	pause_btn = _round_btn("Pause or resume  [K]", main.toggle_pause, _draw_pause_icon)
	top_bar.add_child(pause_btn)

func _round_btn(tip: String, cb: Callable, draw_fn: Callable) -> Button:
	var b = Button.new()
	b.custom_minimum_size = Vector2(44, 44)
	b.focus_mode = Control.FOCUS_ALL
	b.tooltip_text = tip
	var mk = func(bg: Color, border: Color) -> StyleBoxFlat:
		var s = StyleBoxFlat.new()
		s.bg_color = bg
		s.border_color = border
		s.set_border_width_all(1)
		s.set_corner_radius_all(22)
		s.anti_aliasing = true
		return s
	b.add_theme_stylebox_override("normal", mk.call(Color(0.03, 0.035, 0.047, 0.72), Color(T.GOLD, 0.28)))
	b.add_theme_stylebox_override("hover", mk.call(Color(T.GOLD, 0.16), Color(T.GOLD, 0.45)))
	b.add_theme_stylebox_override("pressed", mk.call(Color(T.GOLD, 0.22), T.GOLD))
	b.add_theme_stylebox_override("focus", mk.call(Color(0, 0, 0, 0), Color(T.GOLD, 0.75)))
	b.pressed.connect(cb)
	b.draw.connect(draw_fn.bind(b))
	return b

func _draw_pause_icon(b: Button) -> void:
	var c: Vector2 = b.size * 0.5
	if _paused:                                          # a play triangle while paused
		b.draw_colored_polygon(PackedVector2Array([c + Vector2(-4, -7), c + Vector2(8, 0), c + Vector2(-4, 7)]), T.GOLD_BRIGHT)
	else:
		b.draw_rect(Rect2(c + Vector2(-6, -7), Vector2(4, 14)), T.GOLD_BRIGHT)
		b.draw_rect(Rect2(c + Vector2(2, -7), Vector2(4, 14)), T.GOLD_BRIGHT)

func _draw_theme_icon(b: Button) -> void:
	var c: Vector2 = b.size * 0.5
	if main._is_day():                                   # in the day, offer the night: a crescent moon
		b.draw_arc(c, 7.0, 0.353, 4.642, 40, T.GOLD_BRIGHT, 1.5, true)
		b.draw_arc(c + Vector2(4, -3), 6.0, 1.128, 3.867, 32, T.GOLD_BRIGHT, 1.5, true)
	else:                                                # at night, offer the day: a sun
		b.draw_arc(c, 4.0, 0.0, TAU, 32, T.GOLD_BRIGHT, 1.5, true)
		for k in range(8):
			var d := Vector2.from_angle(k * TAU / 8.0)
			b.draw_line(c + d * 6.5, c + d * 9.0, T.GOLD_BRIGHT, 1.5, true)

# The Now Playing window sits under the round buttons at the top right
func _build_now_playing(parent: Control) -> void:
	now_playing = load("res://scripts/now_playing.gd").new()
	parent.add_child(now_playing)
	now_playing.setup(main)

# ------------------------------------------------------------------ helpers
func _chakra_tip(i: int) -> String:
	var chakras: Array = main.lore_data.get("chakras", [])
	if i < chakras.size():
		return "%s  ·  %s  ·  %s" % [chakras[i].name, chakras[i].sanskrit, chakras[i].petals]
	return ""

# A named section: a title you can scan and one line saying what is inside. Opening one closes the others on the
# same page, so each tab reads as a short menu and only one set of settings is open at a time.
func _fold(page: VBoxContainer, title: String, open: bool = false, hint: String = "") -> VBoxContainer:
	page.add_child(HSeparator.new())
	var wrap = VBoxContainer.new()
	wrap.add_theme_constant_override("separation", 8)
	page.add_child(wrap)
	var head = Button.new()
	head.flat = true
	head.focus_mode = Control.FOCUS_ALL
	head.custom_minimum_size.y = 46.0 if hint != "" else 32.0
	head.tooltip_text = hint
	for st in ["normal", "hover", "pressed", "hover_pressed"]:
		head.add_theme_stylebox_override(st, StyleBoxEmpty.new())
	wrap.add_child(head)
	var tv = VBoxContainer.new()
	tv.set_anchors_preset(Control.PRESET_FULL_RECT)
	tv.offset_right = -28.0
	tv.alignment = BoxContainer.ALIGNMENT_CENTER
	tv.add_theme_constant_override("separation", 1)
	tv.mouse_filter = Control.MOUSE_FILTER_IGNORE
	head.add_child(tv)
	var tl = Label.new()
	tl.text = title
	tl.add_theme_font_size_override("font_size", 15)
	tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tv.add_child(tl)
	if hint != "":
		var hl = Label.new()
		hl.text = hint
		hl.add_theme_font_size_override("font_size", 12)
		hl.add_theme_color_override("font_color", T.MUTED)
		hl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		hl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tv.add_child(hl)
	var chev = Label.new()
	chev.anchor_left = 1.0
	chev.anchor_right = 1.0
	chev.anchor_bottom = 1.0
	chev.offset_left = -24.0
	chev.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	chev.add_theme_font_size_override("font_size", 18)
	chev.add_theme_color_override("font_color", T.GOLD)
	chev.mouse_filter = Control.MOUSE_FILTER_IGNORE
	head.add_child(chev)
	var body = VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	body.visible = open
	wrap.add_child(body)
	var hovering := [false]
	var refresh = func():
		chev.text = "–" if body.visible else "+"
		tl.add_theme_color_override("font_color", T.GOLD_BRIGHT if (body.visible or hovering[0]) else T.IVORY)
	refresh.call()
	body.set_meta("refresh", refresh)
	var mine: Array = page.get_meta("folds", [])
	mine.append(body)
	page.set_meta("folds", mine)
	head.mouse_entered.connect(func():
		hovering[0] = true
		refresh.call())
	head.mouse_exited.connect(func():
		hovering[0] = false
		refresh.call())
	head.pressed.connect(func():
		var to_open: bool = not body.visible
		if to_open:
			for other in page.get_meta("folds", []):
				if other != body and (other as Control).visible:
					(other as Control).visible = false
					((other as Control).get_meta("refresh") as Callable).call()
		body.visible = to_open
		refresh.call()
	)
	return body

# open a named section from elsewhere (the rail's Focus chip), and scroll it into view
func open_fold(body: VBoxContainer, page_idx: int) -> void:
	_show_page(page_idx)
	var page: Node = body.get_parent().get_parent()
	for other in page.get_meta("folds", []):
		if other != body and (other as Control).visible:
			(other as Control).visible = false
			((other as Control).get_meta("refresh") as Callable).call()
	body.visible = true
	(body.get_meta("refresh") as Callable).call()
	var sc: Node = pages[page_idx]
	if sc is ScrollContainer:
		await get_tree().process_frame
		(sc as ScrollContainer).ensure_control_visible(body.get_parent())

# ------------------------------------------------------------------ pages
func _new_page() -> VBoxContainer:
	var sc = ScrollContainer.new()
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.set_anchors_preset(Control.PRESET_FULL_RECT)
	sc.visible = false
	sc.follow_focus = true
	_smooth_scroll(sc)
	page_holder.add_child(sc)
	var v = VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_theme_constant_override("separation", 10)
	var m = MarginContainer.new()
	m.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	m.add_theme_constant_override("margin_right", 10)
	m.add_theme_constant_override("margin_top", 8)
	m.add_theme_constant_override("margin_bottom", 8)
	m.add_child(v)
	sc.add_child(m)
	pages.append(sc)
	return v

func _smooth_scroll(sc: ScrollContainer) -> void:
	sc.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and (e.button_index == MOUSE_BUTTON_WHEEL_UP or e.button_index == MOUSE_BUTTON_WHEEL_DOWN):
			var dir: int = -1 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 1
			var maxv: float = max(0.0, sc.get_v_scroll_bar().max_value - sc.get_v_scroll_bar().page)
			var base: float = float(sc.get_meta("target", sc.scroll_vertical))
			if not sc.has_meta("tw") or not (sc.get_meta("tw") as Tween).is_valid():
				base = float(sc.scroll_vertical)
			var target: float = clamp(base + dir * 96.0, 0.0, maxv)
			sc.set_meta("target", target)
			if sc.has_meta("tw") and (sc.get_meta("tw") as Tween).is_valid():
				(sc.get_meta("tw") as Tween).kill()
			var tw = sc.create_tween()
			tw.tween_property(sc, "scroll_vertical", int(target), 0.26).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
			sc.set_meta("tw", tw)
			sc.accept_event()
	)

func _show_page(idx: int, instant: bool = false) -> void:
	active_page = idx
	for i in range(pages.size()):
		var p: Control = pages[i]
		if i == idx:
			p.visible = true
			if not instant:
				p.modulate.a = 0.0
				create_tween().tween_property(p, "modulate:a", 1.0, 0.28).set_trans(Tween.TRANS_SINE)
			else:
				p.modulate.a = 1.0
		else:
			p.visible = false
	for ti in range(tab_buttons.size()):
		tab_buttons[ti].set_pressed_no_signal(ti == idx)

# ------------------------------------------------------------------ widgets
func _spacer(h: float) -> Control:
	var c = Control.new()
	c.custom_minimum_size.y = h
	return c

func _caption(page: VBoxContainer, text: String) -> Label:
	var l = Label.new()
	l.text = text.to_upper()
	l.add_theme_font_override("font", T.tracked_body(2))
	l.add_theme_font_size_override("font_size", 12)
	l.add_theme_color_override("font_color", T.GOLD_DIM)
	page.add_child(l)
	return l

func _note(page: VBoxContainer, text: String) -> Label:
	var l = Label.new()
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_font_size_override("font_size", 13)
	l.add_theme_color_override("font_color", T.MUTED)
	page.add_child(l)
	return l

# Each item's id is its number in the list, so `hide` can leave out a retired choice without renumbering the rest.
# The callback and pick() both speak in ids.
func _option(page: VBoxContainer, items: Array, selected: int, cb: Callable, hide: Array = []) -> OptionButton:
	var o = OptionButton.new()
	for i in range(items.size()):
		if not hide.has(i):
			o.add_item(items[i], i)
	o.selected = max(0, o.get_item_index(selected))
	o.item_selected.connect(func(idx: int): cb.call(o.get_item_id(idx)))
	o.fit_to_longest_item = false
	page.add_child(o)
	return o

func pick(o: OptionButton, id: int) -> void:
	var k: int = o.get_item_index(id)
	if k >= 0:
		o.select(k)

func _slider(page: VBoxContainer, title: String, lo: float, hi: float, step: float, val: float, fmt: String, cb: Callable) -> HSlider:
	var head = HBoxContainer.new()
	page.add_child(head)
	var t = Label.new()
	t.text = title
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t.add_theme_font_size_override("font_size", 14)
	head.add_child(t)
	var v = Label.new()
	v.add_theme_color_override("font_color", T.GOLD_BRIGHT)
	v.add_theme_font_size_override("font_size", 14)
	head.add_child(v)
	var s = HSlider.new()
	s.min_value = lo
	s.max_value = hi
	s.step = step
	s.value = val
	s.custom_minimum_size.y = 22
	v.text = fmt % val
	s.value_changed.connect(func(x: float):
		v.text = fmt % x
		cb.call(x)
	)
	s.set_meta("value_label", v)
	s.set_meta("fmt", fmt)
	page.add_child(s)
	return s

func set_slider_silent(s: HSlider, v: float) -> void:
	s.set_value_no_signal(v)
	(s.get_meta("value_label") as Label).text = (s.get_meta("fmt") as String) % s.value

func _button(page: VBoxContainer, text: String, variation: String, cb: Callable) -> Button:
	var b = Button.new()
	b.text = text
	if variation != "":
		b.theme_type_variation = variation
	b.pressed.connect(cb)
	b.focus_mode = Control.FOCUS_NONE
	page.add_child(b)
	return b

func _segmented(page: VBoxContainer, labels: Array, selected: int, cb: Callable) -> HBoxContainer:
	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	var group = ButtonGroup.new()
	for i in range(labels.size()):
		var b = Button.new()
		b.text = labels[i]
		b.toggle_mode = true
		b.button_group = group
		b.theme_type_variation = "Segment"
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.focus_mode = Control.FOCUS_NONE
		b.button_pressed = (i == selected)
		b.pressed.connect(cb.bind(i))
		row.add_child(b)
	page.add_child(row)
	return row

func set_segment(row: HBoxContainer, idx: int) -> void:
	for i in range(row.get_child_count()):
		(row.get_child(i) as Button).set_pressed_no_signal(i == idx)

func _toggle_button(page: VBoxContainer, text: String, cb: Callable) -> Button:
	var b = Button.new()
	b.text = text
	b.toggle_mode = true
	b.theme_type_variation = "Segment"
	b.focus_mode = Control.FOCUS_NONE
	b.toggled.connect(cb)
	page.add_child(b)
	return b

# ------------------------------------------------------------------ pages content
func _build_page_medium() -> void:
	var p = _new_page()
	# the figure and the plate shape are picked from the icon rail on the right; this tab shapes how they look
	_note(p, "Pick a sacred figure or the plate shape from the icon rail on the right. Here you shape how they look.")
	_button(p, "Browse All Sacred Figures", "Gold", toggle_gallery)
	fig_opt = _option(_stash, ["Lotus only", "Flower of Life", "Metatron's Cube", "Infinity streams", "Golden tunnel", "Gold filigree", "Drift: change every few minutes", "Seed of Life", "Vesica Piscis", "Sri Yantra", "Bagua and Yin Yang", "Triple Moon", "Girih star", "Latin Cross", "Ichthys (fish)", "Dove", "Chi-Rho", "Triquetra", "Gothic rose window", "Event Horizon", "Spiral Galaxy", "Rain City", "Neon Horizon", "Orbital Station", "Hyperspace", "Night Runway", "Midnight Skyline", "2049 Rain", "Midnight Lighthouse", "Alpine Cabin", "Rain on Glass", "Night Train", "Cloud Sea", "Kyoto Courtyard", "Orbital Cupola", "Mist Forest", "Desert Highway", "Library in the Rain", "Venetian Canal", "Abyssal Observatory", "Sahara Nomad", "Shinkansen Sakura", "Mediterranean Superyacht", "Aegean Grand Schooner"], 6, main.on_figure)
	plate_mode_seg = _segmented(_stash, ["Off", "Square", "Round"], 2, main.set_plate_mode)
	_caption(p, "Figure")
	figamt_slider = _slider(p, "Figure Strength", 0.0, 1.5, 0.01, 1.0, "%.2f", main.on_figamt)
	figsize_slider = _slider(p, "Figure Size  (mouse wheel)", 0.4, 1.4, 0.01, 0.86, "%.2f", main.on_figsize)
	gas_slider = _slider(p, "Gas Clouds  (colour that drifts with the music)", 0.0, 1.5, 0.01, 0.7, "%.2f", main.on_gas)
	glass_slider = _slider(p, "Glass Plate  (see the figure through it)", 0.0, 1.0, 0.01, 0.6, "%.2f", main.on_glass)
	quotes_opt = _option(p, ["Quotes: Off", "Quotes: Slowly (a new line every 4 minutes)", "Quotes: Gently (every minute)", "Quotes: Often (every 45 seconds)"], 2, main.on_quotes)

	var f = _fold(p, "Sky and Light", false, "Stars, resonance, day and night, camera")
	stars_slider = _slider(f, "Stars", 0.0, 1.5, 0.01, 0.6, "%.2f", main.on_stars)
	reson_slider = _slider(f, "Resonance in the Figure", 0.0, 1.0, 0.01, 0.6, "%.2f", main.on_reson)
	bg_btn = _toggle_button(f, "Backdrop Colour Follows the Frequency", main.on_bg_reactive)
	bg_btn.set_pressed_no_signal(true)
	auto_theme_btn = _toggle_button(f, "Day and Night Follow the Clock", func(on: bool): main.on_theme(2 if on else (1 if main._is_day() else 0)))
	theme_opt = _option(_stash, ["Night", "Daylight", "Auto: by the clock"], 0, main.on_theme)
	skyevent_opt = _option(f, ["Special sky: Auto (Seasonal + orbital)", "Special sky: Christmas Eve (Santa & Rudolph)", "Special sky: New Year's Eve (Gold Hanabi)", "Special sky: SpaceX Sky (Starlink & Starship)", "Special sky: All Celebrations", "Special sky: Off (Pure natural sky)"], 0, main.on_sky_event)
	orbit_btn = _toggle_button(f, "Slow Camera Orbit", main.on_orbit)
	orbit_slider = _slider(f, "Orbit Speed", 0.02, 0.5, 0.01, 0.10, "%.2f", main.on_orbit_speed)
	blueprint_btn = _toggle_button(f, "Sacred Geometry Blueprint", main.on_blueprint)

	f = _fold(p, "Pairings", false, "Soundscapes and figures that bring each other")
	scenefig_btn = _toggle_button(f, "Each Soundscape Brings Its Own Figure", main.on_scenefig)
	scenefig_btn.set_pressed_no_signal(true)
	figmusic_btn = _toggle_button(f, "Each Figure Brings Its Own Music", main.on_figmusic)

	f = _fold(p, "Medium and Touch", false, "Sand or liquid, the material, the tool")
	medium_seg = _segmented(f, ["Kinetic Sand", "Liquid Faraday"], 0, main.on_medium_idx)
	mat_title = _caption(f, "Sand Materials")
	var mats: Array = []
	for m in main.ATELIER_PRESETS:
		mats.append(m.name)
	mat_opt = _option(f, mats, 0, main.on_material)
	_caption(f, "Tactile Tool  (left-click)")
	tool_seg = _segmented(f, ["Brush", "Pour", "Tap", "Orbit"], 0, main.on_tool)
	_note(f, "Liquid: Pour releases real droplets, Tap throws a crown splash. With Playable Plate on (Sound, Scale, Key and Feel), Tap also plays a note chosen by where you touch.")
	var scatter = _button(f, "Scatter Dust", "", main.on_scatter)
	scatter.tooltip_text = "Shake the sand loose and let it settle again"

	f = _fold(p, "Pour All the Sand  [G]", false, "The plate empties and every grain pours back")
	_note(f, "Empties the plate into a golden hopper and pours every grain back with real gravity: falling, bouncing, slumping and settling into the standing wave.")
	pour_seg = _segmented(f, ["Stream", "Heap", "Shower"], 0, main.on_pour_kind)
	pour_slider = _slider(f, "Pouring Time", 3.0, 14.0, 0.5, 7.0, "%.1f s", main.on_pour_seconds)
	_button(f, "Pour All Sand", "Gold", main.on_pour_all)

func _build_page_sound() -> void:
	var p = _new_page()
	# open on the tab: what is playing and how loud. Everything finer sits in the named sections below.
	_caption(p, "Music")
	music_status = _note(p, "Loading instruments…")
	style_opt = _option(p, main.music.STYLES, 0, main.on_style, main.GONE_STYLES)
	inst_opt = _option(p, main.music.INST_NAMES, 0, main.on_instrument, main.GONE_INSTS)
	mvol_slider = _slider(p, "Music Volume", 0.0, 1.0, 0.01, 0.75, "%.2f", main.on_music_vol)
	cycle_btn = _toggle_button(p, "Drift: the music changes on its own", main.on_cycle)
	cycle_btn.set_pressed_no_signal(true)
	_caption(p, "Ambience")
	scape_opt = _option(p, main.SCAPE_NAMES, 0, main.on_scape, main.GONE_SCAPES)
	scape_slider = _slider(p, "Ambience Volume", 0.0, 1.0, 0.01, 0.6, "%.2f", main.on_scape_vol)

	var f = _fold(p, "Drift Settings", false, "How often it changes, the mood, the ambience")
	cycle_opt = _option(f, ["Every 1 minute", "Every 2 minutes", "Every 3 minutes", "Every 5 minutes", "Every 10 minutes"], 2, main.on_cycle_interval)
	arc_opt = _option(f, ["Any mood", "Follow the time of day", "Always soft, for sleep"], 1, main.on_arc)
	wscape_btn = _toggle_button(f, "Drift Changes the Ambience Too", main.on_wscape)
	wscape_btn.set_pressed_no_signal(true)

	f = _fold(p, "Tone and Frequency", false, "Tuning, a free sweep, vibration")
	var names: Array = []
	for k in main.SCALES.keys():
		names.append(k)
	scale_opt = _option(f, names, 0, main.on_scale)
	freq_slider = _slider(f, "Free Frequency Sweep  (drone only)", 200.0, 1200.0, 0.5, 528.0, "%.1f Hz", main.on_freq)
	amp_slider = _slider(f, "Vibration Energy & Drone Volume", 0.0, 1.0, 0.01, 0.65, "%.2f", main.on_amp)

	f = _fold(p, "Voice and Space", false, "Timbre, room, binaural offset, two-tone interference")
	voice_opt = _option(f, ["Crystal Singing Bowl", "Warm Felt Drone", "Tibetan Bronze Bell", "Pure Sine (Reference)"], 0, main.on_voice)
	room_opt = _option(f, ["Dry Studio", "Cedar Temple", "Stone Cathedral"], 1, main.on_room)
	roomkind_opt = _option(f, ["Room sound: Classic", "Room sound: Plate (smooth and long)"], 1, main.on_room_kind)
	space_opt = _option(f, ["Ambience around you: Off", "Ambience around you: On (headphones)"], 1, main.on_space)
	var bins: Array = []
	for b in main.BINAURAL_PRESETS:
		bins.append(b.label)
	bin_opt = _option(f, bins, 0, main.on_binaural)
	mute_btn = _toggle_button(f, "Mute Audio", main.on_mute)
	_caption(f, "Dual-Tone Interference")
	var ivs: Array = []
	for d in main.DUAL_INTERVALS:
		ivs.append(d.label)
	dual_opt = _option(f, ivs, 0, main.on_dual_interval)
	dual_slider = _slider(f, "Second Tone", 100.0, 1600.0, 0.5, 792.0, "%.1f Hz", main.on_dual_hz)
	dual_mix_slider = _slider(f, "Interference Blend", 0.0, 1.0, 0.01, 0.7, "%.2f", func(_v): pass)

	f = _fold(p, "Scale, Key and Feel", false, "Scale, key, tempo, density, playable plate")
	var sc: Array = []
	for d in main.music.SCALE_DEFS:
		sc.append(d.name)
	mscale_opt = _option(f, sc, 0, main.on_music_scale)
	var key_row = HBoxContainer.new()
	key_row.add_theme_constant_override("separation", 6)
	f.add_child(key_row)
	key_opt = OptionButton.new()
	for k in main.music.KEY_NAMES:
		key_opt.add_item("Key  " + k)
	key_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	key_opt.item_selected.connect(main.on_music_key)
	key_row.add_child(key_opt)
	ref_opt = OptionButton.new()
	for r in ["A = 440", "A = 432", "A = 444"]:
		ref_opt.add_item(r)
	ref_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ref_opt.item_selected.connect(main.on_music_ref)
	key_row.add_child(ref_opt)
	tuning_seg = _segmented(f, ["Equal (12-TET)", "Pure Just (5-Limit)", "22-Shruti Raga"], 0, main.on_tuning)
	bpm_slider = _slider(f, "Tempo", 30.0, 140.0, 1.0, 60.0, "%d BPM", main.on_bpm)
	dens_slider = _slider(f, "Density", 0.0, 1.0, 0.01, 0.5, "%.2f", main.on_density)
	swing_slider = _slider(f, "Swing", 0.0, 0.6, 0.01, 0.0, "%.2f", main.on_swing)
	drone_slider = _slider(f, "Drone Bed Under Music", 0.0, 1.0, 0.01, 0.30, "%.2f", main.on_drone_bed)
	playplate_btn = _toggle_button(f, "Playable Plate  (Tap plays notes)", main.on_play_plate)
	playplate_btn.set_pressed_no_signal(true)
	wander_btn = _toggle_button(f, "Wandering Stereo", main.on_wander)
	wander_btn.set_pressed_no_signal(true)

	f = _fold(p, "Textures and Soundscapes", false, "Sand, rain and wind under the music")
	_note(f, "Soft textures that sit under everything: whispering sand, rain, distant wind. Pouring sand and brushing add their own grain sounds; liquid drops chime as they land. Soundscapes are on the Soundscapes rail at the right.")
	drift_btn = _toggle_button(f, "Drift: fade the textures in and out in turn", main.on_drift)
	drift_btn.set_pressed_no_signal(false)
	drift_opt = _option(f, ["Every 30 seconds", "Every 60 seconds", "Every 90 seconds"], 1, main.on_drift_interval)
	sand_slider = _slider(f, "Sand Whisper", 0.0, 1.0, 0.01, 0.0, "%.2f", main.on_sand_bed)
	rain_slider = _slider(f, "Soft Rain", 0.0, 1.0, 0.01, 0.0, "%.2f", main.on_rain_bed)
	wind_slider = _slider(f, "Distant Wind", 0.0, 1.0, 0.01, 0.0, "%.2f", main.on_wind_bed)
	soft_slider = _slider(f, "Hushed Mix  (rolls off the highs)", 0.0, 1.0, 0.01, 0.0, "%.2f", main.on_soft)
	var gone_scenes: Array = []
	for k in range(main.SCENES.size()):
		if bool(main.SCENES[k].get("off", false)):
			gone_scenes.append(k)
	scene_opt = _option(_stash, main.SCENES.map(func(x): return x.name), 0, func(_i): pass, gone_scenes)   # scenes are chosen from the rail
	scene_drift_btn = _toggle_button(f, "Drift between soundscapes", main.on_scene_drift)
	scene_drift_opt = _option(f, ["Change soundscape every 3 minutes", "Every 5 minutes", "Every 10 minutes", "Every 20 minutes"], 1, func(_i): pass)

	f = _fold(p, "MIDI Keyboard", false, "Play the plate from a keyboard")
	midi_btn = _toggle_button(f, "Listen to MIDI Input", main.on_midi)
	midi_label = Label.new()
	midi_label.add_theme_font_size_override("font_size", 13)
	midi_label.add_theme_color_override("font_color", T.MUTED)
	midi_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	f.add_child(midi_label)

func _build_page_journey() -> void:
	# Calm: today's chakra on one quiet line, then every practice as a named section you can open
	var p = _new_page()
	daily_card = PanelContainer.new()
	daily_card.add_theme_stylebox_override("panel", StyleBoxEmpty.new())
	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	daily_card.add_child(row)
	var tk = Label.new()
	tk.text = "TODAY"
	tk.add_theme_font_override("font", T.tracked_body(2))
	tk.add_theme_font_size_override("font_size", 11)
	tk.add_theme_color_override("font_color", T.GOLD_DIM)
	row.add_child(tk)
	daily_name = Label.new()
	daily_name.add_theme_font_override("font", T.serif_font())
	daily_name.add_theme_font_size_override("font_size", 19)
	row.add_child(daily_name)
	daily_deva = Label.new()                       # kept for set_daily; the Sanskrit name is in the tooltip
	daily_deva.visible = false
	row.add_child(daily_deva)
	daily_sub = Label.new()
	daily_sub.add_theme_font_size_override("font_size", 12)
	daily_sub.add_theme_color_override("font_color", T.MUTED)
	daily_sub.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(daily_sub)
	daily_dots = Label.new()
	daily_dots.add_theme_font_size_override("font_size", 9)
	row.add_child(daily_dots)
	daily_btn = Button.new()
	daily_btn.text = "Tune"
	daily_btn.theme_type_variation = "Segment"
	daily_btn.focus_mode = Control.FOCUS_ALL
	daily_btn.custom_minimum_size = Vector2(64, 30)
	daily_btn.tooltip_text = "Tune to today's chakra"
	daily_btn.pressed.connect(main.tune_daily)
	row.add_child(daily_btn)
	p.add_child(daily_card)

	var f = _fold(p, "Sleep Mode", false, "The sound fades to silence and the screen dims")
	_note(f, "Drift off to a soundscape. The sound fades slowly to silence, the screen dims, and everything rests when the time is up. Click anywhere to peek.")
	sleep_opt = _option(f, ["20 min", "30 min", "45 min", "60 min", "90 min", "2 hours", "4 hours", "8 hours (all night)"], 1, func(_i): pass)
	sleep_btn = _button(f, "Begin Sleep Mode", "Gold", main.on_sleep_toggle)
	sleep_status = Label.new()
	sleep_status.add_theme_font_size_override("font_size", 13)
	sleep_status.add_theme_color_override("font_color", T.MUTED)
	f.add_child(sleep_status)

	f = _fold(p, "Focus  ·  Binaural Beats", false, "A slow beat between the ears, for headphones")
	focus_fold = f
	_note(f, "A slow beat your mind hears between two tones, one in each ear, tuned to the chakra you have chosen. Put on headphones; on speakers, switch on speaker mode.")
	var gnames: Array = []
	for g in main.FOCUS_GOALS:
		gnames.append(String(g.label))
	focus_goal_opt = _option(f, gnames, 1, main.on_focus_goal)
	focus_note = _note(f, String(main.FOCUS_GOALS[1].note))
	focus_dur_opt = _option(f, ["25 min", "50 min", "90 min"], 0, func(_i): pass)
	focus_vol_slider = _slider(f, "Beat Level", 0.0, 1.0, 0.01, 0.5, "%.2f", main.on_focus_vol)
	focus_spk_btn = _toggle_button(f, "No Headphones: Speaker Mode", main.on_focus_speakers)
	focus_btn = _button(f, "Begin Focus", "Gold", main.on_focus_toggle)
	_button(f, "Test Left and Right", "", main.on_focus_test)
	focus_status = Label.new()
	focus_status.add_theme_font_size_override("font_size", 13)
	focus_status.add_theme_color_override("font_color", T.MUTED)
	focus_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	f.add_child(focus_status)
	var disc = _note(f, "Svara is for relaxation and focus. It is not a medical treatment, and these frequencies are not shown to heal the body. Do not use it while driving; if you have epilepsy, ask your doctor first.")
	disc.modulate.a = 0.75

	f = _fold(p, "Chakra Sessions", false, "Seven guided sessions, one for each chakra")
	_note(f, "Seven guided six-minute sessions, one for each chakra: arrive, feel, the seed sound, rest. The words appear below the plate.")
	var snames: Array = []
	for sd in main.sess_data:
		snames.append(str(sd.name))
	if snames.is_empty():
		snames.append("(sessions unavailable)")
	sess_opt = _option(f, snames, 0, func(_i): pass)
	sess_btn = _button(f, "Begin Session", "Gold", main.on_session_toggle)
	sess_status = Label.new()
	sess_status.add_theme_font_size_override("font_size", 13)
	sess_status.add_theme_color_override("font_color", T.MUTED)
	f.add_child(sess_status)

	f = _fold(p, "Chakra Journey", false, "Rise through all seven tones")
	_note(f, "A guided ascent through all seven chakras with slow glissandi between each tone.")
	var durs: Array = []
	for d in main.JOURNEY_DURATIONS:
		durs.append(d.label)
	journey_opt = _option(f, durs, 1, func(_i): pass)
	journey_btn = _button(f, "Begin Journey", "Gold", main.on_journey_toggle)
	journey_status = Label.new()
	journey_status.add_theme_font_size_override("font_size", 13)
	journey_status.add_theme_color_override("font_color", T.MUTED)
	f.add_child(journey_status)

	f = _fold(p, "Breath Guide", false, "The plate swells and settles with your breath")
	_note(f, "A soft guide that swells and settles the plate, the sound and the bezel glow with your breath.")
	var bps: Array = []
	for b in main.BREATH_PATTERNS:
		bps.append(b.label)
	breath_opt = _option(f, bps, 0, main.on_breath)

	f = _fold(p, "Stillness Timer", false, "Sit with the plate, with bells to mark the time")
	_note(f, "Sit with the plate. A bowl opens the session, soft bells can mark the time, and the sound fades into silence at the end. Contemplations for the sounding chakra appear below the plate.")
	sit_opt = _option(f, ["5 min", "10 min", "15 min", "20 min", "30 min", "45 min", "60 min"], 3, func(_i): pass)
	sit_bell_opt = _option(f, ["No interval bells", "Bell every 5 min", "Bell every 10 min"], 0, func(_i): pass)
	sit_btn = _button(f, "Begin Stillness", "Gold", main.on_sit_toggle)
	sit_status = Label.new()
	sit_status.add_theme_font_size_override("font_size", 13)
	sit_status.add_theme_color_override("font_color", T.MUTED)
	f.add_child(sit_status)

	f = _fold(p, "Sandglass Timer", false, "Fine-grained glass hourglass — 10 to 60 min")
	_note(f, "Watch fine sand gather grain by grain over any sky or sacred figure. A single warm singing bowl sounds when the last grain falls.")
	hg_dur_opt = _option(f, ["10 min", "15 min", "30 min", "45 min", "60 min", "1 min (preview)"], 2, func(_i): pass)
	hg_style_opt = _option(f, ["Heirloom Brass & 24K Gold", "Obsidian & Silver Moon-Dust", "Kyoto Cedar & Rose-Gold Quartz", "Celestial Sapphire & Stardust"], 0, main.on_hg_style)
	var hgrow = HBoxContainer.new()
	hgrow.add_theme_constant_override("separation", 6)
	f.add_child(hgrow)
	hg_btn = Button.new()
	hg_btn.text = "Start Sandglass"
	hg_btn.theme_type_variation = "Gold"
	hg_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hg_btn.pressed.connect(main.on_hg_toggle)
	hgrow.add_child(hg_btn)
	hg_flip_btn = Button.new()
	hg_flip_btn.text = "Flip Glass"
	hg_flip_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hg_flip_btn.pressed.connect(main.on_hg_flip)
	hgrow.add_child(hg_flip_btn)
	hg_status = Label.new()
	hg_status.add_theme_font_size_override("font_size", 13)
	hg_status.add_theme_color_override("font_color", T.MUTED)
	f.add_child(hg_status)

	f = _fold(p, "Zen Bell", false, "A bell and an affirmation on the hour")
	_note(f, "A clear bell rings on the hour, with a positive affirmation on the screen. Svara has to be open for it to ring.")
	bell_btn = _toggle_button(f, "Ring the Zen Bell on the Hour", main.on_bell_toggle)
	bell_btn.set_pressed_no_signal(true)
	var from_names: Array = []
	var to_names: Array = []
	for h in range(24):
		var hn: String = "%d %s" % [h % 12 if h % 12 != 0 else 12, "AM" if h < 12 else "PM"]
		from_names.append("From  " + hn)
		to_names.append("Until  " + hn + "  (the last bell)")
	bell_from_opt = _option(f, from_names, 8, main.on_bell_hours)
	bell_to_opt = _option(f, to_names, 22, main.on_bell_hours)
	bell_vol_slider = _slider(f, "Bell Volume", 0.1, 1.0, 0.01, 0.8, "%.2f", main.on_bell_vol)
	bell_aff_btn = _toggle_button(f, "Show an Affirmation With Each Bell", main.on_bell_aff)
	bell_aff_btn.set_pressed_no_signal(true)
	_button(f, "Ring the Bell Now", "Gold", main.on_bell_test)

func _build_page_studio() -> void:
	# Studio: things you make and keep, each a named section
	var p = _new_page()
	var f = _fold(p, "Loop Studio  [O]", false, "Play one loop, then layer more on top")
	_note(f, "Play the plate and the chakras for one loop. Svara repeats it, and you can layer more on top, one pass at a time.")
	loop_len_opt = _option(f, ["8 second loop", "12 second loop", "16 second loop", "24 second loop", "32 second loop"], 1, func(_i): pass)
	loop_btn = _button(f, "Record a Layer  [O]", "Gold", main.on_loop_record)
	var lrow = HBoxContainer.new()
	lrow.add_theme_constant_override("separation", 6)
	f.add_child(lrow)
	for it in [["Mute Last", main.on_loop_mute_last], ["Undo Layer", main.on_loop_undo], ["Clear", main.on_loop_clear]]:
		var lb = Button.new()
		lb.text = it[0]
		lb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lb.focus_mode = Control.FOCUS_NONE
		lb.pressed.connect(it[1])
		lrow.add_child(lb)
	loop_bar = ProgressBar.new()
	loop_bar.show_percentage = false
	loop_bar.min_value = 0.0
	loop_bar.max_value = 1.0
	loop_bar.custom_minimum_size.y = 4
	f.add_child(loop_bar)
	loop_status = Label.new()
	loop_status.text = "No layers yet."
	loop_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	loop_status.add_theme_font_size_override("font_size", 13)
	loop_status.add_theme_color_override("font_color", T.MUTED)
	f.add_child(loop_status)

	f = _fold(p, "Sing to the Sand  [V]", false, "The pattern follows your voice")
	_note(f, "Hum or sing and the sand answers: the pattern follows your pitch and the colours follow your note. Your voice is analysed live on this computer and is never recorded or sent anywhere. Headphones are best. You can also pick a loopback input such as Stereo Mix to let the plate answer what your computer plays.")
	audio_in_btn = _toggle_button(f, "Sing or Listen (Microphone)", main.on_audio_in)
	var devs: Array = []
	for d in AudioServer.get_input_device_list():
		devs.append(d)
	if devs.is_empty():
		devs.append("No input device found")
	audio_in_dev = _option(f, devs, max(0, devs.find(AudioServer.input_device)), main.on_audio_in_device)
	audio_in_sens = _slider(f, "Sensitivity", 0.2, 3.0, 0.05, 1.0, "%.2f", main.on_audio_in_sens)
	audio_in_meter = ProgressBar.new()
	audio_in_meter.show_percentage = false
	audio_in_meter.min_value = 0.0
	audio_in_meter.max_value = 1.0
	audio_in_meter.custom_minimum_size.y = 4
	f.add_child(audio_in_meter)
	audio_in_label = Label.new()
	audio_in_label.add_theme_font_size_override("font_size", 13)
	audio_in_label.add_theme_color_override("font_color", T.MUTED)
	f.add_child(audio_in_label)

	f = _fold(p, "Capture and Share", false, "A share card, a 4K still, a recording, a film")
	_button(f, "Share Card  [C]", "Gold", main.share_card)
	_button(f, "Save 4K Still  [P]", "", main.capture_still)
	record_btn = _button(f, "Record WAV  [R]", "", main.toggle_record)
	record_time = Label.new()
	record_time.add_theme_font_size_override("font_size", 13)
	record_time.add_theme_color_override("font_color", T.MUTED)
	record_time.visible = false
	f.add_child(record_time)
	gif_btn = _button(f, "Record Looping GIF  (6 s)", "", main.capture_gif)
	_button(f, "Sweep Film  (GIF + WAV while the pitch glides)", "", main.start_sweep_film)
	film_status = Label.new()
	film_status.add_theme_font_size_override("font_size", 13)
	film_status.add_theme_color_override("font_color", T.MUTED)
	film_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	film_status.visible = false
	f.add_child(film_status)
	_button(f, "Open Gallery", "", main.open_gallery)
	_button(f, "Open Captures Folder", "", main.open_captures)

	f = _fold(p, "Saved Settings and Sharing", false, "Keep this sound and look, or share it as a code")
	preset_name = LineEdit.new()
	preset_name.placeholder_text = "Name these settings…"
	preset_name.focus_mode = Control.FOCUS_CLICK
	f.add_child(preset_name)
	_button(f, "Save Current Settings", "Gold", main.save_preset)
	preset_opt = _option(f, ["(nothing saved yet)"], 0, func(_i): pass)
	var prow = HBoxContainer.new()
	prow.add_theme_constant_override("separation", 6)
	f.add_child(prow)
	for it in [["Load", main.load_preset], ["Delete", main.delete_preset]]:
		var b2 = Button.new()
		b2.text = it[0]
		b2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b2.focus_mode = Control.FOCUS_NONE
		b2.pressed.connect(it[1])
		prow.add_child(b2)
	var srow = HBoxContainer.new()
	srow.add_theme_constant_override("separation", 6)
	f.add_child(srow)
	for it in [["Copy Share Code", main.copy_share], ["Paste Share Code", main.paste_share]]:
		var b3 = Button.new()
		b3.text = it[0]
		b3.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b3.focus_mode = Control.FOCUS_NONE
		b3.pressed.connect(it[1])
		srow.add_child(b3)

	_build_view_section(_fold(p, "Display and Access", false, "Projector, gallery mode, VR, text size, language, keys"))
	var mf = _fold(p, "Stay in Touch", false, "Email updates when something new arrives")
	_note(mf, "New soundscapes, sessions and instruments are on the way. Leave your email on the web edition and we will send one short note when they arrive.")
	_button(mf, "Join the Mailing List", "Gold", main.open_signup)
	var af = _fold(p, "About and Legal", false, "What Svara is, and your rights")
	_note(af, "Svara is an instrument for contemplation, not a medical device.  © Svara. All rights reserved.")
	_button(af, "What is Svara?  [F1]", "", main.open_about)
	_button(af, "Legal and Rights", "", main.open_legal)

func _build_view_section(p: VBoxContainer) -> void:
	kiosk_btn = _toggle_button(p, "Gallery Mode  (kiosk, loops forever)", main.on_kiosk)
	_note(p, "Gallery Mode hides the panel, orbits the camera, loops the chakra journey and lets the music play: for an installation or a quiet evening.")
	proj_btn = _toggle_button(p, "Projector Mode  [F]", main.on_projector)
	_button(p, "Enter VR  (OpenXR, experimental)", "", main.on_vr)
	_button(p, "Zen Fullscreen  [H]", "", main.toggle_zen)
	motion_btn = _toggle_button(p, "Reduce Motion", main.on_reduce_motion)
	contrast_btn = _toggle_button(p, "High Contrast Interface", main.on_contrast)
	text_opt = _option(p, ["Text: Standard", "Text: Large  (115%)", "Text: Extra Large  (130%)"], 0, main.on_text_scale)
	lang_opt = _option(p, ["English", "Español", "Français", "Deutsch"], 0, main.on_language)
	_note(p, "Space strike  ·  K pause  ·  H hide  ·  N next figure  ·  D plate  ·  G pour  ·  L lore  ·  T day or night  ·  M medium  ·  J journey  ·  O loop  ·  V sing  ·  P capture  ·  C share card  ·  R record  ·  F projector")
	_note(p, "Tab with the keyboard to move between controls; arrow keys adjust sliders.")

# ------------------------------------------------------------------ public API
func set_readout(hz: float, chakra_name: String, theme_text: String) -> void:
	_target_hz = hz
	if name_label.text != chakra_name:
		name_label.text = chakra_name
		name_label.modulate.a = 0.0
		create_tween().tween_property(name_label, "modulate:a", 1.0, 0.45)
	if theme_label.text != theme_text:
		theme_label.text = theme_text
		theme_label.modulate.a = 0.0
		create_tween().tween_property(theme_label, "modulate:a", 1.0, 0.6)

func select_orb(idx: int) -> void:
	for i in range(orbs.size()):
		orbs[i].set_selected(i == idx)
	_set_sanskrit(idx)
	if idx >= 0 and motif != null:
		motif.kind = Lotus.KINDS[idx]
		motif.ink = CHAKRA_COLORS[idx].lightened(0.2)
		motif.queue_redraw()

# The Sanskrit name in Devanagari and transliteration, under the chakra name.
func _set_sanskrit(idx: int) -> void:
	var chakras: Array = main.lore_data.get("chakras", [])
	var t: String = ""
	if idx >= 0 and idx < chakras.size():
		var c: Dictionary = chakras[idx]
		t = "%s   %s   ·   %s   ·   %s" % [c.get("sanskrit_deva", ""), c.sanskrit, c.petals, c.get("element_modern", "")]
	if sans_label.text != t:
		sans_label.text = t
		sans_label.modulate.a = 0.0
		create_tween().tween_property(sans_label, "modulate:a", 1.0, 0.6)

# The round buttons (Pause, Day, Now playing) step aside after about 4.5 s without input, so the scene is clear,
# and come back on any input. They stay while paused or while Now playing is open.
const BTN_IDLE_S := 4.5
var _btn_idle: float = 0.0
var _btn_a: float = 1.0

var _zen_peek: float = 0.0

func _input(e: InputEvent) -> void:
	# in zen there are no buttons; one touch, click or key brings back pause, day and Now playing for a few seconds
	if _zen and (e is InputEventMouseButton or e is InputEventScreenTouch or e is InputEventKey) and e.is_pressed():
		_zen_peek = BTN_IDLE_S
	if e is InputEventMouseMotion or e is InputEventMouseButton or e is InputEventKey or e is InputEventScreenTouch or e is InputEventScreenDrag or e is InputEventMagnifyGesture or e is InputEventPanGesture:
		_btn_idle = 0.0

func _idle_buttons(delta: float) -> void:
	if top_bar == null:
		return
	_btn_idle += delta
	var hold: bool = _paused or (now_playing != null and now_playing.visible) or top_bar.get_global_rect().grow(8.0).has_point(top_bar.get_global_mouse_position())
	var want: float = 1.0 if (hold or _btn_idle < BTN_IDLE_S) else 0.0
	if _zen:
		_zen_peek = maxf(0.0, _zen_peek - delta)
		want = 1.0 if (_zen_peek > 0.0 or (now_playing != null and now_playing.visible)) else 0.0
	_btn_a = move_toward(_btn_a, want, delta * (4.0 if want > _btn_a else 1.2))
	top_bar.modulate.a = _btn_a
	var live: bool = _btn_a > 0.05
	for b in [np_btn, theme_btn, pause_btn]:
		if b != null:
			b.mouse_filter = Control.MOUSE_FILTER_STOP if live else Control.MOUSE_FILTER_IGNORE

func set_paused(on: bool) -> void:
	_paused = on
	pause_btn.tooltip_text = ("Resume" if on else "Pause") + "  [K]"
	pause_btn.queue_redraw()

func set_scale_items(items: Array) -> void:
	for i in range(orbs.size()):
		orbs[i].tooltip_text = "%s  ·  %.1f Hz\n%s" % [items[i].name, items[i].hz, items[i].theme]

func set_materials(is_liquid: bool, names: Array, selected: int) -> void:
	mat_title.text = "LIQUID MATERIALS" if is_liquid else "SAND MATERIALS"
	mat_opt.clear()
	for n in names:
		mat_opt.add_item(n)
	mat_opt.selected = selected

func set_journey(active: bool, status: String, progress: float) -> void:
	journey_btn.text = "End Journey" if active else "Begin Journey"
	journey_status.text = status
	journey_bar.visible = active
	journey_bar.value = progress

func set_sleep(active: bool, status: String) -> void:
	sleep_btn.text = "End Sleep Mode" if active else "Begin Sleep Mode"
	sleep_status.text = status

func set_sleep_veil(a: float, snap: bool = false) -> void:
	if sleep_veil == null:
		return
	var cur: float = sleep_veil.color.a
	sleep_veil.color.a = a if snap else lerpf(cur, a, 0.03)

func set_daily(idx: int, title: String, deva: String, sub: String, days: Array) -> void:
	if daily_card == null:
		return
	var col: Color = CHAKRA_COLORS[idx].lightened(0.2)
	daily_name.text = title
	daily_name.add_theme_color_override("font_color", col)
	daily_name.tooltip_text = deva
	daily_deva.text = deva
	daily_sub.text = sub
	var s: String = ""
	for d in days:
		s += "●" if d else "○"
		s += " "
	daily_dots.text = s.strip_edges()
	daily_dots.add_theme_color_override("font_color", col)

func set_loop(text: String, recording: bool, has_layers: bool) -> void:
	loop_status.text = text
	loop_btn.text = "Cancel Recording" if recording else "Record a Layer  [O]"
	loop_bar.visible = recording or has_layers

func set_loop_progress(v: float) -> void:
	loop_bar.value = v

func set_session(active: bool, status: String) -> void:
	sess_btn.text = "End Session" if active else "Begin Session"
	sess_status.text = status

func set_focus(active: bool, status: String) -> void:
	focus_btn.text = "End Focus" if active else "Begin Focus"
	focus_status.text = status

# The rail's Focus chip: show the Calm tab, scrolled to the top where Focus is
func open_focus() -> void:
	open_fold(focus_fold, 2)

func set_sit(active: bool, status: String) -> void:
	sit_btn.text = "End Stillness" if active else "Begin Stillness"
	sit_status.text = status

func show_affirmation(hour_text: String, text: String) -> void:
	affirm_hour.text = hour_text.to_upper()
	affirm_text.text = text
	if _affirm_tw != null:
		_affirm_tw.kill()
	_affirm_tw = create_tween()
	_affirm_tw.tween_property(affirm_box, "modulate:a", 1.0, 3.0)
	_affirm_tw.tween_interval(9.0)
	_affirm_tw.tween_property(affirm_box, "modulate:a", 0.0, 3.0)

func show_now(text: String) -> void:
	now_label.text = text
	if _now_tw != null:
		_now_tw.kill()
	_now_tw = create_tween()
	_now_tw.tween_property(now_label, "modulate:a", 0.9, 1.6)
	_now_tw.tween_interval(5.0)
	_now_tw.tween_property(now_label, "modulate:a", 0.0, 1.6)

func set_scene_now(i: int) -> void:
	scene_rail.sync(i)

func set_looks(fig: int, plate_on: bool) -> void:
	look_rail.get_script().plate_round = main.plate_shown == 2
	look_rail.focus_on = main.focus_active
	look_rail.sync(fig, plate_on)
	if fig_gallery != null and fig_gallery.visible:
		fig_gallery.refresh(fig, look_rail.pins)

func toggle_gallery() -> void:
	if fig_gallery.visible:
		close_gallery()
		return
	fig_gallery.refresh(fig_opt.selected, look_rail.pins)
	fig_gallery.get_parent().move_child(fig_gallery, -1)      # above the scene and music rails
	fig_gallery.visible = true
	look_rail.set_gallery_open(true)

func close_gallery() -> void:
	fig_gallery.visible = false
	look_rail.set_gallery_open(false)

# The current line dissolves while the new one settles in its place.
func show_quote(text: String, by: String) -> void:
	var delay: float = 0.0
	for c in quote_box.get_children():
		if not c.leaving:
			c.leave()
			delay = 1.9
	var line := QuoteLine.new()
	line.day = main._is_day()
	quote_box.add_child(line)
	line.setup(text, by, delay)

func set_quote_alpha(a: float) -> void:
	quote_box.modulate.a = a

func set_caption(text: String, alpha: float) -> void:
	if caption_label.text != text:
		caption_label.text = text
	caption_label.modulate.a = clampf(alpha, 0.0, 1.0)

func set_record_state(active: bool, secs: float) -> void:
	var txt: String = "Stop Recording" if active else "Record WAV  [R]"
	record_btn.text = txt
	dock_record_btn.text = "● Stop" if active else "Record"
	record_time.text = ("Recording  %d:%02d" % [int(secs) / 60, int(secs) % 60]) if active else ""
	record_time.visible = active

func set_audio_in(level: float, hz: float, active: bool) -> void:
	audio_in_meter.value = level
	audio_in_label.text = ("Listening  ·  %.0f Hz  ·  level %d%%" % [hz, int(level * 100.0)]) if active else ""

func set_breath(text: String, level: float, visible_now: bool) -> void:
	breath_label.visible = visible_now
	breath_label.text = text
	breath_label.modulate.a = 0.35 + 0.55 * level

func set_preset_names(names: Array, selected: int = 0) -> void:
	preset_opt.clear()
	if names.is_empty():
		preset_opt.add_item("(nothing saved yet)")
	for n in names:
		preset_opt.add_item(n)
	preset_opt.selected = clampi(selected, 0, max(0, preset_opt.item_count - 1))

# High contrast: lift every muted label towards white (and restore it again)
func set_high_contrast(on: bool) -> void:
	_walk_contrast(panel, on)
	_walk_contrast(dock, on)
	_walk_contrast(zen_hint, on)

func _walk_contrast(n: Node, on: bool) -> void:
	if n is Label:
		var l: Label = n
		if not l.has_meta("hc_orig"):
			l.set_meta("hc_orig", l.get_theme_color("font_color"))
		var orig: Color = l.get_meta("hc_orig")
		l.add_theme_color_override("font_color", orig.lerp(Color(1, 1, 1), 0.6) if on else orig)
	for c in n.get_children():
		_walk_contrast(c, on)

func set_music_status(text: String) -> void:
	music_status.text = text

func set_film_status(text: String) -> void:
	film_status.text = text
	film_status.visible = text != ""

func set_zen(on: bool) -> void:
	_zen = on
	var tw = create_tween().set_parallel(true)
	tw.tween_property(panel, "position:x", -PANEL_W - 60.0 if on else 24.0, 0.55).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)
	tw.tween_property(panel, "modulate:a", 0.0 if on else 1.0, 0.4)
	tw.tween_property(dock, "modulate:a", 0.0 if on else 1.0, 0.4)
	tw.tween_property(look_rail, "modulate:a", 0.0 if on else 1.0, 0.4)
	if on and fig_gallery != null:
		close_gallery()
	tw.tween_property(scene_rail, "modulate:a", 0.0 if on else 1.0, 0.4)
	tw.tween_property(music_rail, "modulate:a", 0.0 if on else 1.0, 0.4)
	if on:
		_zen_peek = 0.0
		tw.chain().tween_callback(func():
			dock.visible = not _zen
			for r in [look_rail, scene_rail, music_rail]:      # nothing is left on screen to click
				r.visible = not _zen)
	else:
		dock.visible = true
		for r in [look_rail, scene_rail, music_rail]:
			r.visible = true
	if on:
		_zen_timer = 4.5
	else:
		_zen_timer = 0.0

func toast(msg: String) -> void:
	toast_label.text = msg
	if _toast_tween != null:
		_toast_tween.kill()
	_toast_tween = create_tween()
	_toast_tween.tween_property(toast_panel, "modulate:a", 1.0, 0.25)
	_toast_tween.tween_interval(3.2)
	_toast_tween.tween_property(toast_panel, "modulate:a", 0.0, 0.8)

func nudge_zen_hint() -> void:
	if _zen:
		_zen_timer = 2.5

func _process(delta: float) -> void:
	_idle_buttons(delta)
	_disp_hz = lerp(_disp_hz, _target_hz, clamp(delta * 9.0, 0.0, 1.0))
	if absf(_disp_hz - _target_hz) < 0.05:
		_disp_hz = _target_hz
	hz_label.text = "%.1f" % _disp_hz
	# Zen hint fades after a few seconds, reappears on mouse movement
	var want: float = 0.0
	if _zen and _zen_timer > 0.0:
		_zen_timer -= delta
		want = clamp(_zen_timer / 0.8, 0.0, 1.0)
	zen_hint.modulate.a = lerp(zen_hint.modulate.a, want, clamp(delta * 6.0, 0.0, 1.0))
