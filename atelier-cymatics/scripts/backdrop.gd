extends CanvasLayer
# Studio backdrop whose colour follows the sounding frequency (low = ember red,
# high = violet, like the chakra scale). Lives behind the 3D scene via BG_CANVAS.


var rect: ColorRect
var mat: ShaderMaterial
var hue: float = 0.09
var target_hue: float = 0.09
var sat: float = 0.80
var breath: float = 0.0
var energy: float = 0.0
var reactive: bool = true
var reduced_motion: bool = false
var mandala: float = 1.0
var day: float = 0.0               # target: 0 night, 1 daylight
var _day_cur: float = 0.0
var centre_y: float = 0.52         # where the mandala sits; follows the plate down while a quote shows
var petal_target: float = 12.0   # petals of the sounding chakra's lotus (4, 6, 10, 12, 16, 2, 24)
var _pet_a: float = 12.0
var _pet_b: float = 12.0
var _pet_mix: float = 1.0
var _time: float = 0.0
var fig_amt: float = 1.0           # strength of the sacred figure
var fig_size: float = 0.86
var hero: float = 1.0              # 1 while the cymatic plate is away
var reson: float = 0.0
var modes: Vector4 = Vector4(2.0, 5.0, 2.0, 5.0)
var mode_mix: float = 0.0
var stars: float = 0.6
var _fig_a: int = 1                # 0 none, 1 Flower of Life, 2 Metatron's Cube, 3 Infinity, 4 Golden tunnel, 5 Gold filigree
var _fig_b: int = 1
var _fig_mix: float = 0.0
var gas: Node                      # coloured gas clouds (scripts/gas_clouds.gd)
var gas_amt: float = 0.7
var plate_ring: Dictionary = {}    # where the smoke comes from while the plate is showing: {c, r, shape}; empty when the plate is away
var _ll_vp: SubViewport            # the figure's lines, drawn small, so the smoke can be breathed out of them and lit by them
var _ll_mat: ShaderMaterial
var _ll_t: float = 0.0
const LINE_KEYS := ["glow_color", "veil_color", "edge_color", "energy", "t", "motion", "breath", "petals", "mandala", "day", "centre",
	"geo", "geo_amt", "stars_amt", "hero", "fig_size", "reson", "modes", "mode_mix", "astro", "astro2", "weather", "star_hover", "sky_event", "wish_tap", "hourglass"]
var sky_event: Vector4 = Vector4.ZERO
var wish_tap: Vector4 = Vector4(0.5, 0.3, 99.0, 0.0)
var hourglass: Vector4 = Vector4.ZERO
var weather: Vector4 = Vector4(0.35, 0.25, 0.35, 0.0)
var star_hover: float = 0.0
var _astro_t: float = 0.0
var _astro_vec: Vector4 = Vector4(0.054, 0.25, 0.0, -0.15)
var _astro2_vec: Vector4 = Vector4(0.94, 0.0, 0.0, 0.0)
var living_sky: bool = false

static func compute_astro_info() -> Dictionary:
	# Real astronomical lunar phase + seasonal sky + meteor showers from system clock
	var synodic_sec: float = 29.530588853 * 86400.0
	var epoch_sec: float = 947182440.0
	var phase: float = fposmod((Time.get_unix_time_from_system() - epoch_sec) / synodic_sec, 1.0)
	var age_days: float = phase * 29.530588853
	var illum: int = int(round((1.0 - cos(phase * TAU)) * 50.0))
	var elong: float = minf(phase, 1.0 - phase)
	var day_covis: float = clampf(minf((elong - 0.03) / 0.07, (0.47 - elong) / 0.07), 0.0, 1.0)
	var dt := Time.get_datetime_dict_from_system(false)
	var hr: float = float(dt.get("hour", 12)) + float(dt.get("minute", 0)) / 60.0
	var sun_off: float = clampf(((hr - 12.0) / 6.0) * 0.28, -0.32, 0.32)
	var d_dir: float = 1.0 if phase < 0.5 else -1.0
	var moon_off: float = clampf(-0.18 * d_dir + 0.14 * sin(phase * TAU), -0.32, 0.32)
	var m: int = int(dt.get("month", 1))
	var d: int = int(dt.get("day", 1))
	var doy: float = float((m - 1) * 30 + d)
	var year_frac: float = clampf(doy / 365.0, 0.0, 1.0)
	var meteor_amt: float = 0.0
	var shower_name: String = ""
	if m == 12 and d >= 10 and d <= 16:
		meteor_amt = 1.0; shower_name = "Geminids"
	elif m == 8 and d >= 9 and d <= 15:
		meteor_amt = 1.0; shower_name = "Perseids"
	elif m == 1 and d >= 1 and d <= 5:
		meteor_amt = 0.8; shower_name = "Quadrantids"
	elif m == 4 and d >= 20 and d <= 24:
		meteor_amt = 0.7; shower_name = "Lyrids"
	elif m == 10 and d >= 19 and d <= 23:
		meteor_amt = 0.7; shower_name = "Orionids"
	var full_moon_halo: float = clampf(1.0 - absf(phase - 0.5) / 0.06, 0.0, 1.0)
	var solstice_tint: float = 0.0
	var seasonal_event: String = ""
	if m == 12 and d >= 20 and d <= 22:
		solstice_tint = 1.0; seasonal_event = "Winter Solstice"
	elif m == 6 and d >= 20 and d <= 22:
		solstice_tint = 1.0; seasonal_event = "Summer Solstice"
	elif m == 3 and d >= 19 and d <= 21:
		solstice_tint = 0.7; seasonal_event = "Vernal Equinox"
	elif m == 9 and d >= 21 and d <= 23:
		solstice_tint = 0.7; seasonal_event = "Autumnal Equinox"
	var phase_name: String = "New Moon"
	if phase < 0.03 or phase > 0.97: phase_name = "New Moon"
	elif phase < 0.22: phase_name = "Waxing Crescent"
	elif phase < 0.28: phase_name = "First Quarter"
	elif phase < 0.47: phase_name = "Waxing Gibbous"
	elif phase < 0.53: phase_name = "Full Moon"
	elif phase < 0.72: phase_name = "Waning Gibbous"
	elif phase < 0.78: phase_name = "Last Quarter"
	else: phase_name = "Waning Crescent"
	var constellation: String = "Orion & Taurus"
	if year_frac >= 0.19 and year_frac < 0.44: constellation = "Leo"
	elif year_frac >= 0.44 and year_frac < 0.69: constellation = "Cygnus"
	elif year_frac >= 0.69 and year_frac < 0.91: constellation = "Cassiopeia"
	var living_day: float = 0.0
	if hr >= 5.5 and hr < 8.5:
		living_day = clampf((hr - 5.5) / 3.0, 0.0, 1.0)
	elif hr >= 8.5 and hr < 17.5:
		living_day = 1.0
	elif hr >= 17.5 and hr < 20.5:
		living_day = clampf(1.0 - (hr - 17.5) / 3.0, 0.0, 1.0)
	return {
		"v1": Vector4(phase, day_covis, sun_off, moon_off),
		"v2": Vector4(year_frac, meteor_amt, full_moon_halo, solstice_tint),
		"phase": phase, "age_days": age_days, "illum": illum, "day_covis": day_covis,
		"phase_name": phase_name, "constellation": constellation,
		"shower_name": shower_name, "seasonal_event": seasonal_event, "living_day": living_day,
	}

static func _compute_astro() -> Vector4:
	return compute_astro_info().v1

func set_figure(i: int) -> void:
	if i == _fig_b:
		return
	if _fig_mix >= 0.5:
		_fig_a = _fig_b
	_fig_b = i
	_fig_mix = 0.0001

func _init() -> void:
	layer = -5
	rect = ColorRect.new()
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mat = ShaderMaterial.new()
	mat.shader = load("res://shaders/backdrop.gdshader")
	rect.material = mat
	add_child(rect)
	gas = load("res://scripts/gas_clouds.gd").new()
	add_child(gas)
	_ll_vp = SubViewport.new()
	_ll_vp.size = Vector2i(640, 360)
	_ll_vp.disable_3d = true
	_ll_vp.transparent_bg = false
	_ll_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	var llr := ColorRect.new()
	llr.set_anchors_preset(Control.PRESET_FULL_RECT)
	_ll_mat = ShaderMaterial.new()
	_ll_mat.shader = mat.shader
	_ll_mat.set_shader_parameter("line_pass", 1.0)
	llr.material = _ll_mat
	_ll_vp.add_child(llr)
	add_child(_ll_vp)
	mat.set_shader_parameter("lines_tex", _ll_vp.get_texture())
	if ResourceLoader.exists("res://assets/geisha-svara.jpg"):
		mat.set_shader_parameter("geisha_tex", load("res://assets/geisha-svara.jpg"))
		mat.set_shader_parameter("geisha_ready", 1.0)
	if ResourceLoader.exists("res://assets/geisha-svara-smile.jpg"):
		mat.set_shader_parameter("geisha_tex2", load("res://assets/geisha-svara-smile.jpg"))
		mat.set_shader_parameter("geisha_ready2", 1.0)
	for pair in [
		["res://assets/g800-frame.webp", "g800_frame_tex", "g800_frame_ready"],
		["res://assets/cloud-vistas-day.jpg", "cloud_vistas_tex", "cloud_vistas_ready"],
		["res://assets/kyoto-atelier.jpg", "kyoto_atelier_tex", "kyoto_atelier_ready"],
		["res://assets/library-rain-frame.webp", "library_frame_tex", "library_frame_ready"],
		["res://assets/sandglass-filigree.jpg", "hg_filigree_tex", "hg_filigree_ready"],
	]:
		if ResourceLoader.exists(pair[0]):
			mat.set_shader_parameter(pair[1], load(pair[0]))
			mat.set_shader_parameter(pair[2], 1.0)
	_apply(0.0)

# Colour language: the seven chakra colours, red to violet, matched to the seven notes
# C D E F G A B (C = 256 Hz, scientific pitch). Chakra selections use their jewel
# colour directly; free sweeps and music use the pitch-class colour of the sounding note.
const CHAKRA_HUE = [0.000, 0.072, 0.150, 0.360, 0.585, 0.690, 0.775]
const SEMI_AT = [0.0, 2.0, 4.0, 5.0, 7.0, 9.0, 11.0, 12.0]
const REF_C_HZ: float = 256.0

static func chakra_hue(pos: float) -> float:
	# pos is a fractional chakra index 0..6 (blends between neighbouring jewels)
	var p: float = clampf(pos, 0.0, 6.0)
	var i: int = mini(int(floorf(p)), 5)
	return lerpf(CHAKRA_HUE[i], CHAKRA_HUE[i + 1], p - float(i))

static func pitch_hue(hz: float) -> float:
	var semis: float = fposmod(12.0 * log(maxf(hz, 20.0) / REF_C_HZ) / log(2.0), 12.0)
	for i in range(SEMI_AT.size() - 1):
		if semis <= SEMI_AT[i + 1]:
			var t: float = (semis - SEMI_AT[i]) / (SEMI_AT[i + 1] - SEMI_AT[i])
			var a: float = CHAKRA_HUE[i]
			var b: float = CHAKRA_HUE[i + 1] if i < 6 else 1.0
			return fposmod(lerpf(a, b, t), 1.0)
	return 0.0

func set_hue(h: float) -> void:
	target_hue = fposmod(h, 1.0)

func set_breath(b: float) -> void:
	breath = lerpf(breath, clampf(b, 0.0, 1.0), 0.1)

func set_energy(e: float) -> void:
	energy = lerpf(energy, clampf(e, 0.0, 1.5), 0.12)

func clone_for(vp: SubViewport) -> void:
	var c = CanvasLayer.new()
	c.layer = -5
	var r = ColorRect.new()
	r.set_anchors_preset(Control.PRESET_FULL_RECT)
	r.material = mat
	c.add_child(r)
	vp.add_child(c)
	return

func _process(delta: float) -> void:
	_time += delta
	var dh: float = target_hue - hue
	if dh > 0.5:
		dh -= 1.0
	elif dh < -0.5:
		dh += 1.0
	hue = fposmod(hue + dh * clampf(delta * 1.6, 0.0, 1.0), 1.0)
	# crossfade between lotus petal counts
	if not is_equal_approx(petal_target, _pet_b):
		if _pet_mix >= 0.5:
			_pet_a = _pet_b
		_pet_b = petal_target
		_pet_mix = 0.0
	if _pet_mix < 1.0:
		_pet_mix = minf(1.0, _pet_mix + delta / 1.8)
		if _pet_mix >= 1.0:
			_pet_a = _pet_b
	if _fig_mix > 0.0:
		_fig_mix = minf(1.0, _fig_mix + delta / 3.5)
		if _fig_mix >= 1.0:
			_fig_a = _fig_b
			_fig_mix = 0.0
	if gas != null:
		gas.amt = gas_amt
		gas.reduced_motion = reduced_motion
		var vs: Vector2 = get_viewport().get_visible_rect().size if is_inside_tree() else Vector2(16, 9)
		# a third of the screen's size is plenty for a lines pass
		_ll_t -= delta
		if _ll_t <= 0.0:
			_ll_t = 0.5
			var want := Vector2i(maxi(int(vs.x / 3.0), 64), maxi(int(vs.y / 3.0), 36))
			if _ll_vp.size != want:
				_ll_vp.size = want
		if not plate_ring.is_empty():
			gas.ring_c = plate_ring.c
			gas.ring_r = plate_ring.r
			gas.ring_shape = plate_ring.shape
		else:
			gas.ring_c = Vector2(0.5, centre_y)
			gas.ring_r = Vector2.ONE * 0.36 * fig_size
			gas.ring_shape = 1.0
		gas.lines_tex = _ll_vp.get_texture()
		gas.lines_on = gas_amt > 0.001
		gas.step(delta, hue if reactive else 0.09, sat if reactive else 0.30, Vector2(0.5, centre_y), vs.x / maxf(vs.y, 1.0))
	_apply(delta)

func _apply(_delta: float) -> void:
	var h: float = hue if reactive else 0.09
	var s: float = sat if reactive else 0.30
	mat.set_shader_parameter("glow_color", Color.from_hsv(h, s, 0.25))
	mat.set_shader_parameter("veil_color", Color.from_hsv(fposmod(h + 0.04, 1.0), s * 0.9, 0.30))
	mat.set_shader_parameter("edge_color", Color.from_hsv(h, 0.65, 0.045))
	mat.set_shader_parameter("energy", energy * (0.4 if reduced_motion else 1.0))
	mat.set_shader_parameter("t", _time)
	mat.set_shader_parameter("motion", 0.0 if reduced_motion else 1.0)
	mat.set_shader_parameter("breath", breath)
	mat.set_shader_parameter("petals", Vector3(_pet_a, _pet_b, _pet_mix * _pet_mix * (3.0 - 2.0 * _pet_mix)))
	mat.set_shader_parameter("mandala", 0.0 if reduced_motion else mandala)
	_day_cur = lerpf(_day_cur, day, clampf(_delta * 2.5, 0.0, 1.0))
	mat.set_shader_parameter("day", _day_cur)
	mat.set_shader_parameter("centre", Vector2(0.5, centre_y))
	mat.set_shader_parameter("geo", Vector3(float(_fig_a), float(_fig_b), _fig_mix * _fig_mix * (3.0 - 2.0 * _fig_mix)))
	mat.set_shader_parameter("geo_amt", 0.0 if reduced_motion else fig_amt)
	mat.set_shader_parameter("stars_amt", stars * (1.0 - _day_cur))
	mat.set_shader_parameter("hero", hero)
	mat.set_shader_parameter("fig_size", fig_size)
	mat.set_shader_parameter("reson", 0.0 if reduced_motion else reson)
	mat.set_shader_parameter("modes", modes)
	mat.set_shader_parameter("mode_mix", mode_mix)
	_astro_t -= _delta
	if _astro_t <= 0.0:
		_astro_t = 30.0
		var ai: Dictionary = compute_astro_info()
		_astro_vec = ai.v1
		_astro2_vec = ai.v2
		if living_sky:
			day = ai.living_day
	mat.set_shader_parameter("astro", _astro_vec)
	mat.set_shader_parameter("astro2", _astro2_vec)
	weather.w = maxf(0.0, weather.w - _delta * 0.55)
	mat.set_shader_parameter("weather", weather)
	mat.set_shader_parameter("star_hover", star_hover)
	mat.set_shader_parameter("sky_event", sky_event)
	if wish_tap.w > 0.0 and wish_tap.z < 13.0:
		wish_tap.z += _delta
	mat.set_shader_parameter("wish_tap", wish_tap)
	mat.set_shader_parameter("hourglass", hourglass)
	var gt: Texture2D = gas.current() if gas != null else null
	mat.set_shader_parameter("gas_amt", gas_amt if gt != null else 0.0)
	if gt != null:
		mat.set_shader_parameter("gas_tex", gt)
	for k in LINE_KEYS:
		_ll_mat.set_shader_parameter(k, mat.get_shader_parameter(k))
