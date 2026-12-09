extends Node
# Svara (desktop): coloured smoke behind the mandala, a slow fluid that breathes with the music.
# The solver runs on the GPU (shaders/gas_fluid.glsl), the same passes as the web edition's js/gas.js, which is adapted
# from WebGL-Fluid-Simulation by Pavel Dobryakov (MIT). The web listens through Meyda; here a spectrum analyser on the
# Master bus gives the same things: loudness, the bass, brightness, note onsets, the sounding pitch class and a 12-bin chroma.
#
# The smoke is breathed out evenly round the plate's rim (or a circle round the sacred figure when the plate is away) and
# off the figure's own lines. Every pitch class has its own colour and its own place round the rim, both laid out on the
# circle of fifths, so a chord glows as a smooth arc of colour; a beat makes the smoke breathe out more, bass runs it violet.

const SIM := Vector2i(284, 160)
const DYE := Vector2i(796, 448)
const DYE_FADE := 0.03
const VEL_FADE := 0.28
const PRESSURE := 0.8
const ITER := 16
const SPLAT_FORCE := 900.0

# the look (the web edition's gas.look)
const RATE := 0.34
const PUSH := 22.0
const BUOY := 6.0
const BAND := 0.018
const RING_OFF := 0.012
const LINE_RATE := 2.4
const TURB := 3.0
const SINK := 0.4
const BEND := 6.0

var amt: float = 0.7                  # 0 turns the clouds off
var paused: bool = false
var reduced_motion: bool = false
var ready_ok: bool = false
var tex: Array = []                   # two Texture2DRD: the dye ping-pong pair, for the backdrop to sample

# where the smoke comes from: centre in uv (y down), half sizes in screen heights, 1 round / 0 square
var ring_c := Vector2(0.5, 0.52)
var ring_r := Vector2(0.31, 0.31)
var ring_shape := 1.0
var lines_tex: Texture2D              # the figure's lines, drawn small by the backdrop
var lines_on := false

var rd: RenderingDevice
var _shader: RID
var _pipe: RID
var _set: RID
var _imgs: Array = []
var _ebuf: RID
var _sampler: RID
var _dummy: RID
var _lines_rid: RID
var _velflip := 0
var _dyeflip := 0
var _ready_dyeflip := 0
var _presflip := 0

# drive, from the music
var level := 0.0
var bass := 0.0
var bright := 0.4
var onset := false
var punch := 0.5
var pc := -1
var chroma := PackedFloat32Array()
var _kick := 0.0
var _curl := BEND
var _time := 0.0
var _pcE := PackedFloat32Array()
var _pcH := PackedFloat32Array()
var _pokes: Array = []
var _an: AudioEffectSpectrumAnalyzerInstance
var _an_t := 0.0
var _prev_bands: PackedFloat32Array = PackedFloat32Array()
var _flux_mean := 0.01
var _flux_now := 0.0
var _dbg := OS.get_cmdline_user_args().has("--gas-debug")
var _dbg_n := 0

func _ready() -> void:
	rd = RenderingServer.get_rendering_device()
	if rd == null:
		return
	tex = [Texture2DRD.new(), Texture2DRD.new()]
	chroma.resize(12)
	_pcE.resize(12)
	_pcH.resize(12)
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
	_dummy = _image(Vector2i(4, 4))
	_ebuf = rd.storage_buffer_create(64 * 4)
	var ss := RDSamplerState.new()
	ss.min_filter = RenderingDevice.SAMPLER_FILTER_LINEAR
	ss.mag_filter = RenderingDevice.SAMPLER_FILTER_LINEAR
	ss.repeat_u = RenderingDevice.SAMPLER_REPEAT_MODE_CLAMP_TO_EDGE
	ss.repeat_v = RenderingDevice.SAMPLER_REPEAT_MODE_CLAMP_TO_EDGE
	_sampler = rd.sampler_create(ss)
	_make_set(_dummy)
	tex[0].texture_rd_rid = _imgs[5]
	tex[1].texture_rd_rid = _imgs[6]
	ready_ok = true

# the uniform set holds the images, the settings buffer and the figure-lines texture; it is rebuilt when the lines texture changes
func _make_set(lines_rid: RID) -> void:
	var us: Array[RDUniform] = []
	for i in range(_imgs.size()):
		var u := RDUniform.new()
		u.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE
		u.binding = i
		u.add_id(_imgs[i])
		us.append(u)
	var b := RDUniform.new()
	b.uniform_type = RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER
	b.binding = 7
	b.add_id(_ebuf)
	us.append(b)
	var l := RDUniform.new()
	l.uniform_type = RenderingDevice.UNIFORM_TYPE_SAMPLER_WITH_TEXTURE
	l.binding = 8
	l.add_id(_sampler)
	l.add_id(lines_rid)
	us.append(l)
	if _set.is_valid():
		rd.free_rid(_set)
	_set = rd.uniform_set_create(us, _shader, 0)
	_lines_rid = lines_rid

# the texture that holds the smoke as it is now (points to the last render-thread-completed buffer)
func current() -> Texture2D:
	return tex[_ready_dyeflip] if ready_ok else null

func _exit_tree() -> void:
	ready_ok = false
	for t in tex:
		if t is Texture2DRD:
			t.texture_rd_rid = RID()
	if rd != null:
		RenderingServer.call_on_render_thread(_cleanup_rt)

func _cleanup_rt() -> void:
	if rd == null:
		return
	for rid in [_set, _pipe, _shader, _ebuf, _sampler, _dummy]:
		if rid is RID and rid.is_valid():
			rd.free_rid(rid)
	for img in _imgs:
		if img is RID and img.is_valid():
			rd.free_rid(img)
	_imgs.clear()
	_set = RID()
	_pipe = RID()
	_shader = RID()
	_ebuf = RID()
	_sampler = RID()
	_dummy = RID()

func _pcb(mode: int, dt: float, diss: float, extra: Array) -> PackedByteArray:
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
	# spectral flux over 24 log bands: a jump means a note has landed; the centroid says how bright it sounds
	var bands := PackedFloat32Array()
	bands.resize(24)
	var flux := 0.0
	var cs := 0.0
	var cw := 0.0
	for i in range(24):
		var f0 := 60.0 * pow(2.0, float(i) / 3.4)
		var mag := _an.get_magnitude_for_frequency_range(f0, f0 * 1.226, M).length()
		bands[i] = mag
		cs += mag * float(i)
		cw += mag
		if _prev_bands.size() == 24:
			flux += maxf(0.0, mag - _prev_bands[i])
	_prev_bands = bands
	if cw > 1e-5:
		bright = lerpf(bright, clampf(cs / cw / 23.0 * 1.5, 0.0, 1.0), 0.1)
	if flux > _flux_mean * 1.8 + 0.0004 and tot > 0.002:
		onset = true
		punch = clampf((flux - _flux_mean * 1.8) / (_flux_mean * 3.0 + 0.0008), 0.15, 1.0)
	_flux_mean = lerpf(_flux_mean, flux, 0.06)
	# chroma: fold three octaves of semitones onto twelve pitch classes (the whole chord, not just the loudest note)
	var best := -1
	var bv := 0.0
	var sum := 0.0
	var s12 := PackedFloat32Array()
	s12.resize(12)
	for n in range(12):
		var s := 0.0
		for o in range(3):
			var hz := 130.81 * pow(2.0, float(o) + float(n) / 12.0)
			s += _an.get_magnitude_for_frequency_range(hz * 0.9715, hz * 1.0293, M).length()
		s12[n] = s
		sum += s
		if s > bv:
			bv = s
			best = n
	pc = best if sum > 0.0 and bv / sum > 0.16 else -1
	# a flat spectrum (noise, rain) has no chord in it: only a peaky one lights the wheel
	var peaky := clampf((bv / maxf(sum / 12.0, 1e-6) - 1.6) / 1.6, 0.0, 1.0) if sum > 1e-6 else 0.0
	for n in range(12):
		var c := (s12[n] / maxf(bv, 1e-6)) * peaky if bv > 1e-6 else 0.0
		chroma[n] = lerpf(chroma[n], c, 0.35)

# the sound for the breathing emitter: each note stains its own stretch of the rim and kicks the air outward there
func _breathe(dt: float, hue: float) -> void:
	_kick *= exp(-dt / 0.9)
	var loud := minf(1.0, level * 4.0)
	for i in range(12):
		_pcH[i] = fposmod(float((i * 7) % 12) / 12.0 + 0.35 * hue, 1.0)
		var t := clampf((chroma[i] - 0.5) / 0.5, 0.0, 1.0) * loud
		_pcE[i] += (t - _pcE[i]) * minf(1.0, dt * (7.0 if t > _pcE[i] else 1.1))
	if onset and punch > 0.12:
		_kick = maxf(_kick, punch)
		if pc >= 0:
			_pcE[pc] = minf(1.2, maxf(_pcE[pc], 0.45 + punch))

# the cursor stirs the smoke: x, y in uv (y down), vx, vy in screen heights per second
func poke(x: float, y: float, vx: float, vy: float) -> void:
	if paused or not ready_ok or amt <= 0.001:
		return
	if _pokes.size() < 48:
		_pokes.append([0, x, y, vx, vy])

# a click puffs a small wreath of coloured smoke out of the spot
func burst(x: float, y: float, hue: float, strength: float, aspect: float) -> void:
	if paused or not ready_ok or amt <= 0.001:
		return
	if _pokes.size() < 48:
		_pokes.append([1, x, y, hue, strength, aspect])

func _apply_pokes(cmds: Array, aspect: float) -> void:
	for pk in _pokes:
		if pk[0] == 0:
			var sp: float = Vector2(pk[3], pk[4]).length()
			var k: float = 0.9 / sp if sp > 0.9 else 1.0
			var cells: float = float(SIM.y) * 0.2 * k
			var rad: float = 0.0035 * maxf(aspect, 1.0)
			cmds.append([0, _pcb(0, 0.0, 0.0, [7, aspect, 8, pk[1], 9, pk[2], 10, rad, 15, pk[3] * cells, 16, pk[4] * cells])])
		else:
			var s: float = pk[4]
			for i in range(7):
				var a: float = 0.0 if i == 0 else float(i - 1) / 6.0 * TAU + 0.3
				var rr: float = 0.0 if i == 0 else 0.05 * s
				var ux := cos(a)
				var uy := sin(a)
				var h: float = fposmod(pk[3] + (0.0 if i == 0 else float(i - 4) * 0.025), 1.0)
				var col := Color.from_hsv(h, 0.85, 0.30 * s)
				var rad: float = (0.0028 if i == 0 else 0.0020) * maxf(pk[5], 1.0)
				var dx: float = 0.0 if i == 0 else ux * 0.07 * s
				var dy: float = 0.0 if i == 0 else uy * 0.07 * s
				var px: float = pk[1] + ux * rr / pk[5]
				var py: float = pk[2] + uy * rr
				cmds.append([0, _pcb(0, 0.0, 0.0, [7, pk[5], 8, px, 9, py, 10, rad, 15, dx * SPLAT_FORCE, 16, dy * SPLAT_FORCE])])
				cmds.append([1, _pcb(1, 0.0, 0.0, [7, pk[5], 8, px, 9, py, 10, rad, 12, col.r, 13, col.g, 14, col.b])])
	_pokes.clear()

func step(delta: float, hue: float, sat: float, _centre: Vector2, aspect: float) -> void:
	if not ready_ok or amt <= 0.001:
		return
	_listen(delta)
	if paused:
		return
	var dt := minf(delta, 0.033) * (0.35 if reduced_motion else 1.0)
	_time += dt
	_curl = lerpf(_curl, BEND + 8.0 * bass, minf(1.0, dt * 1.5))
	_breathe(dt, hue)
	onset = false
	var e := PackedFloat32Array()
	e.resize(64)
	e[0] = aspect
	e[1] = dt
	e[2] = _time
	e[3] = RATE * clampf(amt / 0.7, 0.3, 1.6)
	e[4] = PUSH
	e[5] = _kick
	e[6] = LINE_RATE
	e[7] = TURB
	e[8] = SINK
	e[9] = BAND * (1.0 + 0.6 * bass)
	e[10] = RING_OFF
	e[11] = level
	e[12] = bass
	e[13] = bright
	e[14] = hue
	e[15] = minf(1.0, 0.62 + 0.3 * sat)
	e[16] = ring_shape
	e[17] = 1.0 if (lines_on and lines_tex != null) else 0.0
	e[18] = ring_c.x
	e[19] = ring_c.y
	e[20] = ring_r.x
	e[21] = ring_r.y
	e[22] = BUOY
	for i in range(12):
		e[24 + i] = _pcE[i]
		e[36 + i] = _pcH[i]
	var cmds: Array = []
	_apply_pokes(cmds, aspect)
	# the breath: colour out of the rim and lines, then the air's turbulence and buoyancy
	cmds.append([10, _pcb(10, dt, 0.0, [])])
	cmds.append([11, _pcb(11, dt, 0.0, [])])
	# the solve: curl, vorticity, divergence, pressure, gradient, the outward drift, then carry flow and colour
	cmds.append([2, _pcb(2, dt, 0.0, [])])
	cmds.append([3, _pcb(3, dt, 0.0, [])])
	cmds.append([4, _pcb(4, dt, 0.0, [])])
	cmds.append([5, _pcb(5, dt, 0.0, [])])
	for i in range(ITER):
		cmds.append([6, _pcb(6, dt, 0.0, [])])
		_presflip = 1 - _presflip
	cmds.append([7, _pcb(7, dt, 0.0, [])])
	cmds.append([12, _pcb(12, dt, 0.0, [])])
	cmds.append([8, _pcb(8, dt, VEL_FADE, [])])
	_velflip = 1 - _velflip
	cmds.append([9, _pcb(9, dt, DYE_FADE, [])])
	_dyeflip = 1 - _dyeflip
	var completed_dye := _dyeflip
	var lrid := RID()
	if lines_on and lines_tex != null:
		lrid = lines_tex.get_rid()
	RenderingServer.call_on_render_thread(_run_rt.bind(cmds, e.to_byte_array(), lrid, completed_dye))
	_dbg_n += 1
	if _dbg and _dbg_n % 120 == 0:
		RenderingServer.call_on_render_thread(_debug_rt)

func _run_rt(cmds: Array, ebytes: PackedByteArray, lrid: RID, completed_dye: int) -> void:
	if not ready_ok or not _pipe.is_valid():
		return
	# the figure-lines texture belongs to a viewport: use the real one when there is one, a black dummy otherwise
	var want: RID = _dummy
	if lrid.is_valid():
		var r := RenderingServer.texture_get_rd_texture(lrid)
		if r.is_valid():
			want = r
	if want != _lines_rid:
		_make_set(want)
	rd.buffer_update(_ebuf, 0, ebytes.size(), ebytes)
	var cl := rd.compute_list_begin()
	rd.compute_list_bind_compute_pipeline(cl, _pipe)
	rd.compute_list_bind_uniform_set(cl, _set, 0)
	for c in cmds:
		var mode: int = c[0]
		var pcb: PackedByteArray = c[1]
		var size: Vector2i = DYE if (mode == 1 or mode == 9 or mode == 10) else SIM
		rd.compute_list_set_push_constant(cl, pcb, pcb.size())
		rd.compute_list_dispatch(cl, int(ceil(size.x / 8.0)), int(ceil(size.y / 8.0)), 1)
		rd.compute_list_add_barrier(cl)
	rd.compute_list_end()
	_ready_dyeflip = completed_dye

# --gas-debug: print how much colour the smoke holds, every two seconds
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
	var eb: PackedFloat32Array = rd.buffer_get_data(_ebuf).to_float32_array()
	print("emit buf rate %.3f dt %.4f ring %.3f,%.3f r %.3f,%.3f band %.4f shape %.0f lineOn %.0f" % [eb[3], eb[1], eb[18], eb[19], eb[20], eb[21], eb[9], eb[16], eb[17]])
	print("gas dye mean %.5f max %.4f curl %.1f level %.2f lines %s" % [sum / maxf(n, 1), mx, _curl, level, str(_lines_rid != _dummy)])
