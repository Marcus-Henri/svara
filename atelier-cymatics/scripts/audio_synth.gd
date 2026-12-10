extends Node

enum Timbre { CRYSTAL_BOWL, WARM_DRONE, BRONZE_BELL, PURE_SINE }
enum RoomAcoustics { DRY_STUDIO, CEDAR_TEMPLE, STONE_CATHEDRAL }

var player: AudioStreamPlayer
var playback: AudioStreamGeneratorPlayback
var sample_rate: float = 44100.0

var target_freq: float = 528.0
var current_freq: float = 528.0
var freq_glide: float = 0.0007
var target_amp: float = 0.65
var current_amp: float = 0.0
var is_muted: bool = false

var current_timbre: int = Timbre.CRYSTAL_BOWL
var binaural_offset: float = 0.0
var strike_env: float = 0.0
var strike_energy_out: float = 0.0

var pL: Array[float] = [0.0, 0.0, 0.0, 0.0]
var pR: Array[float] = [0.0, 0.0, 0.0, 0.0]
var shimmer_phase: float = 0.0

# Dual-tone interference layer and breath-paced gain
var target_freq2: float = 792.0
var current_freq2: float = 792.0
var target_mix2: float = 0.0
var current_mix2: float = 0.0
var p2L: float = 0.0
var p2R: float = 0.0
var breath_gain: float = 1.0
var reverb_effect: AudioEffectReverb
var record_effect: AudioEffectRecord
var drone_mix: float = 1.0       # scales the drone when music is playing over it
var silenced: bool = false   # true while external Audio-In drives the plate
var binaural_ok: bool = false  # engine-level gate: stays false until the safety notice is agreed

# Focus: binaural beats on a chakra-tuned carrier. carrier - beat/2 in the left ear, carrier + beat/2 in the right;
# on speakers both tones go to both sides (a monaural beat). main.gd glides focus_beat_target for the journeys.
var focus_carrier_target: float = 180.0
var focus_carrier: float = 180.0
var focus_beat_target: float = 10.0
var focus_beat: float = 10.0
var focus_gain_target: float = 0.0
var focus_gain: float = 0.0
var focus_speakers: bool = false
var fpL: float = 0.0
var fpR: float = 0.0

func _ready() -> void:
	_setup_room_bus()
	player = AudioStreamPlayer.new()
	var stream = AudioStreamGenerator.new()
	stream.mix_rate = sample_rate
	stream.buffer_length = 0.08
	player.stream = stream
	add_child(player)
	player.play()
	playback = player.get_stream_playback()

func _setup_room_bus() -> void:
	var master_idx = AudioServer.get_bus_index("Master")
	# Never wipe unrelated effects (such as gas_clouds.gd's AudioEffectSpectrumAnalyzer) off Master!
	for i in range(AudioServer.get_bus_effect_count(master_idx) - 1, -1, -1):
		var fx = AudioServer.get_bus_effect(master_idx, i)
		if fx == reverb_effect or fx == record_effect:
			AudioServer.remove_bus_effect(master_idx, i)
	reverb_effect = AudioEffectReverb.new()
	AudioServer.add_bus_effect(master_idx, reverb_effect)
	# Lossless recorder sits after reverb, idle until requested
	record_effect = AudioEffectRecord.new()
	record_effect.format = AudioStreamWAV.FORMAT_16_BITS
	AudioServer.add_bus_effect(master_idx, record_effect)
	record_effect.set_recording_active(false)
	set_room(RoomAcoustics.CEDAR_TEMPLE)

var room_idx: int = 1
var room_kind: int = 1                 # 0 classic, 1 plate (smoother and longer)

func set_room(room: int) -> void:
	room_idx = room
	if reverb_effect == null:
		return
	match room:
		RoomAcoustics.DRY_STUDIO:
			reverb_effect.wet = 0.04
			reverb_effect.room_size = 0.2
			reverb_effect.damping = 0.7
		RoomAcoustics.CEDAR_TEMPLE:
			reverb_effect.wet = 0.28
			reverb_effect.room_size = 0.62
			reverb_effect.damping = 0.45
		RoomAcoustics.STONE_CATHEDRAL:
			reverb_effect.wet = 0.48
			reverb_effect.room_size = 0.88
			reverb_effect.damping = 0.22
	# Room sound: the classic room as it is, or a plate-like one. The plate is built from Godot's own reverb (a Freeverb-style
	# comb and all-pass tank) by giving it a short pre-delay, full stereo spread, less damping and a slightly longer tail with
	# a touch less low end. It is a likeness of a plate, not the web edition's Dattorro plate (that one has a modulated
	# figure-eight tank, which Godot's reverb does not offer).
	reverb_effect.predelay_msec = 18.0 if room_kind == 1 else 150.0
	reverb_effect.predelay_feedback = 0.0 if room_kind == 1 else 0.4
	reverb_effect.spread = 1.0 if room_kind == 1 else 0.6
	reverb_effect.hipass = 0.08 if room_kind == 1 else 0.0
	if room_kind == 1 and room != RoomAcoustics.DRY_STUDIO:
		reverb_effect.room_size = minf(0.96, reverb_effect.room_size + 0.1)
		reverb_effect.damping = clampf(reverb_effect.damping * 0.7, 0.1, 1.0)
		reverb_effect.wet = minf(0.6, reverb_effect.wet * 1.15)

func set_room_kind(k: int) -> void:
	room_kind = k
	set_room(room_idx)

func start_recording() -> void:
	if record_effect != null and not record_effect.is_recording_active():
		record_effect.set_recording_active(true)

func is_recording() -> bool:
	return record_effect != null and record_effect.is_recording_active()

# Stops recording and writes a 16-bit PCM .wav; returns true on success
func stop_recording(path: String) -> bool:
	if record_effect == null:
		return false
	var rec: AudioStreamWAV = record_effect.get_recording()
	record_effect.set_recording_active(false)
	if rec == null:
		return false
	return rec.save_to_wav(path) == OK

func set_frequency(hz: float, slow: bool = false) -> void:
	target_freq = clamp(hz, 60.0, 2000.0)
	freq_glide = 0.000035 if slow else 0.0007

func set_second_tone(hz: float, mix: float) -> void:
	target_freq2 = clamp(hz, 60.0, 2400.0)
	target_mix2 = clamp(mix, 0.0, 1.0)

func set_amplitude(amp: float) -> void:
	target_amp = clamp(amp, 0.0, 1.0)

func set_timbre(t: int) -> void:
	current_timbre = t

func set_binaural_offset(hz: float) -> void:
	if hz != 0.0 and not binaural_ok:
		binaural_offset = 0.0
		return
	binaural_offset = hz

func trigger_strike() -> void:
	strike_env = 1.0

func get_kinetic_energy() -> float:
	if is_muted:
		return (target_amp * 0.65 + strike_energy_out * 0.55) * drone_mix
	return clamp((target_amp + strike_energy_out * 0.65) * drone_mix, 0.0, 1.35)

func _process(_delta: float) -> void:
	if playback == null:
		return
	var frames_available = playback.get_frames_available()
	var goal_amp = 0.0 if (is_muted or silenced) else target_amp * 0.20 * breath_gain * drone_mix

	var r1: float = 2.0
	var r2: float = 3.0
	var r3: float = 0.5
	var w0: float = 1.0
	var w1: float = 0.0
	var w2: float = 0.0
	var w3: float = 0.0

	match current_timbre:
		Timbre.CRYSTAL_BOWL:
			r1 = 2.756; r2 = 5.404; r3 = 0.5
			w0 = 0.85; w1 = 0.14; w2 = 0.04; w3 = 0.12
		Timbre.WARM_DRONE:
			r1 = 1.5; r2 = 2.0; r3 = 0.5
			w0 = 0.72; w1 = 0.16; w2 = 0.08; w3 = 0.32
		Timbre.BRONZE_BELL:
			r1 = 2.012; r2 = 2.985; r3 = 4.16
			w0 = 0.75; w1 = 0.22; w2 = 0.11; w3 = 0.06
		Timbre.PURE_SINE:
			w0 = 1.0; w1 = 0.0; w2 = 0.0; w3 = 0.0

	for i in range(frames_available):
		current_freq = lerp(current_freq, target_freq, freq_glide)
		if absf(current_freq - target_freq) < 0.2:
			freq_glide = 0.0007
		current_amp = lerp(current_amp, goal_amp, 0.0014)
		current_freq2 = lerp(current_freq2, target_freq2, 0.0007)
		current_mix2 = lerp(current_mix2, target_mix2, 0.0014)
		strike_env *= 0.999925
		if strike_env < 0.0005:
			strike_env = 0.0

		shimmer_phase = fmod(shimmer_phase + 0.65 / sample_rate, 1.0)
		var shimmer = 1.0 + sin(shimmer_phase * TAU) * 0.04
		var fL = current_freq - binaural_offset * 0.5
		var fR = current_freq + binaural_offset * 0.5

		pL[0] = fmod(pL[0] + fL / sample_rate, 1.0)
		pL[1] = fmod(pL[1] + (fL * r1) / sample_rate, 1.0)
		pL[2] = fmod(pL[2] + (fL * r2) / sample_rate, 1.0)
		pL[3] = fmod(pL[3] + (fL * r3) / sample_rate, 1.0)

		pR[0] = fmod(pR[0] + fR / sample_rate, 1.0)
		pR[1] = fmod(pR[1] + (fR * r1) / sample_rate, 1.0)
		pR[2] = fmod(pR[2] + (fR * r2) / sample_rate, 1.0)
		pR[3] = fmod(pR[3] + (fR * r3) / sample_rate, 1.0)

		p2L = fmod(p2L + (current_freq2 - binaural_offset * 0.5) / sample_rate, 1.0)
		p2R = fmod(p2R + (current_freq2 + binaural_offset * 0.5) / sample_rate, 1.0)
		var tone2 = current_mix2 * 0.7 * w0

		var boost = current_amp * shimmer * (1.0 + strike_env * 1.4)
		var bloom = 1.0 + strike_env * 2.2

		var sL = sin(pL[0] * TAU) * w0
		sL += sin(pL[1] * TAU) * w1 * bloom
		sL += sin(pL[2] * TAU) * w2 * bloom
		sL += sin(pL[3] * TAU) * w3
		sL += sin(p2L * TAU) * tone2
		sL = clamp(sL * boost, -0.95, 0.95)

		var sR = sin(pR[0] * TAU) * w0
		sR += sin(pR[1] * TAU) * w1 * bloom
		sR += sin(pR[2] * TAU) * w2 * bloom
		sR += sin(pR[3] * TAU) * w3
		sR += sin(p2R * TAU) * tone2
		sR = clamp(sR * boost, -0.95, 0.95)

		focus_gain = lerp(focus_gain, 0.0 if (is_muted or silenced or not binaural_ok) else focus_gain_target, 0.00003)
		if focus_gain > 0.00002:
			focus_carrier = lerp(focus_carrier, focus_carrier_target, 0.00003)
			focus_beat = lerp(focus_beat, focus_beat_target, 0.0002)
			fpL = fmod(fpL + (focus_carrier - focus_beat * 0.5) / sample_rate, 1.0)
			fpR = fmod(fpR + (focus_carrier + focus_beat * 0.5) / sample_rate, 1.0)
			var fa: float = sin(fpL * TAU) * focus_gain
			var fb: float = sin(fpR * TAU) * focus_gain
			if focus_speakers:
				var fm: float = (fa + fb) * 0.5
				sL = clamp(sL + fm, -0.98, 0.98)
				sR = clamp(sR + fm, -0.98, 0.98)
			else:
				sL = clamp(sL + fa, -0.98, 0.98)
				sR = clamp(sR + fb, -0.98, 0.98)

		playback.push_frame(Vector2(sL, sR))

	strike_energy_out = strike_env
