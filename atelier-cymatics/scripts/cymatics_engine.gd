extends Node

const PARTICLE_COUNT: int = 250000
const TEX_SIZE: int = 1024
const AIR_SIZE: int = 512          # 512 x 512 >= PARTICLE_COUNT: one texel per grain
const PARTICLE_STRIDE: int = 32    # bytes: pos, vel, z, vz, state, aux

var rd: RenderingDevice
var clear_shader: RID
var clear_pipeline: RID
var sim_shader: RID
var sim_pipeline: RID

var particle_buffer: RID
var sand_tex_rid: RID
var air_tex_rid: RID
var clear_uniform_set: RID
var sim_uniform_set: RID

var display_texture: Texture2DRD
var air_texture: Texture2DRD
var is_initialized: bool = false

var n_mode: float = 3.0
var m_mode: float = 5.0
var amplitude: float = 0.65
var plate_shape: float = 0.0
var scatter_next: float = 1.0
var elapsed_time: float = 0.0
var sim_enabled: bool = true

# Dual-tone interference (second standing-wave mode + slow beat phase)
var n2_mode: float = 3.0
var m2_mode: float = 5.0
var dual_mix: float = 0.0
var dual_phase: float = 0.0
var dual_beat_hz: float = 0.3

# Tactile interaction state
var cursor_pos: Vector2 = Vector2.ZERO
var cursor_vel: Vector2 = Vector2.ZERO
var active_tool_mode: float = 0.0 # 0 = None, 1 = Brush, 2 = Pour

# Pouring all the sand: grains fall from a hopper, bounce, slump and settle
const POUR_STREAM: int = 1
const POUR_HEAP: int = 2
const POUR_SHOWER: int = 3
var pour_mode: int = 0
var pour_cmd: float = 0.0
var pour_time: float = 0.0
var pour_dur: float = 6.0
var drop_h: float = 1.5
var gravity: float = 6.0
var settle: float = 0.0

var shock_origin: Vector2 = Vector2.ZERO
var shock_radius: float = 0.0
var shock_strength: float = 0.0

func _ready() -> void:
	rd = RenderingServer.get_rendering_device()
	if rd == null:
		push_error("Vulkan RenderingDevice unavailable. Switch renderer to Forward+.")
		return
	display_texture = Texture2DRD.new()
	air_texture = Texture2DRD.new()
	RenderingServer.call_on_render_thread(_init_resources_rt)

func _init_resources_rt() -> void:
	var clear_file = load("res://shaders/chladni_clear.glsl")
	clear_shader = rd.shader_create_from_spirv(clear_file.get_spirv())
	clear_pipeline = rd.compute_pipeline_create(clear_shader)

	var sim_file = load("res://shaders/chladni_sim.glsl")
	sim_shader = rd.shader_create_from_spirv(sim_file.get_spirv())
	sim_pipeline = rd.compute_pipeline_create(sim_shader)

	var fmt = RDTextureFormat.new()
	fmt.width = TEX_SIZE
	fmt.height = TEX_SIZE
	fmt.format = RenderingDevice.DATA_FORMAT_R16G16B16A16_SFLOAT
	fmt.usage_bits = (
		RenderingDevice.TEXTURE_USAGE_STORAGE_BIT |
		RenderingDevice.TEXTURE_USAGE_SAMPLING_BIT |
		RenderingDevice.TEXTURE_USAGE_CAN_UPDATE_BIT
	)
	sand_tex_rid = rd.texture_create(fmt, RDTextureView.new())
	display_texture.texture_rd_rid = sand_tex_rid

	var afmt = RDTextureFormat.new()
	afmt.width = AIR_SIZE
	afmt.height = AIR_SIZE
	afmt.format = RenderingDevice.DATA_FORMAT_R32G32B32A32_SFLOAT
	afmt.usage_bits = (
		RenderingDevice.TEXTURE_USAGE_STORAGE_BIT |
		RenderingDevice.TEXTURE_USAGE_SAMPLING_BIT |
		RenderingDevice.TEXTURE_USAGE_CAN_UPDATE_BIT
	)
	air_tex_rid = rd.texture_create(afmt, RDTextureView.new())
	air_texture.texture_rd_rid = air_tex_rid

	var init_bytes = PackedByteArray()
	init_bytes.resize(PARTICLE_COUNT * PARTICLE_STRIDE)
	particle_buffer = rd.storage_buffer_create(init_bytes.size(), init_bytes)

	var u_clear_tex = RDUniform.new()
	u_clear_tex.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE
	u_clear_tex.binding = 0
	u_clear_tex.add_id(sand_tex_rid)
	clear_uniform_set = rd.uniform_set_create([u_clear_tex], clear_shader, 0)

	var u_particles = RDUniform.new()
	u_particles.uniform_type = RenderingDevice.UNIFORM_TYPE_STORAGE_BUFFER
	u_particles.binding = 0
	u_particles.add_id(particle_buffer)

	var u_sim_tex = RDUniform.new()
	u_sim_tex.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE
	u_sim_tex.binding = 1
	u_sim_tex.add_id(sand_tex_rid)
	var u_air = RDUniform.new()
	u_air.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE
	u_air.binding = 2
	u_air.add_id(air_tex_rid)
	sim_uniform_set = rd.uniform_set_create([u_particles, u_sim_tex, u_air], sim_shader, 0)

	is_initialized = true

func trigger_scatter() -> void:
	scatter_next = 1.0
	pour_mode = 0
	settle = 0.0

# Empty the plate into a bag above it and pour every grain back onto the surface
func start_pour(mode: int, dur: float) -> void:
	pour_mode = mode
	pour_cmd = float(mode)
	pour_dur = dur
	pour_time = 0.0
	settle = 1.0

func is_pouring() -> bool:
	return pour_mode != 0 and pour_time < pour_dur + 0.6

# 0..1 progress through the release phase
func pour_progress() -> float:
	return clamp(pour_time / max(pour_dur, 0.01), 0.0, 1.0)

# Where the hopper nozzle is (plate units); mirrors hopper_path() in chladni_sim.glsl
func hopper_pos() -> Vector2:
	var u: float = pour_progress()
	if pour_mode == POUR_STREAM:
		var a: float = u * TAU * 2.6
		return Vector2(cos(a), sin(a)) * (0.10 + 0.72 * u)
	if pour_mode == POUR_HEAP:
		return Vector2(0.03 * sin(u * 40.0), 0.03 * cos(u * 31.0))
	return Vector2.ZERO

func trigger_shockwave(plate_pos: Vector2) -> void:
	shock_origin = plate_pos
	shock_radius = 0.02
	shock_strength = 1.0

func _process(delta: float) -> void:
	if not is_initialized:
		return
	var dt = min(delta, 0.033)
	elapsed_time += dt

	# Expand and decay acoustic shockwave ring
	if shock_strength > 0.01:
		shock_radius += dt * 1.85
		shock_strength = max(shock_strength - dt * 1.15, 0.0)

	dual_phase = fmod(dual_phase + dt * TAU * dual_beat_hz, TAU * 100.0)

	# Liquid medium owns the plate: skip the sand compute pass entirely
	if not sim_enabled:
		return

	var scatter = scatter_next
	scatter_next = 0.0

	if pour_mode != 0:
		if pour_cmd < 0.5:
			pour_time += dt
		# Heap slump keeps working for a few seconds after the last grain lands
		var over: float = pour_time - pour_dur
		settle = 1.0 if over < 2.0 else clamp(1.0 - (over - 2.0) / 8.0, 0.0, 1.0)
		if over > 0.6 and settle <= 0.0:
			pour_mode = 0

	var pc = PackedFloat32Array([
		dt, elapsed_time, n_mode, m_mode,
		amplitude, plate_shape, scatter, float(PARTICLE_COUNT),
		cursor_pos.x, cursor_pos.y, cursor_vel.x, cursor_vel.y,
		active_tool_mode, shock_origin.x, shock_origin.y, shock_radius,
		shock_strength, n2_mode, m2_mode, dual_mix,
		dual_phase, pour_cmd, float(pour_mode), pour_time,
		pour_dur, drop_h, settle, gravity,
		float(AIR_SIZE), 0.0, 0.0, 0.0
	]).to_byte_array()
	pour_cmd = 0.0

	cursor_vel = cursor_vel * 0.5
	RenderingServer.call_on_render_thread(_dispatch_rt.bind(pc))

func _dispatch_rt(sim_pc: PackedByteArray) -> void:
	if not is_initialized or not clear_pipeline.is_valid() or not sim_pipeline.is_valid():
		return
	var cl = rd.compute_list_begin()

	rd.compute_list_bind_compute_pipeline(cl, clear_pipeline)
	rd.compute_list_bind_uniform_set(cl, clear_uniform_set, 0)
	var clear_pc = PackedFloat32Array([0.45, 0.0, 0.0, 0.0]).to_byte_array()
	rd.compute_list_set_push_constant(cl, clear_pc, clear_pc.size())
	rd.compute_list_dispatch(cl, TEX_SIZE / 16, TEX_SIZE / 16, 1)

	rd.compute_list_add_barrier(cl)

	rd.compute_list_bind_compute_pipeline(cl, sim_pipeline)
	rd.compute_list_bind_uniform_set(cl, sim_uniform_set, 0)
	rd.compute_list_set_push_constant(cl, sim_pc, sim_pc.size())
	rd.compute_list_dispatch(cl, int(ceil(float(PARTICLE_COUNT) / 256.0)), 1, 1)

	rd.compute_list_end()

func _exit_tree() -> void:
	is_initialized = false
	if display_texture != null:
		display_texture.texture_rd_rid = RID()
	if air_texture != null:
		air_texture.texture_rd_rid = RID()
	if rd != null:
		RenderingServer.call_on_render_thread(_cleanup_rt)

func _cleanup_rt() -> void:
	if rd == null:
		return
	for rid in [clear_uniform_set, sim_uniform_set, clear_pipeline, sim_pipeline, clear_shader, sim_shader, particle_buffer, sand_tex_rid, air_tex_rid]:
		if rid is RID and rid.is_valid():
			rd.free_rid(rid)
	clear_uniform_set = RID()
	sim_uniform_set = RID()
	clear_pipeline = RID()
	sim_pipeline = RID()
	clear_shader = RID()
	sim_shader = RID()
	particle_buffer = RID()
	sand_tex_rid = RID()
	air_tex_rid = RID()
