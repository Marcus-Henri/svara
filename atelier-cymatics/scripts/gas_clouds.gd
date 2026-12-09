extends Node
# Svara (desktop): coloured gas clouds behind the mandala, a slow fluid that breathes with the music.
# The solver runs on the GPU (shaders/gas_fluid.glsl), the same passes as the web edition's js/gas.js, which is adapted
# from WebGL-Fluid-Simulation by Pavel Dobryakov (MIT). The web listens through Meyda; here a spectrum analyser on the
# Master bus gives the same four things: loudness, the bass, note onsets and the sounding pitch class.

const SIM := Vector2i(160, 90)
const DYE := Vector2i(512, 288)
const DYE_FADE := 0.8
const VEL_FADE := 0.35
const PRESSURE := 0.8
const ITER := 16
const SPLAT_FORCE := 900.0

var amt: float = 0.7                  # 0 turns the clouds off
var paused: bool = false
var reduced_motion: bool = false
var ready_ok: bool = false
var tex: Array = []                   # two Texture2DRD: the dye ping-pong pair, for the backdrop to sample

var rd: RenderingDevice
var _shader: RID
var _pipe: RID
var _set: RID
var _imgs: Array = []
var _velflip := 0
var _dyeflip := 0
var _presflip := 0

# drive, from the music
var level := 0.0
var bass := 0.0
var onset := false
var pc := -1
var _curl := 12.0
var _puff_t := 0.6
var _onset_cool := 0.0
var _ang := 0.0
var _n := 0
var _an: AudioEffectSpectrumAnalyzerInstance
var _an_t := 0.0
var _prev_bands: PackedFloat32Array = PackedFloat32Array()
var _flux_mean := 0.01
var _dbg := OS.get_cmdline_user_args().has("--gas-debug")
var _dbg_n := 0

func _ready() -> void:
	rd = RenderingServer.get_rendering_device()
	if rd == null:
		return
	tex = [Texture2DRD.new(), Texture2DRD.new()]
	_ang = randf() * TAU
	RenderingServer.call_on_render_thread(_init_rt)
	_attach_analyser()

func _attach_analyser() -> void:
	var bus := AudioServer.get_bus_index("Master")
	for i in range(AudioServer.get_bus_effect_count(bus)):
		if AudioServer.get_bus_effect(bus, i) is AudioEffectSpectrumAnalyzer:
			_an = AudioServer.get_bus_effect_instance(bus, i)
			return
	var fx := AudioEffectSpectrumAnalyzer.new()
	fx.fft_size = AudioEffectSpectrumAnalyzer.FFT_SIZE_2048
	AudioServer.add_bus_effect(bus, fx)
	_an = AudioServer.get_bus_effect_instance(bus, AudioServer.get_bus_effect_count(bus) - 1)

func _image(size: Vector2i) -> RID:
	var f := RDTextureFormat.new()
	f.width = size.x
	f.height = size.y
	f.format = RenderingDevice.DATA_FORMAT_R16G16B16A16_SFLOAT
	f.usage_bits = RenderingDevice.TEXTURE_USAGE_STORAGE_BIT | RenderingDevice.TEXTURE_USAGE_SAMPLING_BIT | RenderingDevice.TEXTURE_USAGE_CAN_UPDATE_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_TO_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_FROM_BIT
	var r := rd.texture_create(f, RDTextureView.new())
	rd.texture_clear(r, Color(0, 0, 0, 0), 0, 1, 0, 1)
	return r

func _init_rt() -> void:
	var file = load("res://shaders/gas_fluid.glsl")
	if file == null:
		push_warning("gas clouds: shader missing")
		return
	_shader = rd.shader_create_from_spirv(file.get_spirv())
	if not _shader.is_valid():
		push_warning("gas clouds: shader did not compile")
		return
	_pipe = rd.compute_pipeline_create(_shader)
	# vel0, vel1, pres0, pres1, aux, dye0, dye1
	_imgs = [_image(SIM), _image(SIM), _image(SIM), _image(SIM), _image(SIM), _image(DYE), _image(DYE)]
	var us: Array[RDUniform] = []
	for i in range(_imgs.size()):
		var u := RDUniform.new()
		u.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE
		u.binding = i
		u.add_id(_imgs[i])
		us.append(u)
	_set = rd.uniform_set_create(us, _shader, 0)
	tex[0].texture_rd_rid = _imgs[5]
	tex[1].texture_rd_rid = _imgs[6]
	ready_ok = true

# the texture that holds the clouds as they are now
func current() -> Texture2D:
	return tex[_dyeflip] if ready_ok else null

func _pc(mode: int, dt: float, diss: float, extra: Array) -> PackedByteArray:
	var a := PackedFloat32Array([float(mode), float(_velflip), float(_dyeflip), float(_presflip), dt, diss, _curl, 1.0,
		0.0, 0.0, 0.0, PRESSURE, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0])
	for k in range(0, extra.size(), 2):
		a[int(extra[k])] = float(extra[k + 1])
	return a.to_byte_array()

func _listen(delta: float) -> void:
	_an_t += delta
	if _an == null or _an_t < 1.0 / 30.0:
		return
	_an_t = 0.0
	var M := AudioEffectSpectrumAnalyzerInstance.MAGNITUDE_AVERAGE
	var tot := _an.get_magnitude_for_frequency_range(20.0, 8000.0, M).length()
	var low := _an.get_magnitude_for_frequency_range(20.0, 250.0, M).length()
	level = lerpf(level, clampf(tot * 9.0, 0.0, 1.0), 0.25)
	bass = lerpf(bass, clampf(low / maxf(tot, 1e-5) * 1.4, 0.0, 1.0), 0.1)
	# spectral flux over 24 log bands: a jump means a note has landed
	var bands := PackedFloat32Array()
	bands.resize(24)
	var flux := 0.0
	for i in range(24):
		var f0 := 60.0 * pow(2.0, float(i) / 3.4)
		var mag := _an.get_magnitude_for_frequency_range(f0, f0 * 1.226, M).length()
		bands[i] = mag
		if _prev_bands.size() == 24:
			flux += maxf(0.0, mag - _prev_bands[i])
	_prev_bands = bands
	if flux > _flux_mean * 1.8 + 0.0004 and tot > 0.002:
		onset = true
	_flux_mean = lerpf(_flux_mean, flux, 0.06)
	# pitch class: fold three octaves of semitones onto twelve
	var best := -1
	var bv := 0.0
	var sum := 0.0
	for n in range(12):
		var s := 0.0
		for o in range(3):
			var hz := 130.81 * pow(2.0, float(o) + float(n) / 12.0)
			s += _an.get_magnitude_for_frequency_range(hz * 0.9715, hz * 1.0293, M).length()
		sum += s
		if s > bv:
			bv = s
			best = n
	pc = best if sum > 0.0 and bv / sum > 0.16 else -1

# x, y in 0..1 (y down, like UV), push dx, dy, colour, size
func _splat(cmds: Array, x: float, y: float, dx: float, dy: float, col: Color, r: float, aspect: float) -> void:
	var rad := r * maxf(aspect, 1.0)
	cmds.append([0, _pc(0, 0.0, 0.0, [7, aspect, 8, x, 9, y, 10, rad, 15, dx * SPLAT_FORCE, 16, dy * SPLAT_FORCE])])
	cmds.append([1, _pc(1, 0.0, 0.0, [7, aspect, 8, x, 9, y, 10, rad, 12, col.r, 13, col.g, 14, col.b])])

func step(delta: float, hue: float, sat: float, centre: Vector2, aspect: float) -> void:
	if not ready_ok or amt <= 0.001:
		return
	_listen(delta)
	if paused:
		return
	var dt := minf(delta, 0.033) * (0.35 if reduced_motion else 1.0)
	_curl = lerpf(_curl, 16.0 + 24.0 * bass, minf(1.0, dt * 1.5))
	var cmds: Array = []
	_puff_t -= dt
	_onset_cool -= dt
	if _puff_t <= 0.0:
		_puff(cmds, false, hue, sat, centre, aspect)
		_puff_t = 2.4 + randf() * 2.6 - level * 0.8
	if onset and _onset_cool <= 0.0:
		_puff(cmds, true, hue, sat, centre, aspect)
		_onset_cool = 0.9
	onset = false
	# the solve: curl, vorticity, divergence, pressure, gradient, then carry flow and colour
	cmds.append([2, _pc(2, dt, 0.0, [])])
	cmds.append([3, _pc(3, dt, 0.0, [])])
	cmds.append([4, _pc(4, dt, 0.0, [])])
	cmds.append([5, _pc(5, dt, 0.0, [])])
	for i in range(ITER):
		cmds.append([6, _pc(6, dt, 0.0, [])])
		_presflip = 1 - _presflip
	cmds.append([7, _pc(7, dt, 0.0, [])])
	cmds.append([8, _pc(8, dt, VEL_FADE, [])])
	_velflip = 1 - _velflip
	cmds.append([9, _pc(9, dt, DYE_FADE, [])])
	_dyeflip = 1 - _dyeflip
	RenderingServer.call_on_render_thread(_run_rt.bind(cmds))
	_dbg_n += 1
	if _dbg and _dbg_n % 120 == 0:
		RenderingServer.call_on_render_thread(_debug_rt)

func _puff(cmds: Array, strong: bool, hue: float, sat: float, c: Vector2, aspect: float) -> void:
	_ang += 2.39996                                  # the golden angle: puffs never bunch on one side
	var ring := 0.26 + 0.22 * randf()                # around the plate, not under it
	var x := c.x + cos(_ang) * ring / aspect
	var y := c.y + sin(_ang) * ring
	var tan_v := Vector2(-sin(_ang), cos(_ang))
	var out_v := Vector2(cos(_ang) / aspect, sin(_ang))
	var sp := (0.11 if strong else 0.06) * (0.5 + level)
	var dir := 1.0 if randf() < 0.5 else -1.0
	_n += 1
	var side: float = [0.0, 0.16, -0.16][_n % 3]     # the jewel, and its two neighbours on the colour wheel
	var h_off := side + ((float(pc) / 12.0 - 0.5) * 0.08 if pc >= 0 else (randf() - 0.5) * 0.04)
	var col := Color.from_hsv(fposmod(hue + h_off, 1.0), minf(1.0, 0.7 + 0.3 * sat), (0.4 if strong else 0.26) * (0.75 + 0.5 * level))
	var push := (tan_v * dir + out_v * 0.4) * sp
	_splat(cmds, x, y, push.x, push.y, col, 0.006 if strong else 0.0085, aspect)

func _run_rt(cmds: Array) -> void:
	var cl := rd.compute_list_begin()
	rd.compute_list_bind_compute_pipeline(cl, _pipe)
	rd.compute_list_bind_uniform_set(cl, _set, 0)
	for c in cmds:
		var mode: int = c[0]
		var pcb: PackedByteArray = c[1]
		var size: Vector2i = DYE if (mode == 1 or mode == 9) else SIM
		rd.compute_list_set_push_constant(cl, pcb, pcb.size())
		rd.compute_list_dispatch(cl, int(ceil(size.x / 8.0)), int(ceil(size.y / 8.0)), 1)
		rd.compute_list_add_barrier(cl)
	rd.compute_list_end()

# --gas-debug: print how much colour the clouds hold, every two seconds
func _debug_rt() -> void:
	var b: PackedByteArray = rd.texture_get_data(_imgs[5 + _dyeflip], 0)
	var mx := 0.0
	var sum := 0.0
	var n := 0
	for i in range(0, b.size(), 8 * 7):
		var v := maxf(b.decode_half(i), maxf(b.decode_half(i + 2), b.decode_half(i + 4)))
		mx = maxf(mx, v)
		sum += v
		n += 1
	print("gas dye mean %.4f max %.3f curl %.1f level %.2f" % [sum / maxf(n, 1), mx, _curl, level])
