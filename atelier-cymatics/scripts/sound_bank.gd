extends RefCounted
# Procedural sound bank: every instrument and ASMR texture is synthesised from scratch
# at start-up (additive partials + filtered noise), in parallel worker threads.
# Nothing is downloaded or bundled: 100% free, 100% original.

const SR: int = 24000
const LO_HZ: float = 220.0   # base pitch of the low-register samples
const HI_HZ: float = 880.0   # base pitch of the high-register samples

# Job table: [key, kind, base_hz, loop]
const JOBS = [
	["bowl_lo", "bowl", 220.0, false], ["bowl_hi", "bowl", 880.0, false],
	["pan_lo", "handpan", 220.0, false], ["pan_hi", "handpan", 880.0, false],
	["kal_lo", "kalimba", 220.0, false], ["kal_hi", "kalimba", 880.0, false],
	["chime_lo", "chime", 220.0, false], ["chime_hi", "chime", 880.0, false],
	["pad_lo", "pad", 220.0, false], ["pad_hi", "pad", 880.0, false],
	["sand", "sand", 0.0, true], ["rain", "rain", 0.0, true],
	["wind", "wind", 0.0, true], ["brush", "brush", 0.0, true],
	["tick0", "tick", 0.0, false], ["tick1", "tick", 1.0, false], ["tick2", "tick", 2.0, false],
	["tick3", "tick", 3.0, false], ["tick4", "tick", 4.0, false], ["tick5", "tick", 5.0, false],
	["drop0", "drop", 0.0, false], ["drop1", "drop", 1.0, false], ["drop2", "drop", 2.0, false],
	["drop3", "drop", 3.0, false], ["drop4", "drop", 4.0, false], ["drop5", "drop", 5.0, false],
	# soundscapes and one-shot events (the table used to omit these, which left them silent)
	["ocean", "ocean", 0.0, true], ["fire", "fire", 0.0, true], ["crickets", "crickets", 0.0, true],
	["thunder0", "thunder", 0.0, false], ["thunder1", "thunder", 1.0, false],
	["bird0", "bird", 0.0, false], ["bird1", "bird", 1.0, false], ["bird2", "bird", 2.0, false], ["bird3", "bird", 3.0, false],
	# v2.4: more instruments, a stream and a deep night hum
	["box_lo", "musicbox", 220.0, false], ["box_hi", "musicbox", 880.0, false],
	["harp_lo", "harp", 220.0, false], ["harp_hi", "harp", 880.0, false],
	["piano_lo", "piano", 220.0, false], ["piano_hi", "piano", 880.0, false],
	["swell_lo", "swell", 220.0, false], ["swell_hi", "swell", 880.0, false],
	["tanp_lo", "tanpura", 220.0, false], ["tanp_hi", "tanpura", 880.0, false],
	["stream", "stream", 0.0, true], ["hum", "hum", 0.0, true],
	# v2.7: gamelan bars and gongs
	["gam_lo", "gamelan", 220.0, false], ["gam_hi", "gamelan", 880.0, false],
	["gong_lo", "gong", 220.0, false], ["gong_hi", "gong", 880.0, false],
	# v3.0: the sacred music: an oud, a cantor's voice on two vowels, a bamboo flute and a reed flute
	["oud_lo", "oud", 220.0, false], ["oud_hi", "oud", 880.0, false],
	["chant_a_lo", "chant_a", 110.0, false], ["chant_a_hi", "chant_a", 196.0, false],
	["chant_o_lo", "chant_o", 110.0, false], ["chant_o_hi", "chant_o", 196.0, false],
	["flute", "flute", 294.0, false], ["ney", "ney", 294.0, false],
	# v3.1: Neon Nocturne. An analog brass pad, a gliding lead, a deep bass and a soft electric piano
	["brass_lo", "brass", 110.0, false], ["brass_hi", "brass_lead", 294.0, false], ["bass", "bass", 55.0, false],
	["ep_lo", "epiano", 220.0, false], ["ep_hi", "epiano", 880.0, false],
	# v3.7: three quiet soundscapes, made to be slept to
	["rainstick", "rainstick", 0.0, true], ["softrain", "softrain", 0.0, true], ["brown", "brown", 0.0, true],
]

var streams: Dictionary = {}
var _results: Array = []
var _task_id: int = -1
var ready_flag: bool = false

func start_async() -> void:
	_results.resize(JOBS.size())
	_task_id = WorkerThreadPool.add_group_task(_render_job, JOBS.size(), -1, false, "Atelier sound bank")

# Call every frame until it returns true
func poll() -> bool:
	if ready_flag:
		return true
	if _task_id >= 0 and WorkerThreadPool.is_group_task_completed(_task_id):
		WorkerThreadPool.wait_for_group_task_completion(_task_id)
		for i in range(JOBS.size()):
			streams[JOBS[i][0]] = _results[i]
		ready_flag = true
	return ready_flag

func get_stream(key: String) -> AudioStreamWAV:
	return streams.get(key, null)

# ------------------------------------------------------------------ worker
func _render_job(i: int) -> void:
	var job = JOBS[i]
	var kind: String = job[1]
	var base: float = job[2]
	var rng = RandomNumberGenerator.new()
	rng.seed = 7919 + i * 104729
	var data: PackedFloat32Array
	match kind:
		"bowl": data = _bowl(base, rng)
		"handpan": data = _handpan(base, rng)
		"kalimba": data = _kalimba(base, rng)
		"chime": data = _chime(base, rng)
		"pad": data = _pad(base, rng)
		"musicbox": data = _musicbox(base, rng)
		"gamelan": data = _gamelan_bar(base)
		"gong": data = _gong(base)
		"oud": data = _oud(base, rng)
		"chant_a": data = _chant(base, 0, rng)
		"chant_o": data = _chant(base, 1, rng)
		"flute": data = _flute(base, false, rng)
		"ney": data = _flute(base, true, rng)
		"brass": data = _brass(base, false)
		"brass_lead": data = _brass(base, true)
		"bass": data = _bass(base)
		"epiano": data = _epiano(base)
		"harp": data = _harp(base, rng)
		"piano": data = _piano(base, rng)
		"swell": data = _swell(base, rng)
		"tanpura": data = _tanpura(base, rng)
		"stream": data = _stream(rng)
		"hum": data = _hum(rng)
		"sand": data = _sand(rng)
		"rain": data = _rain(rng)
		"wind": data = _wind(rng)
		"brush": data = _brush(rng)
		"tick": data = _tick(int(base), rng)
		"drop": data = _drop(int(base), rng)
		"ocean": data = _ocean(rng)
		"fire": data = _fire(rng)
		"crickets": data = _crickets(rng)
		"rainstick": data = _rainstick(rng)
		"softrain": data = _softrain(rng)
		"brown": data = _brown(rng)
		"thunder": data = _thunder(rng)
		"bird": data = _bird(int(base), rng)
	_results[i] = _to_wav(data, job[3])

func _to_wav(x: PackedFloat32Array, loop: bool) -> AudioStreamWAV:
	var n: int = x.size()
	var peak: float = 0.0001
	for i in range(n):
		peak = maxf(peak, absf(x[i]))
	var g: float = 0.86 / peak
	var bytes = PackedByteArray()
	bytes.resize(n * 2)
	for i in range(n):
		bytes.encode_s16(i * 2, int(clampf(x[i] * g, -1.0, 1.0) * 32767.0))
	var w = AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = SR
	w.stereo = false
	w.data = bytes
	if loop:
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_begin = 0
		w.loop_end = n
	return w

# ------------------------------------------------------------------ helpers
# Sum of decaying partials. parts: [ratio, amp, decay_seconds, beat_hz]
func _additive(f0: float, parts: Array, secs: float) -> PackedFloat32Array:
	var n: int = int(secs * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	for p in parts:
		var f: float = f0 * float(p[0])
		if f > SR * 0.45:
			continue
		var amp: float = float(p[1])
		var decay: float = exp(-1.0 / (float(p[2]) * SR))
		var beat: float = float(p[3])
		var w1: float = TAU * (f - beat * 0.5) / SR
		var w2: float = TAU * (f + beat * 0.5) / SR
		var ph1: float = 0.0
		var ph2: float = 0.7
		var a: float = amp
		for i in range(n):
			out[i] += a * (sin(ph1) + sin(ph2)) * 0.5
			ph1 += w1
			ph2 += w2
			a *= decay
	return out

func _shape(x: PackedFloat32Array, attack_s: float, release_s: float) -> void:
	var n: int = x.size()
	var a: int = maxi(1, int(attack_s * SR))
	var r: int = maxi(1, int(release_s * SR))
	for i in range(mini(a, n)):
		var u: float = float(i) / float(a)
		x[i] *= u * u * (3.0 - 2.0 * u)
	for i in range(mini(r, n)):
		var u2: float = float(i) / float(r)
		x[n - 1 - i] *= u2 * u2 * (3.0 - 2.0 * u2)

# Seamless loop: blend the tail into the head
func _loopify(x: PackedFloat32Array, fade_s: float) -> PackedFloat32Array:
	var f: int = int(fade_s * SR)
	var n: int = x.size() - f
	var out = PackedFloat32Array()
	out.resize(n)
	for i in range(n):
		out[i] = x[i]
	for i in range(f):
		var u: float = float(i) / float(f)
		out[i] = x[i] * u + x[n + i] * (1.0 - u)
	return out

func _noise(n: int, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var out = PackedFloat32Array()
	out.resize(n)
	for i in range(n):
		out[i] = rng.randf() * 2.0 - 1.0
	return out

# ------------------------------------------------------------------ instruments
func _bowl(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [
		[1.0, 1.0, 3.4, 0.55], [2.756, 0.34, 2.2, 0.9], [5.404, 0.12, 1.3, 1.4],
		[8.93, 0.045, 0.8, 2.1], [0.5, 0.10, 2.6, 0.3]
	], 5.2)
	# Felt-mallet thump
	var lp: float = 0.0
	for i in range(int(0.02 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.08
		x[i] += lp * 0.55 * (1.0 - float(i) / (0.02 * SR))
	_shape(x, 0.006, 0.35)
	return x

func _handpan(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [
		[1.0, 1.0, 1.9, 0.0], [2.0, 0.55, 1.2, 0.0], [3.01, 0.20, 0.7, 0.0], [4.05, 0.08, 0.4, 0.0]
	], 3.2)
	var lp: float = 0.0
	for i in range(int(0.012 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.25
		x[i] += lp * 0.5 * (1.0 - float(i) / (0.012 * SR))
	_shape(x, 0.002, 0.25)
	return x

func _kalimba(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [
		[1.0, 1.0, 1.3, 0.0], [5.4, 0.35, 0.16, 0.0], [9.9, 0.12, 0.07, 0.0], [2.0, 0.12, 0.7, 0.0]
	], 2.4)
	var lp: float = 0.0
	for i in range(int(0.006 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.5
		x[i] += lp * 0.35 * (1.0 - float(i) / (0.006 * SR))
	_shape(x, 0.001, 0.2)
	return x

func _chime(f0: float, _rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [
		[1.0, 1.0, 4.8, 0.7], [2.32, 0.34, 3.2, 1.1], [4.25, 0.08, 1.6, 1.7]
	], 6.0)
	_shape(x, 0.003, 0.5)
	return x

func _pad(f0: float, _rng: RandomNumberGenerator) -> PackedFloat32Array:
	var secs: float = 8.0
	var n: int = int(secs * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var parts = [[1.0, 1.0], [2.0, 0.38], [3.0, 0.20], [4.0, 0.09], [0.5, 0.30]]
	for p in parts:
		var w: float = TAU * f0 * float(p[0]) / SR
		for d in [-1.0, 1.0]:
			var ph: float = 0.0
			var wd: float = w * (1.0 + d * 0.0016)
			var vph: float = 0.0
			for i in range(n):
				out[i] += float(p[1]) * sin(ph) * 0.5
				ph += wd * (1.0 + 0.0025 * sin(vph))
				vph += TAU * 4.6 / SR
	# Slow swell, gentle decay, soft release
	for i in range(n):
		var t: float = float(i) / SR
		out[i] *= exp(-t / 6.0)
	_shape(out, 1.3, 2.2)
	return out

func _musicbox(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 1.7, 0.0], [3.01, 0.10, 0.5, 0.0]], 3.0)
	var lp: float = 0.0
	for i in range(int(0.004 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.6
		x[i] += lp * 0.04 * (1.0 - float(i) / (0.004 * SR))
	_shape(x, 0.001, 0.25)
	return x

# Gamelan bar: a metallophone key. Each partial beats a little, so the note shimmers slowly (the "ombak").
func _gamelan_bar(f0: float) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 4.6, 0.9], [2.0, 0.17, 3.0, 1.2], [2.76, 0.13, 2.4, 0.7], [4.07, 0.05, 1.2, 0.5]], 7.0)
	_shape(x, 0.006, 0.6)
	return x

# Gong: a soft-struck deep gong that swells in and rings for a long time.
func _gong(f0: float) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 10.0, 0.55], [2.03, 0.33, 6.5, 0.8], [2.74, 0.2, 4.5, 0.6], [4.1, 0.07, 3.0, 0.9]], 12.0)
	_shape(x, 0.04, 1.2)
	return x

# An analog brass pad of the early eighties: two detuned saws, built from their harmonics, through a resonant lowpass that
# opens slowly, overshoots a little and settles, with a vibrato that arrives late. The lead is brighter with a deeper vibrato.
func _brass(f0: float, lead: bool) -> PackedFloat32Array:
	var n: int = int(10.5 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var fc: float = clampf(f0 * 2.2, 400.0, 1800.0)
	var kmax: int = mini(int(minf(3400.0, fc * 6.0) / f0), 40)   # the filter leaves nothing audible above this
	var att: float = 0.5 if lead else 1.6
	var vib_d: float = 0.0045 if lead else 0.0016
	var blk: int = 256
	var amps = PackedFloat32Array()
	amps.resize(kmax)
	for voice in range(2):
		var w: float = TAU * f0 * (1.004 if voice == 1 else 0.9965) / SR
		var ph: float = float(voice) * 2.0
		var vph: float = float(voice) * 1.1
		var vr: float = TAU * (4.8 + 0.2 * float(voice)) / SR
		for b0 in range(0, n, blk):
			var ts: float = float(b0) / SR
			var cut: float = fc * (0.35 + 1.15 * ts / (att * 1.1)) if ts < att * 1.1 else fc * (1.0 + 0.5 * exp(-(ts - att * 1.1) / 1.2))
			for k in range(kmax):
				var fk: float = f0 * float(k + 1)
				var q: float = fk / cut
				var res: float = 1.0 + 0.6 * exp(-pow((fk - cut) / (0.25 * cut), 2.0))
				amps[k] = res / float(k + 1) / (1.0 + q * q * q * q)
			var depth: float = vib_d * clampf((ts - 1.0) / 1.4, 0.0, 1.0)
			for i in range(b0, mini(b0 + blk, n)):
				ph += w * (1.0 + depth * sin(vph))
				vph += vr
				var c2: float = 2.0 * cos(ph)
				var s1: float = sin(ph)
				var s0: float = 0.0
				var acc: float = amps[0] * s1
				for k in range(1, kmax):
					var s2: float = c2 * s1 - s0
					acc += amps[k] * s2
					s0 = s1
					s1 = s2
				out[i] += acc * 0.5
	_shape(out, att, 1.0)
	return out

# A deep, round bass under the pads: a sine and two soft harmonics, held.
func _bass(f0: float) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 60.0, 0.0], [2.0, 0.32, 40.0, 0.0], [3.0, 0.12, 30.0, 0.0]], 10.5)
	_shape(x, 1.2, 1.0)
	return x

# A soft electric piano: a sine bell with a touch of FM that mellows as it rings, two voices a hair apart, a slow tremolo.
func _epiano(f0: float) -> PackedFloat32Array:
	var n: int = int(5.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	for voice in range(2):
		var w: float = TAU * f0 * (1.0 + 0.0035 * float(voice)) / SR
		var ph: float = float(voice)
		var g: float = 0.55 if voice == 0 else 0.45
		for i in range(n):
			var ts: float = float(i) / SR
			var idx: float = 0.15 + 0.95 * exp(-ts / 0.35)
			out[i] += g * sin(ph + idx * sin(ph)) * exp(-ts / 0.8) * (1.0 + 0.15 * sin(TAU * 3.1 * ts))
			ph += w
	_shape(out, 0.006, 0.3)
	return out

# The oud: a soft, round, short-necked lute, plucked slowly.
func _oud(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 3.0, 0.0], [2.0, 0.5, 2.0, 0.0], [3.0, 0.26, 1.4, 0.0], [4.0, 0.12, 0.9, 0.0], [5.0, 0.05, 0.5, 0.0]], 4.2)
	var lp: float = 0.0
	for i in range(int(0.01 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.12
		x[i] += lp * 0.14 * (1.0 - float(i) / (0.01 * SR))
	_shape(x, 0.003, 0.35)
	return x

# A cantor singing one long vowel ("ah" or "oh"): two voices a hair apart, the harmonics weighted by the vowel's formants,
# a vibrato that arrives late, and a little breath. Played held, then faded when the note ends.
func _chant(f0: float, vowel: int, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(7.5 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var F: Array = [[690.0, 1080.0, 2450.0], [500.0, 840.0, 2400.0]][vowel]
	var G: Array = [1.0, 0.55, 0.14]
	var B: Array = [90.0, 110.0, 160.0]
	var amps = PackedFloat32Array()
	var kmax: int = int(3200.0 / f0)
	for k in range(1, kmax + 1):
		var f: float = f0 * float(k)
		var a: float = 0.08 / pow(float(k), 0.7)
		for j in range(3):
			var q: float = (f - float(F[j])) / float(B[j])
			a += float(G[j]) / (1.0 + q * q)
		if k == 1:
			a += 0.6
		amps.append(a / pow(float(k), 0.35))
	for voice in range(2):
		var w: float = TAU * f0 * (1.0035 if voice == 1 else 0.998) / SR
		var ph: float = float(voice) * 1.3
		var vph: float = float(voice) * 2.1
		var vr: float = TAU * (4.6 + 0.3 * float(voice)) / SR
		var na: int = amps.size()
		for i in range(n):
			var depth: float = 0.0035 * clampf((float(i) / SR - 0.6) / 1.2, 0.0, 1.0)
			ph += w * (1.0 + depth * sin(vph))
			vph += vr
			# harmonics by the Chebyshev recurrence: sin(k ph) = 2 cos(ph) sin((k-1) ph) - sin((k-2) ph)
			var c2: float = 2.0 * cos(ph)
			var s1: float = sin(ph)
			var s0: float = 0.0
			var acc: float = amps[0] * s1
			for k in range(1, na):
				var s2: float = c2 * s1 - s0
				acc += amps[k] * s2
				s0 = s1
				s1 = s2
			out[i] += acc * 0.5
	var lp: float = 0.0
	var hp: float = 0.0
	for i in range(n):
		var nz: float = rng.randf() * 2.0 - 1.0
		lp += (nz - lp) * 0.35
		hp += (lp - hp) * 0.05
		out[i] += (lp - hp) * 0.025
	_shape(out, 0.45, 1.2)
	return out

# A bamboo flute (the bansuri) or a reed flute (the ney): a breathy sine with a slow, late vibrato.
func _flute(f0: float, ney: bool, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(6.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var w: float = TAU * f0 / SR
	var ph: float = 0.0
	var vph: float = 0.0
	var h2: float = 0.12 if ney else 0.16
	var h3: float = 0.18 if ney else 0.05
	var lp: float = 0.0
	var hp: float = 0.0
	var breath: float = 0.07 if ney else 0.045
	for i in range(n):
		var depth: float = (0.0045 if ney else 0.003) * clampf((float(i) / SR - 0.8) / 1.2, 0.0, 1.0)
		ph += w * (1.0 + depth * sin(vph))
		vph += TAU * 5.0 / SR
		var nz: float = rng.randf() * 2.0 - 1.0
		lp += (nz - lp) * 0.25
		hp += (lp - hp) * 0.08
		out[i] = sin(ph) + h2 * sin(2.0 * ph) + h3 * sin(3.0 * ph) + (lp - hp) * breath * 4.0
	_shape(out, 0.3 if ney else 0.22, 1.0)
	return out

func _harp(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 2.6, 0.0], [2.0, 0.5, 1.7, 0.0], [3.0, 0.26, 1.1, 0.0], [4.0, 0.13, 0.75, 0.0], [5.0, 0.06, 0.45, 0.0]], 4.0)
	var lp: float = 0.0
	for i in range(int(0.008 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.2
		x[i] += lp * 0.16 * (1.0 - float(i) / (0.008 * SR))
	_shape(x, 0.002, 0.3)
	return x

func _piano(f0: float, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 3.0, 0.0], [2.0, 0.36, 2.0, 0.0], [3.0, 0.2, 1.4, 0.0], [4.0, 0.08, 0.9, 0.0], [5.02, 0.04, 0.5, 0.0]], 4.5)
	var lp: float = 0.0
	for i in range(int(0.015 * SR)):
		lp += (rng.randf() * 2.0 - 1.0 - lp) * 0.06
		x[i] += lp * 0.4 * (1.0 - float(i) / (0.015 * SR))
	_shape(x, 0.005, 0.35)
	return x

# A singing bowl being rubbed: two sines a hair apart beat slowly, with a long rise and an even longer fall.
func _swell(f0: float, _rng: RandomNumberGenerator) -> PackedFloat32Array:
	var x = _additive(f0, [[1.0, 1.0, 40.0, 0.8], [2.0, 0.16, 40.0, 1.3], [2.756, 0.09, 40.0, 0.5]], 14.0)
	_shape(x, 4.0, 6.0)
	return x

# The tanpura: a buzzing, harmonic-rich drone string; every partial a hair out of tune.
func _tanpura(f0: float, _rng: RandomNumberGenerator) -> PackedFloat32Array:
	var amps = [1.0, 0.7, 0.85, 0.55, 0.65, 0.4, 0.34, 0.24, 0.17]
	var decs = [7.0, 6.4, 5.8, 5.2, 4.6, 4.0, 3.5, 3.0, 2.6]
	var parts: Array = []
	for k in range(9):
		parts.append([float(k + 1), amps[k], decs[k], 0.25 + 0.07 * float(k)])
	var x = _additive(f0, parts, 8.0)
	_shape(x, 0.012, 0.5)
	return x

# ------------------------------------------------------------------ ASMR textures
func _sand(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(5.0 * SR)
	var x = _noise(n, rng)
	var lp1: float = 0.0
	var lp2: float = 0.0
	var am: float = 0.0
	for i in range(n):
		lp1 += (x[i] - lp1) * 0.42
		lp2 += (lp1 - lp2) * 0.025
		am += ((rng.randf() * 2.0 - 1.0) - am) * 0.0035
		x[i] = (lp1 - lp2) * (0.72 + 1.6 * absf(am))
	return _loopify(x, 0.5)

func _rain(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(6.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var hiss: float = 0.0
	for i in range(n):
		hiss += (rng.randf() * 2.0 - 1.0 - hiss) * 0.5
		out[i] = hiss * 0.045
	var plips: int = 6 * 140
	for k in range(plips):
		var at: int = rng.randi_range(0, n - 400)
		var amp: float = pow(rng.randf(), 2.2) * 0.9 + 0.05
		var bright: float = 0.12 + rng.randf() * 0.5
		var lp: float = 0.0
		for j in range(260):
			lp += ((rng.randf() * 2.0 - 1.0) - lp) * bright
			out[at + j] += lp * amp * exp(-float(j) / 55.0) * 0.5
	return _loopify(out, 0.5)

func _wind(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(9.0 * SR)
	var x = _noise(n, rng)
	var a1: float = 0.0
	var a2: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		a1 += (x[i] - a1) * 0.05
		a2 += (a1 - a2) * 0.006
		var lfo: float = 0.55 + 0.30 * sin(t * TAU * 0.11) + 0.20 * sin(t * TAU * 0.27 + 1.3)
		x[i] = (a1 - a2) * lfo
	return _loopify(x, 0.9)

func _brush(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(3.5 * SR)
	var x = _noise(n, rng)
	var lp: float = 0.0
	var lp2: float = 0.0
	for i in range(n):
		lp += (x[i] - lp) * 0.16
		lp2 += (lp - lp2) * 0.012
		x[i] = (lp - lp2) * (0.8 + 0.4 * sin(float(i) / SR * TAU * 7.3))
	return _loopify(x, 0.4)

func _tick(variant: int, rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(0.05 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var bright: float = 0.25 + 0.13 * float(variant)
	var tau: float = 0.0035 + 0.0006 * float(variant % 3)
	var lp: float = 0.0
	var prev: float = 0.0
	for i in range(n):
		var w: float = rng.randf() * 2.0 - 1.0
		lp += (w - lp) * bright
		var hp: float = lp - prev * 0.6
		prev = lp
		out[i] = hp * exp(-float(i) / SR / tau)
	return out

func _drop(variant: int, rng: RandomNumberGenerator) -> PackedFloat32Array:
	# a soft, unpitched tick of filtered noise: no swept tone, so it never sounds like a chirp
	var n: int = int(0.16 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var k1: float = 0.10 + 0.025 * float(variant)
	var k2: float = 0.025 + 0.006 * float(variant)
	var a: float = 0.0
	var b: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		a += ((rng.randf() * 2.0 - 1.0) - a) * k1
		b += (a - b) * k2
		out[i] = (a - b) * 2.4 * exp(-t / 0.03) * minf(1.0, t / 0.006)
	return out

# ------------------------------------------------------------------ soundscapes
# Ocean: slow swells, each rising quickly and falling long, with foam on the crest.
func _ocean(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(18.6 * SR)
	var x = _noise(n, rng)
	var out = PackedFloat32Array()
	out.resize(n)
	var a1: float = 0.0
	var a2: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		a1 += (x[i] - a1) * 0.09
		a2 += (a1 - a2) * 0.03
		var ph: float = fposmod(t / 9.3, 1.0)
		var swell: float = pow(sin(PI * pow(ph, 0.6)), 2.0) * 0.85 + 0.15
		var foam: float = (x[i] - a1) * 0.16 * pow(maxf(swell - 0.5, 0.0) * 2.0, 2.0)
		out[i] = (a1 - a2 * 0.5) * swell * 2.0 + foam
	return _loopify(out, 1.2)

# Fireplace: a warm low rumble with random crackles.
func _fire(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(6.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var lp: float = 0.0
	for i in range(n):
		lp += ((rng.randf() * 2.0 - 1.0) - lp) * 0.012
		out[i] = lp * 0.9
	for k in range(6 * 55):
		var at: int = rng.randi_range(0, n - 500)
		var amp: float = pow(rng.randf(), 2.5) * 0.9 + 0.05
		var l2: float = 0.0
		var br: float = 0.15 + rng.randf() * 0.6
		for j in range(400):
			l2 += ((rng.randf() * 2.0 - 1.0) - l2) * br
			out[at + j] += l2 * amp * exp(-float(j) / 60.0)
	return _loopify(out, 0.4)

# Summer night: three crickets chirping in short pulse trains.
func _crickets(rng: RandomNumberGenerator) -> PackedFloat32Array:
	# soft ticks of band-limited noise from three voices; no sine tones, so nothing beeps
	var n: int = int(6.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	for v in range(3):
		var t0: float = rng.randf() * 0.5
		var a: float = 0.0
		var b: float = 0.0
		while t0 < 5.5:
			var pulses: int = 3 + rng.randi_range(0, 2)
			for k in range(pulses):
				var at: int = int((t0 + float(k) * 0.07) * SR)
				var ln: int = int(0.05 * SR)
				for i in range(ln):
					if at + i >= n:
						break
					a += ((rng.randf() * 2.0 - 1.0) - a) * 0.30
					b += (a - b) * 0.07
					out[at + i] += (a - b) * pow(sin(PI * float(i) / float(ln)), 2.0) * 0.5
			t0 += 0.5 + rng.randf() * 0.45 + float(v) * 0.07
	return out

# Gentle stream: two bands of water that wander on slow, unrelated cycles.
func _stream(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(20.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var a1: float = 0.0
	var a2: float = 0.0
	var b1: float = 0.0
	var b2: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		var k1: float = clampf(0.36 + 0.12 * sin(t * TAU * 0.17) + 0.06 * sin(t * TAU * 0.071), 0.05, 0.9)
		a1 += ((rng.randf() * 2.0 - 1.0) - a1) * k1
		a2 += (a1 - a2) * 0.05
		var band1: float = (a1 - a2) * (0.8 + 0.22 * sin(t * TAU * 0.23))
		var k2: float = clampf(0.45 + 0.15 * sin(t * TAU * 0.31), 0.05, 0.9)
		b1 += ((rng.randf() * 2.0 - 1.0) - b1) * k2
		b2 += (b1 - b2) * 0.2
		var band2: float = (b1 - b2) * (0.25 + 0.12 * sin(t * TAU * 0.13))
		out[i] = band1 * 1.4 + band2
	return _loopify(out, 1.5)

# Deep night hum: low noise under a handful of drones that each swell and sink on their own cycle.
# Frequencies are multiples of 1/16 Hz so every drone completes whole cycles in the 16 second loop.
func _hum(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(16.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var drones = [[55.0, 0.09, 0.0625], [55.25, 0.09, 0.125], [82.4375, 0.065, 0.0625], [110.3125, 0.05, 0.1875], [164.8125, 0.025, 0.125], [220.375, 0.012, 0.25]]
	var lp: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		lp += ((rng.randf() * 2.0 - 1.0) - lp) * (0.02 + 0.006 * sin(t * TAU * 0.0625))
		var s: float = lp
		for d in drones:
			s += float(d[1]) * (1.0 + 0.6 * sin(t * TAU * float(d[2]) + float(d[0]))) * sin(t * TAU * float(d[0]))
		out[i] = s
	return _loopify(out, 1.5)

# Rainstick, slowly turning: thousands of tiny round pings (no noise, so nothing scratches) pour down the tube,
# thick at first and thinning as the beads run out; then a pause while it turns, and the next pour.
func _rainstick(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(36.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	for k in range(3):
		var t0: float = k * 12.0 + rng.randf_range(0.2, 0.8)
		var dur: float = rng.randf_range(9.0, 10.5)
		var tt: float = 0.0
		while tt < dur:
			var env: float = (1.0 - exp(-tt / 0.5)) * exp(-tt / (dur * 0.6))
			tt += -log(1.0 - rng.randf() * 0.999) / (30.0 + 1100.0 * env)
			var f: float = rng.randf_range(1100.0, 3000.0) * (1.0 - 0.2 * tt / dur)
			var a: float = rng.randf_range(0.25, 1.0) * (0.35 + 0.65 * env)
			var length: int = int(SR * rng.randf_range(0.005, 0.014))
			var at: int = int((t0 + tt) * SR)
			var w: float = TAU * f / SR
			for i in range(length):
				if at + i >= n:
					break
				var h: float = sin(PI * float(i) / float(length))
				out[at + i] += sin(w * i) * h * h * exp(-3.0 * float(i) / float(length)) * a
	var lp: float = 0.0
	for i in range(n):                       # soften the very top, as the wooden tube does
		lp += (out[i] - lp) * 0.57
		out[i] = lp
	return out

# Soft rain: the steady hush of rain on leaves, with the sharp top taken off and no thunder.
func _softrain(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(14.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var lo: float = 0.0
	var hi: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		var x: float = rng.randf() * 2.0 - 1.0
		hi += (x - hi) * clampf(0.42 + 0.06 * sin(t * TAU * 0.0714), 0.2, 0.6)    # top near 2.3 kHz, drifting slowly
		lo += (hi - lo) * 0.08                                                       # take away the rumble under 320 Hz
		out[i] = (hi - lo) * (1.0 + 0.12 * sin(t * TAU * 0.0714 * 2.0))
	return _loopify(out, 1.5)

# Brown noise: deep, even and still. The loop ends are blended so it never thumps when it comes round.
func _brown(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(20.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var b: float = 0.0
	var lp: float = 0.0
	for i in range(n):
		b = b * 0.9985 + (rng.randf() * 2.0 - 1.0) * 0.04
		lp += (b - lp) * 0.127
		out[i] = lp
	return _loopify(out, 2.0)

# Thunder: a sharp crack that darkens into a long rolling rumble.
func _thunder(rng: RandomNumberGenerator) -> PackedFloat32Array:
	var n: int = int(9.0 * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	var lp: float = 0.0
	var lp2: float = 0.0
	for i in range(n):
		var t: float = float(i) / SR
		var w: float = rng.randf() * 2.0 - 1.0
		lp += (w - lp) * clampf(0.3 * exp(-t / 0.35) + 0.012, 0.0, 1.0)
		lp2 += (lp - lp2) * 0.2
		var env: float = minf(1.0, t / 0.02) * (exp(-t / 0.25) * 0.9 + 0.55 * exp(-pow((t - 1.4) / 1.2, 2.0)) + 0.4 * exp(-t / 2.8))
		out[i] = lp2 * env
	_shape(out, 0.01, 1.5)
	return out

# Bird calls: four little songs made of swept sine chirps.
func _bird(variant: int, _rng: RandomNumberGenerator) -> PackedFloat32Array:
	var notes: int = [4, 2, 7, 3][variant]
	var base: float = [1300.0, 1050.0, 1600.0, 1200.0][variant]
	var gap: float = [0.13, 0.2, 0.07, 0.16][variant]
	var dur: float = [0.10, 0.16, 0.055, 0.12][variant]
	var n: int = int((float(notes) * gap + 0.3) * SR)
	var out = PackedFloat32Array()
	out.resize(n)
	for k in range(notes):
		var f0: float = base * (1.0 + 0.05 * float(k) * (1.0 if variant != 1 else -1.0))
		var ph: float = 0.0
		var ln: int = int(dur * SR)
		var start: int = int(float(k) * gap * SR)
		for i in range(ln):
			var u: float = float(i) / float(ln)
			var f: float = f0 * ((0.8 + 0.6 * u) if variant % 2 == 0 else (1.15 - 0.35 * u))
			ph += TAU * f / SR
			var env: float = pow(sin(PI * u), 1.5)
			if start + i < n:
				out[start + i] += sin(ph) * env * 0.5
	return out
