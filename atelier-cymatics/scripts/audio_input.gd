extends Node
# External Audio-In reactivity: microphone or loopback ("Stereo Mix") analysed with
# AudioEffectSpectrumAnalyzer. Exposes a smoothed level, dominant pitch and onsets.

const BUS_NAME: String = "AtelierAudioIn"
const BAND_COUNT: int = 96
const F_MIN: float = 70.0
const F_MAX: float = 2400.0

var active: bool = false
var sensitivity: float = 1.0

var level: float = 0.0          # 0..1 smoothed loudness
var dominant_hz: float = 440.0  # smoothed dominant pitch
var onset: bool = false         # true for one frame on a transient

var _bus: int = -1
var _player: AudioStreamPlayer
var _analyzer: AudioEffectSpectrumAnalyzerInstance
var _bass_avg: float = 0.0
var _onset_cool: float = 0.0
var _band_edges: PackedFloat32Array = PackedFloat32Array()

func _ready() -> void:
	for i in range(BAND_COUNT + 1):
		_band_edges.append(F_MIN * pow(F_MAX / F_MIN, float(i) / float(BAND_COUNT)))
	set_process(false)

func input_enabled() -> bool:
	return bool(ProjectSettings.get_setting("audio/driver/enable_input", false))

func get_devices() -> PackedStringArray:
	return AudioServer.get_input_device_list()

func set_device(device_name: String) -> void:
	AudioServer.input_device = device_name

func _ensure_bus() -> void:
	if _bus >= 0:
		return
	_bus = AudioServer.get_bus_index(BUS_NAME)
	if _bus < 0:
		AudioServer.add_bus()
		_bus = AudioServer.bus_count - 1
		AudioServer.set_bus_name(_bus, BUS_NAME)
		var fx = AudioEffectSpectrumAnalyzer.new()
		fx.buffer_length = 0.1
		fx.fft_size = AudioEffectSpectrumAnalyzer.FFT_SIZE_2048
		AudioServer.add_bus_effect(_bus, fx)
		# Analysed pre-fader; the fader keeps the live input from being heard (no feedback)
		AudioServer.set_bus_volume_db(_bus, -80.0)
	_analyzer = AudioServer.get_bus_effect_instance(_bus, 0)

func start() -> bool:
	if not input_enabled():
		return false
	_ensure_bus()
	if _player == null:
		_player = AudioStreamPlayer.new()
		_player.stream = AudioStreamMicrophone.new()
		_player.bus = BUS_NAME
		add_child(_player)
	_player.play()
	active = true
	set_process(true)
	return true

func stop() -> void:
	active = false
	set_process(false)
	if _player != null:
		_player.stop()
	level = 0.0
	onset = false

func _process(delta: float) -> void:
	onset = false
	if _analyzer == null:
		return
	var best: float = 0.0
	var best_hz: float = dominant_hz
	var total: float = 0.0
	var bass: float = 0.0
	for i in range(BAND_COUNT):
		var lo: float = _band_edges[i]
		var hi: float = _band_edges[i + 1]
		var mag: Vector2 = _analyzer.get_magnitude_for_frequency_range(lo, hi, AudioEffectSpectrumAnalyzerInstance.MAGNITUDE_MAX)
		var m: float = (mag.x + mag.y) * 0.5
		total += m
		if hi < 250.0:
			bass += m
		if m > best:
			best = m
			best_hz = sqrt(lo * hi)
	# Loudness: map roughly -60..-14 dB onto 0..1
	var db: float = linear_to_db(max(total, 0.000001))
	var target: float = clamp((db + 58.0) / 44.0, 0.0, 1.0) * sensitivity
	level = lerp(level, clamp(target, 0.0, 1.3), clamp(delta * 12.0, 0.0, 1.0))
	if best > 0.0008:
		dominant_hz = lerp(dominant_hz, best_hz, clamp(delta * 5.0, 0.0, 1.0))
	# Transient detection on the low band
	_onset_cool = max(0.0, _onset_cool - delta)
	if bass > _bass_avg * 1.9 + 0.01 and _onset_cool <= 0.0:
		onset = true
		_onset_cool = 0.18
	_bass_avg = lerp(_bass_avg, bass, clamp(delta * 4.0, 0.0, 1.0))
