extends Node3D
const Features = preload("res://scripts/features.gd")

const APP_VERSION: String = "v4.0"
const UIScript = preload("res://scripts/atelier_ui.gd")
const BackdropScript = preload("res://scripts/backdrop.gd")

enum CursorTool { BRUSH_SAND, POUR_DUST, ACOUSTIC_TAP, ORBIT_CAMERA }

const SCALES = {
	"Solfeggio": [
		{"name": "Root", "hz": 396.0, "n": 2.0, "m": 3.0, "theme": "Grounding & Release"},
		{"name": "Sacral", "hz": 417.0, "n": 2.0, "m": 5.0, "theme": "Creativity & Change"},
		{"name": "Solar Plexus", "hz": 528.0, "n": 3.0, "m": 5.0, "theme": "Transformation & Clarity"},
		{"name": "Heart", "hz": 639.0, "n": 3.0, "m": 7.0, "theme": "Harmony & Connection"},
		{"name": "Throat", "hz": 741.0, "n": 4.0, "m": 7.0, "theme": "Expression & Truth"},
		{"name": "Third Eye", "hz": 852.0, "n": 5.0, "m": 8.0, "theme": "Intuition & Order"},
		{"name": "Crown", "hz": 963.0, "n": 6.0, "m": 9.0, "theme": "Unity & Awakening"}
	],
	"Pythagorean (432 Hz)": [
		{"name": "Root (C)", "hz": 216.0, "n": 2.0, "m": 3.0, "theme": "Earth Grounding"},
		{"name": "Sacral (D)", "hz": 243.0, "n": 2.0, "m": 4.0, "theme": "Flow & Vitality"},
		{"name": "Solar (E)", "hz": 273.4, "n": 3.0, "m": 4.0, "theme": "Will & Radiance"},
		{"name": "Heart (F#)", "hz": 432.0, "n": 3.0, "m": 6.0, "theme": "Cosmic Harmony"},
		{"name": "Throat (G)", "hz": 486.0, "n": 4.0, "m": 6.0, "theme": "Resonant Voice"},
		{"name": "Third Eye (A)", "hz": 546.8, "n": 5.0, "m": 7.0, "theme": "Inner Sight"},
		{"name": "Crown (B)", "hz": 615.1, "n": 6.0, "m": 8.0, "theme": "Pure Stillness"}
	],
	"Tuning Fork (256 Hz)": [
		{"name": "Root (C)", "hz": 256.0, "n": 2.0, "m": 3.0, "theme": "Scientific C4 Base"},
		{"name": "Sacral (D)", "hz": 288.0, "n": 2.0, "m": 5.0, "theme": "Pythagorean Ninth"},
		{"name": "Solar (E)", "hz": 320.0, "n": 3.0, "m": 5.0, "theme": "Just Major Third"},
		{"name": "Heart (F)", "hz": 341.3, "n": 3.0, "m": 7.0, "theme": "Perfect Fourth"},
		{"name": "Throat (G)", "hz": 384.0, "n": 4.0, "m": 7.0, "theme": "Perfect Fifth"},
		{"name": "Third Eye (A)", "hz": 426.7, "n": 5.0, "m": 8.0, "theme": "Just Major Sixth"},
		{"name": "Crown (B)", "hz": 480.0, "n": 6.0, "m": 9.0, "theme": "Just Major Seventh"}
	]
}

const ATELIER_PRESETS = [
	{
		"name": "Obsidian & 24K Gold",
		"plate": Color(0.05, 0.055, 0.065), "sand": Color(0.98, 0.80, 0.36),
		"bezel": Color(0.92, 0.74, 0.32), "metallic": 0.92, "rough": 0.18, "plate_rough": 0.78, "wood": 0.0
	},
	{
		"name": "Dark Walnut & 24K Gold",
		"plate": Color(0.16, 0.10, 0.065), "sand": Color(0.99, 0.82, 0.38),
		"bezel": Color(0.88, 0.68, 0.28), "metallic": 0.90, "rough": 0.20, "plate_rough": 0.65, "wood": 1.0
	},
	{
		"name": "Charcoal Slate & Lapis Lazuli",
		"plate": Color(0.07, 0.075, 0.085), "sand": Color(0.24, 0.46, 0.96),
		"bezel": Color(0.86, 0.72, 0.36), "metallic": 0.45, "rough": 0.32, "plate_rough": 0.84, "wood": 0.0
	},
	{
		"name": "Obsidian & White Quartz",
		"plate": Color(0.04, 0.042, 0.048), "sand": Color(0.94, 0.95, 0.98),
		"bezel": Color(0.75, 0.77, 0.82), "metallic": 0.25, "rough": 0.28, "plate_rough": 0.76, "wood": 0.0
	},
	{
		"name": "Obsidian & Burnished Silver",
		"plate": Color(0.045, 0.048, 0.058), "sand": Color(0.84, 0.87, 0.92),
		"bezel": Color(0.82, 0.85, 0.90), "metallic": 0.95, "rough": 0.15, "plate_rough": 0.72, "wood": 0.0
	}
]

const LIQUID_PRESETS = [
	{
		"name": "Obsidian Water",
		"body": Color(0.003, 0.004, 0.007), "f0": Color(0.10, 0.105, 0.115),
		"metallic": 0.0, "rough": 0.035, "env_gain": 2.6, "fill": 1.0,
		"caustic": 0.55, "caustic_color": Color(0.78, 0.88, 1.0),
		"rim": Color(0.92, 0.74, 0.32), "tray": Color(0.035, 0.038, 0.045)
	},
	{
		"name": "Liquid 24K Gold",
		"body": Color(1.0, 0.78, 0.32), "f0": Color(1.0, 0.78, 0.32),
		"metallic": 1.0, "rough": 0.07, "env_gain": 0.72, "fill": 4.5,
		"caustic": 0.75, "caustic_color": Color(1.0, 0.86, 0.50),
		"rim": Color(0.95, 0.78, 0.36), "tray": Color(0.05, 0.04, 0.03)
	},
	{
		"name": "Liquid Mercury",
		"body": Color(0.86, 0.88, 0.92), "f0": Color(0.86, 0.88, 0.92),
		"metallic": 1.0, "rough": 0.03, "env_gain": 0.50, "fill": 4.0,
		"caustic": 0.60, "caustic_color": Color(0.90, 0.94, 1.0),
		"rim": Color(0.82, 0.85, 0.90), "tray": Color(0.045, 0.048, 0.058)
	}
]

const BINAURAL_PRESETS = [
	{"label": "Off (0 Hz)", "hz": 0.0},
	{"label": "Theta Deep (4.0 Hz)", "hz": 4.0},
	{"label": "Schumann (7.83 Hz)", "hz": 7.83},
	{"label": "Alpha Calm (10.0 Hz)", "hz": 10.0},
	{"label": "Delta Deep Rest (2.0 Hz)", "hz": 2.0}
]

const BREATH_PATTERNS = [
	{"label": "Breath Guide: Off", "steps": []},
	{"label": "Box 4-4-4-4", "steps": [["Inhale", 4.0, 0], ["Hold", 4.0, 1], ["Exhale", 4.0, 2], ["Hold", 4.0, 3]]},
	{"label": "Calm 4-7-8", "steps": [["Inhale", 4.0, 0], ["Hold", 7.0, 1], ["Exhale", 8.0, 2]]},
	{"label": "Coherent 5.5-5.5", "steps": [["Inhale", 5.5, 0], ["Exhale", 5.5, 2]]}
]

const JOURNEY_DURATIONS = [
	{"label": "30 s per chakra", "sec": 30.0},
	{"label": "60 s per chakra", "sec": 60.0},
	{"label": "180 s per chakra", "sec": 180.0}
]

const DUAL_CUSTOM: int = 5
const DUAL_INTERVALS = [
	{"label": "Second Tone: Off", "ratio": 0.0, "add": 0.0},
	{"label": "Perfect Fifth (3:2)", "ratio": 1.5, "add": 0.0},
	{"label": "Octave (2:1)", "ratio": 2.0, "add": 0.0},
	{"label": "Major Third (5:4)", "ratio": 1.25, "add": 0.0},
	{"label": "Beating Unison (+3 Hz)", "ratio": 1.0, "add": 3.0},
	{"label": "Custom Frequency", "ratio": 0.0, "add": 0.0}
]

var engine: Node
var synth: Node
var audio_in: Node
var pour_fx: Node3D
var backdrop: CanvasLayer
var liquid: Node3D
var ui: CanvasLayer
var sand_plate: MeshInstance3D
var key_light: DirectionalLight3D
var plate_mat: ShaderMaterial
var base_mat: StandardMaterial3D
var square_base: MeshInstance3D
var circle_base: MeshInstance3D
var cam_pivot: Node3D
var camera: Camera3D
var light_pivot: Node3D

var is_liquid_medium: bool = false
var current_atelier_preset: int = 0
var current_liquid_preset: int = 0
var is_zen_mode: bool = false
var current_scale_name: String = "Solfeggio"
var current_chakra_idx: int = 2
var current_tool: int = CursorTool.BRUSH_SAND

var is_left_down: bool = false
var is_orbiting_cam: bool = false
var is_orbiting_light: bool = false
var last_plate_pos: Vector2 = Vector2.ZERO

# Journey
var journey_active: bool = false
var journey_elapsed: float = 0.0
var journey_dur: float = 60.0
var journey_last_idx: int = -1

# Breath
var breath_mode: int = 0
var breath_t: float = 0.0
var breath_level: float = 0.0

# Dual tone / blueprint
var dual_idx: int = 0
var dual_hz: float = 792.0
var blueprint_on: bool = false
var blueprint_fade: float = 0.0

# Capture / record / audio-in
var capturing: bool = false
var record_started_ms: int = 0
var audio_in_smooth_modes: Vector2 = Vector2(3.0, 5.0)

# Dev / automation hooks
var shot_path: String = ""
var shot_frames_left: int = -1
var poke_delay: int = -1
var capture_test_delay: int = -1
var record_test_frame: int = -1
var pour_test_delay: int = -1
var rec_secs: float = 0.0
var quit_on_film: bool = false
var rec_t0: int = -1
var scene_test_delay: int = -1
var gif_test_delay: int = -1
var sweep_test_delay: int = -1
var gallery_test_delay: int = -1
var card_test_delay: int = -1
var about_test_delay: int = -1
var tip_test_delay: int = -1
var legal_test_delay: int = -1
var sleep_test_delay: int = -1
var loop_test_f: int = -1
var session_test_delay: int = -1
# stillness timer / contemplations
var lore_data: Dictionary = {}
var sit_active: bool = false
var focus_active: bool = false
var focus_goal: Dictionary = {}
var focus_total: float = 0.0
var focus_t: float = 0.0
var focus_ramp: float = 0.0
var focus_closing: bool = false
var focus_vol: float = 0.5
var sit_total: float = 1200.0
var sit_elapsed: float = 0.0
var sit_next_bell: float = 0.0
var sit_bell_every: float = 0.0
var sit_closing: bool = false
var cap_t: float = 0.0
var cap_i: int = 0
var cap_chakra: int = -1
const SIT_MINUTES = [5, 10, 15, 20, 30, 45, 60]
const SIT_FADE: float = 25.0
const HG_MINUTES = [10, 15, 30, 45, 60, 1]
var hg_active: bool = false
var hg_total: float = 1800.0
var hg_t: float = 0.0
var hg_done: bool = false
var hg_op: float = 0.0
var hg_style: int = 0
var hg_flip_t: float = 0.0
var hg_flipped: bool = false

# sleep mode: the sound fades slowly to silence while the screen dims
const SLEEP_MINUTES = [20, 30, 45, 60, 90, 120, 240, 480]
var sleep_active: bool = false
var sleep_total: float = 1800.0
var sleep_elapsed: float = 0.0
var sleep_peek: float = 0.0
var sleep_last_sec: int = -1
var sleep_den0: float = 0.26
var sleep_bpm0: float = 40.0
var sleep_next: float = 480.0
var wander_test_delay: int = -1

# daily ritual: a chakra for the day and a quiet streak of days listened
const DAILY_GOAL: float = 180.0
const WEEKDAY_CHAKRA = [6, 0, 1, 2, 3, 4, 5]      # Sunday: Crown, Monday: Root ... Saturday: Third Eye
var daily: Dictionary = {"days": [], "secs": 0.0, "day": -1}
var _daily_save_t: float = 0.0

var lore_test_delay: int = -1
var lore_test_idx: int = 0

# Music-first start, wandering through the chakras, and drifting ASMR textures
const KEY_OF_CHAKRA = [0, 2, 4, 5, 7, 9, 11]            # C D E F G A B
# Endless: Wander never repeats a style straight away, drifts to neighbouring chakras, changes instrument and scale
# now and then, and (optionally) the soundscape. Moods follow the time of day.
const MOODS = {
	"morning": {"styles": [1, 4, 6, 9, 2, 10, 12, 16, 17, 19], "insts": [2, 5, 6, 1], "scapes": [3, 6, 8], "bpm": [54.0, 64.0], "den": [0.42, 0.6], "soft": 0.0},
	"day": {"styles": [1, 4, 2, 5, 6, 3, 10, 12, 15, 16, 17, 19, 20], "insts": [1, 6, 7, 0, 2], "scapes": [6, 3, 2, 8], "bpm": [48.0, 58.0], "den": [0.35, 0.5], "soft": 0.0},
	"evening": {"styles": [3, 7, 4, 2, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20], "insts": [0, 4, 7, 5, 6], "scapes": [2, 1, 6, 8, 9], "bpm": [40.0, 48.0], "den": [0.25, 0.38], "soft": 0.0},
	"night": {"styles": [7, 3, 9, 6, 10, 11, 13, 15, 16, 17, 18, 19, 20], "insts": [0, 4, 5, 7, 6], "scapes": [2, 7, 9], "bpm": [34.0, 42.0], "den": [0.18, 0.3], "soft": 0.5},
}
var arc_mode: int = 1
var wander_scape: bool = true       # Drift is on from the start: the soundscape changes with the music
const CAM_HOME := Vector3(0.0, 4.95, 0.35)   # nearly straight above the plate
var wander_recent: Array = []
var nudge_t: float = 0.0
var fig_t: float = 0.0
var plate_on: bool = false          # the sacred figure is the hero; the cymatic plate is optional
var _plate_vis: float = 0.0
var plate_shown: int = 2            # the shape the plate shows, or comes back as: 1 square, 2 round (the default)
var _plate_applied: bool = true
var reson: float = 0.6
var glass: float = 0.6
const SCENE_DRIFT_SECS = [180.0, 300.0, 600.0, 1200.0]
var scene_now: int = -1
var scene_drift: bool = false
var scene_drift_t: float = 0.0
const ZenBell = preload("res://scripts/zen_bell.gd")
var bell_on: bool = true
var bell_from: int = 8
var bell_to: int = 22
var bell_vol: float = 0.8
var bell_aff: bool = true
var bell_thread: Thread
var bell_bytes: PackedByteArray
var bell_stream: AudioStreamWAV
var bell_player: AudioStreamPlayer
var _bell_started: bool = false
var bell_test: bool = false
var _bell_key: String = ""
var _bell_acc: float = 0.0
var affirmations: Array = []
var _aff_seen: Array = []
var scene_style: int = -1
var scene_fig_on: bool = true
var fav_scenes: Array = []
var fav_styles: Array = []
var _favs_loaded: bool = false
var _np_key: String = ""
const SCENE_FIG = [1, 2, 5, 3, 0, 4, 2, 3, 1, 0, 5, 4, 1, 0, 2, 4, 3, 5, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 28, 30, 33, 35, 36, 35, 29, 37, 28, 36, 33]     # the sacred figure each scene brings with it
const SCENE_PART = [[1, 2], [3], [0, 1], [0, 1], [0], [2], [2, 3], [3, 2], [1, 3], [0, 1], [2, 3], [3], [0, 1], [2, 3], [3], [2], [1, 2], [0], [0, 1, 2, 3], [2, 3], [2, 3], [2, 3], [2, 3], [0, 1, 2, 3], [2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [2, 3], [2, 3], [2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [2, 3], [0, 1, 2, 3], [2, 3]]   # dayparts: 0 morning, 1 day, 2 evening, 3 night
var _danny_shown_idx: int = -1
var _ny_midnight_year: int = 0
var _rail_key: String = ""
var quotes_data: Dictionary = {}
var quote_t: float = 0.0
var quote_cur: Dictionary = {}
var quote_hold: float = 90.0
var quote_chakra: int = -1
var quote_aff_until: float = 0.0        # ticks (seconds) until the affirmation has gone
var quote_test: bool = false
var quote_seen: Array = []
const QUOTE_EVERY = [0.0, 240.0, 60.0, 45.0]
const WANDER_SECS = [60.0, 120.0, 180.0, 300.0, 600.0]
const DRIFT_SECS = [30.0, 60.0, 90.0]
const DRIFT_PEAK = [0.5, 0.5, 0.45]                    # rain, wind, sand
var autostart_music: bool = true
var paused: bool = false
var sky_event_mode: int = 0
const SIGNUP_URL: String = "https://svara-sound.vercel.app/#join"
# X and Telegram are not open yet: these show the preview page until the real addresses are known
const X_URL: String = "https://svara-sound.vercel.app/social/mockups.html#x"
const TELEGRAM_URL: String = "https://svara-sound.vercel.app/social/mockups.html#telegram"
const YOUTUBE_URL: String = "https://svara-sound.vercel.app/social/youtube.html"
var cycle_on: bool = true
var cycle_t: float = 0.0
var cycle_i: int = 0
var drift_on: bool = false          # texture drift is off by default: the music alone is the calm start
var drift_t: float = 0.0
var drift_i: int = 0
var drift_lvl: Array = [0.0, 0.0, 0.0]
var drift_push: float = 0.0

func _ready() -> void:
	DisplayServer.window_set_title("Svara " + APP_VERSION)
	DisplayServer.window_set_min_size(Vector2i(960, 600))
	load("res://scripts/i18n.gd").install()
	TranslationServer.set_locale("en")
	_setup_studio_3d()
	_setup_engines()
	ui = UIScript.new()
	add_child(ui)
	_load_lore()
	_load_quotes()
	_load_sessions()
	_load_daily()
	ui.build(self)
	_refresh_daily()
	_about_first_run()
	audio_in = load("res://scripts/audio_input.gd").new()
	add_child(audio_in)
	_apply_atelier_preset(0)
	liquid.apply_preset(LIQUID_PRESETS[0])
	set_plate_mode(0)                   # the plate starts off: the smoke and the sacred figure come first
	if not Features.can("figures"):
		ui.fig_opt.select(1)            # free plan: Drift is part of the full edition, so begin with the Flower of Life
	on_figure(ui.fig_opt.selected)      # figures Drift from the start
	ui.set_scale_items(SCALES[current_scale_name])
	_select_chakra(2)
	synth.binaural_ok = _binaural_ok()
	presets = load("res://scripts/preset_store.gd").load_all()
	_refresh_preset_list()
	_apply_cmdline_args()

func _exit_tree() -> void:
	if bell_thread != null:
		bell_thread.wait_to_finish()
		bell_thread = null

# Opens in a fresh musical combination matching the time of day (parity with web randomStart). Automation/test runs keep pure tone.
func _begin_music() -> void:
	if OS.get_cmdline_user_args().size() > 0 and not OS.get_cmdline_user_args().has("--autostart"):
		return
	var m: Dictionary = _mood_now()
	var styles: Array = m.styles if not m.is_empty() else [1, 2, 3, 4, 7, 10, 15, 16, 17, 18, 19, 20]
	var insts: Array = m.insts if not m.is_empty() else [0, 1, 2, 4, 6, 7]
	var cf := ConfigFile.new()
	var last_st: int = -1
	var last_in: int = -1
	var last_ch: int = -1
	if cf.load("user://last_start.cfg") == OK:
		last_st = int(cf.get_value("last", "st", -1))
		last_in = int(cf.get_value("last", "in", -1))
		last_ch = int(cf.get_value("last", "ch", -1))
	var st_pool: Array = styles.filter(func(v): return int(v) != last_st)
	if st_pool.is_empty(): st_pool = styles
	var in_pool: Array = insts.filter(func(v): return int(v) != last_in)
	if in_pool.is_empty(): in_pool = insts
	var ch_pool: Array = [0, 1, 2, 3, 4, 5, 6].filter(func(v): return int(v) != last_ch)
	var st: int = int(st_pool[randi() % st_pool.size()])
	var ins: int = int(in_pool[randi() % in_pool.size()])
	var ch: int = int(ch_pool[randi() % ch_pool.size()])
	if not Features.can("music"):
		st = 1
		ins = 0
	current_chakra_idx = ch
	music.instrument = ins
	ui.pick(ui.inst_opt, ins)
	ui.pick(ui.style_opt, st)
	on_style(st, true)
	_music_to_chakra(ch, true, false)
	cf.set_value("last", "st", st)
	cf.set_value("last", "in", ins)
	cf.set_value("last", "ch", ch)
	cf.save("user://last_start.cfg")
	if cycle_on and wander_scape and music.scape == 0:   # Drift: begin with a soundscape that suits the hour
		var pool: Array = m.scapes if not m.is_empty() else [1, 2, 3, 6, 7, 8, 9]
		var sv: int = int(pool[randi() % pool.size()])
		music.scape = sv
		ui.pick(ui.scape_opt, sv)

# ------------------------------------------------------------------ 3D studio
func _setup_studio_3d() -> void:
	var env = WorldEnvironment.new()
	var e = Environment.new()
	e.background_mode = Environment.BG_CANVAS
	e.background_canvas_max_layer = -1
	e.background_color = Color(0.018, 0.020, 0.025)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.22, 0.20, 0.18)
	e.ambient_light_energy = 0.75
	e.glow_enabled = true
	e.glow_intensity = 0.60
	e.glow_bloom = 0.22
	env.environment = e
	add_child(env)
	backdrop = BackdropScript.new()
	add_child(backdrop)

	light_pivot = Node3D.new()
	add_child(light_pivot)

	key_light = DirectionalLight3D.new()
	key_light.rotation_degrees = Vector3(-48, 35, 0)
	key_light.light_color = Color(1.0, 0.94, 0.84)
	key_light.light_energy = 2.8
	light_pivot.add_child(key_light)

	var rim = DirectionalLight3D.new()
	rim.rotation_degrees = Vector3(-28, -140, 0)
	rim.light_color = Color(0.62, 0.76, 1.0)
	rim.light_energy = 0.85
	add_child(rim)

	cam_pivot = Node3D.new()
	cam_pivot.position = Vector3(-0.65, 0.0, 0.0)
	add_child(cam_pivot)

	camera = Camera3D.new()
	cam_pivot.add_child(camera)
	camera.look_at_from_position(CAM_HOME, Vector3.ZERO)   # looking down onto the plate, so the round plate reads as a circle

	sand_plate = MeshInstance3D.new()
	var plane = PlaneMesh.new()
	plane.size = Vector2(4.0, 4.0)
	sand_plate.mesh = plane
	sand_plate.position.y = 0.004
	plate_mat = ShaderMaterial.new()
	plate_mat.shader = load("res://shaders/plate_visual.gdshader")
	sand_plate.material_override = plate_mat
	add_child(sand_plate)

	base_mat = StandardMaterial3D.new()
	base_mat.albedo_color = Color(0.05, 0.055, 0.065)
	base_mat.metallic = 0.25
	base_mat.roughness = 0.55

	square_base = MeshInstance3D.new()
	var box = BoxMesh.new()
	box.size = Vector3(4.04, 0.14, 4.04)
	square_base.mesh = box
	square_base.position.y = -0.072
	square_base.material_override = base_mat
	add_child(square_base)

	circle_base = MeshInstance3D.new()
	var cyl = CylinderMesh.new()
	cyl.top_radius = 2.01
	cyl.bottom_radius = 2.04
	cyl.height = 0.14
	cyl.radial_segments = 96
	circle_base.mesh = cyl
	circle_base.position.y = -0.072
	circle_base.material_override = base_mat
	circle_base.visible = false
	add_child(circle_base)

func on_sky_event(idx: int) -> void:
	sky_event_mode = idx
	if backdrop != null:
		backdrop.sky_event = _compute_sky_event()
	if hg_active:
		hg_op = minf(1.0, hg_op + delta * 1.6)
		var hg_ang: float = 0.0
		if hg_flip_t > 0.0:
			hg_flip_t += delta
			var u: float = clampf(hg_flip_t / 1.05, 0.0, 1.0)
			var e3: float = 4.0 * u * u * u if u < 0.5 else 1.0 - pow(-2.0 * u + 2.0, 3.0) / 2.0
			if u >= 0.5 and not hg_flipped:
				hg_flipped = true
				hg_t = 0.0
			hg_ang = e3 * PI
			if u >= 1.0:
				hg_flip_t = 0.0
				hg_ang = 0.0
		elif not hg_done:
			hg_t += delta
			if hg_t >= hg_total:
				hg_t = hg_total
				hg_done = true
				_bell(0.95, 196.0)
				ui.toast("The glass has emptied  ·  %d min complete" % int(round(hg_total / 60.0)))
		var left_s: int = int(ceil(maxf(0.0, hg_total - hg_t)))
		ui.hg_status.text = "Complete · tap Flip to turn again" if hg_done else "%d:%02d remaining" % [left_s / 60, left_s % 60]
		backdrop.hourglass = Vector4(hg_op, clampf(hg_t / maxf(1.0, hg_total), 0.0, 1.0), float(hg_style), hg_ang)
	elif hg_op > 0.001:
		hg_op = maxf(0.0, hg_op - delta * 1.9)
		backdrop.hourglass = Vector4(hg_op, clampf(hg_t / maxf(1.0, hg_total), 0.0, 1.0), float(hg_style), 0.0)
	elif backdrop.hourglass.x > 0.0:
		backdrop.hourglass = Vector4.ZERO

func _compute_sky_event() -> Vector4:
	if backdrop != null and backdrop.motion < 0.01:
		return Vector4.ZERO
	var dt := Time.get_datetime_dict_from_system()
	var mo: int = int(dt.get("month", 12))
	var dy: int = int(dt.get("day", 11))
	var hr: int = int(dt.get("hour", 12))
	var mn: int = int(dt.get("minute", 0))
	var yr: int = int(dt.get("year", 2026))
	var is_finale: bool = (mo == 12 and dy == 31 and hr == 23 and mn >= 59) or (mo == 1 and dy == 1 and hr == 0 and mn <= 3)
	if mo == 1 and dy == 1 and hr == 0 and mn == 0 and _ny_midnight_year != yr:
		_ny_midnight_year = yr
		_bell(1.0, 196.0)
		var nyq: Array = quotes_data.get("newyear", [])
		if not nyq.is_empty():
			_show_quote(nyq[0])
		ui.toast("Happy New Year %d  ·  Ring out the old, ring in the new" % yr)
	if sky_event_mode == 1:
		return Vector4(1.0, 0.0, 0.0, 0.0)
	if sky_event_mode == 2:
		return Vector4(0.0, 2.0 if is_finale else 1.0, 0.0, 0.0)
	if sky_event_mode == 3:
		return Vector4(0.0, 0.0, 1.0, 1.0)
	if sky_event_mode == 4:
		return Vector4(1.0, 2.0 if is_finale else 1.0, 1.0, 1.0)
	if sky_event_mode == 5:
		return Vector4.ZERO
	var xmas: float = 1.0 if (mo == 12 and dy >= 1 and dy <= 26) else 0.0
	var ny: float = 2.0 if is_finale else (1.0 if ((mo == 12 and dy == 31) or (mo == 1 and dy <= 2)) else 0.0)
	return Vector4(xmas, ny, 0.85, 0.85)

func _setup_engines() -> void:
	engine = load("res://scripts/cymatics_engine.gd").new()
	add_child(engine)
	if engine.display_texture != null:
		plate_mat.set_shader_parameter("sand_tex", engine.display_texture)
	synth = load("res://scripts/audio_synth.gd").new()
	add_child(synth)
	music = load("res://scripts/music_engine.gd").new()
	add_child(music)
	music.note_played.connect(_on_note)
	film = load("res://scripts/film_recorder.gd").new()
	add_child(film)
	film.progress.connect(_on_film_progress)
	film.finished.connect(_on_film_finished)
	pour_fx = load("res://scripts/sand_pour_fx.gd").new()
	add_child(pour_fx)
	pour_fx.setup(engine)
	liquid = load("res://scripts/liquid_surface.gd").new()
	liquid.engine = engine
	add_child(liquid)
	liquid.mat.set_shader_parameter("bp_round", 1.0)
	liquid.droplet_landed.connect(on_liquid_drop)

# ------------------------------------------------------------------ materials / medium
func _apply_atelier_preset(idx: int) -> void:
	current_atelier_preset = idx
	var p = ATELIER_PRESETS[idx]
	plate_mat.set_shader_parameter("plate_color", p.plate)
	plate_mat.set_shader_parameter("sand_color", p.sand)
	plate_mat.set_shader_parameter("bezel_color", p.bezel)
	plate_mat.set_shader_parameter("sand_metallic", p.metallic)
	plate_mat.set_shader_parameter("sand_roughness", p.rough)
	plate_mat.set_shader_parameter("plate_roughness", p.plate_rough)
	plate_mat.set_shader_parameter("wood_grain", p.wood)
	plate_mat.set_shader_parameter("bp_color", p.bezel)
	if not is_liquid_medium:
		base_mat.albedo_color = p.plate * 0.85

func _apply_liquid_preset(idx: int) -> void:
	current_liquid_preset = idx
	var p = LIQUID_PRESETS[idx]
	liquid.apply_preset(p)
	liquid.mat.set_shader_parameter("bp_color", p.rim)
	if is_liquid_medium:
		base_mat.albedo_color = p.tray

func _set_medium(liquid_on: bool) -> void:
	is_liquid_medium = liquid_on
	sand_plate.visible = not liquid_on
	liquid.set_active(liquid_on)
	engine.sim_enabled = not liquid_on
	_apply_plate_vis_state()
	ui.set_segment(ui.medium_seg, 1 if liquid_on else 0)
	var names: Array = []
	if liquid_on:
		for lp in LIQUID_PRESETS:
			names.append(lp.name)
		ui.set_materials(true, names, current_liquid_preset)
		_apply_liquid_preset(current_liquid_preset)
	else:
		for ap in ATELIER_PRESETS:
			names.append(ap.name)
		ui.set_materials(false, names, current_atelier_preset)
		engine.trigger_scatter()
		_apply_atelier_preset(current_atelier_preset)

func _set_plate(circle: bool) -> void:
	plate_shown = 2 if circle else 1
	engine.plate_shape = 1.0 if circle else 0.0
	plate_mat.set_shader_parameter("plate_shape", engine.plate_shape)
	square_base.visible = not circle
	circle_base.visible = circle
	_apply_plate_vis_state()
	liquid.set_plate_shape(engine.plate_shape)
	ui.set_segment(ui.plate_mode_seg, plate_mode())
	ui.set_looks(ui.fig_opt.selected, plate_on)
	engine.trigger_scatter()

func _set_tool(tool_idx: int) -> void:
	current_tool = tool_idx
	ui.set_segment(ui.tool_seg, tool_idx)

# ------------------------------------------------------------------ UI handlers
func on_chakra(idx: int) -> void:
	free_mode_active = false
	cycle_t = 0.0
	if music != null and music.style > 0:
		# The music keeps playing: it moves into this chakra's key.
		_music_to_chakra(idx)
		synth.trigger_strike()
		_shock(Vector2.ZERO)
		_loop_capture(music_hz, Vector2.ZERO)
		return
	_select_chakra(idx)
	_loop_capture(synth.target_freq, Vector2.ZERO)

func _music_to_chakra(idx: int, silent: bool = false, slow_glide: bool = false) -> void:
	current_chakra_idx = clampi(idx, 0, 6)
	music.key_idx = KEY_OF_CHAKRA[current_chakra_idx]
	ui.key_opt.select(music.key_idx)
	ui.select_orb(current_chakra_idx)
	synth.set_frequency(_fold_hz(music.scale_hz(0, -1), 100.0, 260.0), slow_glide)
	_refresh_music_readout(music_hz)
	if not silent:
		_preview_note()

func _refresh_music_readout(freq: float) -> void:
	var item = SCALES[current_scale_name][current_chakra_idx]
	ui.set_readout(freq, item.name, "%s  ·  %s" % [_music_title(), music.STYLES[music.style]])

func toggle_pause() -> void:
	paused = not paused
	if music != null:
		music.paused = paused
		music.bump_generation()
	if backdrop != null and backdrop.gas != null:
		backdrop.gas.paused = paused
	for n in [music, synth, engine, liquid, pour_fx, backdrop]:
		if n != null:
			n.set_process(not paused)
	AudioServer.set_bus_mute(0, paused)
	ui.set_paused(paused)
	ui.toast("Paused  ·  press K to resume" if paused else "Resumed")

# ------------------------------------------------------------------ sleep mode
func on_sleep_toggle() -> void:
	if sleep_active:
		_stop_sleep(false)
	else:
		_start_sleep()

func _start_sleep() -> void:
	if not _binaural_ok():
		_ask_binaural(_start_sleep)
		return
	_stop_focus(false)
	if not Features.can("sleep"):
		ui.toast("Sleep mode is part of the full edition")
		return
	if sit_active:
		_stop_sit(false)
	_stop_journey()
	sleep_total = float(SLEEP_MINUTES[ui.sleep_opt.selected]) * 60.0
	sleep_elapsed = 0.0
	sleep_peek = 0.0
	sleep_last_sec = -1
	if music.scape == 0:
		ui.pick(ui.scape_opt, 2)
		on_scape(2)
		ui.scape_slider.value = 0.55
	if not [3, 7, 9, 10, 15, 16, 17, 18, 19, 20].has(music.style):       # a soft style for the night
		var st: int = [7, 3, 9, 10, 15, 16, 17, 18, 19, 20][randi() % 10]
		music.crossfade_to(func():
			ui.pick(ui.style_opt, st)
			_apply_style_now(st, true)
			_music_to_chakra(current_chakra_idx, true, true), 1.5, 0.35, 1.8)
	music.bpm = minf(music.bpm, 40.0)
	music.density = minf(music.density, 0.26)
	sleep_den0 = music.density
	sleep_bpm0 = music.bpm
	sleep_next = 420.0 + randf() * 240.0
	cycle_on = false
	ui.cycle_btn.set_pressed_no_signal(false)
	drift_on = false
	ui.drift_btn.set_pressed_no_signal(false)
	sleep_active = true
	if not is_zen_mode:
		toggle_zen()
	ui.set_sleep(true, "")
	var mins: int = SLEEP_MINUTES[ui.sleep_opt.selected]
	ui.toast("Sleep mode  ·  %s  ·  click to peek" % (("%d hours" % (mins / 60)) if mins >= 120 else ("%d minutes" % mins)))

func _stop_sleep(finished: bool) -> void:
	if not sleep_active:
		return
	sleep_active = false
	ui.set_sleep(false, "")
	ui.set_sleep_veil(0.0, true)
	AudioServer.set_bus_volume_db(0, 0.0)
	music.density = ui.dens_slider.value
	music.bpm = ui.bpm_slider.value
	if finished:
		if not paused:
			toggle_pause()
		ui.toast("Good night")

# All-night variety: a gentle change every 7 to 12 minutes, never a jolt.
func _sleep_shift() -> void:
	var st: int = _pick_avoid([7, 3, 9, 2, 6, 10, 15, 16, 17, 18, 19, 20], [music.style])
	var steps = [1, 2, -1, 3]
	var next_ch: int = posmod(current_chakra_idx + int(steps[randi() % 4]), 7)
	music.crossfade_to(func():
		ui.pick(ui.style_opt, st)
		_apply_style_now(st, true)
		if randf() < 0.6:
			var ins: int = _pick_avoid([0, 4, 5, 6, 7], [music.instrument])
			ui.pick(ui.inst_opt, ins)
			music.instrument = ins
		_music_to_chakra(next_ch, true, true), 3.5, 0.6, 4.0)

func _sleep_tick(delta: float) -> void:
	sleep_elapsed += delta
	if sleep_peek > 0.0:
		sleep_peek -= delta
	var f: float = clampf(sleep_elapsed / sleep_total, 0.0, 1.0)
	var sec: int = int(sleep_elapsed)
	if sec != sleep_last_sec:
		sleep_last_sec = sec
		# long nights hold steady, then fade over the last 45 minutes
		var span: float = minf(sleep_total, 2700.0)
		var ff: float = clampf((sleep_elapsed - (sleep_total - span)) / span, 0.0, 1.0)
		AudioServer.set_bus_volume_db(0, linear_to_db(maxf(0.0005, pow(1.0 - ff, 1.7))))
		music.density = maxf(0.06, sleep_den0 * (1.0 - 0.7 * f))
		music.bpm = maxf(30.0, sleep_bpm0 * (1.0 - 0.25 * f))
		if sleep_elapsed >= sleep_next:
			sleep_next = sleep_elapsed + 420.0 + randf() * 300.0
			_sleep_shift()
		var left: int = int(maxf(0.0, sleep_total - sleep_elapsed))
		ui.set_sleep(true, "%d:%02d remaining" % [left / 60, left % 60])
	ui.set_sleep_veil(0.12 if sleep_peek > 0.0 else minf(0.9, 0.2 + f * 1.1))
	if f >= 1.0:
		_stop_sleep(true)

# ------------------------------------------------------------------ daily ritual
func _day_number() -> int:
	# whole days on the local wall clock
	return int(floor(Time.get_unix_time_from_datetime_dict(Time.get_datetime_dict_from_system()) / 86400.0))

func _has_day(n: int) -> bool:
	for d in daily.days:
		if int(d) == n:
			return true
	return false

func _current_streak() -> int:
	var d: int = _day_number()
	if not _has_day(d):
		d -= 1
	var n: int = 0
	while _has_day(d):
		n += 1
		d -= 1
	return n

func _daily_chakra() -> int:
	return WEEKDAY_CHAKRA[int(Time.get_datetime_dict_from_system().weekday)]

func _load_daily() -> void:
	var f = FileAccess.open("user://svara_daily.json", FileAccess.READ)
	if f == null:
		return
	var p = JSON.parse_string(f.get_as_text())
	if p is Dictionary:
		daily = {"days": p.get("days", []), "secs": float(p.get("secs", 0.0)), "day": int(p.get("day", -1))}

func _save_daily() -> void:
	var f = FileAccess.open("user://svara_daily.json", FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(daily))

func _refresh_daily() -> void:
	var i: int = _daily_chakra()
	var days: Array = []
	var today: int = _day_number()
	for k in range(7):
		days.append(_has_day(today - 6 + k))
	var c: Dictionary = {}
	var chs: Array = lore_data.get("chakras", [])
	if i < chs.size():
		c = chs[i]
	var st: int = _current_streak()
	var streak_txt: String = ("%d days" % st) if st > 1 else ("1 day" if st == 1 else "day 1")
	if _has_day(today):
		streak_txt += "  ·  done"
	ui.set_daily(i, str(c.get("sanskrit", "")), "%s  ·  %s chakra  ·  %s" % [c.get("sanskrit_deva", ""), c.get("name", ""), c.get("note", "")],
		streak_txt, days)

func tune_daily() -> void:
	var i: int = _daily_chakra()
	_select_chakra(i)
	var chs: Array = lore_data.get("chakras", [])
	ui.toast("Today  ·  %s" % (chs[i].name if i < chs.size() else str(i)))

func _daily_tick(delta: float) -> void:
	if not music.ready_flag:
		return
	var today: int = _day_number()
	if int(daily.day) != today:
		daily.day = today
		daily.secs = 0.0
	var before: float = float(daily.secs)
	daily.secs = before + delta
	_daily_save_t += delta
	if before < DAILY_GOAL and float(daily.secs) >= DAILY_GOAL and not _has_day(today):
		daily.days.append(today)
		if daily.days.size() > 60:
			daily.days = daily.days.slice(daily.days.size() - 60)
		_save_daily()
		_refresh_daily()
		var st: int = _current_streak()
		ui.toast(("Day %d  ·  your daily listening is complete" % st) if st > 1 else "Your daily listening is complete")
	elif _daily_save_t > 20.0:
		_daily_save_t = 0.0
		_save_daily()

# ------------------------------------------------------------------ share card
func share_card() -> void:
	if capturing:
		return
	capturing = true
	ui.toast("Making your card…")
	var vp = SubViewport.new()
	vp.size = Vector2i(1080, 1080)
	vp.world_3d = get_world_3d()
	vp.msaa_3d = Viewport.MSAA_4X
	vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	var cam = Camera3D.new()
	vp.add_child(cam)
	backdrop.clone_for(vp)
	add_child(vp)
	cam.global_transform = camera.global_transform
	cam.global_position += cam_pivot.global_transform.basis.x * (-cam_pivot.position.x)
	cam.fov = camera.fov
	cam.current = true
	# centre the plate in the square, a little above the middle (the text sits below)
	for _i in range(3):
		var sp: Vector2 = cam.unproject_position(Vector3.ZERO)
		var depth: float = absf((cam.global_transform.affine_inverse() * Vector3.ZERO).z)
		var per_px: float = 2.0 * depth * tan(deg_to_rad(cam.fov) * 0.5) / float(vp.size.y)
		cam.global_position += cam.global_transform.basis.x * ((sp.x - float(vp.size.x) * 0.5) * per_px)
		cam.global_position -= cam.global_transform.basis.y * ((sp.y - float(vp.size.y) * 0.46) * per_px)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var sq: Image = vp.get_texture().get_image()
	vp.queue_free()

	var chs: Array = lore_data.get("chakras", [])
	var idx: int = -1 if free_mode_active else current_chakra_idx
	var c: Dictionary = chs[idx] if (idx >= 0 and idx < chs.size()) else {}
	var col: Color = ui.CHAKRA_COLORS[idx].lightened(0.2) if idx >= 0 else Color(0.93, 0.78, 0.42)
	var card = SubViewport.new()
	card.size = Vector2i(1080, 1440)
	card.disable_3d = true
	card.transparent_bg = false
	card.render_target_update_mode = SubViewport.UPDATE_ONCE
	var root = Control.new()
	root.theme = ui.root_theme
	root.size = Vector2(1080, 1440)
	card.add_child(root)
	var bg = ColorRect.new()
	bg.color = Color(0.027, 0.031, 0.043)
	bg.size = Vector2(1080, 1440)
	root.add_child(bg)
	var tr = TextureRect.new()
	tr.texture = ImageTexture.create_from_image(sq)
	tr.size = Vector2(1080, 1080)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	root.add_child(tr)
	var grad = Gradient.new()
	grad.set_color(0, Color(0.027, 0.031, 0.043, 0.0))
	grad.set_color(1, Color(0.027, 0.031, 0.043, 1.0))
	var gt = GradientTexture2D.new()
	gt.gradient = grad
	gt.fill_from = Vector2(0, 0)
	gt.fill_to = Vector2(0, 1)
	gt.width = 4
	gt.height = 64
	var fade = TextureRect.new()
	fade.texture = gt
	fade.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	fade.stretch_mode = TextureRect.STRETCH_SCALE
	fade.position = Vector2(0, 820)
	fade.size = Vector2(1080, 270)
	root.add_child(fade)
	var y: float = 1090.0
	if not c.is_empty():
		_card_label(root, str(c.get("sanskrit_deva", "")), 64, col, y - 30.0)
		_card_label(root, "%s  ·  %s" % [c.get("sanskrit", ""), c.get("meaning", "")], 36, Color(0.91, 0.88, 0.81), y + 48.0)
		_card_label(root, "%s Hz   ·   %s   ·   %s   ·   %s chakra" % [snappedf(synth.target_freq, 0.1), c.get("note", ""), c.get("colour", ""), c.get("name", "")], 28, Color(0.84, 0.70, 0.37), y + 104.0)
		var lines: Array = c.get("contemplation", [])
		if lines.size() > 0:
			var q = _card_label(root, "“%s”" % lines[0], 32, Color(0.91, 0.88, 0.81, 0.85), y + 164.0)
			q.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			q.size = Vector2(820, 130)
			q.position.x = 130.0
		var lo = load("res://scripts/lotus.gd").new()
		lo.setup(idx, col, 120.0)
		lo.position = Vector2(52, 52)
		root.add_child(lo)
	else:
		_card_label(root, "Free Sweep", 52, Color(0.84, 0.70, 0.37), y)
		_card_label(root, "%s Hz   ·   a resonance in sand" % snappedf(synth.target_freq, 0.1), 28, Color(0.84, 0.70, 0.37), y + 80.0)
	_card_label(root, "S V A R A", 30, Color(0.84, 0.70, 0.37), 1318.0)
	_card_label(root, "SOUND YOU CAN SEE", 17, Color(0.91, 0.88, 0.81, 0.6), 1362.0)
	var frame = ReferenceRect.new()
	frame.position = Vector2(24, 24)
	frame.size = Vector2(1032, 1392)
	frame.border_color = Color(0.84, 0.70, 0.37, 0.35)
	frame.border_width = 2.0
	frame.editor_only = false
	root.add_child(frame)
	add_child(card)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img: Image = card.get_texture().get_image()
	card.queue_free()
	var path: String = captures_dir().path_join("svara_card_%s_%dHz.png" % [_stamp(), int(round(synth.target_freq))])
	var err: int = img.save_png(path)
	capturing = false
	if err == OK:
		ui.toast("Saved share card  ·  captures/%s" % path.get_file())
	else:
		ui.toast("Could not save the card (error %d)" % err)

func _card_label(parent: Control, text: String, px: int, col: Color, y: float) -> Label:
	var l = Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", px)
	l.add_theme_color_override("font_color", col)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.position = Vector2(0, y)
	l.size = Vector2(1080, px * 1.4)
	parent.add_child(l)
	return l

func open_signup() -> void:
	OS.shell_open(SIGNUP_URL)

func on_scape(i: int) -> void:
	music.scape = i
	music._event_armed = false
	music._event_t = 0.0
	_manual_bed()
	if i > 0:
		ui.toast(SCAPE_NAMES[i])

func on_scape_vol(v: float) -> void:
	music.scape_level = v

func on_cycle(on: bool) -> void:
	cycle_on = on
	cycle_t = 0.0

func on_cycle_interval(_i: int) -> void:
	cycle_t = 0.0

func on_drift(on: bool) -> void:
	drift_on = on
	drift_t = 0.0

func on_drift_interval(_i: int) -> void:
	drift_t = 0.0

func _manual_bed() -> void:
	# Touching a texture slider by hand hands control back to you.
	if drift_on:
		drift_on = false
		ui.drift_btn.set_pressed_no_signal(false)

func on_arc(i: int) -> void:
	arc_mode = i
	cycle_t = 0.0

func on_wscape(on: bool) -> void:
	wander_scape = on

func _pick_avoid(arr: Array, recent: Array) -> int:
	var c: Array = []
	for v in arr:
		if not recent.has(v):
			c.append(v)
	if c.is_empty():
		c = arr
	return int(c[randi() % c.size()])

func _mood_now() -> Dictionary:
	if arc_mode == 0:
		return {}
	if arc_mode == 2:
		return MOODS.night
	var h: int = int(Time.get_datetime_dict_from_system().hour)
	if h >= 5 and h < 10:
		return MOODS.morning
	if h >= 10 and h < 17:
		return MOODS.day
	if h >= 17 and h < 21:
		return MOODS.evening
	return MOODS.night

func _wander_next() -> void:
	var m: Dictionary = _mood_now()
	var st_pool: Array = fav_styles if not fav_styles.is_empty() else (m.styles if not m.is_empty() else [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
	var st: int = _pick_avoid(st_pool, [music.style] + wander_recent)   # always a different style from the one playing
	wander_recent.push_front(st)
	while wander_recent.size() > 3:
		wander_recent.pop_back()
	var steps = [1, 1, 2, -1, -2, 3]
	var ch: int = posmod(current_chakra_idx + int(steps[randi() % steps.size()]), 7)
	music.crossfade_to(func():
		if randf() < 0.55:
			var ins: int = _pick_avoid(m.insts if not m.is_empty() else [0, 1, 2, 3, 4, 5, 6, 7], [music.instrument])
			ui.pick(ui.inst_opt, ins)
			music.instrument = ins
		if randf() < 0.25:
			var sc: int = _pick_avoid([0, 1, 2, 3, 4, 5], [music.scale_idx])
			ui.mscale_opt.select(sc)
			music.scale_idx = sc
		if not m.is_empty():
			var b: float = roundf(randf_range(float(m.bpm[0]), float(m.bpm[1])))
			var d: float = randf_range(float(m.den[0]), float(m.den[1]))
			music.bpm = b
			music.density = d
			ui.set_slider_silent(ui.bpm_slider, b)
			ui.set_slider_silent(ui.dens_slider, d)
			music.softness = float(m.soft)
			ui.set_slider_silent(ui.soft_slider, float(m.soft))
		if wander_scape and not np_off.has("scape"):        # a soundscape switched off in Now Playing stays off
			var pool: Array = m.scapes if not m.is_empty() else [1, 2, 3, 6, 7, 8, 9]
			var sv: int = _pick_avoid(pool, [music.scape])
			music.scape = sv
			music._event_armed = false
			music._event_t = 0.0
			ui.pick(ui.scape_opt, sv)
		ui.pick(ui.style_opt, st)
		_apply_style_now(st, true)
		_music_to_chakra(ch, true, true), 3.0, 0.6, 3.5)
	ui.toast("%s  ·  %s" % [SCALES[current_scale_name][ch].name, music.STYLES[st]])

# Small changes between the big ones, so even a long stretch never sits still.
func _drift_nudge() -> void:
	var m: Dictionary = _mood_now()
	var d0: Array = m.den if not m.is_empty() else [0.15, 0.65]
	var b0: Array = m.bpm if not m.is_empty() else [34.0, 66.0]
	var d: float = clampf(music.density + randf_range(-0.05, 0.05), float(d0[0]), float(d0[1]))
	var b: float = roundf(clampf(music.bpm + randf_range(-1.5, 1.5), float(b0[0]), float(b0[1])))
	music.density = d
	music.bpm = b
	ui.set_slider_silent(ui.dens_slider, d)
	ui.set_slider_silent(ui.bpm_slider, b)

func _cycle_tick(delta: float) -> void:
	nudge_t += delta
	if nudge_t >= 20.0:
		nudge_t = 0.0
		_drift_nudge()
	cycle_t += delta
	if cycle_t < WANDER_SECS[ui.cycle_opt.selected]:
		return
	cycle_t = 0.0
	_wander_next()

func _drift_tick(delta: float) -> void:
	drift_t += delta
	if drift_t >= DRIFT_SECS[ui.drift_opt.selected]:
		drift_t = 0.0
		drift_i = (drift_i + 1) % 4          # rain, wind, quiet (the sand grain crackles, so drift never uses it), quiet
		if drift_i == 2:
			drift_i = 3
	for k in range(3):
		var target: float = DRIFT_PEAK[k] if drift_i == k else 0.0
		drift_lvl[k] = float(drift_lvl[k]) + (target - float(drift_lvl[k])) * minf(1.0, delta / 5.0)
	drift_push += delta
	if drift_push > 0.2:
		drift_push = 0.0
		music.rain_level = drift_lvl[0]
		music.wind_level = drift_lvl[1]
		music.sand_level = drift_lvl[2]
		ui.set_slider_silent(ui.rain_slider, drift_lvl[0])
		ui.set_slider_silent(ui.wind_slider, drift_lvl[1])
		ui.set_slider_silent(ui.sand_slider, drift_lvl[2])

func on_scale(idx: int) -> void:
	current_scale_name = SCALES.keys()[idx]
	ui.set_scale_items(SCALES[current_scale_name])
	_select_chakra(current_chakra_idx)

func on_freq(hz: float) -> void:
	_stop_journey()
	free_mode_active = true
	if not sweep_active:
		_stop_music()
	synth.set_frequency(hz)
	var mode: Vector2 = _free_mode(hz)
	engine.n_mode = mode.x
	engine.m_mode = mode.y
	ui.select_orb(-1)
	ui.set_readout(hz, "Free Sweep", "Continuous Acoustic Resonance")

func on_amp(v: float) -> void:
	synth.set_amplitude(v)

func on_strike() -> void:
	synth.trigger_strike()
	_shock(Vector2.ZERO)
	_loop_capture(music_hz if (music != null and music.style > 0) else synth.target_freq, Vector2.ZERO)

func on_scatter() -> void:
	engine.trigger_scatter()

var pour_kind: int = 1
var pour_seconds: float = 7.0

func on_pour_kind(i: int) -> void:
	pour_kind = i + 1

func on_pour_seconds(v: float) -> void:
	pour_seconds = v

# Empty the plate into a bag overhead, then pour every grain back with real ballistics
func on_pour_all() -> void:
	if not plate_on:
		set_plate_mode(plate_shown)
	if is_liquid_medium:
		_set_medium(false)
	pour_fx.set_grain_color(ATELIER_PRESETS[current_atelier_preset].sand)
	engine.start_pour(pour_kind, pour_seconds)
	ui.toast("Pouring %s  ·  %d s" % [["the stream", "a heap", "a shower"][pour_kind - 1], int(pour_seconds)])

func on_medium_idx(i: int) -> void:
	_set_medium(i == 1)

func on_material(idx: int) -> void:
	if is_liquid_medium:
		_apply_liquid_preset(idx)
	else:
		_apply_atelier_preset(idx)

# The cymatic plate is Off (0), Square (1) or Round (2). Round is the default.
func set_plate_mode(m: int) -> void:
	if m > 0 and (engine.plate_shape >= 0.5) != (m == 2):
		_set_plate(m == 2)
	if (m > 0) != plate_on:
		on_plate_vis(m > 0)
	ui.set_segment(ui.plate_mode_seg, m)
	ui.set_looks(ui.fig_opt.selected, plate_on)

func plate_mode() -> int:
	return plate_shown if plate_on else 0

# D and the rail chip: Round, Square, Off, Round...
func cycle_plate() -> void:
	var m: int = [2, 0, 1][plate_mode()]
	set_plate_mode(m)
	ui.toast(["Sacred figure view", "Square plate  ·  Chladni", "Round plate  ·  mandala"][m])

func on_tool(i: int) -> void:
	current_tool = i

func on_blueprint(on: bool) -> void:
	blueprint_on = on

func on_voice(i: int) -> void:
	synth.set_timbre(i)

func on_room(i: int) -> void:
	synth.set_room(i)

func on_room_kind(i: int) -> void:
	synth.set_room_kind(i)

func on_space(i: int) -> void:
	music.set_spatial(i == 1)

# Binaural beats (the beat setting, Focus and its Sleep goal) wait for the listener's agreement to a safety notice.
const SAFETY_FILE := "user://safety.cfg"
var _bin_agreed_session: bool = false
var _bin_dialog: ConfirmationDialog

func _binaural_ok() -> bool:
	if _bin_agreed_session:
		return true
	var cf := ConfigFile.new()
	return cf.load(SAFETY_FILE) == OK and cf.has_section_key("binaural", "agreed")

func _ask_binaural(then: Callable) -> void:
	if _bin_dialog == null:
		_bin_dialog = ConfirmationDialog.new()
		_bin_dialog.title = "Before you use binaural beats"
		_bin_dialog.ok_button_text = "I agree and understand"
		_bin_dialog.cancel_button_text = "Not now"
		_bin_dialog.dialog_autowrap = true
		_bin_dialog.min_size = Vector2i(560, 0)
		_bin_dialog.dialog_text = "DO NOT use the binaural beat, Focus or Sleep features while driving a car, riding, operating machinery or tools, or doing anything that needs your full attention.

Binaural beats and slow, steady sound heard on headphones can relax you deeply and may bring on a drowsy, trance-like or hypnotic state. Use them only where it is safe and fine to relax, and never in a place where drifting off or losing focus could put you or anyone else at risk.

Keep the volume low. Stop at once if you feel dizzy, unwell, anxious or uncomfortable. If you have epilepsy or a seizure disorder, a heart condition, a mental-health condition, or are pregnant, ask your doctor before using them. Svara is not a medical device and makes no medical claims.

By choosing \"I agree and understand\" you confirm that you have read and understood this notice, that you will use these features safely, and that you accept responsibility for how and where you use them."
		add_child(_bin_dialog)
	for c in _bin_dialog.confirmed.get_connections():
		_bin_dialog.confirmed.disconnect(c.callable)
	for c in _bin_dialog.canceled.get_connections():
		_bin_dialog.canceled.disconnect(c.callable)
	_bin_dialog.confirmed.connect(func():
		var cf := ConfigFile.new()
		cf.set_value("binaural", "agreed", Time.get_datetime_string_from_system(true))
		if cf.save(SAFETY_FILE) != OK:
			_bin_agreed_session = true
		synth.binaural_ok = true
		if then.is_valid():
			then.call())
	_bin_dialog.canceled.connect(func(): ui.toast("Binaural beats stay off"))
	_bin_dialog.popup_centered()

func on_binaural(i: int) -> void:
	if i != 0 and not _binaural_ok():
		ui.pick(ui.bin_opt, 0)
		synth.set_binaural_offset(0.0)
		_ask_binaural(func():
			ui.pick(ui.bin_opt, i)
			on_binaural(i))
		return
	synth.set_binaural_offset(BINAURAL_PRESETS[i].hz)

func on_mute(on: bool) -> void:
	synth.is_muted = on
	ui.mute_btn.text = "Audio Muted" if on else "Mute Audio"

func on_dual_interval(i: int) -> void:
	dual_idx = i

func on_dual_hz(v: float) -> void:
	dual_hz = v
	dual_idx = DUAL_CUSTOM
	ui.dual_opt.select(DUAL_CUSTOM)

func on_journey_toggle() -> void:
	if journey_active:
		_stop_journey()
	else:
		_start_journey()

func on_breath(idx: int) -> void:
	breath_mode = idx
	breath_t = 0.0
	breath_level = 0.0
	ui.set_breath("", 0.0, idx != 0)

func toggle_zen() -> void:
	is_zen_mode = not is_zen_mode
	ui.set_zen(is_zen_mode)

# ------------------------------------------------------------------ resonance
func _free_mode(hz: float) -> Vector2:
	var norm: float = clamp((hz - 200.0) / 1000.0, -0.1, 1.4)
	return Vector2(1.5 + norm * 6.5, 2.5 + sin(norm * PI * 3.0) * 2.5 + norm * 4.0)

func _select_chakra(idx: int) -> void:
	_stop_journey()
	if audio_in != null and audio_in.active:
		ui.audio_in_btn.button_pressed = false
	current_chakra_idx = idx
	var item = SCALES[current_scale_name][idx]
	engine.n_mode = item.n
	engine.m_mode = item.m
	synth.set_frequency(item.hz)
	synth.set_amplitude(ui.amp_slider.value)
	synth.trigger_strike()
	ui.set_slider_silent(ui.freq_slider, item.hz)
	ui.select_orb(idx)
	ui.set_readout(item.hz, item.name, item.theme)

func _backdrop_hue(_music_on: bool) -> float:
	# The backdrop wears the chosen jewel's colour, music or not; only a free tone or the mic follows its pitch
	var B = BackdropScript
	if audio_in != null and audio_in.active:
		return B.pitch_hue(audio_in.dominant_hz)
	if free_mode_active and not journey_active:
		return B.pitch_hue(synth.target_freq)
	if not journey_active:
		return B.chakra_hue(float(current_chakra_idx))
	# Journeys: place the sounding pitch between the seven jewels so journeys glide
	var items = SCALES[current_scale_name]
	var f: float = synth.target_freq
	var pos: float = float(current_chakra_idx)
	if f <= items[0].hz:
		pos = 0.0
	elif f >= items[6].hz:
		pos = 6.0
	else:
		for i in range(6):
			if f <= items[i + 1].hz:
				pos = float(i) + (f - items[i].hz) / (items[i + 1].hz - items[i].hz)
				break
	return B.chakra_hue(pos)

func _shock(pos: Vector2) -> void:
	engine.trigger_shockwave(pos)
	if is_liquid_medium:
		liquid.splash(pos, 12, 1.0)

# ------------------------------------------------------------------ journey
func _start_journey() -> void:
	if music != null and music.style != 0 and not kiosk_on:
		_stop_music()
	if audio_in != null and audio_in.active:
		ui.audio_in_btn.button_pressed = false
	journey_dur = JOURNEY_DURATIONS[ui.journey_opt.selected].sec
	journey_elapsed = 0.0
	journey_last_idx = -1
	journey_active = true
	ui.set_journey(true, "", 0.0)

func _stop_journey() -> void:
	if not journey_active:
		return
	journey_active = false
	ui.set_journey(false, "", 0.0)

func _journey_tick(delta: float) -> void:
	journey_elapsed += delta
	var items = SCALES[current_scale_name]
	var total: float = journey_dur * 7.0
	if journey_elapsed >= total:
		_stop_journey()
		ui.toast("Journey complete  ·  rest in the stillness")
		ui.set_journey(false, "Journey complete", 0.0)
		return
	var idx: int = int(journey_elapsed / journey_dur)
	var local: float = journey_elapsed - float(idx) * journey_dur
	var glide: float = clamp(journey_dur * 0.2, 3.0, 10.0)
	var a = items[idx]
	var hz: float = a.hz
	var n: float = a.n
	var m: float = a.m
	var s: float = 0.0
	if idx < 6 and local > journey_dur - glide:
		var b = items[idx + 1]
		s = smoothstep(0.0, 1.0, (local - (journey_dur - glide)) / glide)
		hz = lerp(float(a.hz), float(b.hz), s)
		n = lerp(float(a.n), float(b.n), s)
		m = lerp(float(a.m), float(b.m), s)
	engine.n_mode = n
	engine.m_mode = m
	synth.set_frequency(hz)
	synth.set_amplitude(ui.amp_slider.value)
	ui.set_slider_silent(ui.freq_slider, hz)
	var shown: int = idx + (1 if s > 0.5 else 0)
	ui.set_readout(hz, items[shown].name, items[shown].theme)
	ui.select_orb(shown)
	if idx != journey_last_idx:
		journey_last_idx = idx
		current_chakra_idx = idx
		synth.trigger_strike()
		_shock(Vector2.ZERO)
	var remain: int = int(ceil(total - journey_elapsed))
	ui.set_journey(true, "Ascending  %d / 7   ·   %d:%02d remaining" % [shown + 1, remain / 60, remain % 60], journey_elapsed / total)

# ------------------------------------------------------------------ breath
func _breath_tick(delta: float) -> void:
	var steps = BREATH_PATTERNS[breath_mode].steps
	var cycle: float = 0.0
	for st in steps:
		cycle += st[1]
	breath_t = fmod(breath_t + delta, cycle)
	var t: float = breath_t
	var text: String = ""
	for st in steps:
		if t < st[1]:
			var u: float = t / st[1]
			var sm: float = u * u * (3.0 - 2.0 * u)
			match int(st[2]):
				0: breath_level = sm
				1: breath_level = 1.0
				2: breath_level = 1.0 - sm
				3: breath_level = 0.0
			text = "%s   %d" % [st[0], int(ceil(st[1] - t))]
			break
		t -= st[1]
	ui.set_breath(text, breath_level, true)

# ------------------------------------------------------------------ dual tone
func _update_dual() -> void:
	if dual_idx == 0:
		engine.dual_mix = 0.0
		synth.set_second_tone(synth.target_freq, 0.0)
		return
	var f1: float = synth.target_freq
	var hz2: float = dual_hz
	if dual_idx != DUAL_CUSTOM:
		var iv = DUAL_INTERVALS[dual_idx]
		hz2 = f1 * float(iv.ratio) + float(iv.add)
		ui.set_slider_silent(ui.dual_slider, hz2)
	var mode2: Vector2 = _free_mode(hz2)
	var mix: float = ui.dual_mix_slider.value
	engine.n2_mode = mode2.x
	engine.m2_mode = mode2.y
	engine.dual_mix = mix
	engine.dual_beat_hz = 0.12 + 0.5 * clamp(abs(hz2 - f1) / 600.0, 0.0, 1.0)
	synth.set_second_tone(hz2, mix)

# ------------------------------------------------------------------ blueprint
func _push_blueprint() -> void:
	for mat in [plate_mat, liquid.mat]:
		mat.set_shader_parameter("bp_amt", blueprint_fade * 0.9)
		mat.set_shader_parameter("bp_n", engine.n_mode)
		mat.set_shader_parameter("bp_m", engine.m_mode)
		mat.set_shader_parameter("bp_n2", engine.n2_mode)
		mat.set_shader_parameter("bp_m2", engine.m2_mode)
		mat.set_shader_parameter("bp_mix", engine.dual_mix)
		mat.set_shader_parameter("bp_shape", engine.plate_shape)

# ------------------------------------------------------------------ capture / record
func captures_dir() -> String:
	var base: String = ProjectSettings.globalize_path("res://") if OS.has_feature("editor") else OS.get_executable_path().get_base_dir()
	var dir: String = base.path_join("captures")
	DirAccess.make_dir_recursive_absolute(dir)
	return dir

func _stamp() -> String:
	var d: Dictionary = Time.get_datetime_dict_from_system()
	return "%04d%02d%02d_%02d%02d%02d" % [d.year, d.month, d.day, d.hour, d.minute, d.second]

func capture_still() -> void:
	if capturing:
		return
	capturing = true
	# Render the shared world into an off-screen 4K viewport: the HUD lives on a
	# separate CanvasLayer, so it is never part of the capture.
	var vp = SubViewport.new()
	vp.size = Vector2i(3840, 2160)
	vp.world_3d = get_world_3d()
	vp.msaa_3d = Viewport.MSAA_4X
	vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	var cam = Camera3D.new()
	vp.add_child(cam)
	backdrop.clone_for(vp)
	add_child(vp)
	cam.global_transform = camera.global_transform
	# Centre the plate as in Zen framing
	cam.global_position += cam_pivot.global_transform.basis.x * (-cam_pivot.position.x)
	cam.fov = camera.fov
	cam.current = true
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img: Image = vp.get_texture().get_image()
	vp.queue_free()
	var path: String = captures_dir().path_join("atelier_%s_%dHz.png" % [_stamp(), int(round(synth.target_freq))])
	var err: int = img.save_png(path)
	capturing = false
	if err == OK:
		ui.toast("Saved 4K still  ·  captures/%s" % path.get_file())
	else:
		ui.toast("Could not save capture (error %d)" % err)

func toggle_record() -> void:
	if synth.is_recording():
		var path: String = captures_dir().path_join("atelier_%s_%dHz.wav" % [_stamp(), int(round(synth.target_freq))])
		var ok: bool = synth.stop_recording(path)
		ui.set_record_state(false, 0.0)
		ui.toast(("Saved recording  ·  captures/%s" % path.get_file()) if ok else "Recording failed")
	else:
		synth.start_recording()
		record_started_ms = Time.get_ticks_msec()
		ui.toast("Recording the live synthesizer…")

func open_captures() -> void:
	OS.shell_open(captures_dir())

# ------------------------------------------------------------------ audio-in
func on_audio_in(on: bool) -> void:
	if on:
		_stop_journey()
		if not audio_in.start():
			ui.audio_in_btn.set_pressed_no_signal(false)
			ui.toast("Audio input is disabled in the project settings")
			return
		synth.silenced = true
		ui.select_orb(-1)
		ui.toast("Sing, hum or play  ·  the sand follows your note")
	else:
		audio_in.stop()
		synth.silenced = false
		ui.set_audio_in(0.0, 0.0, false)

func on_audio_in_device(i: int) -> void:
	audio_in.set_device(ui.audio_in_dev.get_item_text(i))

func on_audio_in_sens(v: float) -> void:
	audio_in.sensitivity = v

func _audio_in_tick(delta: float) -> void:
	var f: float = clamp(audio_in.dominant_hz, 100.0, 1600.0)
	var hz_eff: float = 200.0 + 1000.0 * clamp(log(f / 100.0) / log(16.0), 0.0, 1.0)
	var target: Vector2 = _free_mode(hz_eff)
	audio_in_smooth_modes = audio_in_smooth_modes.lerp(target, clamp(delta * 3.0, 0.0, 1.0))
	engine.n_mode = audio_in_smooth_modes.x
	engine.m_mode = audio_in_smooth_modes.y
	synth.set_frequency(hz_eff)
	if audio_in.level > 0.08:
		var nc: Vector2 = _nearest_chakra(audio_in.dominant_hz)
		var cname: String = str(SCALES[current_scale_name][int(nc.x)].name)
		var tuned: bool = nc.y < 60.0
		ui.set_readout(audio_in.dominant_hz, "Your Voice", "%s  ·  %s %s" % [_note_name(audio_in.dominant_hz), "you are singing" if tuned else "nearest", cname])
		ui.select_orb(int(nc.x) if tuned else -1)
	else:
		ui.set_readout(audio_in.dominant_hz, "Listening", "Sing, hum or play")
	ui.set_audio_in(clamp(audio_in.level, 0.0, 1.0), audio_in.dominant_hz, true)
	if audio_in.onset:
		_shock(Vector2.ZERO)

# ------------------------------------------------------------------ music & ASMR
# Retired sounds keep their numbers, so old share codes and saved scenes still read, but they are never offered or played:
# the fireplace soundscape crackled, and the Tanpura Drone style and the tanpura voice were not loved. Scenes use "off".
const GONE_STYLES = [8]
const GONE_INSTS = [9]
const GONE_SCAPES = [4, 5]
const SCAPE_NAMES = ["Off", "Rain and thunderstorm", "Ocean waves", "Quiet forest", "Summer night crickets", "Warm fireplace", "Gentle stream", "Deep night hum",
	"Rainstick, slowly turning", "Soft rain", "Brown noise"]
const SCENES = [
	{"name": "Sand & Rain", "style": 2, "inst": 2, "mscale": 0, "key": 0, "bpm": 46, "dens": 0.22, "swing": 0.0,
		"sand": 0.30, "rain": 0.55, "wind": 0.10, "soft": 0.65, "drone": 0.12, "mvol": 0.60, "room": 1, "medium": 0, "pour": 1},
	{"name": "Midnight Chimes", "style": 2, "inst": 3, "mscale": 2, "key": 9, "bpm": 40, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.38, "soft": 0.55, "drone": 0.18, "mvol": 0.70, "room": 2, "orbit": true},
	{"name": "Crystal Lull", "style": 3, "inst": 0, "mscale": 3, "key": 2, "bpm": 44, "dens": 0.35, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.22, "soft": 0.45, "drone": 0.35, "mvol": 0.75, "room": 2, "bin": 3},
	{"name": "Water Garden", "style": 4, "inst": 1, "mscale": 1, "key": 4, "bpm": 54, "dens": 0.38, "swing": 0.1,
		"sand": 0.0, "rain": 0.30, "wind": 0.0, "soft": 0.50, "drone": 0.15, "mvol": 0.70, "room": 1, "medium": 1, "drops": 0.5},
	{"name": "Temple Dawn", "style": 1, "inst": 0, "mscale": 7, "key": 0, "bpm": 50, "dens": 0.45, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.28, "soft": 0.35, "drone": 0.25, "mvol": 0.70, "room": 1, "orbit": true},
	{"name": "Handpan Fireside", "off": true, "style": 5, "inst": 1, "mscale": 4, "key": 7, "bpm": 72, "dens": 0.50, "swing": 0.12,
		"sand": 0.0, "rain": 0.0, "wind": 0.10, "soft": 0.30, "drone": 0.10, "mvol": 0.75, "room": 0},
	# Night & Nature pack: a composed mood paired with one of the soundscapes
	{"name": "Moonlit Garden", "off": true, "pack": true, "style": 2, "inst": 0, "mscale": 3, "key": 2, "bpm": 40, "dens": 0.25, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.12, "soft": 0.50, "drone": 0.20, "mvol": 0.60, "room": 2, "scape": 8, "scapevol": 0.5},
	{"name": "Rain on Glass", "pack": true, "style": 3, "inst": 0, "mscale": 0, "key": 9, "bpm": 40, "dens": 0.25, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.0, "soft": 0.50, "drone": 0.25, "mvol": 0.55, "room": 2, "scape": 1, "scapevol": 0.55},
	{"name": "Ocean Lullaby", "pack": true, "style": 3, "inst": 0, "mscale": 4, "key": 0, "bpm": 38, "dens": 0.25, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.15, "soft": 0.45, "drone": 0.30, "mvol": 0.55, "room": 2, "scape": 2, "scapevol": 0.65},
	{"name": "Forest Morning", "pack": true, "style": 4, "inst": 2, "mscale": 3, "key": 7, "bpm": 50, "dens": 0.35, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.15, "soft": 0.40, "drone": 0.15, "mvol": 0.65, "room": 1, "scape": 3, "scapevol": 0.60},
	{"name": "Winter Hearth", "off": true, "pack": true, "style": 5, "inst": 1, "mscale": 4, "key": 9, "bpm": 54, "dens": 0.40, "swing": 0.08,
		"sand": 0.0, "rain": 0.0, "wind": 0.0, "soft": 0.35, "drone": 0.15, "mvol": 0.65, "room": 0, "scape": 5, "scapevol": 0.55},
	{"name": "Thunder Lullaby", "pack": true, "style": 3, "inst": 0, "mscale": 2, "key": 2, "bpm": 38, "dens": 0.20, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.0, "soft": 0.50, "drone": 0.30, "mvol": 0.50, "room": 2, "scape": 1, "scapevol": 0.80},
	# v3.7: six more soundscapes, all slow and soft, each a composed mood over one ambience
	{"name": "Mountain Stream", "style": 4, "inst": 6, "mscale": 0, "key": 7, "bpm": 46, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.10, "soft": 0.35, "drone": 0.15, "mvol": 0.65, "room": 1, "scape": 6, "scapevol": 0.60},
	{"name": "Rainy Night Piano", "style": 15, "inst": 7, "mscale": 3, "key": 5, "bpm": 40, "dens": 0.25, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.0, "soft": 0.50, "drone": 0.20, "mvol": 0.60, "room": 2, "scape": 9, "scapevol": 0.55},
	{"name": "Starlit Bowls", "style": 7, "inst": 0, "mscale": 7, "key": 0, "bpm": 36, "dens": 0.20, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.0, "soft": 0.50, "drone": 0.30, "mvol": 0.60, "room": 2, "scape": 7, "scapevol": 0.45},
	{"name": "Desert Dusk", "style": 13, "inst": 6, "mscale": 2, "key": 2, "bpm": 44, "dens": 0.30, "swing": 0.0,
		"sand": 0.15, "rain": 0.0, "wind": 0.15, "soft": 0.45, "drone": 0.20, "mvol": 0.60, "room": 2, "scape": 8, "scapevol": 0.45},
	{"name": "Quiet Cloister", "style": 11, "inst": 8, "mscale": 4, "key": 2, "bpm": 40, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.10, "soft": 0.50, "drone": 0.25, "mvol": 0.60, "room": 2, "scape": 10, "scapevol": 0.30},
	{"name": "Morning Tide", "style": 12, "inst": 4, "mscale": 0, "key": 0, "bpm": 44, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.10, "soft": 0.35, "drone": 0.20, "mvol": 0.60, "room": 1, "scape": 2, "scapevol": 0.55},
	{"name": "Airports Lounge", "style": 16, "inst": 7, "mscale": 3, "key": 5, "bpm": 56, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.06, "soft": 0.55, "drone": 0.16, "mvol": 0.65, "room": 2, "scape": 9, "scapevol": 0.28},
	{"name": "Midnight Harbour", "style": 17, "inst": 7, "mscale": 3, "key": 2, "bpm": 46, "dens": 0.32, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.08, "soft": 0.50, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 2, "scapevol": 0.32},
	{"name": "Tears in Rain", "style": 18, "inst": 4, "mscale": 4, "key": 0, "bpm": 40, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.22, "wind": 0.10, "soft": 0.50, "drone": 0.20, "mvol": 0.65, "room": 2, "scape": 9, "scapevol": 0.52},
	{"name": "Midnight Lighthouse", "style": 7, "inst": 0, "mscale": 3, "key": 7, "bpm": 38, "dens": 0.24, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.14, "soft": 0.50, "drone": 0.22, "mvol": 0.65, "room": 2, "scape": 2, "scapevol": 0.58},
	{"name": "Alpine Cabin", "style": 19, "inst": 7, "mscale": 0, "key": 2, "bpm": 44, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.12, "soft": 0.50, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 9, "scapevol": 0.22},
	{"name": "Penthouse Rain", "style": 16, "inst": 7, "mscale": 3, "key": 5, "bpm": 50, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.16, "wind": 0.04, "soft": 0.55, "drone": 0.16, "mvol": 0.65, "room": 2, "drops": 0.18, "scape": 9, "scapevol": 0.62},
	{"name": "Night Train", "style": 20, "inst": 1, "mscale": 4, "key": 9, "bpm": 54, "dens": 0.36, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.08, "soft": 0.55, "drone": 0.15, "mvol": 0.65, "room": 2, "scape": 10, "scapevol": 0.26},
	{"name": "Cloud Sea 35,000 ft", "style": 16, "inst": 4, "mscale": 3, "key": 0, "bpm": 46, "dens": 0.26, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.05, "soft": 0.55, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 7, "scapevol": 0.38},
	{"name": "Kyoto Rain", "style": 21, "inst": 7, "mscale": 2, "key": 2, "bpm": 42, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.14, "wind": 0.05, "soft": 0.55, "drone": 0.16, "mvol": 0.65, "room": 2, "drops": 0.24, "scape": 9, "scapevol": 0.56},
	{"name": "Orbital Cupola", "style": 22, "inst": 4, "mscale": 3, "key": 0, "bpm": 38, "dens": 0.24, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.0, "soft": 0.55, "drone": 0.20, "mvol": 0.65, "room": 2, "scape": 7, "scapevol": 0.44},
	{"name": "Lucid Stillness", "style": 25, "inst": 4, "mscale": 4, "key": 2, "bpm": 36, "dens": 0.22, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.06, "soft": 0.58, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 7, "scapevol": 0.36},
	{"name": "Chamber of Dusk", "style": 26, "inst": 4, "mscale": 3, "key": 5, "bpm": 36, "dens": 0.24, "swing": 0.0,
		"sand": 0.0, "rain": 0.12, "wind": 0.0, "soft": 0.58, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 9, "scapevol": 0.34},
	{"name": "Nine Quiet Rooms", "style": 27, "inst": 2, "mscale": 0, "key": 0, "bpm": 44, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.10, "wind": 0.0, "soft": 0.55, "drone": 0.16, "mvol": 0.65, "room": 2, "drops": 0.22, "scape": 9, "scapevol": 0.40},
	{"name": "Black Forest Mist", "style": 28, "inst": 4, "mscale": 1, "key": 9, "bpm": 58, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.14, "soft": 0.60, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 3, "scapevol": 0.52},
	{"name": "Midnight Highway", "style": 29, "inst": 4, "mscale": 0, "key": 7, "bpm": 46, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.16, "soft": 0.55, "drone": 0.18, "mvol": 0.65, "room": 2, "scape": 10, "scapevol": 0.30},
	{"name": "Danny Boy · Emerald Glen", "style": 30, "inst": 7, "mscale": 0, "key": 5, "bpm": 52, "dens": 0.30, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.10, "soft": 0.55, "drone": 0.16, "mvol": 0.68, "room": 2, "scape": 6, "scapevol": 0.38},
	{"name": "Winter Carillon · Silent Night", "style": 31, "inst": 5, "mscale": 0, "key": 0, "bpm": 42, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.12, "soft": 0.55, "drone": 0.16, "mvol": 0.65, "room": 2, "scape": 9, "scapevol": 0.24},
	{"name": "Gymnopédie · Soft Rain", "style": 32, "inst": 7, "mscale": 0, "key": 2, "bpm": 46, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.18, "wind": 0.04, "soft": 0.58, "drone": 0.15, "mvol": 0.68, "room": 2, "drops": 0.12, "scape": 9, "scapevol": 0.48},
	{"name": "Clair de Lune · Moonlight", "style": 33, "inst": 6, "mscale": 0, "key": 1, "bpm": 44, "dens": 0.26, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.08, "soft": 0.58, "drone": 0.15, "mvol": 0.68, "room": 2, "scape": 2, "scapevol": 0.36},
	{"name": "Shenandoah · Open Sky", "style": 34, "inst": 8, "mscale": 0, "key": 7, "bpm": 48, "dens": 0.28, "swing": 0.0,
		"sand": 0.0, "rain": 0.0, "wind": 0.14, "soft": 0.55, "drone": 0.16, "mvol": 0.68, "room": 2, "scape": 6, "scapevol": 0.34},
	{"name": "Sakura · Kyoto Courtyard", "style": 35, "inst": 6, "mscale": 2, "key": 4, "bpm": 46, "dens": 0.26, "swing": 0.0,
		"sand": 0.0, "rain": 0.10, "wind": 0.04, "soft": 0.55, "drone": 0.15, "mvol": 0.66, "room": 2, "drops": 0.16, "scape": 9, "scapevol": 0.36},
]

var music: Node
var music_status_set: bool = false
var play_plate: bool = true
var drone_bed: float = 0.30
var music_hz: float = 528.0
var music_modes: Vector2 = Vector2(3.0, 5.0)
var free_mode_active: bool = false
var midi_on: bool = false
var orbit_on: bool = false
var orbit_speed: float = 0.10
var kiosk_on: bool = false
var projector_on: bool = false
var reduce_motion: bool = false
var flow_s: float = 0.0
var brush_s: float = 0.0
var idle_ms: int = 0
var last_drop_ms: int = 0
var film: Node
var sweep_active: bool = false
var sweep_t: float = 0.0
var sweep_wav_path: String = ""
var presets: Dictionary = {}

# Plates resonate where f ~ n^2 + m^2, so pitch maps onto the ladder of integer mode pairs:
# neighbouring notes give neighbouring figures and the sand always has crisp nodal lines.
var _mode_ladder: Array = []

func _mode_for_hz(hz: float) -> Vector2:
	if _mode_ladder.is_empty():
		for n in range(1, 8):
			for m in range(n + 1, 11):
				_mode_ladder.append(Vector3(n, m, n * n + m * m))
		_mode_ladder.sort_custom(func(a, b): return a.z < b.z)
	var u: float = clampf(log(maxf(hz, 20.0) / 220.0) / log(1200.0 / 220.0), 0.0, 1.0)
	var v: Vector3 = _mode_ladder[int(round(u * float(_mode_ladder.size() - 1)))]
	return Vector2(v.x, v.y)

func _fold_hz(f: float, lo: float = 220.0, hi: float = 1200.0) -> float:
	var x: float = maxf(f, 20.0)
	while x < lo:
		x *= 2.0
	while x > hi:
		x *= 0.5
	return x

func _stop_music() -> void:
	if music != null and music.style != 0:
		ui.pick(ui.style_opt, 0)
		on_style(0)

func _refresh_drone() -> void:
	synth.drone_mix = drone_bed if music.style > 0 else 1.0

func _apply_style_now(i: int, slow_glide: bool = false) -> void:
	music.bump_generation()
	music.style = i
	music._accum = 0.0
	music._step = 0
	music._bar = 0
	music._gust_cool = 0
	music._swell_cool = 0
	music._lull_a = []
	music._air = []
	music._harb = {}
	music._tears = {}
	music._wint = {}
	music._trn = {}
	_refresh_drone()
	if i > 0:
		_stop_journey()
		free_mode_active = false
		cycle_t = 0.0
		ui.select_orb(current_chakra_idx)
		_refresh_music_readout(music_hz)
		synth.set_frequency(_fold_hz(music.scale_hz(0, -1), 100.0, 260.0), slow_glide)
	else:
		_refresh_drone()
		if free_mode_active:
			on_freq(ui.freq_slider.value)
		else:
			var item = SCALES[current_scale_name][current_chakra_idx]
			engine.n_mode = item.n
			engine.m_mode = item.m
			synth.set_frequency(item.hz, slow_glide)
			ui.select_orb(current_chakra_idx)
			ui.set_readout(item.hz, item.name, item.theme)

func on_style(i: int, immediate: bool = false) -> void:
	if immediate or not music.ready_flag or paused:
		_apply_style_now(i, false)
	else:
		music.crossfade_to(func(): _apply_style_now(i, true), 1.5, 0.35, 1.5)

func _music_title() -> String:
	return "%s  %s" % [music.KEY_NAMES[music.key_idx], music.SCALE_DEFS[music.scale_idx].name]

func _preview_note() -> void:
	music.play_note(music.scale_hz(0, 0), 0.6)

func on_instrument(i: int) -> void:
	music.instrument = i
	_preview_note()

func on_music_scale(i: int) -> void:
	music.scale_idx = i
	_preview_note()
	if music.style > 0:
		_refresh_music_readout(music_hz)

func on_music_key(i: int) -> void:
	music.key_idx = i
	_preview_note()
	if music.style > 0:
		_refresh_music_readout(music_hz)

func on_music_ref(i: int) -> void:
	music.ref_a = [440.0, 432.0, 444.0][i]
	_preview_note()

func on_tuning(i: int) -> void:
	music.intonation = clampi(i, 0, 2)
	music.just_tuning = (i > 0)
	_preview_note()

func on_bpm(v: float) -> void:
	music.bpm = v

func on_density(v: float) -> void:
	music.density = v

func on_swing(v: float) -> void:
	music.swing = v

func on_music_vol(v: float) -> void:
	music.volume = v

func on_drone_bed(v: float) -> void:
	drone_bed = v
	_refresh_drone()

func on_soft(v: float) -> void:
	music.softness = v

func on_wander(on: bool) -> void:
	music.wander = on

func on_play_plate(on: bool) -> void:
	play_plate = on

func on_sand_bed(v: float) -> void:
	_manual_bed()
	music.sand_level = v

func on_rain_bed(v: float) -> void:
	_manual_bed()
	music.rain_level = v

func on_wind_bed(v: float) -> void:
	_manual_bed()
	music.wind_level = v

# Each sounding note reshapes the plate: the pitch is folded into the visible range
# and eased into a standing-wave mode, so the music is literally drawn in the sand.
func _on_note(freq: float, vel: float) -> void:
	music_hz = _fold_hz(freq)
	if vel > 0.42 or music.style == 3:
		music_modes = _mode_for_hz(music_hz)
	if music.style > 0:
		_refresh_music_readout(freq)
	var pos := Vector2(randf_range(-0.7, 0.7), randf_range(-0.7, 0.7))
	if is_liquid_medium:
		liquid.add_ripple(pos, 0.35 + vel * 0.5)
		if vel > 0.6 and not reduce_motion:
			liquid.splash(pos, 3, 0.5)
	elif vel > 0.5 and not engine.is_pouring():
		engine.trigger_shockwave(pos)

func on_liquid_drop(size: float) -> void:
	var now: int = Time.get_ticks_msec()
	if now - last_drop_ms > 90:
		last_drop_ms = now
		music.play_drop(size)

func on_music_chip(i: int) -> void:
	ui.pick(ui.style_opt, i)
	on_style(i)

func on_scene_drift(on: bool) -> void:
	scene_drift = on
	scene_drift_t = 0.0
	if on:
		_scene_drift_next()
	ui.toast("Drift on: the soundscape will keep changing" if on else "Drift off: the soundscape stays as it is")

func _part_now() -> int:
	if arc_mode == 2:
		return 3
	if arc_mode == 0:
		return -1
	var h: int = int(Time.get_datetime_dict_from_system().hour)
	if h >= 5 and h < 10:
		return 0
	if h >= 10 and h < 17:
		return 1
	if h >= 17 and h < 21:
		return 2
	return 3

func _scene_drift_next() -> void:
	var pool: Array = []
	for k in range(SCENES.size()):
		if k != scene_now and not bool(SCENES[k].get("off", false)) and (not bool(SCENES[k].get("pack", false)) or Features.can("packs")):
			pool.append(k)
	if pool.is_empty():
		return
	var fav: Array = pool.filter(func(k): return fav_scenes.has(k))            # favourites win
	if not fav.is_empty():
		pool = fav
	var part: int = _part_now()
	if part >= 0:                                                                # then the time of day
		var fit: Array = pool.filter(func(k): return (SCENE_PART[k] as Array).has(part))
		if not fit.is_empty():
			pool = fit
	_crossfade_scene(int(pool[randi() % pool.size()]))

func _crossfade_scene(i: int) -> void:           # automatic drift: velvet 3.0 s fade-out, 0.6 s breath, 3.5 s fade-in
	ui.pick(ui.scene_opt, i)
	on_scene(true, 3.0, 0.6, 3.5)

func _load_favs() -> void:
	_favs_loaded = true
	var cf = ConfigFile.new()
	if cf.load("user://favs.cfg") == OK:
		fav_scenes = (cf.get_value("favs", "scenes", []) as Array).filter(func(k): return int(k) < SCENES.size() and not bool(SCENES[int(k)].get("off", false)))
		fav_styles = (cf.get_value("favs", "styles", []) as Array).filter(func(k): return not GONE_STYLES.has(int(k)))
	ui.scene_rail.set_favs(fav_scenes)
	ui.music_rail.set_favs(fav_styles)

func _save_favs() -> void:
	var cf = ConfigFile.new()
	cf.set_value("favs", "scenes", fav_scenes)
	cf.set_value("favs", "styles", fav_styles)
	cf.save("user://favs.cfg")
	ui.scene_rail.set_favs(fav_scenes)
	ui.music_rail.set_favs(fav_styles)

func on_scene_fav(i: int) -> void:
	var added: bool = not fav_scenes.has(i)
	if added:
		fav_scenes.append(i)
	else:
		fav_scenes.erase(i)
	_save_favs()
	ui.toast(("%s is now a Drift favourite  ★" if added else "%s removed from your Drift favourites") % SCENES[i].name)

func on_style_fav(i: int) -> void:
	if i == 0:
		ui.toast("Choose a style to favourite")
		return
	var added: bool = not fav_styles.has(i)
	if added:
		fav_styles.append(i)
	else:
		fav_styles.erase(i)
	_save_favs()
	ui.toast(("%s is now a Drift favourite  ★" if added else "%s removed from your Drift favourites") % music.STYLES[i])

func on_scenefig(on: bool) -> void:
	scene_fig_on = on

func _show_now_playing() -> void:
	if music.style < 1:
		return
	var parts: Array = [String(music.STYLES[music.style])]
	if scene_now >= 0 and scene_style == music.style:
		parts.append(String(SCENES[scene_now].name))
	parts.append(String(SCALES[current_scale_name][current_chakra_idx].name))
	ui.show_now("  ·  ".join(parts))

func _hour_key() -> String:
	var d: Dictionary = Time.get_datetime_dict_from_system()
	return "%d-%d-%d-%d" % [d.year, d.month, d.day, d.hour]

func _bell_build() -> void:
	bell_bytes = ZenBell.build()

func _bell_start() -> void:
	_bell_started = true
	_bell_key = _hour_key()                 # starting mid-hour never rings
	var cf = ConfigFile.new()
	if cf.load("user://bell.cfg") == OK:
		bell_on = bool(cf.get_value("bell", "on", true))
		bell_from = int(cf.get_value("bell", "from", 8))
		bell_to = int(cf.get_value("bell", "to", 22))
		bell_vol = float(cf.get_value("bell", "vol", 0.8))
		bell_aff = bool(cf.get_value("bell", "aff", true))
		ui.bell_btn.set_pressed_no_signal(bell_on)
		ui.bell_from_opt.select(bell_from)
		ui.bell_to_opt.select(bell_to)
		ui.set_slider_silent(ui.bell_vol_slider, bell_vol)
		ui.bell_aff_btn.set_pressed_no_signal(bell_aff)
	var f = FileAccess.open("res://data/affirmations.json", FileAccess.READ)
	if f != null:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary and d.has("affirmations"):
			affirmations = d.affirmations
	if affirmations.is_empty():
		affirmations = ["I am exactly where I need to be.", "Peace begins with this breath.", "I am kind to myself today."]
	bell_player = AudioStreamPlayer.new()
	add_child(bell_player)
	bell_thread = Thread.new()
	bell_thread.start(_bell_build)

func _bell_save() -> void:
	var cf = ConfigFile.new()
	cf.set_value("bell", "on", bell_on)
	cf.set_value("bell", "from", bell_from)
	cf.set_value("bell", "to", bell_to)
	cf.set_value("bell", "vol", bell_vol)
	cf.set_value("bell", "aff", bell_aff)
	cf.save("user://bell.cfg")

func on_bell_toggle(on: bool) -> void:
	bell_on = on
	_bell_save()

func on_bell_hours(_i: int) -> void:
	bell_from = ui.bell_from_opt.selected
	bell_to = ui.bell_to_opt.selected
	_bell_save()

func on_bell_vol(v: float) -> void:
	bell_vol = v
	_bell_save()

func on_bell_aff(on: bool) -> void:
	bell_aff = on
	_bell_save()

func on_bell_test() -> void:
	_ring_bell(true)

func _bell_in_range(h: int) -> bool:
	return (h >= bell_from and h <= bell_to) if bell_from <= bell_to else (h >= bell_from or h <= bell_to)

func _ring_bell(with_aff: bool) -> void:
	if bell_stream == null:
		ui.toast("The bell is still being made, one moment")
		return
	bell_player.stream = bell_stream
	bell_player.volume_db = linear_to_db(clampf(bell_vol, 0.05, 1.0))
	bell_player.play()
	if with_aff and bell_aff:
		var t: String = String(affirmations[_pick_avoid(range(affirmations.size()), _aff_seen)])
		_aff_seen.push_front(affirmations.find(t))
		while _aff_seen.size() > 15:
			_aff_seen.pop_back()
		var h: int = int(Time.get_datetime_dict_from_system().hour)
		ui.show_affirmation("%d %s" % [h % 12 if h % 12 != 0 else 12, "AM" if h < 12 else "PM"], t)
		quote_aff_until = Time.get_ticks_msec() / 1000.0 + 16.5     # no quote on top of it; a fresh line returns after

func _bell_tick(delta: float) -> void:
	if ui == null or music == null:
		return
	if not _bell_started:
		_bell_start()
		return
	if bell_thread != null and not bell_thread.is_alive():
		bell_thread.wait_to_finish()
		bell_thread = null
		bell_stream = AudioStreamWAV.new()
		bell_stream.format = AudioStreamWAV.FORMAT_16_BITS
		bell_stream.mix_rate = ZenBell.RATE
		bell_stream.stereo = false
		bell_stream.data = bell_bytes
		if bell_test:
			_ring_bell(true)
	_bell_acc += delta
	if _bell_acc < 2.0:
		return
	_bell_acc = 0.0
	var k: String = _hour_key()
	if k == _bell_key:
		return
	_bell_key = k
	var d: Dictionary = Time.get_datetime_dict_from_system()
	if int(d.minute) > 10 or not bell_on or not _bell_in_range(int(d.hour)):
		return
	if sit_active or sleep_active:
		return
	_ring_bell(true)

func _rail_tick() -> void:
	if ui == null or music == null or ui.music_rail == null:
		return
	if not _favs_loaded:
		_load_favs()
	var cur_st: int = ui.style_opt.get_selected_id() if ui.style_opt != null and ui.style_opt.selected >= 0 else music.style
	var nk: String = "%d|%d" % [cur_st, scene_now]
	if _np_key != "" and nk != _np_key:
		_show_now_playing()
	_np_key = nk
	var k: String = "%d|%s|%d|%s" % [cur_st, str(cycle_on), scene_now, str(scene_drift)]
	if k == _rail_key:
		return
	_rail_key = k
	ui.music_rail.sync(cur_st)
	ui.music_rail.set_drift(cycle_on)
	ui.scene_rail.sync(scene_now)
	ui.scene_rail.set_drift(scene_drift)

func on_scene_chip(i: int) -> void:
	ui.pick(ui.scene_opt, i)
	on_scene()

func on_scene(quiet: bool = false, fade_out: float = 1.5, hold: float = 0.35, fade_in: float = 1.5) -> void:
	var idx: int = ui.scene_opt.get_selected_id()
	var sc = SCENES[idx]
	if sc.get("pack", false) and not Features.can("packs"):
		ui.toast("Night & Nature soundscapes are part of the full edition")
		return
	var apply_fn := func():
		var sv: int = int(sc.get("scape", 0))
		ui.pick(ui.scape_opt, sv)
		on_scape(sv)
		if sc.has("scapevol"):
			ui.scape_slider.value = float(sc.scapevol)
		apply_state(sc, true)
		if sc.has("pour"):
			pour_kind = int(sc.pour)
			on_pour_all()
	if music.ready_flag and not paused:
		music.crossfade_to(apply_fn, fade_out, hold, fade_in)
	else:
		apply_fn.call()
	scene_now = idx
	scene_style = int(sc.style)
	if scene_fig_on:
		var fv: int = int(SCENE_FIG[scene_now])
		if fv <= 1 or Features.can("figures"):
			if ui.fig_opt.selected == 6:
				fig_t = 0.0
				backdrop.set_figure(fv)
			else:
				ui.fig_opt.select(fv)
				on_figure(fv)
	if not quiet:
		ui.toast("Soundscape  ·  %s" % sc.name)

func on_midi(on: bool) -> void:
	midi_on = on
	if on:
		OS.open_midi_inputs()
		var devs: PackedStringArray = OS.get_connected_midi_inputs()
		ui.midi_label.text = ("Connected: " + ", ".join(devs)) if devs.size() > 0 else "No MIDI device detected. Plug one in, then toggle this off and on."
	else:
		OS.close_midi_inputs()
		ui.midi_label.text = ""

func _input(event: InputEvent) -> void:
	if sleep_active and ((event is InputEventMouseButton or event is InputEventKey) and event.pressed):
		sleep_peek = 6.0
	if event is InputEventMouseButton and not event.pressed:
		# Keyboard focus ring is only for keyboard users: drop it after a click.
		call_deferred("_drop_focus")
	if midi_on and event is InputEventMIDI:
		if event.message == MIDI_MESSAGE_NOTE_ON and event.velocity > 0:
			music.play_note(music.midi_to_hz(event.pitch), clampf(float(event.velocity) / 127.0, 0.1, 1.0), -1, clampf((float(event.pitch) - 60.0) / 30.0, -0.8, 0.8))
		elif event.message == MIDI_MESSAGE_CONTROL_CHANGE and event.controller_number == 1:
			ui.amp_slider.value = float(event.controller_value) / 127.0

func _drop_focus() -> void:
	var f = get_viewport().gui_get_focus_owner()
	if f != null and not (f is LineEdit):
		f.release_focus()

# ------------------------------------------------------------------ view / accessibility
# ------------------------------------------------------------------ loop studio
# Play for one loop; Svara repeats it, and further layers go on top (one layer free, four in Pro).
const LOOP_SECS = [8.0, 12.0, 16.0, 24.0, 32.0]
var loop_layers: Array = []
var loop_rec: Dictionary = {}
var loop_t: float = 0.0
var loop_len: float = 12.0

func _loop_max() -> int:
	return 4 if Features.can("loops") else 1

func _loop_capture(hz: float, pos: Vector2) -> void:
	if loop_rec.is_empty() or not loop_rec["active"]:
		return
	loop_rec["events"].append({"t": loop_t, "hz": hz, "x": pos.x, "y": pos.y})

func _loop_fire(ev: Dictionary) -> void:
	var hz: float = float(ev["hz"])
	_bell(0.7, hz if hz <= 700.0 else hz * 0.5)
	_shock(Vector2(float(ev["x"]), float(ev["y"])))

func on_loop_record() -> void:
	if not loop_rec.is_empty():
		loop_rec = {}
		_loop_ui()
		ui.toast("Recording cancelled")
		return
	if loop_layers.size() >= _loop_max():
		ui.toast("Layered loops are part of the full edition" if not Features.can("loops") else "Four layers is the limit  ·  undo or clear one")
		return
	if paused:
		toggle_pause()
	if loop_layers.is_empty():
		loop_len = LOOP_SECS[ui.loop_len_opt.selected]
		loop_t = 0.0
	loop_rec = {"events": [], "active": loop_layers.is_empty(), "armed": not loop_layers.is_empty()}
	_loop_ui()
	ui.toast("Recording starts at the top of the loop" if not loop_layers.is_empty() else "Recording  ·  play the plate and the chakras")

func _loop_finish() -> void:
	var r: Dictionary = loop_rec
	loop_rec = {}
	if r["events"].is_empty():
		ui.toast("Nothing was played  ·  try again")
	else:
		loop_layers.append({"events": r["events"], "muted": false})
		ui.toast("Layer %d added  ·  it repeats now" % loop_layers.size())
	_loop_ui()

func _loop_tick(delta: float) -> void:
	if loop_layers.is_empty() and loop_rec.is_empty():
		return
	var prev: float = loop_t
	loop_t += delta
	var wrapped: bool = false
	if loop_t >= loop_len:
		loop_t -= loop_len
		wrapped = true
	for ly in loop_layers:
		if ly["muted"]:
			continue
		for ev in ly["events"]:
			var t: float = ev["t"]
			var hit: bool = (t >= prev or t < loop_t) if wrapped else (t >= prev and t < loop_t)
			if hit:
				_loop_fire(ev)
	if not loop_rec.is_empty() and wrapped:
		if loop_rec["armed"]:
			loop_rec["armed"] = false
			loop_rec["active"] = true
			_loop_ui()
		elif loop_rec["active"]:
			_loop_finish()
	ui.set_loop_progress(loop_t / loop_len)

func on_loop_undo() -> void:
	if not loop_rec.is_empty():
		loop_rec = {}
	elif not loop_layers.is_empty():
		loop_layers.pop_back()
	_loop_ui()

func on_loop_clear() -> void:
	loop_layers.clear()
	loop_rec = {}
	loop_t = 0.0
	_loop_ui()
	ui.toast("Loop cleared")

func on_loop_mute_last() -> void:
	if loop_layers.is_empty():
		return
	var ly: Dictionary = loop_layers[loop_layers.size() - 1]
	ly["muted"] = not ly["muted"]
	_loop_ui()

func _loop_ui() -> void:
	var txt: String = "No layers yet."
	if not loop_layers.is_empty():
		var parts := PackedStringArray()
		for i in range(loop_layers.size()):
			var ly: Dictionary = loop_layers[i]
			parts.append("Layer %d%s: %d" % [i + 1, " (muted)" if ly["muted"] else "", ly["events"].size()])
		txt = "  ·  ".join(parts) + "  ·  %d s loop" % int(loop_len)
	if not loop_rec.is_empty():
		txt = ("Armed: recording starts at the top of the loop" if loop_rec["armed"] else "● Recording…") + "\n" + txt
	ui.set_loop(txt, not loop_rec.is_empty(), not loop_layers.is_empty())

# ------------------------------------------------------------------ guided chakra sessions
var sess_data: Array = []
var sess_stage_secs: Array = [75.0, 105.0, 120.0, 60.0]
var sess_active: bool = false
var sess_t: float = 0.0
var sess_def: Dictionary = {}
var sess_stage: int = -1
var sess_closing: bool = false
const SESS_FADE: float = 25.0

func _load_sessions() -> void:
	var f = FileAccess.open("res://data/sessions.json", FileAccess.READ)
	if f == null:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	if parsed is Dictionary:
		sess_data = parsed.get("sessions", [])
		sess_stage_secs = parsed.get("stages_secs", sess_stage_secs)

func on_session_toggle() -> void:
	if sess_active:
		_stop_session(false)
	else:
		_start_session()

func _start_session() -> void:
	_stop_focus(false)
	var idx: int = ui.sess_opt.selected
	if idx < 0 or idx >= sess_data.size():
		return
	if idx > 0 and not Features.can("chakraSessions"):
		ui.toast("The other six chakra sessions are part of the full edition")
		return
	_stop_sit(false)
	_stop_sleep(false)
	_stop_journey()
	if audio_in != null and audio_in.active:
		ui.audio_in_btn.button_pressed = false
	_stop_music()
	sess_def = sess_data[idx]
	sess_t = 0.0
	sess_stage = -1
	sess_closing = false
	sess_active = true
	_bell(1.0, 196.0)
	ui.set_session(true, "")
	ui.toast(str(sess_def["name"]))

func _stop_session(finished: bool) -> void:
	if not sess_active:
		return
	sess_active = false
	AudioServer.set_bus_volume_db(0, 0.0)
	ui.set_session(false, "")
	ui.set_caption("", 0.0)
	if finished:
		ui.toast("Session complete  ·  carry the stillness with you")

func _session_tick(delta: float) -> void:
	sess_t += delta
	var total: float = 0.0
	for s in sess_stage_secs:
		total += float(s)
	var left: float = total - sess_t
	var acc: float = 0.0
	var idx: int = 0
	for i in range(sess_stage_secs.size()):
		idx = i
		if sess_t < acc + float(sess_stage_secs[i]):
			break
		acc += float(sess_stage_secs[i])
	var into: float = sess_t - acc
	var secs: float = float(sess_stage_secs[idx])
	if idx != sess_stage:
		var first: bool = sess_stage < 0
		sess_stage = idx
		if idx == 0 or first:
			_select_chakra(int(sess_def["chakra"]))
		else:
			synth.trigger_strike()
			_shock(Vector2.ZERO)
	var lines: Array = sess_def["stages"][idx]
	var per: float = secs / float(lines.size())
	var li: int = clampi(int(into / per), 0, lines.size() - 1)
	var lt: float = into - float(li) * per
	ui.set_caption(str(lines[li]), clampf(minf(lt / 2.0, (per - lt) / 2.0), 0.0, 1.0) * 0.92)
	var names: Array = ["Arrive", "Feel", "Seed sound", "Rest"]
	ui.set_session(true, "%s  ·  %d:%02d remaining" % [names[idx], int(maxf(left, 0.0)) / 60, int(maxf(left, 0.0)) % 60])
	if left < SESS_FADE:
		AudioServer.set_bus_volume_db(0, linear_to_db(clampf(left / SESS_FADE, 0.0005, 1.0)))
		if not sess_closing and left < SESS_FADE * 0.6:
			sess_closing = true
			_bell(0.8, 196.0)
	if left <= 0.0:
		_stop_session(true)

# ------------------------------------------------------------------ voice: note names and the nearest chakra
const NOTE_NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"]

func _note_name(hz: float) -> String:
	var n: int = int(round(69.0 + 12.0 * log(hz / 440.0) / log(2.0)))
	return "%s%d" % [NOTE_NAMES[posmod(n, 12)], int(floor(float(n) / 12.0)) - 1]

func _nearest_chakra(hz: float) -> Vector2:
	var items = SCALES[current_scale_name]
	var best: int = 0
	var bd: float = 9.0
	for i in range(7):
		var x: float = log(hz / float(items[i].hz)) / log(2.0)
		x -= round(x)
		if absf(x) < bd:
			bd = absf(x)
			best = i
	return Vector2(float(best), bd * 1200.0)

# ------------------------------------------------------------------ day and night
var theme_pref: int = 0            # 0 night, 1 day, 2 auto (follows the clock)
var _theme_t: float = 60.0
var plate_drop: float = 0.0        # share of the screen height the plate sits lower while a quote shows
var np_off: Dictionary = {}        # layers switched off in Now Playing: Drift leaves them off

func _is_day() -> bool:
	if theme_pref == 1:
		return true
	if theme_pref == 2:
		var h: int = int(Time.get_datetime_dict_from_system().hour)
		return h >= 7 and h < 19
	return false

func on_theme(i: int) -> void:
	theme_pref = i
	_apply_theme()

func toggle_theme() -> void:
	theme_pref = 0 if _is_day() else 1
	ui.theme_opt.select(theme_pref)
	if ui.auto_theme_btn:
		ui.auto_theme_btn.set_pressed_no_signal(false)
	_apply_theme()
	ui.toast("Daylight" if _is_day() else "Night")

func _apply_theme() -> void:
	backdrop.day = 1.0 if _is_day() else 0.0
	if ui and ui.theme_btn:
		ui.theme_btn.queue_redraw()

func on_bg_reactive(on: bool) -> void:
	backdrop.reactive = on

func on_orbit(on: bool) -> void:
	orbit_on = on

func on_orbit_speed(v: float) -> void:
	orbit_speed = v

func on_kiosk(on: bool) -> void:
	kiosk_on = on
	if on:
		if not is_zen_mode:
			toggle_zen()
		ui.orbit_btn.button_pressed = true
		if music.style == 0:
			ui.pick(ui.style_opt, 3)
			on_style(3)
		if not journey_active:
			_start_journey()
		ui.toast("Gallery Mode  ·  Esc or H to return")
	else:
		ui.orbit_btn.button_pressed = false

func on_projector(on: bool) -> void:
	projector_on = on
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if on else DisplayServer.WINDOW_MODE_WINDOWED)
	if on:
		if not is_zen_mode:
			toggle_zen()
		idle_ms = Time.get_ticks_msec()
	else:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	ui.proj_btn.set_pressed_no_signal(on)

func on_vr() -> void:
	var xr = XRServer.find_interface("OpenXR")
	if xr == null:
		ui.toast("OpenXR is off. Set xr/openxr/enabled in Project Settings (see README).")
		return
	if not xr.is_initialized() and not xr.initialize():
		ui.toast("No OpenXR headset runtime found")
		return
	get_viewport().use_xr = true
	var origin = XROrigin3D.new()
	origin.position = Vector3(0.0, 0.6, 2.2)
	origin.world_scale = 3.0
	var xcam = XRCamera3D.new()
	origin.add_child(xcam)
	add_child(origin)
	xcam.current = true
	ui.toast("VR session started")

func on_reduce_motion(on: bool) -> void:
	reduce_motion = on
	backdrop.reduced_motion = on
	liquid.jumps_enabled = not on
	if on and orbit_on:
		ui.orbit_btn.button_pressed = false

func on_contrast(on: bool) -> void:
	ui.set_high_contrast(on)

func on_text_scale(i: int) -> void:
	get_window().content_scale_factor = [1.0, 1.15, 1.3][i]

func on_language(i: int) -> void:
	TranslationServer.set_locale(["en", "es", "fr", "de"][i])

# ------------------------------------------------------------------ scenes, presets, share codes
func get_state() -> Dictionary:
	return {
		"v": 1, "scale": current_scale_name, "chakra": current_chakra_idx, "free": free_mode_active,
		"freq": synth.target_freq, "amp": ui.amp_slider.value, "medium": 1 if is_liquid_medium else 0,
		"mat_a": current_atelier_preset, "mat_l": current_liquid_preset, "plate": int(engine.plate_shape),
		"plate_on": plate_on, "plate_mode": plate_mode(),
		"voice": ui.voice_opt.selected, "room": ui.room_opt.selected, "rkind": ui.roomkind_opt.selected, "space": ui.space_opt.selected, "bin": ui.bin_opt.selected,
		"dual": dual_idx, "dual_hz": dual_hz, "dual_mix": ui.dual_mix_slider.value,
		"style": music.style, "inst": music.instrument, "mscale": music.scale_idx, "key": music.key_idx,
		"just": 1 if music.just_tuning else 0, "ref": ui.ref_opt.selected, "bpm": music.bpm,
		"dens": music.density, "swing": music.swing, "mvol": music.volume, "drone": drone_bed,
		"soft": music.softness, "sand": music.sand_level, "rain": music.rain_level, "wind": music.wind_level,
		"drops": music.drop_rate, "bg": 1 if backdrop.reactive else 0, "orbit": orbit_on, "ospeed": orbit_speed,
		"bp": blueprint_on,
		# v3.7: a mix keeps everything Now Playing shows
		"scape": music.scape, "scapevol": music.scape_level, "fig": ui.fig_opt.get_selected_id(), "figamt": ui.figamt_slider.value, "gas": ui.gas_slider.value,
		"stars": ui.stars_slider.value, "quotes": ui.quotes_opt.get_selected_id(), "breath": ui.breath_opt.get_selected_id(),
		"wander": cycle_on,
	}

func _opt(o: OptionButton, v, handler: Callable) -> void:
	var i: int = int(v)                       # item ids are the stored numbers; a retired one is not in the list
	var k: int = o.get_item_index(i)
	if k < 0:
		k = 0
		i = o.get_item_id(0)
	o.select(k)
	handler.call(i)

func apply_state(raw: Dictionary, immediate_style: bool = false) -> void:
	var d: Dictionary = raw.duplicate(true)
	if d.has("style") and GONE_STYLES.has(int(d.style)):     # an old share code may ask for a retired sound
		d.style = 15
	if d.has("scape") and GONE_SCAPES.has(int(d.scape)):
		d.scape = 7 if int(d.scape) == 4 else 9
	if d.has("inst") and GONE_INSTS.has(int(d.inst)):
		d.inst = 0
	if d.has("medium"):
		_set_medium(int(d.medium) == 1)
	if d.has("plate_mode"):
		set_plate_mode(int(d.plate_mode))
	else:
		if d.has("plate"):
			_set_plate(int(d.plate) == 1)
		if d.has("plate_on"):
			set_plate_mode(plate_shown if bool(d.plate_on) else 0)
	if d.has("scale"):
		var idx: int = SCALES.keys().find(d.scale)
		if idx >= 0:
			ui.scale_opt.select(idx)
			on_scale(idx)
	if d.has("mat_a"):
		current_atelier_preset = clampi(int(d.mat_a), 0, ATELIER_PRESETS.size() - 1)
	if d.has("mat_l"):
		current_liquid_preset = clampi(int(d.mat_l), 0, LIQUID_PRESETS.size() - 1)
	_apply_atelier_preset(current_atelier_preset)
	_apply_liquid_preset(current_liquid_preset)
	var names: Array = []
	for m in (LIQUID_PRESETS if is_liquid_medium else ATELIER_PRESETS):
		names.append(m.name)
	ui.set_materials(is_liquid_medium, names, current_liquid_preset if is_liquid_medium else current_atelier_preset)
	if d.has("free") and d.free and d.has("freq"):
		ui.freq_slider.value = float(d.freq)
	elif d.has("chakra") and (d.has("scale") or d.has("chakra")):
		_select_chakra(clampi(int(d.chakra), 0, 6))
	if d.has("amp"): ui.amp_slider.value = float(d.amp)
	if d.has("voice"): _opt(ui.voice_opt, d.voice, on_voice)
	if d.has("room"): _opt(ui.room_opt, d.room, on_room)
	if d.has("rkind"): _opt(ui.roomkind_opt, d.rkind, on_room_kind)
	if d.has("space"): _opt(ui.space_opt, d.space, on_space)
	if d.has("bin"): _opt(ui.bin_opt, d.bin, on_binaural)
	if d.has("dual_mix"): ui.dual_mix_slider.value = float(d.dual_mix)
	if d.has("dual_hz"): dual_hz = float(d.dual_hz)
	if d.has("dual"): _opt(ui.dual_opt, d.dual, on_dual_interval)
	if d.has("inst"): _opt(ui.inst_opt, d.inst, func(i): music.instrument = i)
	if d.has("mscale"): _opt(ui.mscale_opt, d.mscale, func(i): music.scale_idx = i)
	if d.has("key"): _opt(ui.key_opt, d.key, func(i): music.key_idx = i)
	if d.has("ref"): _opt(ui.ref_opt, d.ref, func(i): music.ref_a = [440.0, 432.0, 444.0][i])
	if d.has("just"):
		music.just_tuning = int(d.just) == 1
		ui.set_segment(ui.tuning_seg, int(d.just))
	if d.has("bpm"): ui.bpm_slider.value = float(d.bpm)
	if d.has("dens"): ui.dens_slider.value = float(d.dens)
	if d.has("swing"): ui.swing_slider.value = float(d.swing)
	if d.has("mvol"): ui.mvol_slider.value = float(d.mvol)
	if d.has("drone"): ui.drone_slider.value = float(d.drone)
	if d.has("soft"): ui.soft_slider.value = float(d.soft)
	if d.has("sand"): ui.sand_slider.value = float(d.sand)
	if d.has("rain"): ui.rain_slider.value = float(d.rain)
	if d.has("wind"): ui.wind_slider.value = float(d.wind)
	if d.has("drops"): music.drop_rate = float(d.drops)
	elif d.has("medium"): music.drop_rate = 0.0
	if d.has("bg"):
		backdrop.reactive = int(d.bg) == 1
		ui.bg_btn.set_pressed_no_signal(backdrop.reactive)
	if d.has("ospeed"): ui.orbit_slider.value = float(d.ospeed)
	if d.has("orbit"): ui.orbit_btn.button_pressed = bool(d.orbit)
	if d.has("bp"): ui.blueprint_btn.button_pressed = bool(d.bp)
	if d.has("scapevol"): ui.scape_slider.value = float(d.scapevol)
	if d.has("scape"): _opt(ui.scape_opt, d.scape, on_scape)
	if d.has("fig"): _opt(ui.fig_opt, d.fig, on_figure)
	if d.has("figamt"): ui.figamt_slider.value = float(d.figamt)
	if d.has("gas"): ui.gas_slider.value = float(d.gas)
	if d.has("stars"): ui.stars_slider.value = float(d.stars)
	if d.has("quotes"): _opt(ui.quotes_opt, d.quotes, on_quotes)
	if d.has("breath"): _opt(ui.breath_opt, d.breath, on_breath)
	if d.has("wander"): ui.cycle_btn.button_pressed = bool(d.wander)
	if d.has("style"):
		var st_i: int = clampi(int(d.style), 0, music.STYLES.size() - 1)
		ui.pick(ui.style_opt, st_i)
		if immediate_style:
			_apply_style_now(st_i, true)
		else:
			on_style(st_i)

func _refresh_preset_list(select_name: String = "") -> void:
	var names: Array = presets.keys()
	names.sort()
	ui.set_preset_names(names, max(0, names.find(select_name)))

func save_preset() -> void:
	var nm: String = ui.preset_name.text.strip_edges()
	if nm == "":
		nm = "Saved %d" % (presets.size() + 1)
	presets[nm] = get_state()
	var ok: bool = load("res://scripts/preset_store.gd").save_all(presets)
	_refresh_preset_list(nm)
	ui.preset_name.text = ""
	ui.toast(("Saved  ·  %s" % nm) if ok else "Could not write the presets file")

func load_preset() -> void:
	if presets.is_empty():
		return
	var nm: String = ui.preset_opt.get_item_text(ui.preset_opt.selected)
	if presets.has(nm):
		apply_state(presets[nm])
		ui.toast("Loaded  ·  %s" % nm)

func delete_preset() -> void:
	if presets.is_empty():
		return
	var nm: String = ui.preset_opt.get_item_text(ui.preset_opt.selected)
	if presets.erase(nm):
		load("res://scripts/preset_store.gd").save_all(presets)
		_refresh_preset_list()
		ui.toast("Deleted  ·  %s" % nm)

func copy_share() -> void:
	var code: String = load("res://scripts/preset_store.gd").encode(get_state())
	DisplayServer.clipboard_set(code)
	ui.toast("Share code copied  ·  paste it to a friend")

func paste_share() -> void:
	var d: Dictionary = load("res://scripts/preset_store.gd").decode(DisplayServer.clipboard_get())
	if d.is_empty():
		ui.toast("The clipboard does not hold an Svara share code")
		return
	apply_state(d)
	ui.toast("Settings loaded from share code")

# ------------------------------------------------------------------ film, sweep film, gallery
func capture_gif() -> void:
	if film.is_busy():
		ui.toast("Already filming")
		return
	var path: String = captures_dir().path_join("atelier_%s_%dHz.gif" % [_stamp(), int(round(synth.target_freq))])
	film.start(self, 6.0, path)
	ui.toast("Filming 6 seconds…")

func start_sweep_film() -> void:
	if film.is_busy() or sweep_active:
		ui.toast("Already filming")
		return
	if is_liquid_medium == false and engine.is_pouring():
		return
	_stop_journey()
	_stop_music()
	sweep_wav_path = captures_dir().path_join("atelier_%s_sweep.wav" % _stamp())
	var path: String = sweep_wav_path.replace(".wav", ".gif")
	film.start(self, 10.0, path)
	synth.start_recording()
	record_started_ms = Time.get_ticks_msec()
	sweep_active = true
	sweep_t = 0.0
	ui.toast("Sweep film: 220 Hz  →  1000 Hz")

func _sweep_tick(delta: float) -> void:
	sweep_t += delta
	var u: float = clampf(sweep_t / 10.0, 0.0, 1.0)
	var hz: float = 220.0 * pow(1000.0 / 220.0, smoothstep(0.0, 1.0, u))
	ui.freq_slider.value = hz
	if sweep_t >= 10.0:
		sweep_active = false
		var ok: bool = synth.stop_recording(sweep_wav_path)
		ui.set_record_state(false, 0.0)
		if not ok:
			ui.toast("Sweep audio could not be saved")

func _on_film_progress(text: String) -> void:
	ui.set_film_status(text)

func _on_film_finished(path: String, ok: bool) -> void:
	ui.set_film_status("")
	ui.toast(("Saved  ·  captures/%s" % path.get_file()) if ok else "Could not write the GIF")
	if quit_on_film:
		print("FILM_DONE ", ok, " ", path)
		await get_tree().create_timer(0.5).timeout
		get_tree().quit()

func open_gallery() -> void:
	var g = load("res://scripts/gallery.gd").new()
	ui.add_child(g)
	g.build(captures_dir(), ui.root_theme)

func _load_quotes() -> void:
	var f = FileAccess.open("res://data/quotes.json", FileAccess.READ)
	if f != null:
		var parsed = JSON.parse_string(f.get_as_text())
		if parsed is Dictionary:
			quotes_data = parsed

const LookRailS = preload("res://scripts/look_rail.gd")
const FIG_DRIFT: Array = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43]
var fig_music_on: bool = false      # the figures Drift may wander through

func chakra_label(c: int) -> String:
	var item = SCALES[current_scale_name][clampi(c, 0, 6)]
	return "%s · %d Hz" % [item.name, int(round(float(item.hz)))]

func on_figure(i: int) -> void:
	if i > 1 and not LookRailS.fig_free(i) and not Features.can("figures"):
		ui.toast("More sacred figures are part of the full edition")
		ui.fig_opt.select(1)
		backdrop.set_figure(1)
		ui.set_looks(1, plate_on)
		return
	fig_t = 0.0
	backdrop.set_figure(_pick_avoid(FIG_DRIFT, [backdrop._fig_b]) if i == 6 else i)
	ui.set_looks(ui.fig_opt.selected, plate_on)

func on_figure_chip(i: int) -> void:
	ui.fig_opt.select(i)
	on_figure(i)
	var inf: Dictionary = ui.fig_gallery.INFO.get(i, {})
	if fig_music_on and inf.has("m") and ui.fig_opt.selected == i and Features.can("music") and music.style != int(inf.m):
		on_music_chip(int(inf.m))

func on_figmusic(on: bool) -> void:
	fig_music_on = on

# "Hear its music" from the gallery: the figure and the music that belongs to it, together.
func on_fig_music(fig: int, style_i: int) -> void:
	if not Features.can("music"):
		ui.toast("The sacred music is part of the full edition")
		return
	on_figure_chip(fig)
	on_music_chip(style_i)

func on_plate_vis(on: bool) -> void:
	plate_on = on
	if on:
		engine.trigger_scatter()
	ui.set_looks(ui.fig_opt.selected, plate_on)

func on_reson(v: float) -> void:
	reson = v

func on_glass(v: float) -> void:
	glass = v
	plate_mat.set_shader_parameter("glass", v)
	_apply_plate_vis_state()

func on_figsize(v: float) -> void:
	backdrop.fig_size = v

func _nudge_figsize(factor: float) -> void:
	ui.figsize_slider.value = clampf(ui.figsize_slider.value * factor, ui.figsize_slider.min_value, ui.figsize_slider.max_value)

func next_look() -> void:
	var order: Array = ui.look_rail.pins.filter(func(v): return int(v) != 6)
	if order.is_empty():
		return
	var cur: int = order.find(backdrop._fig_b)
	for k in range(1, order.size() + 1):
		var v: int = int(order[(cur + k + order.size()) % order.size()])
		if LookRailS.fig_free(v) or Features.can("figures"):
			ui.fig_opt.select(v)
			on_figure(v)
			ui.toast(String(ui.fig_gallery.INFO[v].n))
			return

func _apply_plate_vis_state() -> void:
	if sand_plate == null or liquid == null or engine == null or square_base == null:
		return
	var on: bool = _plate_vis > 0.01
	sand_plate.visible = on and not is_liquid_medium
	var solid_base: bool = on and (glass < 0.05 or is_liquid_medium)      # a glass plate floats: no dark pedestal under it
	square_base.visible = solid_base and engine.plate_shape < 0.5
	circle_base.visible = solid_base and engine.plate_shape >= 0.5
	liquid.visible = on and is_liquid_medium
	engine.sim_enabled = on and not is_liquid_medium
	_plate_applied = on

func _plate_tick(delta: float) -> void:
	_plate_vis = move_toward(_plate_vis, 1.0 if plate_on else 0.0, delta * 1.6)
	var pvs: float = smoothstep(0.0, 1.0, _plate_vis)
	var sc: float = 0.08 + 0.92 * pvs
	var s3 := Vector3(sc, sc, sc)
	sand_plate.scale = s3
	square_base.scale = s3
	circle_base.scale = s3
	liquid.scale = s3
	if (_plate_vis > 0.01) != _plate_applied:
		_apply_plate_vis_state()
	var sb: bool = _plate_vis > 0.01 and (glass < 0.05 or is_liquid_medium)
	square_base.visible = sb and engine.plate_shape < 0.5
	circle_base.visible = sb and engine.plate_shape >= 0.5
	backdrop.hero = 1.0 - pvs
	backdrop.reson = reson * (1.0 - pvs)
	backdrop.modes = Vector4(engine.n_mode, engine.m_mode, engine.n2_mode, engine.m2_mode)
	backdrop.mode_mix = engine.dual_mix

func on_figamt(v: float) -> void:
	backdrop.fig_amt = v

func on_gas(v: float) -> void:
	backdrop.gas_amt = v

func on_stars(v: float) -> void:
	backdrop.stars = v

func on_quotes(_i: int) -> void:
	if not quote_cur.is_empty():
		quote_hold = _quote_hold(quote_cur)

func _reset_view() -> void:      # middle double-click: back to looking down onto the plate
	cam_pivot.rotation = Vector3.ZERO
	camera.look_at_from_position(CAM_HOME, Vector3.ZERO)
	ui.toast("View reset: looking down onto the plate")

func _fig_tick(delta: float) -> void:
	if ui.fig_opt.selected != 6:
		return
	fig_t += delta
	if fig_t >= 180.0:
		fig_t = 0.0
		backdrop.set_figure(_pick_avoid(FIG_DRIFT, [backdrop._fig_b]))

func _ocean_sounding() -> bool:
	if music == null or music.scape == 0:
		return false
	var nm: String = String(SCAPE_NAMES[music.scape]).to_lower()
	return nm.contains("ocean") or nm.contains("sea") or nm.contains("wave")

func _pick_quote() -> Dictionary:
	if music != null and music.style == 30 and quotes_data.has("dannyboy"):
		var db: Array = quotes_data.get("dannyboy", [])
		if not db.is_empty():
			var idx: int = posmod(int(music.danny_lyric_idx), db.size())
			_danny_shown_idx = idx
			return db[idx]
	var list: Array = []
	var cur_fig: int = backdrop._fig_b if backdrop != null else 0
	var is_future: bool = (cur_fig >= 19 and cur_fig <= 32) or cur_fig == 34 or [14, 16, 17, 18, 20, 22, 23].has(music.style)
	if sit_active or cur_fig == 33:
		list = quotes_data.get("rest", [])
	elif quotes_data.has("newyear") and backdrop != null and backdrop.sky_event.y > 0.5 and randf() < 0.65:
		list = quotes_data.get("newyear", [])
	elif quotes_data.has("future") and is_future and randf() < 0.52:
		list = quotes_data.get("future", [])
	elif quotes_data.has("stars") and ui.stars_slider.value > 0.05 and randf() < 0.3:        # the stars are showing: a line about them
		list = quotes_data.get("stars", [])
	elif quotes_data.has("ocean") and _ocean_sounding() and randf() < 0.4:                    # the ocean is sounding
		list = quotes_data.get("ocean", [])
	elif not free_mode_active and randf() < 0.65:
		var ch: Array = quotes_data.get("chakra", [])
		list = ch[current_chakra_idx] if current_chakra_idx < ch.size() else quotes_data.get("general", [])
	else:
		list = quotes_data.get("general", [])
	var fresh: Array = []
	for q in list:
		if not quote_seen.has(q.t):
			fresh.append(q)
	var pool: Array = fresh if not fresh.is_empty() else list
	var pick: Dictionary = pool[randi() % pool.size()]
	quote_seen.push_front(pick.t)
	while quote_seen.size() > 10:
		quote_seen.pop_back()
	return pick

# A line is always on screen while Quotes is on; it changes after the chosen time (longer lines stay longer).
func _quote_hold(q: Dictionary) -> float:
	var every: float = QUOTE_EVERY[ui.quotes_opt.selected] if ui.quotes_opt.selected > 0 else 90.0
	return maxf(every, 10.0 + String(q.t).split(" ", false).size() * 0.45)

func _show_quote(q: Dictionary) -> void:
	ui.show_quote(String(q.t), "\u2014 " + String(q.by))
	quote_cur = q
	quote_t = 0.0
	quote_hold = 5.0 if quote_test else _quote_hold(q)

func _quote_tick(delta: float) -> void:
	var mode: int = ui.quotes_opt.selected
	var now: float = Time.get_ticks_msec() / 1000.0
	var a: float = ui.quote_box.modulate.a
	if mode == 0 or quotes_data.is_empty() or sleep_active or sess_active or journey_active or now < quote_aff_until:
		ui.set_quote_alpha(move_toward(a, 0.0, delta / 2.5))
		quote_cur = {}
		return
	ui.set_quote_alpha(move_toward(a, 0.92, delta / 2.5))
	if music != null and music.style == 30 and quotes_data.has("dannyboy"):
		var db: Array = quotes_data.get("dannyboy", [])
		if not db.is_empty():
			var idx: int = posmod(int(music.danny_lyric_idx), db.size())
			if quote_cur.is_empty() or _danny_shown_idx != idx:
				_danny_shown_idx = idx
				_show_quote(db[idx])
			return
	if _danny_shown_idx >= 0:
		_danny_shown_idx = -1
	if quote_cur.is_empty():
		_show_quote(_pick_quote())
		return
	if paused:
		return
	quote_t += delta
	if current_chakra_idx != quote_chakra:          # a new chakra brings its own line soon, not straight away
		if quote_chakra >= 0 and not free_mode_active and quote_t > 15.0:
			quote_t = maxf(quote_t, quote_hold - 4.0)
		quote_chakra = current_chakra_idx
	if quote_t >= quote_hold:
		_show_quote(_pick_quote())

func _load_lore() -> void:
	var f = FileAccess.open("res://data/lore.json", FileAccess.READ)
	if f != null:
		var parsed = JSON.parse_string(f.get_as_text())
		if parsed is Dictionary:
			lore_data = parsed

func _bell(vel: float = 0.9, hz: float = 220.0) -> void:
	if music != null and music.ready_flag:
		music.play_note(hz, vel, 0, 0.0)
	else:
		synth.trigger_strike()

func on_sit_toggle() -> void:
	if sit_active:
		_stop_sit(false)
	else:
		_start_sit()

func on_hg_style(idx: int) -> void:
	hg_style = idx

func on_hg_toggle() -> void:
	if hg_active:
		hg_active = false
		hg_done = false
		ui.hg_btn.text = "Start Sandglass"
		ui.hg_status.text = ""
		ui.toast("Sandglass put away")
	else:
		hg_total = float(HG_MINUTES[ui.hg_dur_opt.selected]) * 60.0
		hg_t = 0.0
		hg_done = false
		hg_flip_t = 0.0
		hg_flipped = false
		hg_active = true
		ui.hg_btn.text = "Put Glass Away"
		ui.toast("Sandglass turned  ·  %d min" % HG_MINUTES[ui.hg_dur_opt.selected])

func on_hg_flip() -> void:
	if not hg_active:
		on_hg_toggle()
		return
	hg_total = float(HG_MINUTES[ui.hg_dur_opt.selected]) * 60.0
	hg_done = false
	if backdrop != null and backdrop.motion < 0.01:
		hg_t = 0.0
		hg_flip_t = 0.0
	else:
		hg_flip_t = 0.001
		hg_flipped = false
	ui.toast("Sandglass flipped  ·  %d min" % HG_MINUTES[ui.hg_dur_opt.selected])

func _start_sit() -> void:
	_stop_sleep(false)
	_stop_focus(false)
	sit_total = float(SIT_MINUTES[ui.sit_opt.selected]) * 60.0
	sit_bell_every = [0.0, 300.0, 600.0][ui.sit_bell_opt.selected]
	sit_elapsed = 0.0
	sit_next_bell = sit_bell_every
	sit_closing = false
	sit_active = true
	cap_t = 0.0
	cap_i = 0
	_bell(1.0, 196.0)
	ui.set_sit(true, "")
	ui.toast("Stillness begins  ·  %d minutes" % SIT_MINUTES[ui.sit_opt.selected])

func _stop_sit(finished: bool) -> void:
	if not sit_active:
		return
	sit_active = false
	AudioServer.set_bus_volume_db(0, 0.0)
	ui.set_sit(false, "")
	ui.set_caption("", 0.0)
	if finished:
		ui.toast("Session complete  ·  carry the stillness with you")

func _sit_tick(delta: float) -> void:
	sit_elapsed += delta
	var left: float = sit_total - sit_elapsed
	ui.set_sit(true, "%d:%02d remaining" % [int(maxf(left, 0.0)) / 60, int(maxf(left, 0.0)) % 60])
	if sit_bell_every > 0.0 and sit_elapsed >= sit_next_bell and left > 40.0:
		sit_next_bell += sit_bell_every
		_bell(0.55, 261.6)
	if left < SIT_FADE:
		AudioServer.set_bus_volume_db(0, linear_to_db(clampf(left / SIT_FADE, 0.0005, 1.0)))
		if not sit_closing and left < SIT_FADE * 0.6:
			sit_closing = true
			_bell(0.8, 196.0)
	if left <= 0.0:
		_stop_sit(true)

# ------------------------------------------------------------------ Focus: binaural beats on a chakra-tuned carrier
# Honest notes only: Svara offers these for relaxation and focus, and makes no medical claims.
const FOCUS_GOALS = [
	{"name": "Focus Flow", "label": "Focus Flow  ·  12 → 8 → 10 Hz (Adaptive)", "from": 12.0, "to": 10.0, "pro": false, "contour": [[0.0, 12.0], [0.22, 12.0], [0.42, 8.0], [0.78, 8.0], [1.0, 10.0]], "note": "Adaptive binaural contour: 12 Hz crisp entry gliding smoothly down to 8 Hz deep creative flow, then rising to a calm 10 Hz exit — dramatically reducing listening fatigue over 50-minute sessions."},
	{"name": "Deep Focus", "label": "Deep Focus  ·  14 Hz", "from": 12.0, "to": 14.0, "pro": true, "note": "Steady, attentive concentration for work and study. The beat settles at 14 Hz, in the low beta band linked with alert focus."},
	{"name": "Calm Mind", "label": "Calm Mind  ·  10 Hz", "from": 10.0, "to": 10.0, "pro": false, "note": "A relaxed but awake mind: the 10 Hz alpha rhythm. Good for reading, light work or simply unwinding."},
	{"name": "Meditate", "label": "Meditate  ·  10 to 6 Hz", "from": 10.0, "to": 6.0, "pro": true, "note": "Glides from alpha down into theta, the dreamy edge of deep meditation, over the first third of the session."},
	{"name": "Sleep", "label": "Sleep  ·  6 to 2 Hz", "from": 6.0, "to": 2.0, "pro": true, "sleep": true, "note": "Glides down to a slow 2 Hz delta beat, and everything fades to silence at the end. Best in bed, with soft headphones."},
	{"name": "Earth Resonance", "label": "Classic  ·  Earth Resonance 7.83 Hz", "from": 7.83, "to": 7.83, "pro": false, "note": "The Schumann resonance: the natural hum of the space between the Earth and its upper atmosphere, discovered in 1952. Many meditators like to tune to it as a way of feeling grounded. It sits where theta meets alpha, the drowsy, dreamy edge of meditation."},
	{"name": "Alpha Calm", "label": "Classic  ·  Alpha Calm 10.5 Hz", "from": 10.5, "to": 10.5, "pro": true, "note": "The middle of the alpha band, the rhythm of a relaxed but awake mind, often linked with calm, light meditation and easy creativity."},
	{"name": "Calm Focus", "label": "Classic  ·  Calm Focus 14.1 Hz", "from": 14.1, "to": 14.1, "pro": true, "note": "Low beta, near the brain's \"sensorimotor rhythm\": the band linked with still, attentive focus, used in neurofeedback training for concentration."},
]
const FOCUS_MINUTES = [25, 50, 90]
const FOCUS_DAYS_PATH = "user://focus_days.cfg"

func _focus_carrier() -> float:
	return _fold_hz(synth.target_freq, 120.0, 240.0)       # a low, soft carrier on the chakra's own note

func _focus_beat_now() -> float:
	var g: Dictionary = focus_goal
	if g.is_empty():
		return 0.0
	if g.has("contour") and focus_total > 0.0:
		var pts: Array = g.contour
		var p: float = clampf(focus_t / focus_total, 0.0, 1.0)
		for i in range(1, pts.size()):
			var p0: float = float(pts[i - 1][0])
			var h0: float = float(pts[i - 1][1])
			var p1: float = float(pts[i][0])
			var h1: float = float(pts[i][1])
			if p <= p1 or i == pts.size() - 1:
				var u: float = clampf((p - p0) / (p1 - p0), 0.0, 1.0) if p1 > p0 else 1.0
				return h0 + (h1 - h0) * u
		return float(pts[pts.size() - 1][1])
	var k: float = 1.0 if focus_ramp <= 0.0 else clampf(focus_t / focus_ramp, 0.0, 1.0)
	return float(g.from) + (float(g.to) - float(g.from)) * k

func on_focus_toggle() -> void:
	if focus_active:
		_stop_focus(false)
	else:
		_start_focus()

func on_focus_goal(i: int) -> void:
	ui.focus_note.text = String(FOCUS_GOALS[i].note)

func on_focus_vol(v: float) -> void:
	focus_vol = v
	if focus_active and not focus_closing:
		synth.focus_gain_target = v * 0.16

func on_focus_speakers(on: bool) -> void:
	synth.focus_speakers = on

func on_focus_test() -> void:
	_test_ear(-1.0)
	ui.toast("Left ear...")
	await get_tree().create_timer(1.3).timeout
	_test_ear(1.0)
	ui.toast("...right ear. If they swapped, turn your headphones round.")

func _test_ear(pan: float) -> void:
	if music != null and music.ready_flag:
		music.play_note(392.0, 0.5, 0, pan)
	else:
		synth.trigger_strike()

func _start_focus() -> void:
	if not _binaural_ok():
		_ask_binaural(_start_focus)
		return
	var g: Dictionary = FOCUS_GOALS[ui.focus_goal_opt.selected]
	var mins: int = FOCUS_MINUTES[ui.focus_dur_opt.selected]
	if (bool(g.pro) or mins > 25) and not Features.can("focus"):
		ui.toast("Every Focus goal and the longer sessions are part of the full edition")
		return
	_stop_sit(false)
	_stop_sleep(false)
	if ui.bin_opt.selected != 0:                         # one beat at a time: the drone's own offset steps aside
		ui.bin_opt.select(0)
		on_binaural(0)
	focus_goal = g
	focus_total = float(mins) * 60.0
	focus_t = 0.0
	focus_ramp = 0.0 if is_equal_approx(float(g.from), float(g.to)) else focus_total / 3.0
	focus_closing = false
	focus_active = true
	synth.focus_speakers = ui.focus_spk_btn.button_pressed
	synth.focus_carrier_target = _focus_carrier()
	synth.focus_carrier = synth.focus_carrier_target
	synth.focus_beat_target = float(g.from)
	synth.focus_beat = float(g.from)
	synth.focus_gain_target = focus_vol * 0.16
	ui.set_focus(true, "")
	ui.set_looks(ui.fig_opt.selected, plate_on)
	ui.toast("%s  ·  %d minutes%s" % [String(g.name), mins, "" if synth.focus_speakers else "  ·  headphones on"])

func _stop_focus(finished: bool) -> void:
	if not focus_active:
		return
	var is_sleep: bool = focus_goal.get("sleep", false)
	focus_active = false
	synth.focus_gain_target = 0.0
	ui.set_focus(false, "")
	ui.set_looks(ui.fig_opt.selected, plate_on)
	if finished:
		if is_sleep:
			if not paused:
				toggle_pause()
			AudioServer.set_bus_volume_db(0, 0.0)
			ui.toast("Good night  ·  sleep session complete")
		else:
			if is_sleep:
				AudioServer.set_bus_volume_db(0, 0.0)
			_bell(0.7, 196.0)
			var n: int = _focus_streak()
			ui.toast("Focus complete  ·  %d minutes%s" % [int(focus_total / 60.0), ("  ·  %d-day streak" % n) if n > 1 else ""])
	elif is_sleep:
		AudioServer.set_bus_volume_db(0, 0.0)
	focus_goal = {}

func _focus_tick(delta: float) -> void:
	focus_t += delta
	var left: float = focus_total - focus_t
	synth.focus_carrier_target = _focus_carrier()
	synth.focus_beat_target = _focus_beat_now()
	var stage: String = ""
	if focus_goal.has("contour") and focus_total > 0.0:
		var p: float = clampf(focus_t / focus_total, 0.0, 1.0)
		stage = "  ·  Crisp entry" if p < 0.25 else ("  ·  Deep creative flow" if p < 0.80 else "  ·  Calm exit")
	ui.set_focus(true, "%s%s  ·  %.2f Hz beat on %.1f Hz  ·  %d:%02d remaining" % [String(focus_goal.name), stage, synth.focus_beat_target, synth.focus_carrier_target, int(maxf(left, 0.0)) / 60, int(maxf(left, 0.0)) % 60])
	if not focus_closing and left < 60.0:
		focus_closing = true
		synth.focus_gain_target = 0.0
	if focus_goal.get("sleep", false) and left < 120.0:
		AudioServer.set_bus_volume_db(0, linear_to_db(clampf(left / 120.0, 0.0005, 1.0)))
	if left <= 0.0:
		_stop_focus(true)

func _focus_streak() -> int:
	var cfg := ConfigFile.new()
	cfg.load(FOCUS_DAYS_PATH)
	var days: Array = cfg.get_value("focus", "days", [])
	var bias: int = int(Time.get_time_zone_from_system().get("bias", 0)) * 60    # local days, not UTC
	var t: int = int(Time.get_unix_time_from_system()) + bias
	var today: String = Time.get_date_string_from_unix_time(t)
	if not days.has(today):
		days.append(today)
	if days.size() > 400:
		days = days.slice(days.size() - 400)
	cfg.set_value("focus", "days", days)
	cfg.save(FOCUS_DAYS_PATH)
	var n: int = 0
	while days.has(Time.get_date_string_from_unix_time(t)):
		n += 1
		t -= 86400
	return n

# The rail's Focus chip opens the Focus section at the top of the Calm tab
func open_focus() -> void:
	ui.open_focus()
	if focus_active:
		ui.toast("%s is playing  ·  End Focus is in the Calm tab" % String(focus_goal.name))

func _caption_tick(delta: float) -> void:
	if sess_active:
		return
	var active: bool = sit_active or journey_active
	if not active:
		if cap_t != 0.0:
			cap_t = 0.0
			ui.set_caption("", 0.0)
		return
	var idx: int = current_chakra_idx
	if journey_active and journey_last_idx >= 0:
		idx = clampi(journey_last_idx, 0, 6)
	if idx != cap_chakra:
		cap_chakra = idx
		cap_t = 0.0
		cap_i = 0
	var lines: Array = []
	if lore_data.has("chakras"):
		lines = lore_data.chakras[idx].contemplation
	if lines.is_empty():
		return
	const HOLD: float = 24.0
	const FADE: float = 3.0
	cap_t += delta
	if cap_t >= HOLD:
		cap_t = 0.0
		cap_i = (cap_i + 1) % lines.size()
	var a: float = clampf(minf(cap_t / FADE, (HOLD - cap_t) / FADE), 0.0, 1.0)
	ui.set_caption(lines[cap_i % lines.size()], a * 0.9)

func open_lore() -> void:
	var l = load("res://scripts/lore.gd").new()
	ui.add_child(l)
	l.build(ui.root_theme, ui.CHAKRA_COLORS, current_chakra_idx)

func open_legal() -> void:
	var l = load("res://scripts/lore.gd").new()
	ui.add_child(l)
	l.build(ui.root_theme, ui.CHAKRA_COLORS, current_chakra_idx)
	l.show_topic("legal", 13)

func open_about() -> void:
	for c in ui.get_children():
		if c.get_script() != null and str(c.get_script().resource_path).ends_with("about.gd"):
			return
	var a = load("res://scripts/about.gd").new()
	ui.add_child(a)
	a.build(ui.root_theme)
	a.read_lore.connect(open_lore)
	a.read_legal.connect(open_legal)
	var f = FileAccess.open("user://svara_about_seen", FileAccess.WRITE)
	if f != null:
		f.store_string("1")

func _about_first_run() -> void:
	if not OS.get_cmdline_user_args().is_empty() or FileAccess.file_exists("user://svara_about_seen"):
		return
	await get_tree().create_timer(2.5).timeout
	open_about()

# ------------------------------------------------------------------ dev / automation hooks
func _apply_cmdline_args() -> void:
	# godot --path . -- --liquid --preset=1 --circle --poke --zen --blueprint --shot=out.png --shot-frames=120
	for a in OS.get_cmdline_user_args():
		if a == "--liquid":
			_set_medium(true)
		elif a.begins_with("--preset="):
			ui.mat_opt.select(int(a.substr(9)))
			on_material(int(a.substr(9)))
		elif a == "--circle":
			_set_plate(true)
		elif a == "--poke":
			poke_delay = 0
		elif a.begins_with("--poke-at="):
			poke_delay = int(a.substr(10))
		elif a == "--zen":
			toggle_zen()
		elif a == "--journey":
			_start_journey()
		elif a.begins_with("--journey-at="):
			journey_elapsed = float(a.substr(13))
		elif a.begins_with("--breath="):
			ui.breath_opt.select(int(a.substr(9)))
			on_breath(int(a.substr(9)))
		elif a.begins_with("--dual="):
			ui.dual_opt.select(int(a.substr(7)))
			dual_idx = int(a.substr(7))
		elif a.begins_with("--tab="):
			ui._show_page(int(a.substr(6)), true)
		elif a == "--blueprint":
			ui.blueprint_btn.button_pressed = true
			blueprint_fade = 1.0
		elif a.begins_with("--energy="):
			ui.amp_slider.value = float(a.substr(9))
		elif a.begins_with("--phase="):
			liquid.phase_override = float(a.substr(8))
		elif a == "--no-jumps":
			liquid.jumps_enabled = false
		elif a.begins_with("--pour="):
			pour_kind = int(a.substr(7))
			pour_test_delay = 30
		elif a.begins_with("--pour-dur="):
			pour_seconds = float(a.substr(11))
		elif a.begins_with("--style="):
			ui.pick(ui.style_opt, int(a.substr(8)))
			on_style(int(a.substr(8)))
		elif a.begins_with("--inst="):
			ui.pick(ui.inst_opt, int(a.substr(7)))
			on_instrument(int(a.substr(7)))
		elif a == "--bell-test":
			bell_test = true
		elif a.begins_with("--gas="):
			ui.gas_slider.value = float(a.substr(6))
		elif a.begins_with("--scene="):
			ui.pick(ui.scene_opt, int(a.substr(8)))
			scene_test_delay = 20
		elif a.begins_with("--freq="):
			ui.freq_slider.value = float(a.substr(7))
		elif a == "--orbit":
			ui.orbit_btn.button_pressed = true
		elif a == "--gif-test":
			gif_test_delay = 40
			quit_on_film = true
		elif a == "--sweep-test":
			sweep_test_delay = 40
			quit_on_film = true
		elif a.begins_with("--lang="):
			var li = ["en", "es", "fr", "de"].find(a.substr(7))
			if li >= 0:
				ui.lang_opt.select(li)
				on_language(li)
		elif a == "--sit-test":
			ui.sit_opt.select(0)
			_start_sit()
			sit_total = 60.0
		elif a.begins_with("--lore-test"):
			lore_test_idx = int(a.substr(12)) if a.length() > 12 else current_chakra_idx
			lore_test_delay = 30
		elif a == "--gallery-test":
			gallery_test_delay = 30
		elif a == "--day":
			theme_pref = 1
			_apply_theme()
		elif a == "--pinch-test":          # eight pinch steps outward, a moment after start
			get_tree().create_timer(2.0).timeout.connect(func(): for i in range(8): _pinch(1.2))
		elif a == "--np":                  # open Now Playing a moment after start, for screenshots
			get_tree().create_timer(2.0).timeout.connect(func(): ui.now_playing.open(true))
		elif a.begins_with("--scape="):
			var sv: int = int(a.substr(8))
			get_tree().create_timer(1.0).timeout.connect(func(): ui.pick(ui.scape_opt, sv); on_scape(sv))
		elif a == "--tip-test":
			tip_test_delay = 60
		elif a == "--about-test":
			about_test_delay = 60
		elif a == "--legal-test":
			legal_test_delay = 60
		elif a == "--card-test":
			card_test_delay = 420
		elif a == "--sleep-test":
			sleep_test_delay = 60
		elif a == "--loop-test":
			loop_test_f = 0
		elif a == "--session-test":
			session_test_delay = 60
		elif a.begins_with("--figure="):
			ui.fig_opt.select(int(a.substr(9)))
			backdrop._fig_a = int(a.substr(9))
			backdrop._fig_b = int(a.substr(9))
			ui.set_looks(int(a.substr(9)), plate_on)
		elif a == "--gallery":
			ui.toggle_gallery()
		elif a == "--plate":
			set_plate_mode(plate_shown)
		elif a == "--plate-off":
			set_plate_mode(0)
		elif a.begins_with("--focus="):
			ui.focus_goal_opt.select(int(a.substr(8)))
			on_focus_goal(int(a.substr(8)))
			_start_focus()
			open_focus()
		elif a == "--quote-now":
			quote_test = true                  # test: each line holds 5 seconds, to see the change-over
		elif a == "--wander-test":
			wander_test_delay = 900
		elif a == "--kiosk":
			ui.kiosk_btn.button_pressed = true
		elif a.begins_with("--rec-secs="):
			rec_secs = float(a.substr(11))
		elif a == "--record-test":
			record_test_frame = 0
		elif a == "--capture-test":
			capture_test_delay = 60
		elif a.begins_with("--shot="):
			shot_path = a.substr(7)
			if shot_frames_left < 0:
				shot_frames_left = 150
		elif a.begins_with("--shot-frames="):
			shot_frames_left = int(a.substr(14))
		elif a == "--self-test":
			call_deferred("_run_self_test")

func _run_self_test() -> void:
	var ok: bool = true
	var bus := AudioServer.get_bus_index("Master")
	var has_an: bool = false
	for i in range(AudioServer.get_bus_effect_count(bus)):
		if AudioServer.get_bus_effect(bus, i) is AudioEffectSpectrumAnalyzer:
			has_an = true
	if not has_an:
		push_error("SELF_TEST_FAIL: AudioEffectSpectrumAnalyzer missing from Master bus")
		ok = false
	set_plate_mode(0)
	var st0 := get_state()
	set_plate_mode(2)
	apply_state(st0)
	if plate_on != false:
		push_error("SELF_TEST_FAIL: apply_state did not preserve plate_on=false")
		ok = false
	print("SELF_TEST_OK" if ok else "SELF_TEST_FAIL")
	get_tree().quit(0 if ok else 1)

# ------------------------------------------------------------------ frame loop
# where the smoke comes from while the plate is showing: the plate's rim as the camera sees it (the figure's circle otherwise)
func _update_smoke_ring() -> void:
	if _plate_vis < 0.5 or camera == null:
		backdrop.plate_ring = {}
		return
	var vs: Vector2 = get_viewport().get_visible_rect().size
	var mn := Vector2(1e9, 1e9)
	var mx := Vector2(-1e9, -1e9)
	var round_plate: bool = engine.plate_shape > 0.5
	for i in range(24):
		var a: float = TAU * float(i) / 24.0
		var d := Vector3(cos(a), 0.0, sin(a)) if round_plate else Vector3(clampf(cos(a) * 1.5, -1.0, 1.0), 0.0, clampf(sin(a) * 1.5, -1.0, 1.0))
		var sp: Vector2 = camera.unproject_position(d * 2.15 * (0.08 + 0.92 * smoothstep(0.0, 1.0, _plate_vis)))
		mn = mn.min(sp)
		mx = mx.max(sp)
	var c: Vector2 = (mn + mx) * 0.5
	backdrop.plate_ring = {"c": Vector2(c.x / vs.x, c.y / vs.y), "r": Vector2((mx.x - mn.x) * 0.5 / vs.y, (mx.y - mn.y) * 0.5 / vs.y), "shape": 1.0 if round_plate else 0.0}

# a click with no plate: a note of the scale, and a small wreath of smoke in that note's colour
func _smoke_click(pos: Vector2) -> void:
	if backdrop == null or backdrop.gas == null:
		return
	var vs: Vector2 = get_viewport().get_visible_rect().size
	var fx: float = clampf(pos.x / vs.x, 0.0, 0.999)
	var fy: float = clampf(pos.y / vs.y, 0.0, 0.999)
	var hue: float = backdrop.hue
	if play_plate and music != null and music.ready_flag:
		music.play_at(fx * 2.0 - 1.0, 1.0 - fy * 2.0)
		var deg: int = int(floor(fx * 8.0)) - 1
		var hz: float = music.scale_hz(deg, 0 if (1.0 - fy * 2.0) > 0.15 else 1)
		var pcn: int = posmod(int(round(12.0 * log(maxf(20.0, hz) / 261.63) / log(2.0))), 12)
		hue = fposmod(float((pcn * 7) % 12) / 12.0 + 0.35 * backdrop.hue, 1.0)
	backdrop.gas.burst(fx, fy, hue, 1.0, vs.x / maxf(vs.y, 1.0))

func _screen_to_plate(screen_pos: Vector2) -> Dictionary:
	var ray_origin = camera.project_ray_origin(screen_pos)
	var ray_dir = camera.project_ray_normal(screen_pos)
	if abs(ray_dir.y) < 0.0001:
		return {"hit": false, "pos": Vector2.ZERO}
	var t = -ray_origin.y / ray_dir.y
	if t < 0.0:
		return {"hit": false, "pos": Vector2.ZERO}
	var hit_pt = ray_origin + ray_dir * t
	# Plate mesh is 4x4 centered at world origin -> map [-2, 2] to [-1, 1]
	var p = Vector2(hit_pt.x * 0.5, hit_pt.z * 0.5)
	var on_plate = (p.length() <= 1.0) if engine.plate_shape > 0.5 else (abs(p.x) <= 1.0 and abs(p.y) <= 1.0)
	return {"hit": on_plate, "pos": p}

func _process(delta: float) -> void:
	if paused:
		return
	# While a quote shows, lower the plate a little so the line reads clear above the mandala
	var drop_to: float = 0.05 if (ui.quotes_opt and ui.quotes_opt.selected != 0) else 0.0
	plate_drop = lerpf(plate_drop, drop_to, minf(1.0, delta * 3.0))
	camera.v_offset = plate_drop * 2.0 * 4.962 * tan(deg_to_rad(camera.fov) * 0.5)
	backdrop.centre_y = 0.52 + plate_drop
	_update_smoke_ring()
	if sweep_active:
		_sweep_tick(delta)
	if journey_active:
		_journey_tick(delta)
	if sit_active:
		_sit_tick(delta)
	if focus_active:
		_focus_tick(delta)
	if sleep_active:
		_sleep_tick(delta)
	_daily_tick(delta)
	_loop_tick(delta)
	if sess_active:
		_session_tick(delta)
	_theme_t -= delta
	if _theme_t <= 0.0:
		_theme_t = 60.0
		if theme_pref == 2:
			_apply_theme()
	_caption_tick(delta)
	if audio_in.active:
		_audio_in_tick(delta)
	_update_dual()
	_fig_tick(delta)
	_plate_tick(delta)
	_rail_tick()
	_bell_tick(delta)
	_quote_tick(delta)

	if music.ready_flag and not music_status_set:
		music_status_set = true
		ui.set_music_status("Instruments ready. Choose a jewel to move the music into that chakra's key; set the style to Off for the pure tone.")
	var music_on: bool = music.style > 0 and not journey_active and not audio_in.active
	if music.ready_flag and autostart_music:
		autostart_music = false
		_begin_music()
	if music_on and cycle_on and not sit_active and not sleep_active:
		_cycle_tick(delta)
	if scene_drift and music.ready_flag and not journey_active and not sit_active and not sleep_active:
		scene_drift_t += delta
		if scene_drift_t >= SCENE_DRIFT_SECS[ui.scene_drift_opt.selected]:
			scene_drift_t = 0.0
			_scene_drift_next()
	if music.ready_flag and drift_on and not sit_active and not sleep_active and not sweep_active:
		_drift_tick(delta)
	if music_on:
		if is_liquid_medium:
			var k: float = 1.0 - exp(-delta * 3.5)
			engine.n_mode = lerpf(engine.n_mode, music_modes.x, k)
			engine.m_mode = lerpf(engine.m_mode, music_modes.y, k)
		else:
			engine.n_mode = music_modes.x
			engine.m_mode = music_modes.y
		synth.set_frequency(_fold_hz(music.scale_hz(music._chord_root(), -1), 100.0, 260.0))
	if kiosk_on and not journey_active and not sweep_active:
		_start_journey()   # the kiosk loops the journey forever
	if orbit_on and not reduce_motion and not is_orbiting_cam:
		cam_pivot.rotate_y(delta * orbit_speed)
		cam_pivot.rotation.x = lerpf(cam_pivot.rotation.x, 0.12 + 0.10 * sin(Time.get_ticks_msec() * 0.00012), minf(delta * 0.5, 1.0))
	if projector_on:
		Input.mouse_mode = Input.MOUSE_MODE_HIDDEN if Time.get_ticks_msec() - idle_ms > 3000 else Input.MOUSE_MODE_VISIBLE

	# ASMR: brushing and pouring sand have their own grain sounds
	var brushing: bool = is_left_down and current_tool == CursorTool.BRUSH_SAND and not is_liquid_medium and engine.active_tool_mode > 0.5
	brush_s = lerpf(brush_s, clampf(engine.cursor_vel.length() * 40.0, 0.0, 1.0) if brushing else 0.0, minf(delta * 8.0, 1.0))
	music.brush_level = brush_s
	var flow_t: float = 1.0 if (engine.pour_mode != 0 and engine.pour_time < engine.pour_dur and engine.sim_enabled) else 0.0
	flow_s = lerpf(flow_s, flow_t, minf(delta * 3.0, 1.0))
	music.sand_flow = flow_s

	var breath_factor: float = 1.0
	if breath_mode != 0:
		_breath_tick(delta)
		breath_factor = 0.30 + 0.70 * breath_level
		synth.breath_gain = 0.55 + 0.45 * breath_level
		plate_mat.set_shader_parameter("bezel_glow", 0.06 + 0.50 * breath_level)
		liquid.set_rim_glow(0.05 + 1.2 * breath_level)
	elif focus_active:
		# Focus: the sand breathes slowly (about six breaths a minute), never flickering at the beat itself
		var fb: float = 0.5 + 0.5 * sin(focus_t * PI * 0.2)
		breath_factor = 0.70 + 0.30 * fb
		synth.breath_gain = 1.0
		plate_mat.set_shader_parameter("bezel_glow", 0.06 + 0.30 * fb)
		liquid.set_rim_glow(0.05 + 0.7 * fb)
	else:
		synth.breath_gain = 1.0
		plate_mat.set_shader_parameter("bezel_glow", 0.06)
		liquid.set_rim_glow(0.05)

	backdrop.set_hue(_backdrop_hue(music_on))
	backdrop.petal_target = [4.0, 6.0, 10.0, 12.0, 16.0, 2.0, 24.0][current_chakra_idx] if (not free_mode_active or music_on) else 12.0
	backdrop.set_breath(breath_level if breath_mode != 0 else 0.0)
	if music != null:
		music.breath_active = (breath_mode != 0)
		music.breath_level = breath_level if breath_mode != 0 else 0.0
	backdrop.set_energy(maxf(synth.get_kinetic_energy() * breath_factor * 0.7, music.energy * 0.6))
	var w_rain: float = clampf(maxf(music.rain_level, music.scape_level if (music.scape == 1 or music.scape == 9) else 0.0), 0.0, 1.0)
	var w_wind: float = clampf(maxf(music.wind_level, music.scape_level * 0.45 if (music.scape == 1 or music.scape == 3) else 0.0), 0.0, 1.0)
	var w_ocean: float = clampf(music.scape_level if music.scape == 2 else 0.0, 0.0, 1.0)
	backdrop.weather = Vector4(w_rain, w_wind, w_ocean, backdrop.weather.w)
	backdrop.sky_event = _compute_sky_event()
	if hg_active:
		hg_op = minf(1.0, hg_op + delta * 1.6)
		var hg_ang: float = 0.0
		if hg_flip_t > 0.0:
			hg_flip_t += delta
			var u: float = clampf(hg_flip_t / 1.05, 0.0, 1.0)
			var e3: float = 4.0 * u * u * u if u < 0.5 else 1.0 - pow(-2.0 * u + 2.0, 3.0) / 2.0
			if u >= 0.5 and not hg_flipped:
				hg_flipped = true
				hg_t = 0.0
			hg_ang = e3 * PI
			if u >= 1.0:
				hg_flip_t = 0.0
				hg_ang = 0.0
		elif not hg_done:
			hg_t += delta
			if hg_t >= hg_total:
				hg_t = hg_total
				hg_done = true
				_bell(0.95, 196.0)
				ui.toast("The glass has emptied  ·  %d min complete" % int(round(hg_total / 60.0)))
		var left_s: int = int(ceil(maxf(0.0, hg_total - hg_t)))
		ui.hg_status.text = "Complete · tap Flip to turn again" if hg_done else "%d:%02d remaining" % [left_s / 60, left_s % 60]
		backdrop.hourglass = Vector4(hg_op, clampf(hg_t / maxf(1.0, hg_total), 0.0, 1.0), float(hg_style), hg_ang)
	elif hg_op > 0.001:
		hg_op = maxf(0.0, hg_op - delta * 1.9)
		backdrop.hourglass = Vector4(hg_op, clampf(hg_t / maxf(1.0, hg_total), 0.0, 1.0), float(hg_style), 0.0)
	elif backdrop.hourglass.x > 0.0:
		backdrop.hourglass = Vector4.ZERO
	var kinetic: float = synth.get_kinetic_energy()
	if music_on:
		kinetic = maxf(kinetic, music.energy * 0.9)
	if audio_in.active:
		kinetic = clamp(audio_in.level, 0.0, 1.3)
	engine.amplitude = kinetic * breath_factor

	if is_liquid_medium:
		liquid.drive_hz = synth.current_freq
		liquid.key_dir = key_light.global_transform.basis.z
		if is_left_down and engine.active_tool_mode > 0.5:
			liquid.emit_contact(engine.cursor_pos, engine.cursor_vel.length(), engine.active_tool_mode > 1.5, delta)

	blueprint_fade = move_toward(blueprint_fade, 1.0 if blueprint_on else 0.0, delta * 2.5)
	_push_blueprint()

	if synth.is_recording():
		ui.set_record_state(true, float(Time.get_ticks_msec() - record_started_ms) / 1000.0)

	var target_x: float = 0.0 if is_zen_mode else -0.65
	cam_pivot.position.x = lerp(cam_pivot.position.x, target_x, min(delta * 6.0, 1.0))

	# Dev hooks
	if poke_delay >= 0:
		if poke_delay == 0 and is_liquid_medium:
			liquid.add_ripple(Vector2(0.35, -0.25), 0.9)
			liquid.add_ripple(Vector2(-0.45, 0.30), 0.7)
			liquid.splash(Vector2(-0.30, 0.20), 14, 1.0)
			liquid.pour_drop(Vector2(0.4, 0.4))
			liquid.pour_drop(Vector2(0.1, -0.5))
			engine.trigger_shockwave(Vector2.ZERO)
		poke_delay -= 1
	if rec_secs > 0.0 and music.ready_flag:
		if rec_t0 < 0:
			rec_t0 = Time.get_ticks_msec()
			toggle_record()
		elif float(Time.get_ticks_msec() - rec_t0) > rec_secs * 1000.0:
			toggle_record()
			get_tree().quit()
	if scene_test_delay >= 0:
		scene_test_delay -= 1
		if scene_test_delay == 0:
			on_scene()
	if sweep_test_delay >= 0:
		sweep_test_delay -= 1
		if sweep_test_delay == 0:
			start_sweep_film()
	if gif_test_delay >= 0:
		gif_test_delay -= 1
		if gif_test_delay == 0:
			capture_gif()
	if tip_test_delay >= 0:
		tip_test_delay -= 1
		if tip_test_delay == 0:
			var orb = load("res://scripts/chakra_orb.gd").new()
			orb.orb_color = ui.CHAKRA_COLORS[3]
			orb.kind = 12
			orb.info = lore_data.get("chakras", [])[3]
			var tip = orb._make_custom_tooltip("")
			ui.add_child(tip)
			tip.position = Vector2(560, 160)
	if about_test_delay >= 0:
		about_test_delay -= 1
		if about_test_delay == 0:
			open_about()
	if legal_test_delay >= 0:
		legal_test_delay -= 1
		if legal_test_delay == 0:
			open_legal()
	if card_test_delay >= 0:
		card_test_delay -= 1
		if card_test_delay == 0:
			share_card()
	if loop_test_f >= 0:
		loop_test_f += 1
		if loop_test_f == 20:
			ui.loop_len_opt.select(0)
			on_loop_record()
		elif loop_test_f == 60:
			on_chakra(1)
		elif loop_test_f == 150:
			on_chakra(4)
		elif loop_test_f == 300:
			ui._show_page(3, true)
	if session_test_delay >= 0:
		session_test_delay -= 1
		if session_test_delay == 0:
			ui.sess_opt.select(3)
			_start_session()
			sess_t = 75.0 + 105.0 + 30.0
	if wander_test_delay >= 0:
		wander_test_delay -= 1
		if wander_test_delay == 0:
			for k in range(10):
				_wander_next()
				print("WANDER ", k, " style=", music.style, " inst=", music.instrument, " scale=", music.scale_idx, " bpm=", music.bpm, " den=", snappedf(music.density, 0.01), " scape=", music.scape, " chakra=", current_chakra_idx)
			for st in range(1, music.STYLES.size()):
				ui.pick(ui.style_opt, st)
				on_style(st)
				for k in range(64):
					music._clock += 0.5
					music._tick_step()
				print("WANDER style ", st, " ", music.STYLES[st], " ticked")
			var missing: Array = []
			for j in music.bank.JOBS:
				if music.bank.get_stream(j[0]) == null:
					missing.append(j[0])
			print("WANDER styles ok; bank ready=", music.ready_flag, " streams=", music.bank.streams.size(), " missing=", missing)
			for sv in [2, 6, 7, 1, 3]:
				music.scape = sv
				music._scape_events(0.0)
	if sleep_test_delay >= 0:
		sleep_test_delay -= 1
		if sleep_test_delay == 0:
			_start_sleep()
			sleep_elapsed = sleep_total * 0.5
	if gallery_test_delay >= 0:
		gallery_test_delay -= 1
		if gallery_test_delay == 0:
			open_gallery()
	if lore_test_delay >= 0:
		lore_test_delay -= 1
		if lore_test_delay == 0:
			var l = load("res://scripts/lore.gd").new()
			ui.add_child(l)
			l.build(ui.root_theme, ui.CHAKRA_COLORS, mini(lore_test_idx, 6))
			if lore_test_idx == 7:
				l.show_overview()
	if pour_test_delay >= 0:
		pour_test_delay -= 1
		if pour_test_delay == 0:
			on_pour_all()
	if record_test_frame >= 0:
		record_test_frame += 1
		if record_test_frame == 20:
			toggle_record()
		elif record_test_frame == 140:
			toggle_record()
			get_tree().quit()
	if capture_test_delay >= 0:
		capture_test_delay -= 1
		if capture_test_delay == 0:
			await capture_still()
			get_tree().quit()
	if shot_frames_left >= 0:
		shot_frames_left -= 1
		if shot_frames_left == 0:
			get_viewport().get_texture().get_image().save_png(shot_path)
			get_tree().quit()

# Two-finger pinch (or a trackpad pinch) resizes the mandala: the figure when the plate is away, the view of the plate otherwise.
# The web edition scales plate.viewScale (0.45 to 1.8) and the figure size (0.4 to 1.4); here the figure-size slider and the camera distance.
var _touches: Dictionary = {}
var _pinch_d: float = 0.0

func _pinch(ratio: float) -> void:
	if ratio <= 0.0 or is_nan(ratio):
		return
	ratio = clampf(ratio, 0.8, 1.25)
	if _plate_vis < 0.5:
		_nudge_figsize(ratio)
	else:
		var dist: float = clampf(camera.position.length() / ratio, CAM_HOME.length() / 1.8, CAM_HOME.length() / 0.45)
		camera.position = camera.position.normalized() * dist

func _touch_pinch(event: InputEvent) -> bool:
	if event is InputEventMagnifyGesture:
		_pinch(event.factor)
		return true
	if event is InputEventScreenTouch:
		if event.pressed:
			_touches[event.index] = event.position
		else:
			_touches.erase(event.index)
		_pinch_d = 0.0
		if _touches.size() == 2:
			var k: Array = _touches.values()
			_pinch_d = (k[0] as Vector2).distance_to(k[1])
			is_orbiting_cam = false
			engine.active_tool_mode = 0.0
		return false
	if event is InputEventScreenDrag:
		_touches[event.index] = event.position
		if _touches.size() == 2:
			var k: Array = _touches.values()
			var d: float = (k[0] as Vector2).distance_to(k[1])
			if _pinch_d > 8.0:
				_pinch(d / _pinch_d)
			_pinch_d = d
			return true
	return false

func _unhandled_input(event: InputEvent) -> void:
	if _touch_pinch(event):
		get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_SPACE:
				on_strike()
			KEY_H:
				toggle_zen()
			KEY_K:
				toggle_pause()
			KEY_M:
				_set_medium(not is_liquid_medium)
			KEY_J:
				on_journey_toggle()
			KEY_B:
				ui.blueprint_btn.button_pressed = not ui.blueprint_btn.button_pressed
			KEY_P:
				capture_still()
			KEY_C:
				share_card()
			KEY_R:
				toggle_record()
			KEY_G:
				on_pour_all()
			KEY_F:
				on_projector(not projector_on)
			KEY_L:
				open_lore()
			KEY_F1:
				open_about()
			KEY_N:
				next_look()
			KEY_D:
				cycle_plate()
			KEY_T:
				toggle_theme()
			KEY_W:
				ui.now_playing.open()
			KEY_O:
				on_loop_record()
			KEY_V:
				ui.audio_in_btn.button_pressed = not ui.audio_in_btn.button_pressed
			KEY_ESCAPE:
				if ui.now_playing.visible:
					ui.now_playing.open(false)
				elif is_zen_mode:
					toggle_zen()
			KEY_1: _set_tool(CursorTool.BRUSH_SAND)
			KEY_2: _set_tool(CursorTool.POUR_DUST)
			KEY_3: _set_tool(CursorTool.ACOUSTIC_TAP)
			KEY_4: _set_tool(CursorTool.ORBIT_CAMERA)

	elif event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			is_left_down = event.pressed
			if event.pressed:
				if event.double_click and hg_active and hg_op > 0.25:
					var vsz2: Vector2 = get_viewport().get_visible_rect().size
					var fx2: float = event.position.x / maxf(vsz2.x, 1.0)
					var fy2: float = event.position.y / maxf(vsz2.y, 1.0)
					if absf(fx2 - 0.5) < 0.16 and absf(fy2 - 0.5) < 0.30:
						on_hg_flip()
						return
				if _plate_vis < 0.5:
					on_strike()
					_smoke_click(event.position)
					return
				var hit = _screen_to_plate(event.position)
				if current_tool == CursorTool.ORBIT_CAMERA or not hit.hit:
					is_orbiting_cam = true
					engine.active_tool_mode = 0.0
				elif current_tool == CursorTool.ACOUSTIC_TAP:
					if play_plate and music.ready_flag:
						music.play_at(hit.pos.x, hit.pos.y)
					else:
						synth.trigger_strike()
					_shock(hit.pos)
					_loop_capture(music_hz if (music != null and music.style > 0) else synth.target_freq, hit.pos)
					engine.active_tool_mode = 0.0
				else:
					last_plate_pos = hit.pos
					engine.cursor_pos = hit.pos
					engine.cursor_vel = Vector2.ZERO
					engine.active_tool_mode = 1.0 if current_tool == CursorTool.BRUSH_SAND else 2.0
					if is_liquid_medium:
						if current_tool == CursorTool.POUR_DUST:
							liquid.pour_drop(hit.pos)
						else:
							liquid.add_ripple(hit.pos, 0.7)
			else:
				is_orbiting_cam = false
				engine.active_tool_mode = 0.0
		elif event.button_index == MOUSE_BUTTON_MIDDLE:
			is_orbiting_cam = event.pressed
			if event.pressed and event.double_click:
				_reset_view()
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			is_orbiting_light = event.pressed
		elif event.button_index == MOUSE_BUTTON_WHEEL_UP:
			if _plate_vis < 0.5:
				_nudge_figsize(1.06)
			else:
				var d_in := clampf(camera.position.length() * 0.9, 2.2, 8.0)
				camera.position = camera.position.normalized() * d_in
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			if _plate_vis < 0.5:
				_nudge_figsize(0.94)
			else:
				var d_out := clampf(camera.position.length() * 1.1, 2.2, 8.0)
				camera.position = camera.position.normalized() * d_out

	elif event is InputEventMouseMotion:
		idle_ms = Time.get_ticks_msec()
		if not is_orbiting_cam and not is_orbiting_light and not is_left_down and backdrop != null and backdrop.gas != null:
			var vsz: Vector2 = get_viewport().get_visible_rect().size       # the cursor passing through the smoke displaces it a little
			var vel: Vector2 = event.velocity / maxf(vsz.y, 1.0)
			if absf(vel.x) + absf(vel.y) > 0.01:
				backdrop.gas.poke(event.position.x / vsz.x, event.position.y / vsz.y, vel.x, vel.y)
		ui.nudge_zen_hint()
		if is_orbiting_cam:
			cam_pivot.rotate_y(-event.relative.x * 0.006)
			cam_pivot.rotation.x = clamp(cam_pivot.rotation.x - event.relative.y * 0.006, -0.05, 1.0)
		elif is_orbiting_light:
			light_pivot.rotate_y(-event.relative.x * 0.01)
		elif is_left_down and engine.active_tool_mode > 0.5:
			var hit = _screen_to_plate(event.position)
			if hit.hit:
				engine.cursor_vel = (hit.pos - last_plate_pos) * 0.85
				engine.cursor_pos = hit.pos
				last_plate_pos = hit.pos
