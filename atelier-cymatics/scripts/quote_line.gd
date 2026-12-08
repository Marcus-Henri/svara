extends VBoxContainer
# One quote on screen: the line, a gold hairline that draws in with a glint crossing it, and the by-line.
# Several can share the quote box, so the old line dissolves while the new one settles (see quote_settle.gd).

const Settle = preload("res://scripts/quote_settle.gd")
const T = preload("res://scripts/atelier_theme.gd")

const HAIR_W := 76.0

var leaving: bool = false
var day: bool = false              # set before setup(): daylight gets a pale halo instead of a dark one
var _born: float = 0.0
var _gone: float = -1.0
var _hair_i: int = 0
var _fx_text: RichTextEffect
var _fx_by: RichTextEffect
var _hair: Control
var _glint: TextureRect

static func _now() -> float:
	return Time.get_ticks_msec() / 1000.0

func setup(text: String, by: String, delay: float) -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	anchor_right = 1.0
	add_theme_constant_override("separation", 0)
	_born = _now() + delay
	var words: PackedInt32Array = Settle.words_of(text)
	var n: int = (words[words.size() - 1] + 1) if words.size() > 0 else 0
	_hair_i = n + 1

	_fx_text = Settle.new()
	_fx_text.born = _born
	_fx_text.word_of = words
	add_child(_rich(text, T.serif_italic(), 24, Color(0.20, 0.16, 0.10) if day else T.IVORY, _fx_text))

	_hair = Control.new()
	_hair.custom_minimum_size = Vector2(HAIR_W, 15.0)
	_hair.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_hair.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hair.clip_contents = true
	var line := TextureRect.new()
	line.texture = _band(Color(0.84, 0.70, 0.37, 0.8))
	line.position = Vector2(0.0, 14.0)
	line.size = Vector2(HAIR_W, 1.0)
	line.stretch_mode = TextureRect.STRETCH_SCALE
	line.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	line.pivot_offset = Vector2(HAIR_W * 0.5, 0.0)
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	line.name = "Line"
	_hair.add_child(line)
	_glint = TextureRect.new()
	_glint.texture = _band(Color(1.0, 0.95, 0.82, 0.95))
	_glint.size = Vector2(HAIR_W * 0.34, 1.0)
	_glint.position = Vector2(-HAIR_W * 0.34, 14.0)
	_glint.stretch_mode = TextureRect.STRETCH_SCALE
	_glint.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_glint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hair.add_child(_glint)
	add_child(_hair)

	var gap := Control.new()
	gap.custom_minimum_size = Vector2(0.0, 9.0)
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(gap)

	_fx_by = Settle.new()
	_fx_by.born = _born
	_fx_by.fixed_index = n + 3
	_fx_by.warm = false
	var rb := _rich(by.to_upper(), null, 12, Color(0.52, 0.38, 0.13) if day else T.GOLD, _fx_by)
	add_child(rb)
	_process(0.0)

func leave() -> void:
	if leaving:
		return
	leaving = true
	_gone = _now()
	_fx_text.gone = _gone
	_fx_by.gone = _gone

func _rich(text: String, font: Font, px: int, col: Color, fx: RichTextEffect) -> RichTextLabel:
	var r := RichTextLabel.new()
	r.bbcode_enabled = true
	r.fit_content = true
	r.scroll_active = false
	r.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if font != null:
		r.add_theme_font_override("normal_font", font)
	r.add_theme_font_size_override("normal_font_size", px)
	r.add_theme_color_override("default_color", col)
	# a soft halo behind the words: dark at night, pale by day so the letters stay crisp on a light sky
	r.add_theme_color_override("font_shadow_color", Color(1.0, 0.98, 0.92, 0.7) if day else Color(0, 0, 0, 0.55))
	r.add_theme_constant_override("shadow_outline_size", 10)
	r.install_effect(fx)
	r.text = "[center][settle]" + text.replace("[", "[lb]") + "[/settle][/center]"
	return r

# a horizontal band that fades out at both ends
static func _band(col: Color) -> GradientTexture2D:
	var g := Gradient.new()
	g.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	g.colors = PackedColorArray([Color(col, 0.0), col, Color(col, 0.0)])
	var tex := GradientTexture2D.new()
	tex.gradient = g
	tex.width = 64
	tex.height = 1
	return tex

func _process(_delta: float) -> void:
	var now: float = _now()
	var t: float = now - _born - _hair_i * 0.095
	var k: float = smoothstep(0.0, 2.4, t)
	var o: float = smoothstep(0.0, 3.4, now - _gone) if _gone >= 0.0 else 0.0
	var line: TextureRect = _hair.get_node("Line")
	line.scale.x = smoothstep(0.0, 3.2, t)
	_hair.modulate.a = k * (1.0 - o)
	var g: float = clampf((t - 1.8) / 2.8, 0.0, 1.0)
	g = g * g * (3.0 - 2.0 * g)
	_glint.position.x = lerpf(-HAIR_W * 0.34, HAIR_W, g)
	if _gone >= 0.0 and now - _gone > 6.0:
		queue_free()
