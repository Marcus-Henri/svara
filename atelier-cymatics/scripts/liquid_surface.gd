extends Node3D
# Liquid Faraday Wave medium: a tessellated 3D surface driven by the same
# standing-wave parameters as the GPU sand simulation, plus cursor ripples and
# real 3D droplets (poured drops, tap crowns, Faraday crest jumps).

signal droplet_landed(size: float)

const MESH_SUBDIV: int = 319          # 320 x 320 quads across the 4 x 4 plate
const MAX_RIPPLES: int = 16
const RIPPLE_LIFE: float = 4.6
const LIQUID_Y: float = 0.26   # high enough that wave troughs never expose the base
const MAX_DROPS: int = 160
const GRAVITY: float = 6.0

var engine: Node
var key_dir: Vector3 = Vector3(0.384, 0.743, 0.548)
var drive_hz: float = 528.0

var mat: ShaderMaterial
var surface_mesh: MeshInstance3D
var rim_mat: StandardMaterial3D
var rim_square: Node3D
var rim_circle: MeshInstance3D

var drop_mat: ShaderMaterial
var drop_multi: MultiMesh
var drop_instance: MultiMeshInstance3D
var d_pos: PackedVector3Array = PackedVector3Array()
var d_vel: PackedVector3Array = PackedVector3Array()
var d_size: PackedFloat32Array = PackedFloat32Array()
var jump_budget: float = 0.0
var phase_override: float = -1.0   # dev: freeze the wave phase for deterministic renders
var jumps_enabled: bool = true

var ripples: Array = []   # each: {"pos": Vector2, "age": float, "strength": float}
var phase: float = 0.0
var clock: float = 0.0
var contact_timer: float = 0.0
var plate_circle: bool = false
var is_active: bool = false

func _ready() -> void:
	mat = ShaderMaterial.new()
	mat.shader = load("res://shaders/liquid_surface.gdshader")

	var plane = PlaneMesh.new()
	plane.size = Vector2(4.0, 4.0)
	plane.subdivide_width = MESH_SUBDIV
	plane.subdivide_depth = MESH_SUBDIV
	# Generous bounds so displaced vertices are never frustum-culled
	plane.custom_aabb = AABB(Vector3(-2.0, -0.5, -2.0), Vector3(4.0, 1.0, 4.0))
	surface_mesh = MeshInstance3D.new()
	surface_mesh.mesh = plane
	surface_mesh.material_override = mat
	surface_mesh.position.y = LIQUID_Y
	add_child(surface_mesh)

	rim_mat = StandardMaterial3D.new()
	rim_mat.albedo_color = Color(0.92, 0.74, 0.32)
	rim_mat.metallic = 0.95
	rim_mat.roughness = 0.24
	rim_mat.emission_enabled = true
	rim_mat.emission = Color(0.92, 0.74, 0.32)
	rim_mat.emission_energy_multiplier = 0.05

	rim_square = Node3D.new()
	var bar_defs = [
		[Vector3(4.10, 0.34, 0.05), Vector3(0.0, 0.16, 2.025)],
		[Vector3(4.10, 0.34, 0.05), Vector3(0.0, 0.16, -2.025)],
		[Vector3(0.05, 0.34, 4.00), Vector3(2.025, 0.16, 0.0)],
		[Vector3(0.05, 0.34, 4.00), Vector3(-2.025, 0.16, 0.0)],
	]
	for d in bar_defs:
		var bar = MeshInstance3D.new()
		var box = BoxMesh.new()
		box.size = d[0]
		bar.mesh = box
		bar.position = d[1]
		bar.material_override = rim_mat
		rim_square.add_child(bar)
	add_child(rim_square)

	rim_circle = MeshInstance3D.new()
	var torus = TorusMesh.new()
	torus.inner_radius = 1.99
	torus.outer_radius = 2.06
	torus.rings = 96
	torus.ring_segments = 16
	rim_circle.mesh = torus
	rim_circle.scale = Vector3(1.0, 4.0, 1.0)
	rim_circle.position.y = 0.24
	rim_circle.material_override = rim_mat
	rim_circle.visible = false
	add_child(rim_circle)

	_build_droplets()
	_push_ripples()
	set_active(false)

func _build_droplets() -> void:
	drop_mat = ShaderMaterial.new()
	drop_mat.shader = load("res://shaders/droplet.gdshader")
	var sphere = SphereMesh.new()
	sphere.radius = 0.5
	sphere.height = 1.0
	sphere.radial_segments = 16
	sphere.rings = 8
	sphere.material = drop_mat
	drop_multi = MultiMesh.new()
	drop_multi.transform_format = MultiMesh.TRANSFORM_3D
	drop_multi.mesh = sphere
	drop_multi.instance_count = MAX_DROPS
	drop_multi.visible_instance_count = MAX_DROPS
	drop_instance = MultiMeshInstance3D.new()
	drop_instance.multimesh = drop_multi
	drop_instance.custom_aabb = AABB(Vector3(-3, -1, -3), Vector3(6, 4, 6))
	add_child(drop_instance)
	d_pos.resize(MAX_DROPS)
	d_vel.resize(MAX_DROPS)
	d_size.resize(MAX_DROPS)
	for i in range(MAX_DROPS):
		d_size[i] = 0.0
		drop_multi.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3(0, -5, 0)))

func set_active(on: bool) -> void:
	is_active = on
	visible = on
	set_process(on)
	if not on:
		for i in range(MAX_DROPS):
			d_size[i] = 0.0
		ripples.clear()

func set_plate_shape(shape: float) -> void:
	plate_circle = shape > 0.5
	mat.set_shader_parameter("plate_shape", shape)
	rim_square.visible = shape < 0.5
	rim_circle.visible = shape > 0.5

func apply_preset(p: Dictionary) -> void:
	mat.set_shader_parameter("body_color", p.body)
	mat.set_shader_parameter("f0_color", p.f0)
	mat.set_shader_parameter("metallic_amt", p.metallic)
	mat.set_shader_parameter("roughness_amt", p.rough)
	mat.set_shader_parameter("env_gain", p.env_gain)
	mat.set_shader_parameter("env_fill", p.fill)
	mat.set_shader_parameter("caustic_gain", p.caustic)
	mat.set_shader_parameter("caustic_color", p.caustic_color)
	rim_mat.albedo_color = p.rim
	rim_mat.emission = p.rim
	# Droplets match the liquid
	drop_mat.set_shader_parameter("body_color", p.body)
	drop_mat.set_shader_parameter("f0_color", p.f0)
	drop_mat.set_shader_parameter("env_gain", p.env_gain)
	drop_mat.set_shader_parameter("env_fill", p.fill)

func set_rim_glow(v: float) -> void:
	rim_mat.emission_energy_multiplier = v

func add_ripple(pos: Vector2, strength: float) -> void:
	if ripples.size() >= MAX_RIPPLES:
		ripples.pop_front()
	ripples.append({"pos": pos, "age": 0.0, "strength": strength})

# ---------------- Droplets ----------------
func _free_slot() -> int:
	for i in range(MAX_DROPS):
		if d_size[i] <= 0.0:
			return i
	return -1

func spawn_droplet(pos: Vector3, vel: Vector3, size: float) -> void:
	var i: int = _free_slot()
	if i < 0:
		return
	d_pos[i] = pos
	d_vel[i] = vel
	d_size[i] = size

# A single drop falling from above onto plate position `p`
func pour_drop(p: Vector2) -> void:
	var jitter = Vector3(randf_range(-0.05, 0.05), 0.0, randf_range(-0.05, 0.05))
	spawn_droplet(Vector3(p.x * 2.0, 0.95, p.y * 2.0) + jitter, Vector3.ZERO, randf_range(0.15, 0.21))

# Crown splash: radial ring of droplets thrown up and outward
func splash(p: Vector2, count: int, power: float) -> void:
	for k in range(count):
		var a: float = TAU * float(k) / float(count) + randf_range(-0.2, 0.2)
		var out: float = randf_range(0.25, 0.55) * power
		spawn_droplet(
			Vector3(p.x * 2.0, LIQUID_Y + 0.02, p.y * 2.0),
			Vector3(cos(a) * out, randf_range(1.3, 2.0) * power, sin(a) * out),
			randf_range(0.07, 0.12))

# Cursor flick (brush): droplet kicked along the stroke
func flick(p: Vector2, dir: Vector2) -> void:
	var d: Vector2 = dir.normalized() if dir.length() > 0.0001 else Vector2.RIGHT
	spawn_droplet(
		Vector3(p.x * 2.0, LIQUID_Y + 0.03, p.y * 2.0),
		Vector3(d.x * 0.9 + randf_range(-0.2, 0.2), randf_range(1.0, 1.6), d.y * 0.9 + randf_range(-0.2, 0.2)),
		randf_range(0.06, 0.10))

# CPU mirror of the shader's primary standing wave (for crest detection / landing)
func _standing(p: Vector2) -> float:
	var n: float = engine.n_mode
	var m: float = engine.m_mode
	if not plate_circle:
		return 0.5 * (cos(n * PI * p.x) * cos(m * PI * p.y) - cos(m * PI * p.x) * cos(n * PI * p.y))
	var r: float = p.length()
	var th: float = atan2(p.y, p.x)
	var mi: float = floor(m + 0.5)
	var ni: float = floor(n + 0.5)
	return 0.65 * (cos(n * PI * r) * cos(mi * th) - 0.5 * sin(m * PI * r) * sin(ni * th))

func _time_wave() -> float:
	return cos(phase) + 0.12 * cos(2.0 * phase + 1.05)

func _surface_y(p: Vector2) -> float:
	var kmag: float = sqrt(engine.n_mode * engine.n_mode + engine.m_mode * engine.m_mode)
	var amp_h: float = 0.17 * engine.amplitude / (0.6 + 0.12 * kmag)
	return LIQUID_Y + amp_h * _time_wave() * _standing(p)

func _faraday_jumps(dt: float) -> void:
	# Strongly driven crests eject droplets (the Faraday instability)
	var energy: float = engine.amplitude
	var rate: float = max(0.0, energy - 0.7) * 36.0
	jump_budget += rate * dt
	while jump_budget >= 1.0:
		jump_budget -= 1.0
		for attempt in range(8):
			var p = Vector2(randf_range(-0.97, 0.97), randf_range(-0.97, 0.97))
			if plate_circle and p.length() > 0.95:
				continue
			var crest: float = _time_wave() * _standing(p) / 0.65
			if crest > 0.7:
				spawn_droplet(
					Vector3(p.x * 2.0, _surface_y(p) + 0.01, p.y * 2.0),
					Vector3(randf_range(-0.12, 0.12), randf_range(0.9, 1.5) * clamp(energy, 0.7, 1.3), randf_range(-0.12, 0.12)),
					randf_range(0.05, 0.10))
				break

func _step_droplets(dt: float) -> void:
	var xf = Transform3D.IDENTITY
	for i in range(MAX_DROPS):
		var s: float = d_size[i]
		if s <= 0.0:
			continue
		var v: Vector3 = d_vel[i]
		v.y -= GRAVITY * dt
		var p3: Vector3 = d_pos[i] + v * dt
		var p2 = Vector2(p3.x * 0.5, p3.z * 0.5)
		var outside: bool = (p2.length() > 1.0) if plate_circle else (absf(p2.x) > 1.0 or absf(p2.y) > 1.0)
		if outside:
			d_size[i] = 0.0
			drop_multi.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3(0, -5, 0)))
			continue
		if v.y < 0.0 and p3.y <= _surface_y(p2):
			add_ripple(p2, clamp(0.22 + s * 3.0, 0.25, 0.7))
			droplet_landed.emit(clamp(s * 6.0, 0.0, 1.0))
			d_size[i] = 0.0
			drop_multi.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3(0, -5, 0)))
			continue
		d_vel[i] = v
		d_pos[i] = p3
		var stretch: float = 1.0 + clamp(absf(v.y) * 0.18, 0.0, 0.5)
		xf.basis = Basis.from_scale(Vector3(s / sqrt(stretch), s * stretch, s / sqrt(stretch)))
		xf.origin = p3
		drop_multi.set_instance_transform(i, xf)

# Called every frame while the cursor is pressed on the plate in liquid mode.
func emit_contact(pos: Vector2, speed: float, is_pour: bool, delta: float) -> void:
	contact_timer -= delta
	if contact_timer > 0.0:
		return
	if is_pour:
		contact_timer = 0.22
		pour_drop(pos)
	elif speed > 0.002:
		contact_timer = 0.05
		add_ripple(pos, clamp(0.25 + speed * 14.0, 0.25, 0.85))
		if speed > 0.012 and randf() < 0.45:
			flick(pos, Vector2(engine.cursor_vel.x, engine.cursor_vel.y))

func _process(delta: float) -> void:
	var dt: float = min(delta, 0.05)
	clock += dt
	# Visual (slow-motion) oscillation rate follows the drive pitch: ~1.4 - 4.6 Hz
	var norm: float = clamp((drive_hz - 200.0) / 1000.0, 0.0, 1.0)
	phase = fmod(phase + dt * TAU * (1.4 + norm * 3.2), TAU * 100.0)
	if phase_override >= 0.0:
		phase = phase_override

	var alive: Array = []
	for r in ripples:
		r.age += dt
		if r.age < RIPPLE_LIFE:
			alive.append(r)
	ripples = alive

	if engine != null:
		mat.set_shader_parameter("n_mode", engine.n_mode)
		mat.set_shader_parameter("m_mode", engine.m_mode)
		mat.set_shader_parameter("amplitude", engine.amplitude)
		mat.set_shader_parameter("n2_mode", engine.n2_mode)
		mat.set_shader_parameter("m2_mode", engine.m2_mode)
		mat.set_shader_parameter("dual_mix", engine.dual_mix)
		mat.set_shader_parameter("dual_phase", engine.dual_phase)
		mat.set_shader_parameter("shock", Vector4(
			engine.shock_origin.x, engine.shock_origin.y,
			engine.shock_radius, engine.shock_strength))
		if jumps_enabled:
			_faraday_jumps(dt)
	mat.set_shader_parameter("wave_phase", phase)
	mat.set_shader_parameter("time_s", clock)
	mat.set_shader_parameter("key_dir", key_dir)
	drop_mat.set_shader_parameter("key_dir", key_dir)
	_step_droplets(dt)
	_push_ripples()

func _push_ripples() -> void:
	var arr = PackedVector4Array()
	arr.resize(MAX_RIPPLES)
	for i in range(MAX_RIPPLES):
		if i < ripples.size():
			var r = ripples[i]
			var age: float = r.age
			var fade: float = exp(-age * 0.85) * smoothstep(RIPPLE_LIFE, RIPPLE_LIFE - 1.0, age)
			arr[i] = Vector4(r.pos.x, r.pos.y, age, r.strength * fade)
		else:
			arr[i] = Vector4(0.0, 0.0, 0.0, 0.0)
	mat.set_shader_parameter("ripples", arr)
