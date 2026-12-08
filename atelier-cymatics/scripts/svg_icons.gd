extends RefCounted
# The shared Svara icon set: the same SVG drawings as the web app (atelier-web/js/icons.js),
# kept in icon_set.gd as plain strings so they ship inside the exported app.
# Each icon is rendered once, white, at twice its drawn size, and tinted when it is drawn.

const IconSet = preload("res://scripts/icon_set.gd")

static var _cache: Dictionary = {}

static func has_icon(key: String) -> bool:
	return IconSet.ICONS.has(key)

static func texture(key: String, px: int) -> Texture2D:
	var ck: String = key + "@" + str(px)
	if _cache.has(ck):
		return _cache[ck]
	var tex: Texture2D = null
	if IconSet.ICONS.has(key):
		var svg: String = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"1.35\" stroke-linecap=\"round\" stroke-linejoin=\"round\">" \
			+ String(IconSet.ICONS[key]).replace("currentColor", "#ffffff") + "</svg>"
		var img := Image.new()
		if img.load_svg_from_string(svg, float(px) / 24.0) == OK:
			tex = ImageTexture.create_from_image(img)
	_cache[ck] = tex
	return tex

# Draws the icon centred in the control, tinted with col. Returns false when there is no such icon.
static func draw(ctrl: Control, key: String, col: Color, size_px: float = 22.0) -> bool:
	var tex: Texture2D = texture(key, int(round(size_px * 2.0)))
	if tex == null:
		return false
	var r := Rect2((ctrl.size - Vector2(size_px, size_px)) * 0.5, Vector2(size_px, size_px))
	ctrl.draw_texture_rect(tex, r, false, col)
	return true

# Draws the icon centred on a point inside the control.
static func draw_at(ctrl: Control, key: String, col: Color, centre: Vector2, size_px: float = 22.0) -> bool:
	var tex: Texture2D = texture(key, int(round(size_px * 2.0)))
	if tex == null:
		return false
	ctrl.draw_texture_rect(tex, Rect2(centre - Vector2(size_px, size_px) * 0.5, Vector2(size_px, size_px)), false, col)
	return true
