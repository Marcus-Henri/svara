extends Node
# Musicality layer: polyphonic sample-based instruments, scales and tunings, a small
# generative sequencer (arpeggios, chord pads, drifting melodies, euclidean pulses,
# rain of notes) and the ASMR bed (sand, rain, wind, brush, grain ticks, water drops).

signal note_played(freq: float, vel: float)

const SoundBank = preload("res://scripts/sound_bank.gd")

enum Inst { BOWL, HANDPAN, KALIMBA, CHIME, PAD, MUSICBOX, HARP, PIANO, SWELL, TANPURA, GAMELAN, GONG, OUD, EPIANO }
const INST_NAMES = ["Crystal Bowl", "Handpan", "Kalimba", "Tubular Chime", "Glass Pad", "Music Box", "Soft Harp", "Felt Piano", "Singing Swell", "Tanpura", "Gamelan"]     # the gong (index 11) is played only by Gamelan Dream
const INST_KEYS = ["bowl", "pan", "kal", "chime", "pad", "box", "harp", "piano", "swell", "tanp", "gam", "gong", "oud", "ep"]
const INST_GAIN = [0.85, 0.95, 0.9, 0.55, 0.60, 0.9, 0.9, 0.85, 0.55, 0.7, 0.8, 0.8, 0.85, 0.75]

const STYLES = ["Off  (drone only)", "Arpeggio Garden", "Rain of Notes", "Chord Pads", "Melody Drift", "Euclidean Pulse",
	"Wind Chimes", "Bowl Swells", "Tanpura Drone", "Lullaby Box", "Gamelan Dream", "Gregorian Chant", "Raga Dawn", "Nile Evening", "Neon Nocturne",
	"Piano Nocturne", "Airports Drift", "Harbour Nocturne", "Tears in Rain", "Winter Hearth", "Night Train",
	"Mirror Plateaux", "Orbital Drift", "Velvet Decay", "Arctic Stillness",
	"Lucid Stillness", "Chamber of Dusk", "Nine Quiet Rooms", "Black Forest Mist", "Midnight Highway", "Danny Boy", "Winter Carillon",
	"Gymnopédie No. 1", "Clair de Lune", "Shenandoah", "Sakura Sakura"]

const SCALE_DEFS = [
	{"name": "Major Pentatonic", "st": [0, 2, 4, 7, 9]},
	{"name": "Minor Pentatonic", "st": [0, 3, 5, 7, 10]},
	{"name": "Hirajoshi  (Japanese)", "st": [0, 2, 3, 7, 8]},
	{"name": "Lydian", "st": [0, 2, 4, 6, 7, 9, 11]},
	{"name": "Dorian", "st": [0, 2, 3, 5, 7, 9, 10]},
	{"name": "Pelog  (Gamelan)", "st": [0, 1, 3, 7, 8]},
	{"name": "Whole Tone", "st": [0, 2, 4, 6, 8, 10]},
	{"name": "Solfeggio Frequencies", "st": []},
	{"name": "Slendro  (Gamelan)", "st": [0, 2.4, 4.8, 7.2, 9.6]},
]
const SOLFEGGIO = [396.0, 417.0, 528.0, 639.0, 741.0, 852.0, 963.0]
const KEY_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
const JUST = [1.0, 1.0666667, 1.125, 1.2, 1.25, 1.3333333, 1.40625, 1.5, 1.6, 1.6666667, 1.8, 1.875]
const SHRUTI = [1.0, 1.0534979, 1.1111111, 1.1851852, 1.25, 1.3333333, 1.40625, 1.5, 1.5802469, 1.6875, 1.7777778, 1.875]
const INTONATIONS = ["Equal (12-TET)", "Pure Just (5-Limit)", "22-Shruti Raga"]
const PROGRESSION = [0, 5, 3, 4]   # scale degrees of the chord roots, one chord per bar

var bank: RefCounted
var ready_flag: bool = false

# --- musical state (all of it is saved in presets / share codes)
var style: int = 0
var instrument: int = Inst.BOWL
var scale_idx: int = 0
var key_idx: int = 0
var just_tuning: bool = false
var intonation: int = 0            # 0 Equal, 1 Pure Just, 2 22-Shruti Raga
var horizon_fig: int = 0
var _hz_at: Dictionary = {}
var ref_a: float = 440.0
var bpm: float = 60.0
var density: float = 0.5
var swing: float = 0.0
var volume: float = 0.75
var softness: float = 0.0          # 0..1: rolls off the highs for a hushed, ASMR-friendly mix
var breath_active: bool = false    # Eyes-Closed Living Breath filter (1.8 kHz <-> 3.6 kHz)
var breath_level: float = 0.0      # 0..1 inhale/exhale phase
var wander: bool = true            # random stereo placement of notes

# --- ASMR bed levels (0..1)
var sand_level: float = 0.0
var rain_level: float = 0.0
var wind_level: float = 0.0
var brush_level: float = 0.0       # driven by the brush tool
var sand_flow: float = 0.0         # driven by the sand pour
var drop_rate: float = 0.0         # ambient water-drop rate (liquid)

var energy: float = 0.0            # decaying measure of recent note energy (drives visuals)
var last_freq: float = 528.0

var _voices: Array[AudioStreamPlayer] = []
var _voice_i: int = 0
var _ticks: Array[AudioStreamPlayer] = []
var _tick_i: int = 0
var _drops: Array[AudioStreamPlayer] = []
var _drop_i: int = 0
var _bed: Dictionary = {}
var _bus_l: String = "AtelierMusicL"
var _bus_c: String = "AtelierMusicC"
var _bus_r: String = "AtelierMusicR"
var _bus_voices: String = "AtelierVoices"
var _bus_main: String = "AtelierMusic"
var _voices_bus_idx: int = -1
var _lp: AudioEffectLowPassFilter

# Velvet crossfade state: half-cosine S-curve on the voices bus so Master reverb tails ring out naturally
var _xf_phase: int = 0          # 0 idle, 1 fading out, 2 holding breath, 3 fading in
var _xf_t: float = 0.0
var _xf_out: float = 1.5
var _xf_hold: float = 0.35
var _xf_in: float = 1.5
var _xf_gain: float = 1.0
var _xf_start: float = 1.0
var _xf_cb: Callable = Callable()
var _transitioning: bool = false
const LYDIAN = [0, 2, 4, 6, 7, 9, 11]
const MAJOR_S = [0, 2, 4, 5, 7, 9, 11]
var _air: Array = []
var _harb: Dictionary = {}
var _tears: Dictionary = {}
var _wint: Dictionary = {}
var _trn: Dictionary = {}
var _mir: Dictionary = {}
var _orb: Dictionary = {}
var _dec: Dictionary = {}
var _arc: Dictionary = {}
var _luc: Dictionary = {}
var _chm: Dictionary = {}
var _nin: Dictionary = {}
var _gas: Dictionary = {}
var _hwy: Dictionary = {}
var _dan: Dictionary = {}
var danny_lyric_idx: int = 0
var _wcar: Dictionary = {}
var _gym: Dictionary = {}
var _clair: Dictionary = {}
var _shen: Dictionary = {}
var _sak: Dictionary = {}

var _accum: float = 0.0
var _step: int = 0
var _bar: int = 0
var _walk: int = 0
var _tick_timer: float = 0.0
var _drop_timer: float = 0.0
var _rng = RandomNumberGenerator.new()
var _bed_vol: Dictionary = {"sand": 0.0, "rain": 0.0, "wind": 0.0, "brush": 0.0, "ocean": 0.0, "stream": 0.0, "hum": 0.0, "rainstick": 0.0, "softrain": 0.0, "brown": 0.0}
var _gen: int = 0
var paused: bool = false

func bump_generation() -> void:
	_gen += 1

func _defer(delay: float, fn: Callable) -> void:
	var g: int = _gen
	var t := get_tree().create_timer(delay)
	t.timeout.connect(func():
		if g == _gen and not paused and not _transitioning and style > 0:
			fn.call())

# Velvet transition: half-cosine fade-out on the voices bus (letting Master reverb ring out),
# a brief quiet breath, parameter swap, then half-cosine fade-in. Rapid calls re-target cleanly.
func crossfade_to(cb: Callable, fade_out: float = 1.5, hold: float = 0.35, fade_in: float = 1.5) -> void:
	bump_generation()
	if not ready_flag or paused or _voices_bus_idx < 0:
		_transitioning = false
		_xf_phase = 0
		_xf_gain = 1.0
		_air = []
		if cb.is_valid():
			cb.call()
		return
	_transitioning = true
	_xf_cb = cb
	_xf_start = _xf_gain
	_xf_out = maxf(0.18, fade_out * maxf(0.12, _xf_gain))
	_xf_hold = maxf(0.05, hold)
	_xf_in = maxf(0.2, fade_in)
	_xf_t = 0.0
	_xf_phase = 1

func _xf_tick(delta: float) -> void:
	if _xf_phase == 0:
		return
	_xf_t += delta
	if _xf_phase == 1:
		var u: float = clampf(_xf_t / maxf(0.05, _xf_out), 0.0, 1.0)
		var e: float = 0.5 - 0.5 * cos(PI * u)
		_xf_gain = lerpf(_xf_start, 0.0, e)
		if u >= 1.0:
			_xf_gain = 0.0
			_xf_phase = 2
			_xf_t = 0.0
	elif _xf_phase == 2:
		_xf_gain = 0.0
		if _xf_t >= _xf_hold:
			_xf_phase = 3
			_xf_t = 0.0
			_transitioning = false
			_air = []
			_harb = {}
			_tears = {}
			_wint = {}
			_trn = {}
			var fn: Callable = _xf_cb
			_xf_cb = Callable()
			if fn.is_valid():
				fn.call()
	elif _xf_phase == 3:
		var u2: float = clampf(_xf_t / maxf(0.05, _xf_in), 0.0, 1.0)
		_xf_gain = 0.5 - 0.5 * cos(PI * u2)
		if u2 >= 1.0:
			_xf_gain = 1.0
			_xf_phase = 0
	if _voices_bus_idx >= 0:
		AudioServer.set_bus_volume_db(_voices_bus_idx, -80.0 if _xf_gain < 0.0005 else linear_to_db(_xf_gain))

func _exit_tree() -> void:
	_gen += 1
	if bank != null:
		bank.wait_if_needed()
# Soundscapes: 0 off, 1 rain and thunderstorm, 2 ocean waves, 3 forest and birdsong, 4 summer night, 5 fireplace
var scape: int = 0
var scape_level: float = 0.6
var _event_players: Array[AudioStreamPlayer] = []
var _event_i: int = 0
var _event_t: float = 0.0
var _event_armed: bool = false
var _clock: float = 0.0
var _gust_cool: int = 0
var _swell_cool: int = 0
var _lull_a: Array = []
var _lull_b: Array = []
var _gam_deg: int = 2
var _gam_tun: int = 0
var _gam_cyc: int = 0
const GAM_SL = [[0.0, 2.4, 4.8, 7.2, 9.6], [0.0, 1.2, 2.7, 6.7, 8.0]]
const DORIAN = [0, 2, 3, 5, 7, 9, 10]
const BHOOPALI = [0, 2, 4, 7, 9]
const HIJAZ = [0, 1, 4, 5, 7, 8, 10]
var _ch_n: int = 0
var _ch_deg: int = 0
var _ch_next: float = 0.0
var _ch_vowel: int = 0
var _ch_org: bool = false
var _rg_n: int = 0
var _rg_deg: int = 0
var _rg_next: float = 0.0
var _nl_n: int = 0
var _nl_deg: int = 4
var _nl_next: float = 0.0
var _nl_ney: bool = false
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10]
const NEON_PROG = [0, 5, 3, 6]
var _ne_c: int = -1
var _ne_deg: int = 4
var _ne_n: int = 0
var _ne_next: float = 0.0

func _ready() -> void:
	_rng.randomize()
	_build_buses()
	for i in range(28):
		var p = AudioStreamPlayer.new()
		p.bus = _bus_c
		p.volume_db = -80.0
		add_child(p)
		_voices.append(p)
	for i in range(12):
		var t = AudioStreamPlayer.new()
		t.bus = _bus_main
		add_child(t)
		_ticks.append(t)
	for i in range(6):
		var d = AudioStreamPlayer.new()
		d.bus = _bus_c
		add_child(d)
		_drops.append(d)
	for i in range(4):
		var ev = AudioStreamPlayer.new()
		ev.bus = _bus_c
		add_child(ev)
		_event_players.append(ev)
	bank = SoundBank.new()
	bank.start_async()

func _build_buses() -> void:
	_add_bus(_bus_main, "Master")
	var main_idx: int = AudioServer.get_bus_index(_bus_main)
	_lp = AudioEffectLowPassFilter.new()
	_lp.cutoff_hz = 4200.0
	AudioServer.add_bus_effect(main_idx, _lp)
	var lim = AudioEffectHardLimiter.new()
	lim.ceiling_db = -1.5
	AudioServer.add_bus_effect(main_idx, lim)
	_add_bus(_bus_voices, _bus_main)
	_voices_bus_idx = AudioServer.get_bus_index(_bus_voices)
	for pair in [[_bus_l, -0.7], [_bus_c, 0.0], [_bus_r, 0.7]]:
		_add_bus(pair[0], _bus_voices)
		var pan = AudioEffectPanner.new()
		pan.pan = pair[1]
		AudioServer.add_bus_effect(AudioServer.get_bus_index(pair[0]), pan)

func _add_bus(bus_name: String, send: String) -> void:
	if AudioServer.get_bus_index(bus_name) >= 0:
		return
	AudioServer.add_bus()
	var idx: int = AudioServer.bus_count - 1
	AudioServer.set_bus_name(idx, bus_name)
	AudioServer.set_bus_send(idx, send)

# ------------------------------------------------------------------ tuning
func root_hz() -> float:
	var c4: float = ref_a * pow(2.0, -9.0 / 12.0)
	return c4 * pow(2.0, float(key_idx) / 12.0)

func _ratio_for_semi(semis_f: float) -> float:
	var mode: int = intonation if intonation > 0 else (1 if just_tuning else 0)
	var semis: int = int(semis_f)
	if mode == 1 and is_equal_approx(semis_f, float(semis)):
		return JUST[posmod(semis, 12)] * pow(2.0, floorf(float(semis) / 12.0))
	if mode == 2 and is_equal_approx(semis_f, float(semis)):
		return SHRUTI[posmod(semis, 12)] * pow(2.0, floorf(float(semis) / 12.0))
	return pow(2.0, semis_f / 12.0)

# Frequency of scale degree `deg` (may be negative / above the scale) shifted by `oct` octaves
func scale_hz(deg: int, oct: int = 0) -> float:
	var def = SCALE_DEFS[scale_idx]
	if def.st.is_empty():
		var n: int = SOLFEGGIO.size()
		var o: int = floori(float(deg) / float(n))
		return SOLFEGGIO[posmod(deg, n)] * (ref_a / 440.0) * pow(2.0, float(o + oct - 1))
	var st: Array = def.st
	var n2: int = st.size()
	var o2: int = floori(float(deg) / float(n2))
	var semis_f: float = float(st[posmod(deg, n2)])
	var oct_total: int = o2 + oct
	return root_hz() * _ratio_for_semi(semis_f) * pow(2.0, float(oct_total))

func midi_to_hz(note: int) -> float:
	return ref_a * pow(2.0, float(note - 69) / 12.0)

# ------------------------------------------------------------------ playing
func play_note(freq: float, vel: float = 0.7, inst: int = -1, pan: float = 0.0) -> void:
	if not ready_flag:
		return
	if inst < 0:
		inst = instrument
	var shown: float = freq
	while freq > 660.0:               # keep every note in a soft register: no thin, high beeps
		freq *= 0.5
	var hi: bool = freq >= 440.0
	var s: AudioStreamWAV = bank.get_stream(INST_KEYS[inst] + ("_hi" if hi else "_lo"))
	if s == null:
		return
	var v: AudioStreamPlayer = _next_voice()
	v.stream = s
	v.pitch_scale = clampf(freq / (bank.HI_HZ if hi else bank.LO_HZ), 0.2, 6.0)
	v.volume_db = linear_to_db(maxf(0.0001, pow(clampf(vel, 0.0, 1.0), 1.4) * INST_GAIN[inst] * volume))
	v.bus = _bus_l if pan < -0.3 else (_bus_r if pan > 0.3 else _bus_c)
	v.play()
	energy = minf(1.6, energy + vel * 0.55)
	last_freq = shown
	note_played.emit(shown, vel)

func _next_voice() -> AudioStreamPlayer:
	var v: AudioStreamPlayer = null
	for k in range(_voices.size()):
		var idx: int = (_voice_i + k) % _voices.size()
		if not _voices[idx].playing:
			_voice_i = (idx + 1) % _voices.size()
			v = _voices[idx]
			break
	if v == null:
		_voice_i = (_voice_i + 1) % _voices.size()
		v = _voices[_voice_i]
	if v.has_meta("tw"):                 # a held note's fade must not touch the next note on this voice
		var old = v.get_meta("tw")
		if old is Tween and old.is_valid():
			old.kill()
		v.remove_meta("tw")
	return v

# A held note (a sung vowel, a flute): it can glide in from another pitch, then fades away when its time is up.
func play_held(key: String, base_hz: float, freq: float, vel: float, dur: float, pan: float = 0.0, from_hz: float = 0.0, gain: float = 0.62) -> void:
	if not ready_flag:
		return
	var s: AudioStreamWAV = bank.get_stream(key)
	if s == null:
		return
	var v: AudioStreamPlayer = _next_voice()
	v.stream = s
	var target: float = clampf(freq / base_hz, 0.25, 4.0)
	var glide: float = minf(0.8, dur * 0.6) if from_hz > 0.0 else 0.0
	v.pitch_scale = clampf(from_hz / base_hz, 0.25, 4.0) if from_hz > 0.0 else target
	v.volume_db = linear_to_db(maxf(0.0001, pow(clampf(vel, 0.0, 1.0), 1.4) * gain * volume))
	v.bus = _bus_l if pan < -0.3 else (_bus_r if pan > 0.3 else _bus_c)
	v.play()
	var tw = create_tween()
	if glide > 0.0:
		tw.tween_property(v, "pitch_scale", target, glide).set_trans(Tween.TRANS_SINE)
	tw.tween_interval(maxf(0.1, dur - glide))
	tw.tween_property(v, "volume_db", -60.0, 1.0)
	tw.tween_callback(v.stop)
	v.set_meta("tw", tw)
	energy = minf(1.6, energy + vel * 0.4)
	last_freq = freq
	note_played.emit(freq, vel)

# A mode laid on the key's root, kept in a comfortable register for a voice or a flute.
func _mode_hz(steps: Array, deg: int, lo: float = 147.0, hi: float = 294.0) -> float:
	var b: float = root_hz()
	while b >= hi:
		b *= 0.5
	while b < lo:
		b *= 2.0
	var n: int = steps.size()
	var o: int = floori(float(deg) / float(n))
	return b * _ratio_for_semi(float(steps[posmod(deg, n)])) * pow(2.0, float(o))

func _play_chant(hz: float, vel: float, dur: float, pan: float, vowel: int) -> void:
	var lo: bool = hz < 150.0
	play_held("chant_%s_%s" % ["a" if vowel == 0 else "o", "lo" if lo else "hi"], 110.0 if lo else 196.0, hz, vel, dur, pan, 0.0, 0.55)

# Gregorian Chant: a cantor in the Dorian mode, mostly by step, each phrase settling on the final; now and then a second
# voice follows a fifth below, as in the earliest organum. Long rests between phrases.
func _chant_style() -> void:
	if _clock < _ch_next:
		return
	if _ch_n == 0:
		_ch_n = 5 + _rng.randi_range(0, 4)
		_ch_deg = [0, 2, 4][_rng.randi_range(0, 2)]
		_ch_vowel = _rng.randi_range(0, 1)
		_ch_org = _rng.randf() < 0.55
	var last: bool = _ch_n == 1
	var walk = [-1, -1, 0, 1, 1, 2, -2]
	_ch_deg = 0 if last else clampi(_ch_deg + int(walk[_rng.randi_range(0, 6)]), 0, 6)
	var dur: float = _rng.randf_range(5.0, 7.0) if last else _rng.randf_range(1.4, 3.0) * (1.6 if _rng.randf() < 0.2 else 1.0)
	var hz: float = _mode_hz(DORIAN, _ch_deg, 98.0, 196.0)
	_play_chant(hz, _rng.randf_range(0.5, 0.62), dur, -0.15, _ch_vowel)
	if _ch_org:
		_play_chant(hz * 2.0 / 3.0, 0.36, dur, 0.18, 1 - _ch_vowel)
	_ch_n -= 1
	_ch_next = _clock + dur * 0.95 + (_rng.randf_range(5.0, 10.0) if last else 0.0)

# Raga Dawn: a tanpura turning round, and a bansuri finding its way through Bhoopali in slow phrases that glide from note
# to note and settle on Sa, with a temple bowl at the close.
func _raga() -> void:
	if _step % 4 == 0:
		var c: int = (_step >> 2) % 4
		var mult = [0.75, 1.0, 1.0, 0.5]
		play_note(root_hz() * float(mult[c]), 0.3 if c == 3 else 0.26, Inst.TANPURA, -0.25 if c % 2 == 0 else 0.25)
	if _clock < _rg_next:
		return
	if _rg_n == 0:
		_rg_n = 3 + _rng.randi_range(0, 3)
		_rg_deg = [0, 2, 4][_rng.randi_range(0, 2)]
	var prev: int = _rg_deg
	var last: bool = _rg_n == 1
	var walk = [-2, -1, -1, 1, 1, 2]
	_rg_deg = [0, 0, 2][_rng.randi_range(0, 2)] if last else clampi(_rg_deg + int(walk[_rng.randi_range(0, 5)]), 0, 6)
	var dur: float = _rng.randf_range(4.0, 6.5) if last else _rng.randf_range(1.6, 3.2)
	play_held("flute", 294.0, _mode_hz(BHOOPALI, _rg_deg), _rng.randf_range(0.42, 0.55), dur, 0.1, _mode_hz(BHOOPALI, prev), 0.55)
	if last and _rng.randf() < 0.5 + density * 0.3:
		_defer(dur * 0.8, play_note.bind(root_hz() * 0.5, 0.3, Inst.BOWL, -0.2))
	_rg_n -= 1
	_rg_next = _clock + dur * 0.92 + (_rng.randf_range(4.0, 8.0) if last else 0.0)

func _brass_note(hz: float, vel: float, dur: float, pan: float) -> void:
	if hz < 200.0:
		play_held("brass_lo", 110.0, hz, vel, dur, pan, 0.0, 0.42)
	else:
		play_held("brass_hi", 294.0, hz, vel, dur, pan, 0.0, 0.42)

# Neon Nocturne: slow analog brass swelling through a minor progression over a deep bass, a lead voice that glides between
# long notes, and soft electric-piano bells drifting through the chord. Unhurried, like rain at night.
func _neon() -> void:
	var slot: int = _step % 32
	if slot == 0:
		_ne_c = (_ne_c + 1) % NEON_PROG.size()
	var r: int = int(NEON_PROG[maxi(_ne_c, 0)])
	if slot % 16 == 0:
		var dur: float = _step_len(_step) * 16.0 + 0.4
		var offs = [0, 2, 4, 7]
		for k in range(4):
			var hz: float = _mode_hz(AEOLIAN, r + int(offs[k]), 110.0, 220.0)
			var v: float = (0.42 - float(k) * 0.05) * (1.0 if slot == 0 else 0.8)
			if k == 0:
				_brass_note(hz, v, dur, -0.5)
			else:
				_defer(float(k) * 0.35, _brass_note.bind(hz, v, dur - float(k) * 0.35, (float(k) - 1.5) * 0.35))
		play_held("bass", 55.0, _mode_hz(AEOLIAN, r, 110.0, 220.0) * 0.5, 0.5, dur, 0.0, 0.0, 0.5)
	if slot % 4 == 2 and _rng.randf() < 0.16 + density * 0.3:
		var pk = [0, 2, 4, 7]
		play_note(_mode_hz(AEOLIAN, r + int(pk[_rng.randi_range(0, 3)]), 196.0, 392.0), _rng.randf_range(0.18, 0.3), Inst.EPIANO, _rng.randf_range(-0.7, 0.7))
	if _clock < _ne_next:
		return
	if _ne_n == 0:
		_ne_n = 3 + _rng.randi_range(0, 2)
	var last: bool = _ne_n == 1
	var prev: int = _ne_deg
	var walk = [-2, -1, -1, 1, 1, 2, 3]
	var ends = [0, 2, 4]
	_ne_deg = clampi(r + int(ends[_rng.randi_range(0, 2)]), 0, 8) if last else clampi(_ne_deg + int(walk[_rng.randi_range(0, 6)]), 0, 8)
	var ldur: float = _rng.randf_range(4.5, 7.0) if last else _rng.randf_range(2.2, 4.2)
	play_held("brass_hi", 294.0, _mode_hz(AEOLIAN, _ne_deg), _rng.randf_range(0.42, 0.55), ldur, _rng.randf_range(-0.2, 0.2), _mode_hz(AEOLIAN, prev), 0.5)
	_ne_n -= 1
	_ne_next = _clock + ldur * 0.9 + (_rng.randf_range(6.0, 12.0) if last else 0.0)

# Nile Evening: a slow oud in Maqam Hijaz, its low tonic and fifth like a heartbeat, runs that descend home,
# and now and then a ney breathing over them.
func _nile() -> void:
	if _step % 8 == 0:
		play_note(_mode_hz(HIJAZ, 0) * 0.5, 0.34, Inst.OUD, -0.2)
	if _step % 8 == 4 and _rng.randf() < 0.6:
		play_note(_mode_hz(HIJAZ, 4) * 0.5, 0.24, Inst.OUD, 0.2)
	if _clock < _nl_next:
		return
	if _nl_n == 0:
		_nl_n = 4 + _rng.randi_range(0, 3)
		_nl_deg = [4, 5, 6][_rng.randi_range(0, 2)]
		_nl_ney = _rng.randf() < 0.55
	var last: bool = _nl_n == 1
	var walk = [-1, -1, -1, 0, 1]
	_nl_deg = 0 if last else clampi(_nl_deg + int(walk[_rng.randi_range(0, 4)]), 0, 7)
	play_note(_mode_hz(HIJAZ, _nl_deg), _rng.randf_range(0.34, 0.5), Inst.OUD, _rng.randf_range(-0.3, 0.3))
	if _nl_n == 3 and _nl_ney:
		play_held("ney", 294.0, _mode_hz(HIJAZ, [0, 4][_rng.randi_range(0, 1)]), 0.42, _rng.randf_range(4.0, 6.0), 0.1, 0.0, 0.5)
	_nl_n -= 1
	_nl_next = _clock + (_rng.randf_range(5.0, 9.0) if last else _rng.randf_range(0.7, 1.5))

func _pan() -> float:
	return _rng.randf_range(-0.8, 0.8) if wander else 0.0

func play_drop(size: float = 0.5) -> void:
	if not ready_flag:
		return
	var s: AudioStreamWAV = bank.get_stream("drop%d" % _rng.randi_range(0, 5))
	var p: AudioStreamPlayer = _drops[_drop_i]
	_drop_i = (_drop_i + 1) % _drops.size()
	p.stream = s
	p.pitch_scale = _rng.randf_range(0.8, 1.5) * (1.3 - clampf(size, 0.0, 1.0) * 0.6)
	p.volume_db = linear_to_db(clampf(0.25 + size * 0.5, 0.05, 0.9) * volume)
	p.bus = [_bus_l, _bus_c, _bus_r][_rng.randi_range(0, 2)] if wander else _bus_c
	p.play()

func play_tick(vol: float = 0.5) -> void:
	if not ready_flag:
		return
	var t: AudioStreamPlayer = _ticks[_tick_i]
	_tick_i = (_tick_i + 1) % _ticks.size()
	t.stream = bank.get_stream("tick%d" % _rng.randi_range(0, 5))
	t.pitch_scale = _rng.randf_range(0.8, 1.35)
	t.volume_db = linear_to_db(clampf(vol * _rng.randf_range(0.5, 1.0), 0.01, 1.0) * volume)
	t.play()

# A single bright strike whose pitch follows where the plate was tapped (x, y in -1..1)
func play_at(x: float, y: float, vel: float = 0.8) -> void:
	var deg: int = int(floor((x * 0.5 + 0.5) * 8.0)) - 1
	var oct: int = 0 if y > 0.15 else 1
	play_note(scale_hz(deg, oct), vel, -1, clampf(x, -0.8, 0.8) if wander else 0.0)

# ------------------------------------------------------------------ sequencer
func _step_len(step: int) -> float:
	var base: float = 60.0 / maxf(bpm, 20.0) * 0.5
	return base * (1.0 + swing * 0.5) if step % 2 == 0 else base * (1.0 - swing * 0.5)

func _chord_root() -> int:
	return PROGRESSION[_bar % PROGRESSION.size()]

func _tick_step() -> void:
	var s: int = _step % 8
	if s == 0:
		_bar += 1
	# density ebbs and flows on two slow, unrelated cycles, so a phrase never repeats the same way twice
	var user_density: float = density
	density = clampf(density * (0.82 + 0.3 * sin(_clock / 41.0) * sin(_clock / 97.0 + 1.3)), 0.0, 1.0)
	match style:
		1: _arp(s)
		2: _rain_notes(s)
		3: _pads(s)
		4: _melody(s)
		5: _euclid(_step % 16)
		6: _chimes()
		7: _swells()
		8: _tanpura()
		9: _lullaby()
		10: _gamelan()
		11: _chant_style()
		12: _raga()
		13: _nile()
		14: _neon()
		15: _nocturne()
	density = user_density
	_step += 1

func _arp(s: int) -> void:
	var root: int = _chord_root()
	var tones = [root, root + 2, root + 4, root + 7, root + 4, root + 2, root + 9, root + 2]
	if s == 0:
		play_note(scale_hz(root, -1), 0.40, Inst.PAD, 0.0)
	if _rng.randf() < 0.55 + 0.45 * density:
		var deg: int = tones[s]
		play_note(scale_hz(deg, 0), _rng.randf_range(0.42, 0.7), -1, _pan())
	elif _rng.randf() < density * 0.4:
		play_note(scale_hz(root + 4 + _rng.randi_range(0, 4), 1), _rng.randf_range(0.2, 0.4), Inst.CHIME, _pan())

func _rain_notes(s: int) -> void:
	if _rng.randf() < 0.10 + 0.55 * density:
		var deg: int = _rng.randi_range(0, 9)
		var oct: int = 1 if _rng.randf() < 0.6 else 0
		var v: float = _rng.randf_range(0.25, 0.65)
		var p: float = _pan()
		play_note(scale_hz(deg, oct), v, -1, p)
		if _rng.randf() < 0.22:
			play_note(scale_hz(deg + 2, oct + 1), v * 0.45, Inst.CHIME, -p)
	if s == 0 and _rng.randf() < 0.5:
		play_note(scale_hz(_chord_root(), -1), 0.30, Inst.PAD, 0.0)

func _pads(s: int) -> void:
	if s == 0:
		var root: int = _chord_root()
		play_note(scale_hz(root, -1), 0.50, Inst.PAD, -0.4)
		play_note(scale_hz(root + 2, -1), 0.40, Inst.PAD, 0.4)
		play_note(scale_hz(root + 4, 0), 0.34, Inst.PAD, 0.0)
		play_note(scale_hz(root, 0), 0.50, Inst.BOWL, 0.0)
	elif _rng.randf() < 0.10 + 0.30 * density:
		play_note(scale_hz(_chord_root() + _rng.randi_range(2, 8), 1), _rng.randf_range(0.2, 0.45), Inst.CHIME, _pan())

func _melody(s: int) -> void:
	if (_bar % 4) == 3 and s >= 4:
		return   # breathe at the end of each four-bar phrase
	if _rng.randf() < 0.28 + 0.55 * density:
		var d: float = _rng.randf()
		_walk += (-2 if d < 0.15 else (-1 if d < 0.45 else (1 if d < 0.85 else 2)))
		_walk = clampi(_walk, -3, 9)
		play_note(scale_hz(_walk, 0), _rng.randf_range(0.4, 0.75), -1, _pan())
	if s == 0:
		play_note(scale_hz(_chord_root(), -1), 0.32, Inst.PAD, 0.0)

func _euclid(s: int) -> void:
	var pulses: int = clampi(int(round(density * 9.0)) + 2, 2, 12)
	if (s * pulses) % 16 < pulses:
		var idx: int = int(float(s * pulses) / 16.0)
		var seq = [0, 2, 4, 2, 5, 4, 1, 3]
		var deg: int = int(seq[idx % seq.size()]) + _chord_root()
		play_note(scale_hz(deg, 0), 0.75 if idx == 0 else _rng.randf_range(0.35, 0.6), -1, _pan())
	if s == 0:
		play_note(scale_hz(_chord_root(), -1), 0.45, Inst.BOWL, 0.0)

# Wind Chimes: a breeze sets a few chimes ringing, then a long quiet.
func _chimes() -> void:
	if _gust_cool > 0:
		_gust_cool -= 1
		return
	if _rng.randf() > 0.07 + density * 0.2:
		return
	var n: int = 2 + _rng.randi_range(0, 5)
	var w: float = 0.0
	var v: float = _rng.randf_range(0.35, 0.6)
	var pan0: float = _rng.randf_range(-0.8, 0.8)
	var ins: int = Inst.CHIME if _rng.randf() < 0.75 else Inst.MUSICBOX
	for k in range(n):
		var hz: float = scale_hz(_rng.randi_range(5, 13), 0)
		var pn: float = clampf(pan0 + _rng.randf_range(-0.25, 0.25), -1.0, 1.0)
		if w <= 0.01:
			play_note(hz, v, ins, pn)
		else:
			_defer(w, play_note.bind(hz, v, ins, pn))
		w += _rng.randf_range(0.12, 0.55)
		v *= _rng.randf_range(0.75, 0.95)
	_gust_cool = int((w + _rng.randf_range(3.0, 9.0)) / maxf(_step_len(0), 0.1))

# Bowl Swells: long, overlapping singing bowls that rise and fall like breath.
func _swells() -> void:
	if _swell_cool > 0:
		_swell_cool -= 1
		return
	var n: int = 1 + (1 if _rng.randf() < 0.45 else 0) + (1 if _rng.randf() < 0.15 else 0)
	var degs = [0, 0, 2, 3, 4]
	var lead: float = 0.0
	for k in range(n):
		var hz: float = scale_hz(int(degs[_rng.randi_range(0, 4)]), -1 if _rng.randf() < 0.35 else 0)
		var v: float = _rng.randf_range(0.4, 0.7)
		var pn: float = _rng.randf_range(-0.6, 0.6)
		if k == 0:
			play_note(hz, v, Inst.SWELL, pn)
		else:
			lead += _rng.randf_range(1.5, 3.5)
			_defer(lead, play_note.bind(hz, v, Inst.SWELL, pn))
	_swell_cool = int(_rng.randf_range(8.0, 18.0) / (0.5 + density) / maxf(_step_len(0), 0.1))

# Tanpura Drone: Pa, Sa, Sa, low Sa, round and round, with a rare soft note above.
func _tanpura() -> void:
	if _step % 2 != 0:
		return
	var c: int = (_step >> 1) % 4
	var mult = [0.75, 1.0, 1.0, 0.5]
	play_note(root_hz() * float(mult[c]), 0.5 if c == 3 else 0.42, Inst.TANPURA, -0.25 if c % 2 == 0 else 0.25)
	if c == 3 and _rng.randf() < 0.16 + density * 0.25:
		var degs = [2, 3, 4, 5, 7]
		var hz: float = scale_hz(int(degs[_rng.randi_range(0, 4)]), 0)
		var delay: float = _step_len(0) * _rng.randf_range(0.6, 1.8)
		_defer(delay, play_note.bind(hz, _rng.randf_range(0.2, 0.35), Inst.HARP, _rng.randf_range(-0.5, 0.5)))

# Gamelan Dream: a slow colotomic cycle. A deep gong closes each 32-step cycle, a smaller gong marks the middle,
# a kenong answers on the half-phrases, a soft melody walks the slendro or pelog notes, and the players now and then
# echo it an octave higher.
func _gam_hz(deg: int, oct: int) -> float:
	var st: Array = GAM_SL[_gam_tun]
	var n: int = st.size()
	var o: int = floori(float(deg) / float(n))
	return root_hz() * pow(2.0, (float(st[posmod(deg, n)]) + 12.0 * float(o + oct)) / 12.0)

func _gamelan() -> void:
	var slot: int = _step % 32
	if slot == 0:
		play_note(_gam_hz(0, -2), 0.5, Inst.GONG, 0.0)
		_gam_cyc += 1
		if _gam_cyc % 4 == 0 and _rng.randf() < 0.3:
			_gam_tun = 1 - _gam_tun
	elif slot == 16:
		play_note(_gam_hz(3, -2), 0.32, Inst.GONG, -0.2)
	if slot % 8 == 4:
		var kn = [1, 2, 4]
		play_note(_gam_hz(int(kn[_rng.randi_range(0, 2)]), -1), 0.26, Inst.GAMELAN, 0.3)
	if slot % 4 == 0:
		if slot == 0:
			_gam_deg = 0
		elif slot == 28:
			_gam_deg = 0 if _rng.randf() < 0.5 else 4
		else:
			var walk = [-2, -1, -1, 0, 1, 1, 2]
			_gam_deg = clampi(_gam_deg + int(walk[_rng.randi_range(0, 6)]), 0, 9)
		if slot == 0 or _rng.randf() < 0.9:
			play_note(_gam_hz(_gam_deg, -1), _rng.randf_range(0.34, 0.5), Inst.GAMELAN, _rng.randf_range(-0.15, 0.15))
	elif slot % 2 == 0 and _rng.randf() < 0.12 + density * 0.35:
		var up: int = 5 if _rng.randf() < 0.5 else 0
		play_note(_gam_hz(_gam_deg + up, 0), _rng.randf_range(0.14, 0.26), Inst.GAMELAN, _rng.randf_range(-0.7, 0.7))
	if slot == 24 and _rng.randf() < density * 0.5:
		for k in range(4):
			var hz: float = _gam_hz(_gam_deg + 4 - k, 0)
			var pn: float = _rng.randf_range(-0.5, 0.5)
			var v: float = _rng.randf_range(0.12, 0.2)
			if k == 0:
				play_note(hz, v, Inst.GAMELAN, pn)
			else:
				_defer(_step_len(0) * 0.5 * float(k), play_note.bind(hz, v, Inst.GAMELAN, pn))

func _lull_phrase() -> Array:
	var out: Array = []
	var steps = [-2, -1, -1, 0, 1, 1, 2]
	var d: int = [2, 4, 4, 5][_rng.randi_range(0, 3)]
	for i in range(16):
		if i == 15 or (i % 4 == 3 and _rng.randf() < 0.55) or (i > 0 and _rng.randf() < 0.14):
			out.append(-99)
			continue
		d = clampi(d + int(steps[_rng.randi_range(0, 6)]), 0, 9)
		out.append(d)
	out[14] = [0, 2, 4][_rng.randi_range(0, 2)]
	return out

# Lullaby Box: a small tune on a music box, four phrases A A' B A, remade every so often.
func _lullaby() -> void:
	if _step % 2 != 0:
		return
	var slot: int = (_step >> 1) % 16
	var bar4: int = (_step >> 5) % 4
	if _lull_a.is_empty() or _step % 128 == 0:
		_lull_a = _lull_phrase()
		_lull_b = _lull_phrase()
	var ph: Array = _lull_b if bar4 == 2 else _lull_a
	var deg: int = int(ph[slot])
	if bar4 == 1 and deg != -99 and _rng.randf() < 0.3:
		deg += [-1, 1][_rng.randi_range(0, 1)]
	if slot % 8 == 0 and _rng.randf() < 0.7:
		play_note(scale_hz(0, -1), 0.3, Inst.HARP, -0.3)
	if deg == -99:
		return
	play_note(scale_hz(deg, 1), _rng.randf_range(0.32, 0.5), Inst.MUSICBOX, _rng.randf_range(-0.3, 0.3))

# Piano Nocturne: a felt piano in no hurry. The left hand rolls each chord slowly upward over two bars,
# the right hand sings a few notes of the chord and a step between, then rests and listens.
const NOC_PROG = [0, 5, 3, 4, 0, 3, 5, 4]
var _noc_c: int = -1
var _noc_deg: int = 7
var _noc_rest: float = 0.0

func _nocturne() -> void:
	var slot: int = _step % 16
	if slot == 0:
		_noc_c = (_noc_c + 1) % NOC_PROG.size()
	var r: int = NOC_PROG[maxi(_noc_c, 0)]
	var lh = {0: [r, -1, 0.42], 3: [r + 4, -1, 0.3], 6: [r + 2, 0, 0.27], 10: [r + 4, 0, 0.22]}
	if lh.has(slot):
		var n: Array = lh[slot]
		play_note(scale_hz(int(n[0]), int(n[1])), float(n[2]) * _rng.randf_range(0.9, 1.05), Inst.PIANO, -0.25 + slot * 0.02)
	if slot % 2 != 0 or _clock < _noc_rest:
		return
	if _rng.randf() > 0.22 + density * 0.35:
		return
	if _rng.randf() < 0.6:
		_noc_deg = [r, r + 2, r + 4, r + 7][_rng.randi_range(0, 3)] + 7
	else:
		_noc_deg = clampi(_noc_deg + [-1, 1][_rng.randi_range(0, 1)], 5, 14)
	play_note(scale_hz(_noc_deg, 0), _rng.randf_range(0.28, 0.42), Inst.PIANO, _rng.randf_range(0.1, 0.4))
	if _rng.randf() < 0.18:
		_noc_rest = _clock + _step_len(0) * _rng.randf_range(6.0, 14.0)     # a breath between phrases

# Airports Drift: inspired by Brian Eno's Ambient 1: Music for Airports.
# Six independent incommensurable tape loops (17.3 s, 23.1 s, 29.7 s, 37.4 s, 43.9 s, 53.2 s) in Lydian suspension:
# two hushed felt-piano motifs, two wordless vowel choir swells, a deep warm glass pad, and a rare high shimmer.
func _tick_airports() -> void:
	if _air.is_empty():
		var t0: float = _clock
		_air = [
			{"period": 17.3, "next": t0 + 0.25, "kind": "pianoA"},
			{"period": 23.1, "next": t0 + 4.8,  "kind": "pianoB"},
			{"period": 29.7, "next": t0 + 2.4,  "kind": "choirA"},
			{"period": 37.4, "next": t0 + 11.6, "kind": "choirB"},
			{"period": 43.9, "next": t0 + 0.9,  "kind": "pad"},
			{"period": 53.2, "next": t0 + 19.2, "kind": "shimmer"},
		]
	for lp in _air:
		if _clock < float(lp.next):
			continue
		lp.next = _clock + float(lp.period) * _rng.randf_range(0.96, 1.04)
		var kind: String = str(lp.kind)
		if kind == "pianoA":
			var motif: Array = [[0, 0.0, 0.36], [4, 2.6, 0.30], [2, 5.8, 0.24]] if _rng.randf() < 0.65 else [[0, 0.0, 0.34], [6, 3.1, 0.26], [4, 6.4, 0.22]]
			for item in motif:
				var hz: float = _mode_hz(LYDIAN, int(item[0]), 174.0, 349.0)
				var dt: float = float(item[1])
				var vel: float = float(item[2]) * _rng.randf_range(0.9, 1.06)
				if dt <= 0.01:
					play_note(hz, vel, Inst.PIANO, -0.22)
				else:
					_defer(dt, play_note.bind(hz, vel, Inst.PIANO, -0.22 + dt * 0.05))
		elif kind == "pianoB":
			var pair: Array = [1, 3] if _rng.randf() < 0.5 else [4, 5]
			play_note(_mode_hz(LYDIAN, int(pair[0]), 261.0, 523.0), _rng.randf_range(0.24, 0.32), Inst.PIANO, 0.28)
			_defer(_rng.randf_range(3.2, 4.6), play_note.bind(_mode_hz(LYDIAN, int(pair[1]), 261.0, 523.0), _rng.randf_range(0.20, 0.28), Inst.PIANO, 0.16))
		elif kind == "choirA":
			var degs = [0, 4, 2, 6]
			var hz: float = _mode_hz(LYDIAN, int(degs[_rng.randi_range(0, 3)]), 174.0, 349.0)
			_play_chant(hz, _rng.randf_range(0.32, 0.42), _rng.randf_range(6.8, 9.2), -0.32, 0)
		elif kind == "choirB":
			var degs2 = [4, 1, 5, 0]
			var hz2: float = _mode_hz(LYDIAN, int(degs2[_rng.randi_range(0, 3)]), 130.0, 261.0)
			_play_chant(hz2, _rng.randf_range(0.30, 0.40), _rng.randf_range(7.8, 10.6), 0.32, 1)
		elif kind == "pad":
			play_note(_mode_hz(LYDIAN, 0, 87.0, 174.0), 0.34, Inst.PAD, -0.18)
			_defer(0.55, play_note.bind(_mode_hz(LYDIAN, 4, 130.0, 261.0), 0.26, Inst.PAD, 0.18))
		elif kind == "shimmer":
			var degs3 = [3, 6, 4, 1]
			play_note(_mode_hz(LYDIAN, int(degs3[_rng.randi_range(0, 3)]), 349.0, 620.0), _rng.randf_range(0.22, 0.30), Inst.SWELL, _rng.randf_range(-0.45, 0.45))

# Harbour Nocturne (Style 17): Sakamoto / Yoshimura inspired glass-tower ambient in Lydian.
func _tick_harbour() -> void:
	const PROG = [0, 5, 3, 1, 4, 2]
	if _harb.is_empty():
		_harb = {"c": -1, "next_chord": _clock + 0.2, "next_mel": _clock + 4.8, "next_spark": _clock + 3.2, "deg": 4}
	if _clock >= float(_harb.next_chord):
		_harb.c = (int(_harb.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_harb.c)])
		play_note(_mode_hz(LYDIAN, r, 110.0, 220.0), _rng.randf_range(0.30, 0.38), Inst.PIANO, -0.28)
		_defer(_rng.randf_range(0.65, 0.95), play_note.bind(_mode_hz(LYDIAN, r + 4, 146.0, 294.0), _rng.randf_range(0.22, 0.29), Inst.PIANO, -0.10))
		_defer(_rng.randf_range(1.5, 2.0), play_note.bind(_mode_hz(LYDIAN, r + 8, 240.0, 520.0), _rng.randf_range(0.24, 0.32), Inst.PIANO, 0.16))
		_defer(_rng.randf_range(2.8, 3.6), play_note.bind(_mode_hz(LYDIAN, r + 6, 220.0, 480.0), _rng.randf_range(0.18, 0.25), Inst.PIANO, 0.32))
		if int(_harb.c) % 2 == 0:
			_defer(0.25, play_note.bind(_mode_hz(LYDIAN, r, 98.0, 196.0), 0.22, Inst.PAD, -0.22))
			_defer(0.9, play_note.bind(_mode_hz(LYDIAN, r + 2, 196.0, 392.0), 0.15, Inst.PAD, 0.22))
		_harb.next_chord = _clock + _rng.randf_range(10.5, 14.5)
	var r: int = int(PROG[maxi(int(_harb.c), 0)])
	if _clock >= float(_harb.next_mel):
		var picks = [r + 2, r + 4, r + 6, r + 8]
		var steps = [-2, -1, 1, 2]
		_harb.deg = int(picks[_rng.randi_range(0, 3)]) if _rng.randf() < 0.55 else clampi(int(_harb.deg) + int(steps[_rng.randi_range(0, 3)]), 0, 12)
		play_note(_mode_hz(LYDIAN, int(_harb.deg), 260.0, 560.0), _rng.randf_range(0.20, 0.30), Inst.PIANO, _rng.randf_range(-0.1, 0.45))
		_harb.next_mel = _clock + _rng.randf_range(6.5, 11.5)
	if _clock >= float(_harb.next_spark):
		var sp_degs = [4, 6, 8, 11]
		var sp_inst: int = Inst.HARP if _rng.randf() < 0.6 else Inst.MUSICBOX
		play_note(_mode_hz(LYDIAN, r + int(sp_degs[_rng.randi_range(0, 3)]), 330.0, 650.0), _rng.randf_range(0.12, 0.20), sp_inst, _rng.randf_range(-0.68, 0.68))
		_harb.next_spark = _clock + _rng.randf_range(4.5, 9.5) / (0.6 + density * 0.8)

# Tears in Rain (Style 18): Vangelis / Blade Runner homage — lush CS-80 brass swells, sub-bass, crying glissando lead,
# ethereal wordless choir veil, and Memories-of-Green electric-piano droplets in long reverb.
func _tick_tears() -> void:
	const PROG = [0, 5, 3, 4]
	if _tears.is_empty():
		_tears = {"c": -1, "next_pad": _clock + 0.2, "next_lead": _clock + 4.5, "next_choir": _clock + 9.5, "next_ep": _clock + 2.8, "deg": 4}
	if _clock >= float(_tears.next_pad):
		_tears.c = (int(_tears.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_tears.c)])
		var dur: float = _rng.randf_range(13.5, 17.5)
		var offs = [0, 2, 4, 6]
		for k in range(4):
			var hz: float = _mode_hz(AEOLIAN, r + int(offs[k]), 110.0, 240.0)
			var v: float = 0.34 - float(k) * 0.045
			var pn: float = (float(k) - 1.5) * 0.40
			if k == 0:
				_brass_note(hz, v, dur, pn)
			else:
				_defer(float(k) * 0.55, _brass_note.bind(hz, v, dur - float(k) * 0.7, pn))
		play_held("bass", 55.0, _mode_hz(AEOLIAN, r, 73.0, 146.0), 0.46, dur + 1.0, 0.0, 0.0, 0.5)
		_tears.next_pad = _clock + dur * 0.92
	var r: int = int(PROG[maxi(int(_tears.c), 0)])
	if _clock >= float(_tears.next_lead):
		var prev: int = int(_tears.deg)
		var picks = [r, r + 2, r + 4, r + 6]
		var steps = [-2, -1, 1, 2, 3]
		_tears.deg = int(picks[_rng.randi_range(0, 3)]) if _rng.randf() < 0.55 else clampi(prev + int(steps[_rng.randi_range(0, 4)]), 0, 9)
		var ldur: float = _rng.randf_range(5.2, 8.4)
		play_held("brass_hi", 294.0, _mode_hz(AEOLIAN, int(_tears.deg), 174.0, 349.0), _rng.randf_range(0.34, 0.46), ldur, _rng.randf_range(-0.22, 0.22), _mode_hz(AEOLIAN, prev, 174.0, 349.0), 0.48)
		_tears.next_lead = _clock + ldur + _rng.randf_range(6.5, 13.5)
	if _clock >= float(_tears.next_choir):
		var cd = [2, 4, 7]
		_play_chant(_mode_hz(AEOLIAN, r + int(cd[_rng.randi_range(0, 2)]), 165.0, 330.0), _rng.randf_range(0.20, 0.28), _rng.randf_range(7.5, 10.5), _rng.randf_range(-0.5, 0.5), _rng.randi_range(0, 1))
		_tears.next_choir = _clock + _rng.randf_range(18.0, 28.0)
	if _clock >= float(_tears.next_ep):
		var ed = [0, 2, 4, 6, 7]
		play_note(_mode_hz(AEOLIAN, r + int(ed[_rng.randi_range(0, 4)]), 260.0, 520.0), _rng.randf_range(0.14, 0.24), Inst.EPIANO, _rng.randf_range(-0.72, 0.72))
		_tears.next_ep = _clock + _rng.randf_range(3.2, 7.2) / (0.55 + density * 0.9)

# Winter Hearth (Style 19): Satie / Ólafur Arnalds snowy intimate felt piano & music-box snowfall.
func _tick_winter() -> void:
	const PROG = [0, 4, 5, 3, 1, 4, 2, 5]
	if _wint.is_empty():
		_wint = {"c": -1, "next_bar": _clock + 0.2, "next_flake": _clock + 2.8, "deg": 7}
	if _clock >= float(_wint.next_bar):
		_wint.c = (int(_wint.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_wint.c)])
		var beat: float = _rng.randf_range(1.55, 1.85)
		play_note(_mode_hz(MAJOR_S, r, 98.0, 196.0), _rng.randf_range(0.32, 0.40), Inst.PIANO, -0.26)
		_defer(beat, play_note.bind(_mode_hz(MAJOR_S, r + 2, 196.0, 392.0), _rng.randf_range(0.22, 0.28), Inst.PIANO, 0.10))
		_defer(beat * 1.04, play_note.bind(_mode_hz(MAJOR_S, r + 4, 220.0, 440.0), _rng.randf_range(0.20, 0.26), Inst.PIANO, 0.22))
		_defer(beat * 2.02, play_note.bind(_mode_hz(MAJOR_S, r + 6, 240.0, 480.0), _rng.randf_range(0.16, 0.22), Inst.PIANO, 0.16))
		if _rng.randf() < 0.72:
			var picks = [r + 4, r + 6, r + 7, r + 9]
			var steps = [-2, -1, 1, 2]
			_wint.deg = int(picks[_rng.randi_range(0, 3)]) if _rng.randf() < 0.5 else clampi(int(_wint.deg) + int(steps[_rng.randi_range(0, 3)]), 4, 12)
			_defer(beat * _rng.randf_range(1.3, 2.2), play_note.bind(_mode_hz(MAJOR_S, int(_wint.deg), 280.0, 560.0), _rng.randf_range(0.20, 0.30), Inst.PIANO, _rng.randf_range(-0.1, 0.35)))
		if int(_wint.c) % 2 == 0:
			_defer(0.2, play_note.bind(_mode_hz(MAJOR_S, r, 98.0, 196.0), 0.20, Inst.PAD, 0.0))
		_wint.next_bar = _clock + beat * 3.1
	if _clock >= float(_wint.next_flake):
		var r: int = int(PROG[maxi(int(_wint.c), 0)])
		var fd = [4, 6, 7, 9, 11]
		play_note(_mode_hz(MAJOR_S, r + int(fd[_rng.randi_range(0, 4)]), 360.0, 650.0), _rng.randf_range(0.10, 0.18), Inst.MUSICBOX, _rng.randf_range(-0.7, 0.7))
		_wint.next_flake = _clock + _rng.randf_range(3.6, 8.2) / (0.6 + density * 0.8)

# Night Train (Style 20): hypnotic muted 6/8 rail cadence on handpan & felt piano over warm pad swells.
func _tick_train() -> void:
	const PROG = [0, 3, 5, 4]
	const PAT = [0, 4, 2, 4, 6, 4]
	if _trn.is_empty():
		_trn = {"step": 0, "c": 0, "next_step": _clock + 0.15, "next_pad": _clock + 0.25}
	if _clock >= float(_trn.next_pad):
		_trn.c = (int(_trn.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_trn.c)])
		play_note(_mode_hz(DORIAN, r, 98.0, 196.0), 0.26, Inst.PAD, -0.30)
		_defer(0.4, play_note.bind(_mode_hz(DORIAN, r + 4, 196.0, 392.0), 0.20, Inst.PAD, 0.30))
		_trn.next_pad = _clock + _rng.randf_range(13.0, 17.0)
	if _clock >= float(_trn.next_step):
		var r: int = int(PROG[int(_trn.c)])
		var s: int = int(_trn.step) % 6
		var step_dur: float = 60.0 / clampf(bpm, 36.0, 78.0) * 0.42
		var accent: float = 0.28 if s == 0 else (0.22 if s == 3 else 0.14)
		if s == 0 or s == 3 or _rng.randf() < 0.45 + density * 0.45:
			var ins: int = Inst.HANDPAN if (s == 0 or s == 3) else (Inst.PIANO if _rng.randf() < 0.65 else Inst.KALIMBA)
			var lo: float = 110.0 if s == 0 else 160.0
			var hi: float = 240.0 if s == 0 else 460.0
			play_note(_mode_hz(DORIAN, r + int(PAT[s]), lo, hi), accent * _rng.randf_range(0.88, 1.08), ins, (float(s) - 2.5) * 0.16)
		if s == 4 and _rng.randf() < 0.14 + density * 0.18:
			var hd = [7, 9, 11]
			play_note(_mode_hz(DORIAN, r + int(hd[_rng.randi_range(0, 2)]), 330.0, 620.0), _rng.randf_range(0.12, 0.20), Inst.HARP, _rng.randf_range(-0.6, 0.6))
		_trn.step = int(_trn.step) + 1
		_trn.next_step = _clock + step_dur * (1.04 if s % 3 == 0 else 0.98)

func _tick_mirror() -> void:
	const PROG = [0, 3, 5, 2, 4, 1]
	if _mir.is_empty():
		_mir = {"c": -1, "next_chord": _clock + 0.2, "next_echo": _clock + 4.4, "deg": 4}
	if _clock >= float(_mir.next_chord):
		_mir.c = (int(_mir.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_mir.c)])
		play_note(_mode_hz(LYDIAN, r, 98.0, 196.0), _rng.randf_range(0.28, 0.36), Inst.PIANO, -0.22)
		_defer(_rng.randf_range(0.85, 1.35), play_note.bind(_mode_hz(LYDIAN, r + 4, 196.0, 392.0), _rng.randf_range(0.22, 0.28), Inst.PIANO, 0.08))
		_defer(_rng.randf_range(2.1, 2.9), play_note.bind(_mode_hz(LYDIAN, r + 8, 240.0, 520.0), _rng.randf_range(0.20, 0.26), Inst.PIANO, 0.26))
		_defer(_rng.randf_range(3.2, 4.2), play_note.bind(_mode_hz(LYDIAN, r + 6, 310.0, 620.0), _rng.randf_range(0.14, 0.21), Inst.EPIANO, -0.35))
		_mir.next_chord = _clock + _rng.randf_range(12.0, 16.5)
	if _clock >= float(_mir.next_echo):
		var r: int = int(PROG[maxi(int(_mir.c), 0)])
		var picks = [r + 2, r + 4, r + 6, r + 8]
		_mir.deg = int(picks[_rng.randi_range(0, 3)])
		play_note(_mode_hz(LYDIAN, int(_mir.deg), 240.0, 540.0), _rng.randf_range(0.16, 0.25), Inst.HARP, _rng.randf_range(-0.55, 0.55))
		_mir.next_echo = _clock + _rng.randf_range(6.0, 10.5) / (0.6 + density * 0.7)

func _tick_orbital() -> void:
	const ORB = [0, 2, 4, 7, 9, 11]
	const PROG = [0, 3, 4, 1]
	if _orb.is_empty():
		_orb = {"c": -1, "next_wave": _clock + 0.2, "next_star": _clock + 7.5}
	if _clock >= float(_orb.next_wave):
		_orb.c = (int(_orb.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_orb.c)])
		var dur: float = _rng.randf_range(18.0, 24.0)
		var offs = [0, 3, 4, 6]
		for k in range(offs.size()):
			var lo: float = 82.0 if k == 0 else 130.0
			_defer(float(k) * 0.9, play_note.bind(_mode_hz(ORB, r + int(offs[k]), lo, 260.0), 0.30 - float(k) * 0.04, Inst.PAD, (float(k) - 1.5) * 0.42))
		_orb.next_wave = _clock + dur * 0.88
	if _clock >= float(_orb.next_star):
		var r: int = int(PROG[maxi(int(_orb.c), 0)])
		play_note(_mode_hz(ORB, r + [3, 4, 5, 6][_rng.randi_range(0, 3)], 320.0, 640.0), _rng.randf_range(0.12, 0.20), Inst.SWELL, _rng.randf_range(-0.6, 0.6))
		_orb.next_star = _clock + _rng.randf_range(9.5, 16.0)

func _tick_decay() -> void:
	if _dec.is_empty():
		_dec = {"cyc": 0, "next_loop": _clock + 0.2, "motif": [0, 4, 3, 2, 0]}
	if _clock >= float(_dec.next_loop):
		var age: float = float(int(_dec.cyc) % 12) / 11.0
		var keep: float = 1.0 - age * 0.48
		play_note(_mode_hz(DORIAN, 0, 98.0, 196.0), 0.28 * (0.7 + 0.3 * keep), Inst.PAD, -0.22)
		_defer(0.45, play_note.bind(_mode_hz(DORIAN, 4, 130.0, 260.0), 0.22 * (0.65 + 0.35 * keep), Inst.PAD, 0.24))
		var mot: Array = _dec.motif
		for k in range(mot.size()):
			if _rng.randf() < keep + 0.25:
				_defer(float(k) * 2.05, play_note.bind(_mode_hz(DORIAN, int(mot[k]), 196.0, 392.0), _rng.randf_range(0.18, 0.26) * (0.68 + 0.32 * keep), Inst.PIANO if k % 2 == 1 else Inst.PAD, (float(k) - 2.0) * 0.18))
		_dec.cyc = int(_dec.cyc) + 1
		_dec.next_loop = _clock + 11.4

func _tick_arctic() -> void:
	const MIN = [0, 2, 3, 7, 10]
	const ROOTS = [0, 0, 3, 2]
	if _arc.is_empty():
		_arc = {"next_drone": _clock + 0.2, "next_ice": _clock + 4.2, "c": 0}
	if _clock >= float(_arc.next_drone):
		var r: int = int(ROOTS[int(_arc.c) % ROOTS.size()])
		play_note(_mode_hz(MIN, r, 82.0, 164.0), 0.28, Inst.SWELL, -0.18)
		_defer(1.2, play_note.bind(_mode_hz(MIN, r + 3, 110.0, 220.0), 0.20, Inst.PAD, 0.22))
		_arc.c = int(_arc.c) + 1
		_arc.next_drone = _clock + _rng.randf_range(15.0, 21.0)
	if _clock >= float(_arc.next_ice):
		var ins: int = Inst.CHIME if _rng.randf() < 0.6 else Inst.MUSICBOX
		play_note(_mode_hz(MIN, [0, 2, 3, 4, 6][_rng.randi_range(0, 4)], 330.0, 660.0), _rng.randf_range(0.12, 0.22), ins, _rng.randf_range(-0.8, 0.8))
		_arc.next_ice = _clock + _rng.randf_range(5.2, 11.5) / (0.55 + density * 0.8)

func _tick_lucid() -> void:
	if _luc.is_empty():
		_luc = {"a": _clock + 0.25, "b": _clock + 6.4, "c": _clock + 13.8}
	if _clock >= float(_luc.a):
		var d0: int = [0, 2, 4, 6][_rng.randi_range(0, 3)]
		play_note(_mode_hz(DORIAN, d0, 82.0, 180.0), _rng.randf_range(0.24, 0.32), Inst.PAD, -0.34)
		_defer(0.7, play_note.bind(_mode_hz(DORIAN, d0 + 4, 165.0, 340.0), _rng.randf_range(0.16, 0.24), Inst.PAD, 0.28))
		_luc.a = _clock + 19.1 * _rng.randf_range(0.96, 1.04)
	if _clock >= float(_luc.b):
		play_note(_mode_hz(DORIAN, [0, 3, 5, 7][_rng.randi_range(0, 3)], 146.0, 320.0), _rng.randf_range(0.22, 0.30), Inst.SWELL, 0.38)
		_luc.b = _clock + 29.3 * _rng.randf_range(0.96, 1.04)
	if _clock >= float(_luc.c):
		play_note(_mode_hz(DORIAN, [0, 2, 4][_rng.randi_range(0, 2)], 130.0, 260.0), _rng.randf_range(0.16, 0.23), Inst.BOWL, _rng.randf_range(-0.4, 0.4))
		_luc.c = _clock + 37.7 * _rng.randf_range(0.96, 1.04)

func _tick_chamber() -> void:
	const PROG = [0, 4, 3, 5, 2, 1]
	if _chm.is_empty():
		_chm = {"c": -1, "next_chord": _clock + 0.2, "next_choir": _clock + 8.5}
	if _clock >= float(_chm.next_chord):
		_chm.c = (int(_chm.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_chm.c)])
		var dur: float = _rng.randf_range(24.0, 36.0)
		play_note(_mode_hz(LYDIAN, r, 65.0, 130.0), 0.32, Inst.PAD, -0.22)
		_defer(1.8, play_note.bind(_mode_hz(LYDIAN, r + 4, 110.0, 220.0), 0.26, Inst.PAD, 0.24))
		_defer(4.2, play_note.bind(_mode_hz(LYDIAN, r + 2, 174.0, 349.0), 0.20, Inst.SWELL, -0.35))
		_chm.next_chord = _clock + dur * 0.84
	if _clock >= float(_chm.next_choir):
		var r: int = int(PROG[maxi(int(_chm.c), 0)])
		_play_chant(_mode_hz(LYDIAN, r + [0, 2, 4, 6][_rng.randi_range(0, 3)], 146.0, 294.0), _rng.randf_range(0.18, 0.25), _rng.randf_range(10.0, 14.0), _rng.randf_range(-0.45, 0.45), 1)
		_chm.next_choir = _clock + _rng.randf_range(16.0, 25.0)

func _tick_nine_rooms() -> void:
	const HIRA = [0, 2, 4, 7, 9]
	if _nin.is_empty():
		_nin = {"next_motif": _clock + 0.35, "next_pad": _clock + 1.2, "deg": 2}
	if _clock >= float(_nin.next_pad):
		play_note(_mode_hz(HIRA, [0, 3, 2, 4][_rng.randi_range(0, 3)], 130.0, 260.0), 0.16, Inst.PAD, _rng.randf_range(-0.25, 0.25))
		_nin.next_pad = _clock + _rng.randf_range(16.0, 24.0)
	if _clock >= float(_nin.next_motif):
		var cnt: int = 2 if _rng.randf() < 0.55 else 3
		var dly: float = 0.0
		for k in range(cnt):
			_nin.deg = clampi(int(_nin.deg) + [-2, -1, 1, 2][_rng.randi_range(0, 3)], 0, 8)
			var ins: int = Inst.EPIANO if k == 0 else (Inst.KALIMBA if _rng.randf() < 0.55 else Inst.EPIANO)
			_defer(dly, play_note.bind(_mode_hz(HIRA, int(_nin.deg), 220.0, 560.0), _rng.randf_range(0.18, 0.28), ins, _rng.randf_range(-0.48, 0.48)))
			dly += _rng.randf_range(0.95, 2.1)
		_nin.next_motif = _clock + dly + _rng.randf_range(5.5, 11.5) / (0.65 + density * 0.7)

func _tick_forest_mist() -> void:
	const PROG = [0, 5, 3, 4]
	if _gas.is_empty():
		_gas = {"c": -1, "next_cloud": _clock + 0.2, "next_pulse": _clock + 0.3}
	if _clock >= float(_gas.next_cloud):
		_gas.c = (int(_gas.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_gas.c)])
		var dur: float = _rng.randf_range(14.5, 19.5)
		for k in range(4):
			_defer(float(k) * 0.45, play_note.bind(_mode_hz(AEOLIAN, r + k * 2, 98.0 if k == 0 else 160.0, 320.0), 0.24 - float(k) * 0.03, Inst.PAD, (float(k) - 1.5) * 0.42))
		_gas.next_cloud = _clock + dur * 0.82
	if _clock >= float(_gas.next_pulse):
		if 0.5 + 0.5 * sin(_clock * 0.15) > 0.28:
			play_note(_mode_hz(AEOLIAN, 0, 55.0, 85.0), 0.16, Inst.BOWL, 0.0)
		_gas.next_pulse = _clock + (60.0 / 58.0)

func _tick_highway() -> void:
	const MIXO = [0, 2, 4, 5, 7, 9, 10]
	const PROG = [0, 6, 3, 0, 4, 3]
	if _hwy.is_empty():
		_hwy = {"c": -1, "next_hor": _clock + 0.2, "next_steel": _clock + 2.6, "deg": 4}
	if _clock >= float(_hwy.next_hor):
		_hwy.c = (int(_hwy.c) + 1) % PROG.size()
		var r: int = int(PROG[int(_hwy.c)])
		play_note(_mode_hz(MIXO, r, 82.0, 164.0), 0.28, Inst.PAD, -0.25)
		_defer(0.6, play_note.bind(_mode_hz(MIXO, r + 4, 165.0, 330.0), 0.20, Inst.PAD, 0.25))
		_hwy.next_hor = _clock + _rng.randf_range(14.0, 19.0) * 0.88
	if _clock >= float(_hwy.next_steel):
		var r: int = int(PROG[maxi(int(_hwy.c), 0)])
		_hwy.deg = [r, r + 2, r + 4, r + 5, r + 7][_rng.randi_range(0, 4)]
		var pn: float = _rng.randf_range(-0.42, 0.42)
		play_note(_mode_hz(MIXO, int(_hwy.deg), 196.0, 392.0), _rng.randf_range(0.24, 0.34), Inst.SWELL, pn)
		_defer(0.14, play_note.bind(_mode_hz(MIXO, int(_hwy.deg) + 2, 240.0, 460.0), _rng.randf_range(0.16, 0.22), Inst.SWELL, -pn * 0.7))
		_hwy.next_steel = _clock + _rng.randf_range(8.5, 15.0)

func _danny_hz(deg: int) -> float:
	var tonic: float = root_hz()
	while tonic > 345.0:
		tonic *= 0.5
	while tonic < 210.0:
		tonic *= 2.0
	var oct: int = floori(float(deg) / 7.0)
	var idx: int = posmod(deg, 7)
	var st: int = int(MAJOR_S[idx])
	var ratio: float = float(JUST[st]) if intonation == 1 else (float(SHRUTI[st]) if intonation == 2 else pow(2.0, float(st) / 12.0))
	return tonic * pow(2.0, float(oct)) * ratio

func _tick_danny_boy() -> void:
	const SCORE = [
		[-1, 0.78, -1, 0], [0, 0.78, -1, -1], [1, 0.88, -1, -1],
		[2, 2.25, 0, -1], [1, 0.72, -1, -1], [2, 0.74, -1, -1], [5, 0.98, 3, -1], [4, 0.86, -1, -1], [2, 0.76, -1, -1], [1, 0.72, -1, -1],
		[0, 1.32, -1, -1], [-2, 1.85, 3, -1],
		[0, 0.78, -1, -1], [2, 0.78, -1, -1], [3, 0.84, -1, -1],
		[4, 2.15, 0, -1], [5, 0.88, 5, -1], [4, 0.82, -1, -1], [2, 0.76, -1, -1], [0, 0.76, -1, -1], [2, 0.88, -1, -1],
		[1, 2.75, 4, -1],
		[-1, 0.78, -1, 1], [0, 0.78, -1, -1], [1, 0.88, -1, -1],
		[2, 2.25, 0, -1], [1, 0.72, -1, -1], [2, 0.74, -1, -1], [5, 0.98, 3, -1], [4, 0.86, -1, -1], [2, 0.76, -1, -1], [1, 0.72, -1, -1],
		[0, 1.32, -1, -1], [-2, 1.85, 3, -1],
		[-1, 0.78, -1, -1], [0, 0.78, -1, -1], [1, 0.86, -1, -1],
		[2, 1.55, 0, -1], [3, 0.78, -1, -1], [2, 0.86, 3, -1], [1, 0.78, 4, -1], [0, 0.78, -1, -1], [-2, 0.88, 4, -1],
		[0, 2.95, 0, -1],
		[4, 0.78, -1, 2], [5, 0.78, -1, -1], [6, 0.88, -1, -1],
		[7, 2.30, 3, -1], [6, 0.78, -1, -1], [5, 0.78, -1, -1], [4, 0.88, 0, -1], [2, 0.78, -1, -1], [0, 0.78, -1, -1],
		[4, 2.25, 5, -1],
		[4, 0.78, -1, -1], [5, 0.78, -1, -1], [6, 0.88, -1, -1],
		[7, 2.15, 3, -1], [6, 0.78, -1, -1], [5, 0.78, -1, -1], [4, 0.88, 0, -1], [2, 0.88, -1, -1],
		[1, 2.75, 4, -1],
		[4, 0.80, -1, 3], [4, 0.80, -1, -1], [4, 0.90, -1, -1],
		[9, 2.65, 0, -1], [8, 0.84, -1, -1], [8, 0.78, -1, -1], [7, 0.98, 3, -1], [5, 0.88, -1, -1], [4, 0.82, -1, -1], [2, 0.78, -1, -1], [0, 0.78, -1, -1],
		[-2, 2.20, 3, -1],
		[-1, 0.80, -1, -1], [0, 0.80, -1, -1], [1, 0.88, -1, -1],
		[2, 1.85, 0, -1], [3, 0.80, -1, -1], [2, 0.80, -1, -1], [1, 0.84, 4, -1], [0, 0.88, -1, -1], [-2, 0.88, -1, -1],
		[-3, 0.90, 4, -1], [-1, 1.02, -1, -1],
		[0, 4.40, 0, -1],
	]
	if _dan.is_empty():
		_dan = {"i": 0, "verse": 0, "next_at": _clock + 0.25}
	if _clock < float(_dan.next_at):
		return
	var row: Array = SCORE[int(_dan.i)]
	var deg: int = int(row[0])
	var beats: float = float(row[1])
	var ch: int = int(row[2])
	var coup: int = int(row[3])
	if coup >= 0:
		danny_lyric_idx = (int(_dan.verse) % 2) * 4 + coup
	var beat_sec: float = 60.0 / clampf(bpm if bpm > 1.0 else 52.0, 36.0, 72.0)
	var dur: float = beats * beat_sec * _rng.randf_range(0.97, 1.04)
	var lead_hz: float = _danny_hz(deg)
	var vel: float = (0.44 if beats >= 2.0 else (0.36 if beats >= 1.2 else 0.29)) * (1.12 if deg >= 7 else 1.0)
	play_note(lead_hz, vel, Inst.PIANO, _rng.randf_range(-0.14, 0.14))
	if beats >= 1.45:
		_defer(0.05, play_note.bind(lead_hz * 0.5, vel * 0.55, Inst.SWELL, _rng.randf_range(-0.22, 0.22)))
	if ch >= 0:
		var voicing: Array = [-7, -3, 0, 2] if ch == 0 else ([-4, 0, 3, 5] if ch == 3 else ([-3, 1, 4, 6] if ch == 4 else [-2, 2, 5, 7]))
		for k in range(voicing.size()):
			_defer(float(k) * 0.11, play_note.bind(_danny_hz(int(voicing[k])), 0.19 - float(k) * 0.022, Inst.HARP, -0.38 + float(k) * 0.25))
		_defer(0.08, play_note.bind(_danny_hz(ch - 7), 0.17, Inst.PAD, _rng.randf_range(-0.25, 0.25)))
	_dan.i = int(_dan.i) + 1
	if int(_dan.i) >= SCORE.size():
		_dan.i = 0
		_dan.verse = (int(_dan.verse) + 1) % 2
	_dan.next_at = _clock + dur

func _tick_winter_carillon() -> void:
	const FRAGS = [
		[[7, 2.2], [9, 1.0], [7, 1.5], [4, 4.2]],
		[[14, 2.4], [14, 1.2], [11, 4.0], [12, 2.2], [12, 1.2], [7, 4.4]],
		[[9, 2.0], [9, 1.2], [12, 2.0], [11, 1.1], [9, 1.2], [7, 2.2], [9, 1.1], [7, 1.4], [4, 4.5]],
		[[0, 1.8], [3, 2.4], [5, 1.4], [7, 2.2], [8, 1.1], [7, 1.4], [5, 2.4], [2, 3.8]],
		[[3, 2.0], [2, 1.2], [0, 2.4], [-1, 1.6], [0, 4.6]],
	]
	if _wcar.is_empty():
		_wcar = {"frag": 0, "idx": 0, "next_note": _clock + 0.35, "next_pad": _clock + 0.1}
	var tonic: float = root_hz()
	while tonic > 340.0:
		tonic *= 0.5
	while tonic < 220.0:
		tonic *= 2.0
	if _clock >= float(_wcar.next_pad):
		var is_min: bool = int(_wcar.frag) >= 3
		var rs: int = 0 if is_min else [0, 5, 7][_rng.randi_range(0, 2)]
		var ts: int = 3 if is_min else 4
		play_note(tonic * 0.5 * float(JUST[posmod(rs, 12)]), 0.18, Inst.PAD, -0.32)
		_defer(0.8, play_note.bind(tonic * 0.5 * float(JUST[posmod(rs + 7, 12)]), 0.14, Inst.PAD, 0.32))
		_defer(1.6, play_note.bind(tonic * float(JUST[posmod(rs + ts, 12)]), 0.12, Inst.HARP, _rng.randf_range(-0.4, 0.4)))
		_wcar.next_pad = _clock + _rng.randf_range(11.5, 16.5)
	if _clock >= float(_wcar.next_note):
		var fr: Array = FRAGS[int(_wcar.frag)]
		var row: Array = fr[int(_wcar.idx)]
		var semi: int = int(row[0])
		var beats: float = float(row[1])
		var beat_sec: float = 60.0 / clampf(bpm if bpm > 1.0 else 42.0, 30.0, 58.0)
		var dur: float = beats * beat_sec * _rng.randf_range(0.96, 1.08)
		var oct: int = floori(float(semi) / 12.0)
		var nhz: float = tonic * pow(2.0, float(oct)) * float(JUST[posmod(semi, 12)])
		var pn: float = _rng.randf_range(-0.48, 0.48)
		play_note(nhz * 2.0, _rng.randf_range(0.20, 0.30), Inst.MUSICBOX, pn)
		if beats >= 2.2:
			_defer(0.09, play_note.bind(nhz, _rng.randf_range(0.16, 0.24), Inst.HARP, -pn * 0.65))
		_wcar.idx = int(_wcar.idx) + 1
		if int(_wcar.idx) >= fr.size():
			_wcar.idx = 0
			_wcar.frag = (int(_wcar.frag) + 1 + (1 if _rng.randf() < 0.35 else 0)) % FRAGS.size()
			_wcar.next_note = _clock + dur + _rng.randf_range(4.5, 8.5)
		else:
			_wcar.next_note = _clock + dur

func _semi_hz(semi: int, lo: float = 210.0, hi: float = 360.0) -> float:
	var tonic: float = root_hz()
	while tonic > hi:
		tonic *= 0.5
	while tonic < lo:
		tonic *= 2.0
	var oct: int = floori(float(semi) / 12.0)
	var s: int = posmod(semi, 12)
	return tonic * pow(2.0, float(oct)) * _ratio_for_semi(float(s))

func _tick_gymnopedie() -> void:
	const GM7 = [-19, [-3, 0, 4]]
	const DM7 = [-12, [-5, -1, 4]]
	const FSM = [-20, [-3, 0, 4]]
	const BM7 = [-15, [-3, 0, 4]]
	const EM7 = [-10, [-5, -3, 2]]
	const A13 = [-17, [-5, -1, 4]]
	const BARS = [
		[GM7, [-999, -999, -999]], [DM7, [-999, -999, -999]],
		[GM7, [-999, -999, -999]], [DM7, [-999, -999, -999]],
		[GM7, [-999, 16, 19]], [DM7, [17, 16, 11]],
		[GM7, [9, 11, 12]],    [DM7, [7, -999, -999]],
		[FSM, [16, -999, -999]], [BM7, [-999, 16, 19]],
		[EM7, [17, 16, 11]],     [A13, [9, 11, 12]],
		[DM7, [7, -999, -999]],  [GM7, [-999, 12, 16]],
		[DM7, [14, 12, 7]],      [GM7, [4, -999, -999]],
		[DM7, [-999, -999, -999]], [GM7, [-999, -999, -999]],
	]
	if _gym.is_empty():
		_gym = {"bar": 0, "beat": 0, "next_at": _clock + 0.3}
	if _clock < float(_gym.next_at):
		return
	var row: Array = BARS[int(_gym.bar)]
	var harm: Array = row[0]
	var mel: Array = row[1]
	var bass: int = int(harm[0])
	var chord: Array = harm[1]
	var beat_sec: float = 60.0 / clampf(bpm if bpm > 1.0 else 46.0, 30.0, 64.0) * 1.18
	var b: int = int(_gym.beat)
	if b == 0:
		play_note(_semi_hz(bass, 240.0, 340.0), _rng.randf_range(0.30, 0.37), Inst.PIANO, -0.26)
		if int(_gym.bar) % 2 == 0:
			_defer(0.06, play_note.bind(_semi_hz(bass, 240.0, 340.0), 0.12, Inst.PAD, -0.18))
	elif b == 1:
		for k in range(chord.size()):
			_defer(float(k) * 0.032, play_note.bind(_semi_hz(int(chord[k]), 240.0, 340.0), _rng.randf_range(0.17, 0.22) - float(k) * 0.015, Inst.PIANO, -0.12 + float(k) * 0.14))
	var ms: int = int(mel[b])
	if ms != -999:
		var held: bool = (b == 0 and int(mel[1]) == -999 and int(mel[2]) == -999)
		_defer(0.012, play_note.bind(_semi_hz(ms, 240.0, 340.0), _rng.randf_range(0.32, 0.39) if held else _rng.randf_range(0.25, 0.33), Inst.PIANO, _rng.randf_range(0.06, 0.28)))
		if held:
			_defer(0.05, play_note.bind(_semi_hz(ms, 240.0, 340.0), 0.11, Inst.PAD, 0.22))
	_gym.beat = b + 1
	var extra: float = 0.0
	if int(_gym.beat) >= 3:
		_gym.beat = 0
		_gym.bar = (int(_gym.bar) + 1) % BARS.size()
		if int(_gym.bar) == 0:
			extra = beat_sec * 1.4
	_gym.next_at = _clock + beat_sec * _rng.randf_range(0.96, 1.07) + extra

func _tick_clair_de_lune() -> void:
	const SCORE = [
		[16, 12, 3.2, -12], [12, 9, 2.2, -999],
		[14, 11, 1.1, -999], [12, 9, 1.1, -999], [11, 7, 3.0, -7],
		[12, 9, 1.2, -999], [11, 7, 1.2, -999], [9, 5, 2.8, -10],
		[11, 7, 1.1, -999], [9, 5, 1.1, -999], [7, 4, 3.2, -8],
		[5, 2, 1.3, -999], [7, 4, 1.2, -999], [5, 2, 1.2, -999], [4, 0, 3.0, -12],
		[2, -1, 1.2, -999], [4, 0, 1.2, -999], [2, -1, 1.2, -999], [0, -3, 3.4, -15],
		[-5, -12, 1.0, -999], [0, -8, 1.0, -999], [4, -5, 1.2, -999], [7, 0, 1.4, -999],
		[12, 4, 2.8, -12], [16, 12, 4.4, -999],
	]
	if _clair.is_empty():
		_clair = {"i": 0, "next_at": _clock + 0.3}
	if _clock < float(_clair.next_at):
		return
	var row: Array = SCORE[int(_clair.i)]
	var hi: int = int(row[0])
	var lo: int = int(row[1])
	var beats: float = float(row[2])
	var bass: int = int(row[3])
	var beat_sec: float = 60.0 / clampf(bpm if bpm > 1.0 else 44.0, 30.0, 62.0)
	var dur: float = beats * beat_sec * _rng.randf_range(0.95, 1.09)
	var vel: float = _rng.randf_range(0.32, 0.39) if beats >= 2.6 else _rng.randf_range(0.22, 0.29)
	var pn: float = _rng.randf_range(-0.24, 0.34)
	play_note(_semi_hz(hi, 230.0, 320.0), vel, Inst.PIANO, pn)
	if lo != -999:
		_defer(0.025, play_note.bind(_semi_hz(lo, 230.0, 320.0), vel * 0.78, Inst.PIANO, pn - 0.12))
		_defer(0.06, play_note.bind(_semi_hz(hi, 230.0, 320.0), vel * 0.56, Inst.HARP, -pn * 0.6))
	if bass != -999:
		var arp: Array = [bass, bass + 7, bass + 12, bass + 16]
		for k in range(arp.size()):
			_defer(float(k) * 0.14, play_note.bind(_semi_hz(int(arp[k]), 230.0, 320.0), 0.16 - float(k) * 0.018, Inst.HARP, -0.45 + float(k) * 0.28))
		_defer(0.10, play_note.bind(_semi_hz(bass, 230.0, 320.0), 0.15, Inst.PAD, -0.25))
	_clair.i = int(_clair.i) + 1
	var pause: float = 0.0
	if int(_clair.i) >= SCORE.size():
		_clair.i = 0
		pause = beat_sec * 2.8
	_clair.next_at = _clock + dur + pause

func _tick_shenandoah() -> void:
	const SCORE = [
		[-3, 1.1, -1], [0, 1.8, 0], [0, 0.78, -1], [0, 0.78, -1],
		[1, 0.85, -1], [2, 0.92, -1], [3, 1.05, 3], [5, 1.45, -1], [4, 2.95, 0],
		[7, 1.05, 5], [6, 1.25, -1], [5, 1.15, 3], [4, 1.85, 0],
		[5, 0.92, -1], [4, 0.92, -1], [2, 0.98, -1], [4, 2.75, 4],
		[2, 0.95, -1], [4, 1.55, 0], [4, 0.82, -1], [4, 0.82, -1],
		[2, 0.95, 5], [0, 1.15, -1], [1, 0.95, 3], [2, 2.35, 0],
		[0, 1.05, -1], [2, 1.65, 3], [4, 2.15, 0], [2, 1.05, -1],
		[0, 1.45, 4], [-1, 1.05, -1], [1, 1.05, 4], [0, 4.40, 0],
	]
	if _shen.is_empty():
		_shen = {"i": 0, "next_at": _clock + 0.3}
	if _clock < float(_shen.next_at):
		return
	var row: Array = SCORE[int(_shen.i)]
	var deg: int = int(row[0])
	var beats: float = float(row[1])
	var ch: int = int(row[2])
	var beat_sec: float = 60.0 / clampf(bpm if bpm > 1.0 else 48.0, 32.0, 66.0)
	var dur: float = beats * beat_sec * _rng.randf_range(0.97, 1.05)
	var oct: int = floori(float(deg) / 7.0)
	var lead_hz: float = _semi_hz(int(MAJOR_S[posmod(deg, 7)]) + oct * 12, 195.0, 310.0)
	var vel: float = 0.42 if beats >= 1.8 else (0.34 if beats >= 1.15 else 0.27)
	play_note(lead_hz * 0.5, vel * 0.78, Inst.SWELL, _rng.randf_range(-0.18, 0.18))
	_defer(0.02, play_note.bind(lead_hz, vel * 0.62, Inst.PIANO, _rng.randf_range(-0.12, 0.16)))
	if ch >= 0:
		var open5: Array = [ch - 7, ch - 3, ch, ch + 4]
		for k in range(open5.size()):
			var od: int = int(open5[k])
			var o2: int = floori(float(od) / 7.0)
			_defer(float(k) * 0.12, play_note.bind(_semi_hz(int(MAJOR_S[posmod(od, 7)]) + o2 * 12, 195.0, 310.0), 0.18 - float(k) * 0.02, Inst.HARP, -0.44 + float(k) * 0.29))
		var r1: int = ch - 7
		var r2: int = ch - 3
		_defer(0.06, play_note.bind(_semi_hz(int(MAJOR_S[posmod(r1, 7)]) + floori(float(r1) / 7.0) * 12, 195.0, 310.0), 0.18, Inst.PAD, -0.22))
		_defer(0.24, play_note.bind(_semi_hz(int(MAJOR_S[posmod(r2, 7)]) + floori(float(r2) / 7.0) * 12, 195.0, 310.0), 0.13, Inst.PAD, 0.22))
	_shen.i = int(_shen.i) + 1
	var pause: float = 0.0
	if int(_shen.i) >= SCORE.size():
		_shen.i = 0
		pause = beat_sec * 3.0
	_shen.next_at = _clock + dur + pause

func _tick_sakura() -> void:
	const SCORE = [
		[5, 1.45, 0], [5, 1.45, -999], [7, 2.75, 0],
		[5, 1.45, -999], [5, 1.45, -999], [7, 2.75, 0],
		[5, 1.25, 5], [7, 1.25, -999], [8, 1.25, -999], [7, 1.25, -999],
		[5, 1.25, -999], [7, 0.85, -999], [5, 0.90, -999], [1, 2.75, 0],
		[0, 1.35, 0], [-4, 1.35, -999], [0, 1.35, -999], [1, 1.45, -999],
		[0, 1.35, -999], [0, 0.85, -999], [-4, 0.90, -999], [-5, 2.75, -5],
		[5, 1.25, 5], [7, 1.25, -999], [8, 1.25, -999], [7, 1.25, -999],
		[5, 1.25, -999], [7, 0.85, -999], [5, 0.90, -999], [1, 2.75, 0],
		[0, 1.35, 0], [-4, 1.35, -999], [0, 1.35, -999], [1, 1.45, -999],
		[0, 1.35, -999], [0, 0.85, -999], [-4, 0.90, -999], [-5, 2.75, -5],
		[5, 1.50, 0], [5, 1.50, -999], [7, 2.75, -999],
		[5, 1.50, 5], [5, 1.50, -999], [7, 2.75, -999],
		[0, 1.60, 0], [1, 1.60, -999], [7, 1.45, -999], [5, 1.45, -999],
		[1, 1.85, -999], [0, 4.50, 0],
	]
	if _sak.is_empty():
		_sak = {"i": 0, "next_at": _clock + 0.35}
	if _clock < float(_sak.next_at):
		return
	var row: Array = SCORE[int(_sak.i)]
	var semi: int = int(row[0])
	var beats: float = float(row[1])
	var dr: int = int(row[2])
	var beat_sec: float = 60.0 / clampf(bpm if bpm > 1.0 else 46.0, 30.0, 64.0)
	var dur: float = beats * beat_sec * _rng.randf_range(0.95, 1.08)
	var hz: float = _semi_hz(semi, 240.0, 355.0)
	var vel: float = _rng.randf_range(0.32, 0.40) if beats >= 2.4 else _rng.randf_range(0.24, 0.32)
	var pn: float = _rng.randf_range(-0.34, 0.34)
	play_note(hz, vel, Inst.HARP, pn)
	if beats >= 2.5:
		_defer(0.14, play_note.bind(hz * 2.0, vel * 0.34, Inst.HARP, -pn * 0.65))
		if _rng.randf() < 0.55:
			_defer(0.08, play_note.bind(hz, vel * 0.44, Inst.SWELL, -pn * 0.5))
	if dr != -999:
		_defer(0.03, play_note.bind(_semi_hz(dr - 12, 240.0, 355.0), 0.21, Inst.HARP, -0.35))
		_defer(0.26, play_note.bind(_semi_hz(dr - 5, 240.0, 355.0), 0.14, Inst.HARP, 0.32))
	_sak.i = int(_sak.i) + 1
	var pause: float = 0.0
	if int(_sak.i) >= SCORE.size():
		_sak.i = 0
		pause = beat_sec * 3.4
	_sak.next_at = _clock + dur + pause

# ------------------------------------------------------------------ frame
func _process(delta: float) -> void:
	if not ready_flag:
		if bank != null and bank.poll():
			_on_bank_ready()
		return

	energy = maxf(0.0, energy - delta * (0.30 + energy * 0.55))
	_clock += delta
	_xf_tick(delta)

	if style >= 16:
		_accum = 0.0
		if not _transitioning:
			if style == 16:
				_tick_airports()
			elif style == 17:
				_tick_harbour()
			elif style == 18:
				_tick_tears()
			elif style == 19:
				_tick_winter()
			elif style == 20:
				_tick_train()
			elif style == 21:
				_tick_mirror()
			elif style == 22:
				_tick_orbital()
			elif style == 23:
				_tick_decay()
			elif style == 24:
				_tick_arctic()
			elif style == 25:
				_tick_lucid()
			elif style == 26:
				_tick_chamber()
			elif style == 27:
				_tick_nine_rooms()
			elif style == 28:
				_tick_forest_mist()
			elif style == 29:
				_tick_highway()
			elif style == 30:
				_tick_danny_boy()
			elif style == 31:
				_tick_winter_carillon()
			elif style == 32:
				_tick_gymnopedie()
			elif style == 33:
				_tick_clair_de_lune()
			elif style == 34:
				_tick_shenandoah()
			elif style == 35:
				_tick_sakura()
	elif style > 0:
		if not _transitioning:
			_accum += delta
			var guard: int = 0
			while _accum >= _step_len(_step) and guard < 4:
				_accum -= _step_len(_step)
				_tick_step()
				guard += 1
	else:
		_accum = 0.0

	_update_bed(delta)

	# Grain ticks scale with the sand flow and with the brush
	var tick_rate: float = sand_flow * 48.0 + brush_level * 18.0
	if tick_rate > 0.5:
		_tick_timer -= delta
		while _tick_timer <= 0.0:
			play_tick(0.25 + 0.45 * maxf(sand_flow, brush_level))
			_tick_timer += _rng.randf_range(0.4, 1.6) / tick_rate
	# Ambient water drops
	if drop_rate > 0.01:
		_drop_timer -= delta
		if _drop_timer <= 0.0:
			play_drop(_rng.randf_range(0.1, 0.8))
			_drop_timer = _rng.randf_range(0.5, 1.5) / (0.3 + drop_rate * 2.2)

	var lp_target: float = 1800.0 * pow(2.0, clampf(breath_level, 0.0, 1.0)) if breath_active else lerpf(4200.0, 2600.0, softness)
	_lp.cutoff_hz = lerpf(_lp.cutoff_hz, lp_target, clampf(delta * (5.5 if breath_active else 4.0), 0.0, 1.0))

func _on_bank_ready() -> void:
	ready_flag = true
	for key in ["sand", "rain", "wind", "brush", "ocean", "stream", "hum", "rainstick", "softrain", "brown"]:
		var p = AudioStreamPlayer.new()
		p.stream = bank.get_stream(key)
		p.bus = _bus_main
		p.volume_db = -80.0
		add_child(p)
		p.play()
		_bed[key] = p
		_make_around_bus(key)
	set_spatial(spatial)

# Ambience around you (best on headphones). Each bed gets its own bus with a slow stereo swing and a little width, so the rain,
# the sea and the wind sit at different places and drift gently round the head. This is a likeness of the web edition's
# Resonance Audio placement, not the same thing: Godot has no HRTF, so there is no real front, back or height, only left and
# right movement, width and a touch of delay between the ears.
var spatial: bool = true
var _around: Dictionary = {}        # bed key -> {bus, pan, phase, rate}

func _make_around_bus(key: String) -> void:
	var nm: String = "AtelierAround_" + key
	_add_bus(nm, _bus_main)
	var idx: int = AudioServer.get_bus_index(nm)
	var wide := AudioEffectStereoEnhance.new()
	wide.pan_pullout = 1.3
	wide.time_pullout_ms = 14.0
	wide.surround = 0.2
	AudioServer.add_bus_effect(idx, wide)
	var pan := AudioEffectPanner.new()
	AudioServer.add_bus_effect(idx, pan)
	var h: int = key.hash()
	_around[key] = {"bus": nm, "pan": pan, "phase": float(h % 628) / 100.0, "rate": 0.02 + float((h >> 8) % 100) / 100.0 * 0.05, "amp": 0.35 + float((h >> 16) % 100) / 100.0 * 0.35}

func set_spatial(on: bool) -> void:
	spatial = on
	for key in _bed.keys():
		var p: AudioStreamPlayer = _bed[key]
		if _around.has(key):
			p.bus = _around[key].bus if on else _bus_main

func _swing_around() -> void:
	if not spatial:
		return
	for key in _around.keys():
		var a: Dictionary = _around[key]
		(a.pan as AudioEffectPanner).pan = sin(_clock * TAU * float(a.rate) + float(a.phase)) * float(a.amp)

func _update_bed(delta: float) -> void:
	_swing_around()
	var L: float = scape_level
	var sc_rain: float = 0.75 * L if scape == 1 else 0.0
	var sc_wind: float = [0.0, 0.4, 0.12, 0.16, 0.08, 0.0, 0.04, 0.0, 0.0, 0.05, 0.0][clampi(scape, 0, 10)] * L
	var target = {
		"sand": clampf(sand_level + sand_flow * 0.9, 0.0, 1.0),
		"rain": maxf(rain_level, sc_rain),
		"wind": maxf(wind_level, sc_wind),
		"brush": brush_level,
		"ocean": 1.1 * L if scape == 2 else 0.0,
		"stream": 1.0 * L if scape == 6 else 0.0,
		"hum": 0.85 * L if scape == 7 else 0.0,
		"rainstick": 1.0 * L if scape == 8 else 0.0,
		"softrain": 0.9 * L if scape == 9 else 0.0,
		"brown": 0.8 * L if scape == 10 else 0.0,
	}
	var gain = {"sand": 0.55, "rain": 0.60, "wind": 0.70, "brush": 0.45, "ocean": 0.80, "stream": 0.60, "hum": 0.55, "rainstick": 0.55, "softrain": 0.5, "brown": 0.5}
	for key in target.keys():
		_bed_vol[key] = lerpf(_bed_vol[key], target[key], clampf(delta * 0.7, 0.0, 1.0))
		var lin: float = _bed_vol[key] * gain[key] * volume
		(_bed[key] as AudioStreamPlayer).volume_db = -80.0 if lin < 0.003 else linear_to_db(lin)
	_scape_events(delta)

# One-shot sounds of the soundscape: distant thunder in the storm, birdsong in the forest.
func _scape_events(delta: float) -> void:
	if scape == 6:                       # the odd bubble in the stream
		_event_t -= delta
		if _event_t <= 0.0:
			if _event_armed:
				play_drop(_rng.randf_range(0.0, 0.25))
			_event_t = _rng.randf_range(0.3, 2.6) / (0.4 + scape_level)
			_event_armed = true
		return
	if scape != 1 and scape != 3:
		_event_armed = false
		return
	_event_t -= delta
	if _event_t > 0.0:
		return
	var L: float = scape_level
	if scape == 1:
		if _event_armed:
			_play_event("thunder%d" % _rng.randi_range(0, 1), 0.5 + 0.5 * L, _rng.randf_range(0.85, 1.1))
		_event_t = _rng.randf_range(11.0, 34.0) / (0.6 + L)
	else:
		if _event_armed:
			pass                             # synthetic chirps sounded like a droid, so the forest keeps only wind and rustle
		_event_t = _rng.randf_range(0.7, 5.5) / (0.5 + L)
	_event_armed = true

func _play_event(key: String, vol: float, pitch: float) -> void:
	var s: AudioStreamWAV = bank.get_stream(key)
	if s == null:
		return
	var p: AudioStreamPlayer = _event_players[_event_i]
	_event_i = (_event_i + 1) % _event_players.size()
	p.stream = s
	p.pitch_scale = pitch
	p.volume_db = linear_to_db(clampf(vol, 0.02, 1.0) * volume)
	p.bus = [_bus_l, _bus_c, _bus_r][_rng.randi_range(0, 2)]
	p.play()
