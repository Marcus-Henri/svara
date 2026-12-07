extends RefCounted
# The zen bell, the same voice as the one in Icon Dance: a soft strike, a bright ring that blooms and a long fading hum,
# seven partials with slightly detuned pairs for the slow shimmer of real bronze. Built once, on a worker thread.

const RATE: int = 22050
const BASE_HZ: float = 392.0
# [frequency ratio, loudness, decay seconds, detune Hz]
const PARTIALS = [[0.5, 0.35, 5.5, 0.0], [1.0, 1.0, 4.8, 0.6], [2.0, 0.55, 3.4, 0.9], [2.41, 0.28, 2.6, 1.1],
	[3.02, 0.22, 2.0, 0.0], [4.18, 0.12, 1.3, 0.0], [5.43, 0.07, 0.8, 0.0]]

static func build() -> PackedByteArray:
	var total: float = 0.0
	for p in PARTIALS:
		total += float(p[1])
	var secs: float = 0.0
	for p in PARTIALS:
		if float(p[1]) > total * 0.001:
			secs = maxf(secs, float(p[2]) * log(float(p[1]) / (total * 0.001)))
	secs += 0.5
	var n: int = int(RATE * secs)
	var norm: float = total * 0.62 * 1.6
	var mix = PackedFloat32Array()
	mix.resize(n)
	for p in PARTIALS:
		var voices: Array = [[BASE_HZ * float(p[0]), float(p[1])]]
		if float(p[3]) > 0.0:
			voices.append([BASE_HZ * float(p[0]) + float(p[3]), float(p[1]) * 0.6])
		var k: float = exp(-1.0 / (float(RATE) * float(p[2])))
		for v in voices:
			var w: float = TAU * float(v[0]) / float(RATE)
			var env: float = float(v[1])
			for i in range(n):
				mix[i] += env * sin(w * float(i))
				env *= k
	var data = PackedByteArray()
	data.resize(n * 2)
	for i in range(n):
		var t: float = float(i) / float(RATE)
		var attack: float = minf(1.0, t / 0.004)
		var tail: float = minf(1.0, (secs - t) / 0.4)
		var val: float = clampf(mix[i] / norm * attack * tail * 0.85, -1.0, 1.0)
		data.encode_s16(i * 2, int(val * 32000.0))
	return data
